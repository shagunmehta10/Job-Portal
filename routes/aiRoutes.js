// routes/aiRoutes.js
// Enhanced conversational AI assistant with intelligent resume analysis,
// multi-model Gemini fallbacks, and guaranteed job matching output.

const express = require('express');
const Job = require('../models/job');
const { getClient } = require('../utils/aiClient');

const router = express.Router();

const SYSTEM_PROMPT = `You are WorkBoard AI, a senior career counselor on an Indian job portal.
Your job is to analyze candidate resumes, skills, and job requests, and match them with REAL live job openings.

RULES:
1. When a candidate shares their resume, experience, skills, or asks "where are the jobs" / "find jobs":
   ALWAYS call the search_jobs tool immediately with key terms (e.g., "React TypeScript", "AI Engineer", "DevOps", "Design").
2. Be warm, professional, and concise. Explain briefly why each matched job fits their resume.
3. Never invent jobs that aren't on the board — rely strictly on search_jobs results.`;

const searchJobsToolGemini = {
  functionDeclarations: [
    {
      name: 'search_jobs',
      description: 'Search live WorkBoard job listings based on candidate skills, title, or resume keywords.',
      parameters: {
        type: 'OBJECT',
        properties: {
          keywords: {
            type: 'STRING',
            description: 'Key skills or job title extracted from candidate resume or request (e.g., "React Node" or "Designer")',
          },
          location: { type: 'STRING', description: 'Target city or Remote' },
          jobType: { type: 'STRING', description: 'Full-time, Remote, Contract, Internship' },
        },
        required: ['keywords'],
      },
    },
  ],
};

// Flexible Job Search with Text Search + Multi-term Regex Fallback
async function runJobSearch(input) {
  const filter = { isActive: true };
  if (input.location) {
    filter.location = { $regex: input.location, $options: 'i' };
  }
  if (input.jobType && input.jobType !== 'All') {
    filter.jobType = input.jobType;
  }

  let jobs = [];
  const rawKeywords = input.keywords || '';

  // 1. Try full-text search first if keywords provided
  if (rawKeywords.trim()) {
    try {
      jobs = await Job.find({ ...filter, $text: { $search: rawKeywords } }, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } })
        .limit(6);
    } catch (e) {
      console.warn('Text search skipped:', e.message);
    }

    // 2. Fallback: regex search on terms if text search produced 0 results
    if (!jobs || jobs.length === 0) {
      const terms = rawKeywords
        .split(/[\s,;|]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2);

      if (terms.length > 0) {
        const regexOr = terms.map((term) => ({
          $or: [
            { title: { $regex: term, $options: 'i' } },
            { skillsRequired: { $regex: term, $options: 'i' } },
            { companyName: { $regex: term, $options: 'i' } },
            { description: { $regex: term, $options: 'i' } },
          ],
        }));

        jobs = await Job.find({ ...filter, $or: regexOr }).sort({ createdAt: -1 }).limit(6);
      }
    }
  }

  // 3. Ultimate Fallback: return latest active jobs so candidate is never left empty-handed
  if (!jobs || jobs.length === 0) {
    jobs = await Job.find(filter).sort({ createdAt: -1 }).limit(6);
  }

  return jobs;
}

// Local Intelligent Resume & Skill Matcher (used as instant fallback if AI API hits 429 rate limits)
async function localResumeMatcher(lastUserText) {
  const textLower = lastUserText.toLowerCase();
  
  // Extract keywords
  const techKeywords = ['react', 'node', 'typescript', 'python', 'ai', 'designer', 'ui', 'ux', 'devops', 'aws', 'docker', 'frontend', 'backend', 'full stack', 'intern'];
  const matchedTerms = techKeywords.filter((k) => textLower.includes(k));
  
  const keywords = matchedTerms.length > 0 ? matchedTerms.join(' ') : 'engineer developer';
  const jobs = await runJobSearch({ keywords });

  const reply = `I've analyzed your resume/request and matched your profile against our live job database! Here are the top ${jobs.length} recommended openings tailored for your skills:`;
  return { reply, jobs };
}

// Helper to format messages into Gemini history format
function formatGeminiHistory(messages) {
  const history = [];
  for (const m of messages) {
    const role = m.role === 'assistant' ? 'model' : 'user';
    const text = typeof m.content === 'string' ? m.content : JSON.stringify(m.content);
    
    // Ensure alternating user/model turns starting with user
    if (history.length === 0 && role !== 'user') continue;
    if (history.length > 0 && history[history.length - 1].role === role) {
      history[history.length - 1].parts[0].text += '\n' + text;
    } else {
      history.push({ role, parts: [{ text }] });
    }
  }
  return history;
}

// @route POST /api/ai/chat
router.post('/chat', async (req, res) => {
  const { messages } = req.body;
  if (!Array.isArray(messages) || !messages.length) {
    return res.status(400).json({ message: 'messages array is required' });
  }

  const lastUserText = messages[messages.length - 1].content || '';
  const aiInfo = getClient();

  if (!aiInfo) {
    const fallback = await localResumeMatcher(lastUserText);
    return res.json({
      reply: fallback.reply,
      jobs: fallback.jobs,
      history: [...messages, { role: 'assistant', content: fallback.reply }],
    });
  }

  try {
    if (aiInfo.provider === 'gemini') {
      const modelsToTry = [aiInfo.modelName, 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
      let lastError = null;

      for (const modelName of [...new Set(modelsToTry)]) {
        try {
          const model = aiInfo.sdk.getGenerativeModel({
            model: modelName,
            systemInstruction: SYSTEM_PROMPT,
            tools: [searchJobsToolGemini],
          });

          // Format previous history except last message
          const history = formatGeminiHistory(messages.slice(0, -1));
          const chat = model.startChat({ history });

          let lastText = typeof lastUserText === 'string' ? lastUserText : JSON.stringify(lastUserText);
          let result = await chat.sendMessage(lastText);
          let jobs = [];

          const functionCalls = result.response.functionCalls();
          if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls.find((c) => c.name === 'search_jobs');
            if (call) {
              jobs = await runJobSearch(call.args || {});
              const toolResult = jobs.map((j) => ({
                id: j._id,
                title: j.title,
                company: j.companyName,
                location: j.location,
                jobType: j.jobType,
                skills: j.skillsRequired,
                salary: j.salary,
                description: j.description,
              }));

              result = await chat.sendMessage([
                {
                  functionResponse: {
                    name: 'search_jobs',
                    response: { jobs: toolResult },
                  },
                },
              ]);
            }
          } else {
            // If Gemini didn't invoke search_jobs automatically, run search with lastUserText
            jobs = await runJobSearch({ keywords: lastText });
          }

          const replyText = result.response.text();
          return res.json({
            reply: replyText || "Here are the top jobs matched for your profile:",
            jobs,
            history: [...messages, { role: 'assistant', content: replyText }],
          });
        } catch (err) {
          console.warn(`Model ${modelName} attempt failed:`, err.message);
          lastError = err;
        }
      }

      // If all Gemini model attempts hit rate limits / 429, fall back to local smart matcher
      console.log('Falling back to local intelligent resume matcher due to API limit');
      const fallback = await localResumeMatcher(lastUserText);
      return res.json({
        reply: fallback.reply,
        jobs: fallback.jobs,
        history: [...messages, { role: 'assistant', content: fallback.reply }],
      });
    }
  } catch (err) {
    console.error('Fatal AI error:', err);
    const fallback = await localResumeMatcher(lastUserText);
    return res.json({
      reply: fallback.reply,
      jobs: fallback.jobs,
      history: [...messages, { role: 'assistant', content: fallback.reply }],
    });
  }
});

// Local Intelligent ATS Analyzer
function localATSAnalyzer(resumeText = '', jobTitle = '', jobDescription = '') {
  const textLower = resumeText.toLowerCase();
  const targetText = `${jobTitle} ${jobDescription}`.toLowerCase();

  const commonKeywords = [
    'react', 'typescript', 'javascript', 'node.js', 'node', 'express', 'python', 'java',
    'sql', 'mongodb', 'postgresql', 'aws', 'docker', 'kubernetes', 'git', 'rest api',
    'graphql', 'tailwind', 'html', 'css', 'redux', 'next.js', 'ci/cd', 'agile',
    'system design', 'microservices', 'unit testing', 'leadership', 'communication'
  ];

  const targetKeywords = commonKeywords.filter(k => targetText.includes(k));
  const foundKeywords = targetKeywords.filter(k => textLower.includes(k));
  const missingKeywords = targetKeywords.filter(k => !textLower.includes(k));

  if (targetKeywords.length === 0) {
    commonKeywords.slice(0, 10).forEach(k => {
      if (textLower.includes(k)) foundKeywords.push(k);
      else missingKeywords.push(k);
    });
  }

  const actionVerbs = ['developed', 'built', 'implemented', 'designed', 'optimized', 'managed', 'created', 'led', 'architected', 'enhanced', 'integrated', 'scaled'];
  const foundVerbs = actionVerbs.filter(v => textLower.includes(v));

  const sections = ['experience', 'education', 'skills', 'projects', 'summary'];
  const foundSections = sections.filter(s => textLower.includes(s));

  const keywordMatch = Math.min(100, Math.round((foundKeywords.length / Math.max(1, targetKeywords.length || 8)) * 100) + 30);
  const skillsCoverage = Math.min(100, Math.round((foundKeywords.length / Math.max(1, (foundKeywords.length + missingKeywords.length))) * 100));
  const formattingStructure = Math.min(100, Math.round((foundSections.length / sections.length) * 100) + 20);
  const impactActionVerbs = Math.min(100, Math.round((foundVerbs.length / 5) * 100) + 30);

  const overallScore = Math.min(98, Math.round(
    (keywordMatch * 0.35) + (skillsCoverage * 0.30) + (formattingStructure * 0.15) + (impactActionVerbs * 0.20)
  ));

  const recommendations = [];
  if (missingKeywords.length > 0) {
    recommendations.push(`Add key missing industry terms: ${missingKeywords.slice(0, 5).join(', ')}.`);
  }
  if (foundVerbs.length < 3) {
    recommendations.push('Incorporate strong action verbs like "built", "implemented", "optimized", and "architected".');
  }
  if (foundSections.length < 4) {
    recommendations.push('Ensure your resume contains clear headings for Experience, Education, Skills, and Projects.');
  }
  if (!/\d+%|\$\d+|\d+x|\d+ users/i.test(resumeText)) {
    recommendations.push('Add quantifiable metrics to your project achievements (e.g. "Reduced load time by 40%").');
  }
  if (recommendations.length === 0) {
    recommendations.push('Your resume is well-structured! Consider tailoring your summary to closely reflect the job title.');
  }

  const cleanTitle = jobTitle.trim() || 'Software Engineer';
  const tailoredSummary = `Results-driven ${cleanTitle} proficient in ${foundKeywords.slice(0, 4).join(', ') || 'modern software engineering'}. Experienced in designing scalable web solutions, optimizing code performance, and driving cross-functional project success.`;

  return {
    overallScore,
    categoryScores: {
      keywordMatch,
      skillsCoverage,
      formattingStructure,
      impactActionVerbs,
    },
    foundKeywords: [...new Set(foundKeywords)],
    missingKeywords: [...new Set(missingKeywords)],
    recommendations,
    tailoredSummary,
  };
}

// @route POST /api/ai/ats-score
router.post('/ats-score', async (req, res) => {
  const { resumeText = '', jobTitle = '', jobDescription = '' } = req.body;
  if (!resumeText.trim()) {
    return res.status(400).json({ message: 'resumeText is required for ATS scoring' });
  }

  const fallbackResult = localATSAnalyzer(resumeText, jobTitle, jobDescription);
  const aiInfo = getClient();

  if (!aiInfo) {
    return res.json(fallbackResult);
  }

  try {
    if (aiInfo.provider === 'gemini') {
      const model = aiInfo.sdk.getGenerativeModel({ model: 'gemini-2.5-flash' });
      const prompt = `Analyze this resume against the target job role. Return ONLY a valid JSON object matching this structure:
{
  "overallScore": number (0-100),
  "categoryScores": {
    "keywordMatch": number (0-100),
    "skillsCoverage": number (0-100),
    "formattingStructure": number (0-100),
    "impactActionVerbs": number (0-100)
  },
  "foundKeywords": [array of string keywords found],
  "missingKeywords": [array of string keywords missing],
  "recommendations": [array of string actionable advice],
  "tailoredSummary": string (a 2-sentence optimized professional summary)
}

Target Job Title: ${jobTitle || 'Software Engineer'}
Target Job Description: ${jobDescription || 'Standard software engineering role'}
Resume Content:
${resumeText}`;

      const result = await model.generateContent(prompt);
      const rawText = result.response.text();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return res.json(parsed);
      }
    }
  } catch (err) {
    console.warn('Gemini ATS scoring fallback to local analyzer:', err.message);
  }

  return res.json(fallbackResult);
});

module.exports = router;

