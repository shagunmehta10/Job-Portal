// utils/aiClient.js
// Supports Google Gemini (preferred when GEMINI_API_KEY is present) and Anthropic Claude.

const { GoogleGenerativeAI } = require('@google/generative-ai');
const Anthropic = require('@anthropic-ai/sdk');

let anthropicClient = null;

function getClient() {
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: 'gemini',
      apiKey: process.env.GEMINI_API_KEY,
      modelName: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      sdk: new GoogleGenerativeAI(process.env.GEMINI_API_KEY),
    };
  }

  if (process.env.ANTHROPIC_API_KEY) {
    if (!anthropicClient) {
      anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    }
    return {
      provider: 'anthropic',
      client: anthropicClient,
      modelName: 'claude-sonnet-5',
    };
  }

  return null;
}

module.exports = { getClient };
