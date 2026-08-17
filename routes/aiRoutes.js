// routes/aiRoutes.js
// A conversational assistant that asks whatever it needs to (skills, role,
// location, job type, salary expectations, experience level) and then
// searches the REAL job board (not hallucinated listings) once it has
// enough to go on, using Gemini's function-calling feature.
//
// Runs on Google Gemini's free tier (no billing account needed) — see
// utils/geminiClient.js for how to get a key.
//
// Stateless by design: the frontend sends the full message history each
// time, the server never stores the conversation. History is kept in
// Gemini's own `{ role, parts }` content shape once the server has replied
// at least once; the very first user message may just be { role, content }.

const express = require('express');
const Job = require('../models/job');
const { getClient, getModelName } = require('../utils/geminiClient');

const router = express.Router();

const SYSTEM_PROMPT = `You are the WorkBoard career assistant, helping a job seeker on an
Indian job portal find real openings. Be warm, brief, and practical — this may be someone's
first time using a job site.

Ask short, one-at-a-time follow-up questions to learn what you need:
- what kind of role or work they're looking for (title or general field, or key skills)
- preferred location (or if they're open to Remote)
- job type: Full-time, Part-time, Contract, Internship, Temporary, or Remote
- rough salary expectation, if they have one (optional — don't block on this)

You don't need every detail — once you know at least the kind of role/skills they want,
call the search_jobs function to check the live board. If the first search comes back empty
or you want to refine it, you can ask one more question and search again. Keep replies short
(2-4 sentences). After presenting results, briefly explain in plain language why each one
might fit. If search_jobs returns no results, say so plainly and suggest broadening the
search (e.g. dropping the location filter) rather than inventing jobs that aren't there.`;

const searchJobsDeclaration = {
  name: 'search_jobs',
  description:
    'Search the live WorkBoard job listings. Call this once you know enough about what the candidate wants.',
  parameters: {
    type: 'object',
    properties: {
      keywords: {
        type: 'string',
        description: 'Role title or key skills/terms to search for, e.g. "React developer" or "warehouse supervisor"',
      },
      location: { type: 'string', description: 'City/region, or omit for anywhere' },
      jobType: {
        type: 'string',
        enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary', 'Remote'],
      },
      salaryMin: { type: 'number', description: 'Minimum acceptable salary, if mentioned' },
    },
    required: ['keywords'],
  },
};

async function runJobSearch(input) {
  const filter = { isActive: true };
  if (input.keywords) filter.$text = { $search: input.keywords };
  if (input.location) filter.location = { $regex: input.location, $options: 'i' };
  if (input.jobType) filter.jobType = input.jobType;
  if (input.salaryMin) filter['salary.max'] = { $gte: Number(input.salaryMin) };

  const projection = input.keywords ? { score: { $meta: 'textScore' } } : {};
  const sort = input.keywords ? { score: { $meta: 'textScore' } } : { createdAt: -1 };

  const jobs = await Job.find(filter, projection).sort(sort).limit(5);
  return jobs;
}

function jobsToFunctionResponsePayload(jobs) {
  if (!jobs.length) return { result: 'No matching jobs found on the board right now.' };
  return {
    result: jobs.map((j) => ({
      id: j._id,
      title: j.title,
      company: j.companyName,
      location: j.location,
      jobType: j.jobType,
      skills: j.skillsRequired,
      salary: j.salary,
    })),
  };
}

// Gemini expects `role: 'user' | 'model' | 'function'`. Our frontend speaks
// Anthropic-ish `{ role: 'user' | 'assistant', content: '...' }` for the very
// first message of a conversation; every later turn is whatever we ourselves
// returned as `history` (already Gemini-shaped). This normalizes both.
function toGeminiRole(role) {
  if (role === 'model' || role === 'function') return role;
  return role === 'assistant' ? 'model' : 'user';
}

function toGeminiContents(messages) {
  return messages.map((m) => {
    if (Array.isArray(m.parts)) return { role: toGeminiRole(m.role), parts: m.parts };
    const text = typeof m.content === 'string' ? m.content : String(m.content ?? '');
    return { role: toGeminiRole(m.role), parts: [{ text }] };
  });
}

// Gemini SDK errors don't have a single standard shape — pull out whatever
// status/message is available and translate the common cases into
// something a candidate (not a developer) can understand.
function friendlyAiError(err) {
  console.error('AI assistant error:', err?.message);

  const msg = String(err?.message || '');
  if (/API key not valid|API_KEY_INVALID/i.test(msg)) {
    return 'The AI assistant is misconfigured (invalid API key). Please let the site admin know.';
  }
  if (/429|quota|rate limit/i.test(msg)) {
    return 'The AI assistant is getting a lot of requests right now — please try again in a moment.';
  }
  if (/503|overloaded|UNAVAILABLE/i.test(msg)) {
    return 'The AI assistant is briefly overloaded — please try again in a moment.';
  }
  if (/not found for API version|NOT_FOUND/i.test(msg)) {
    return 'The AI assistant is misconfigured (model name). Please let the site admin know.';
  }
  return 'The AI assistant hit an unexpected error. Please try again in a moment.';
}

function getModel(client) {
  return client.getGenerativeModel({
    model: getModelName(),
    systemInstruction: SYSTEM_PROMPT,
    tools: [{ functionDeclarations: [searchJobsDeclaration] }],
  });
}

// @route   POST /api/ai/chat
// body: { messages: [{ role: 'user' | 'assistant', content: string }, ...] }
router.post('/chat', async (req, res) => {
  const client = getClient();
  if (!client) {
    return res.status(503).json({
      message: 'The AI assistant is not configured yet — set GEMINI_API_KEY in .env to enable it.',
    });
  }

  const { messages } = req.body;
  if (!Array.isArray(messages) || !messages.length) {
    return res.status(400).json({ message: 'messages array is required' });
  }

  try {
    const model = getModel(client);
    const contents = toGeminiContents(messages);

    let result = await model.generateContent({ contents });
    let response = result.response;
    let jobs = [];

    contents.push({ role: 'model', parts: response.candidates[0].content.parts });

    const functionCalls = response.functionCalls();
    if (functionCalls && functionCalls.length) {
      const call = functionCalls.find((c) => c.name === 'search_jobs');
      if (call) {
        jobs = await runJobSearch(call.args || {});
        contents.push({
          role: 'function',
          parts: [{ functionResponse: { name: 'search_jobs', response: jobsToFunctionResponsePayload(jobs) } }],
        });

        result = await model.generateContent({ contents });
        response = result.response;
        contents.push({ role: 'model', parts: response.candidates[0].content.parts });
      }
    }

    res.json({
      reply: response.text() || "Here's what I found:",
      jobs,
      history: contents,
    });
  } catch (err) {
    res.status(500).json({ message: friendlyAiError(err) });
  }
});

// @route   POST /api/ai/chat/stream
// Same conversation contract as /chat, but streams the reply as it's
// generated instead of waiting for the full response.
//
// Response is newline-delimited JSON (NDJSON), one event object per line:
//   {"type":"text","delta":"..."}     — append this to the visible reply
//   {"type":"status","message":"..."}  — a transient status line (e.g. "Searching…")
//   {"type":"done","jobs":[...],"history":[...]}  — final payload, stream ends
//   {"type":"error","message":"..."}    — something went wrong mid-stream
router.post('/chat/stream', async (req, res) => {
  const client = getClient();
  if (!client) {
    return res.status(503).json({
      message: 'The AI assistant is not configured yet — set GEMINI_API_KEY in .env to enable it.',
    });
  }

  const { messages } = req.body;
  if (!Array.isArray(messages) || !messages.length) {
    return res.status(400).json({ message: 'messages array is required' });
  }

  res.writeHead(200, {
    'Content-Type': 'application/x-ndjson; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Transfer-Encoding': 'chunked',
  });
  const emit = (obj) => res.write(JSON.stringify(obj) + '\n');

  try {
    const model = getModel(client);
    const contents = toGeminiContents(messages);
    let jobs = [];

    // --- First turn: stream text live; Gemini may ask a question or go
    // straight to a function call if it already has enough info. ---
    let streamResult = await model.generateContentStream({ contents });
    for await (const chunk of streamResult.stream) {
      const delta = chunk.text();
      if (delta) emit({ type: 'text', delta });
    }
    let aggregated = await streamResult.response;
    contents.push({ role: 'model', parts: aggregated.candidates[0].content.parts });

    const functionCalls = aggregated.functionCalls();
    if (functionCalls && functionCalls.length) {
      const call = functionCalls.find((c) => c.name === 'search_jobs');
      if (call) {
        emit({ type: 'status', message: 'Searching real listings…' });
        jobs = await runJobSearch(call.args || {});
        contents.push({
          role: 'function',
          parts: [{ functionResponse: { name: 'search_jobs', response: jobsToFunctionResponsePayload(jobs) } }],
        });

        // --- Second turn: stream the final, results-aware reply live too. ---
        streamResult = await model.generateContentStream({ contents });
        for await (const chunk of streamResult.stream) {
          const delta = chunk.text();
          if (delta) emit({ type: 'text', delta });
        }
        aggregated = await streamResult.response;
        contents.push({ role: 'model', parts: aggregated.candidates[0].content.parts });
      }
    }

    emit({ type: 'done', jobs, history: contents });
    res.end();
  } catch (err) {
    emit({ type: 'error', message: friendlyAiError(err) });
    res.end();
  }
});

module.exports = router;

// @route   POST /api/ai/ats-score
// Analyze a resume against a target job using Gemini.
router.post('/ats-score', async (req, res) => {
  const client = getClient();

  if (!client) {
    return res.status(503).json({
      message: 'The AI assistant is not configured yet � set GEMINI_API_KEY in .env.',
    });
  }

  const { resumeText, jobTitle, jobDescription } = req.body;

  if (!resumeText || !String(resumeText).trim()) {
    return res.status(400).json({
      message: 'resumeText is required',
    });
  }

  const title = String(jobTitle || 'General Job Application').trim();
  const description = String(jobDescription || '').trim();

  const prompt = `
Analyze this resume for ATS compatibility.

TARGET JOB:
Title: ${title}

Job Description:
${description || 'No specific job description provided. Evaluate the resume for general ATS readiness.'}

RESUME:
${String(resumeText).slice(0, 30000)}

Return ONLY valid JSON matching this exact structure:

{
  "overallScore": 0,
  "categoryScores": {
    "keywordMatch": 0,
    "skillsCoverage": 0,
    "formattingStructure": 0,
    "impactActionVerbs": 0
  },
  "foundKeywords": [],
  "missingKeywords": [],
  "recommendations": [],
  "tailoredSummary": ""
}

Rules:
- All scores must be integers from 0 to 100.
- overallScore should represent the overall ATS readiness.
- keywordMatch measures relevant keywords found in the resume.
- skillsCoverage measures how well the resume covers required skills.
- formattingStructure measures ATS-friendly structure and readability.
- impactActionVerbs measures use of strong, specific action verbs and measurable achievements.
- foundKeywords should contain relevant job keywords actually present in the resume.
- missingKeywords should contain important job keywords absent from the resume.
- recommendations should contain 3 to 6 practical improvements.
- tailoredSummary should be a concise professional summary tailored to the target role.
- Do not invent experience, education, skills, companies, or achievements.
`;

  try {
    const model = client.getGenerativeModel({
      model: getModelName(),
    });

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    let parsed;

    try {
      const cleaned = text
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      parsed = JSON.parse(cleaned);
    } catch (parseError) {
      console.error('ATS JSON parse error:', parseError);
      console.error('Gemini ATS response:', text);

      return res.status(502).json({
        message: 'The AI returned an invalid ATS analysis. Please try again.',
      });
    }

    const clampScore = (value) => {
      const n = Number(value);
      if (!Number.isFinite(n)) return 0;
      return Math.max(0, Math.min(100, Math.round(n)));
    };

    const atsResult = {
      overallScore: clampScore(parsed.overallScore),
      categoryScores: {
        keywordMatch: clampScore(parsed.categoryScores?.keywordMatch),
        skillsCoverage: clampScore(parsed.categoryScores?.skillsCoverage),
        formattingStructure: clampScore(parsed.categoryScores?.formattingStructure),
        impactActionVerbs: clampScore(parsed.categoryScores?.impactActionVerbs),
      },
      foundKeywords: Array.isArray(parsed.foundKeywords)
        ? parsed.foundKeywords.map(String).slice(0, 30)
        : [],
      missingKeywords: Array.isArray(parsed.missingKeywords)
        ? parsed.missingKeywords.map(String).slice(0, 30)
        : [],
      recommendations: Array.isArray(parsed.recommendations)
        ? parsed.recommendations.map(String).slice(0, 10)
        : [],
      tailoredSummary: String(parsed.tailoredSummary || '').trim(),
    };

    return res.json(atsResult);
  } catch (err) {
    console.error('ATS analysis error:', err);

    return res.status(500).json({
      message: friendlyAiError(err),
    });
  }
});

