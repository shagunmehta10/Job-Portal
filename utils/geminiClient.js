// utils/geminiClient.js
// Thin wrapper around Google's Generative AI SDK (Gemini). Centralized here
// so the API key check and model name only need to live in one place.
//
// Gemini's free tier (via Google AI Studio, not Vertex AI) requires no
// credit card and doesn't expire — get a key at https://aistudio.google.com
// and put it in GEMINI_API_KEY in your .env.
//
// Model naming changes fairly often on Google's side. GEMINI_MODEL is
// configurable via .env (defaults below) — if you get a "model not found"
// error, open Google AI Studio, check which Flash model is currently listed
// as free, and update GEMINI_MODEL to match.

const { GoogleGenerativeAI } = require('@google/generative-ai');

let client = null;

function getClient() {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!client) client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return client;
}

const DEFAULT_MODEL = 'gemini-2.5-flash';

function getModelName() {
  return process.env.GEMINI_MODEL || DEFAULT_MODEL;
}

module.exports = { getClient, getModelName };
