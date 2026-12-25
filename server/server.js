import { validateOutput, Presets } from './validator.js';
import { promptAllowed } from '../frontend/src/anticheat.js';

import questionsData from '../data/questions.json';
import hintsData from '../data/hints.json';
import systemInstructions from '../data/system_instructions.txt';
import scoringInstructions from '../data/scoring.txt';

const MAX_PROMPT_LENGTH = 500;
const MAX_OUTPUT_TOKENS = 100; // the longest target needs about 15

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(data, status = 200) {
  return Response.json(data, { status, headers: CORS_HEADERS });
}

async function generate(env, prompt) {
  const result = await env.AI.run(env.CLOUDFLARE_MODEL, {
    messages: [
      { role: "system", content: systemInstructions.replace("System instructions (to model):\n\n", "") },
      { role: "user", content: prompt },
    ],
    max_tokens: MAX_OUTPUT_TOKENS,
  });

  // Prefer `choices`, which holds the exact text. `response` can come back parsed
  // (3.14159 as a number, or "hello" without its quotes).
  const output = result?.choices?.[0]?.message?.content ?? result?.response;
  if (output === undefined || output === null) {
    throw new Error(`No text returned by ${env.CLOUDFLARE_MODEL}`);
  }
  return typeof output === "object" ? JSON.stringify(output) : String(output);
}

async function handleGenerate(request, env) {
  const body = await request.json().catch(() => null);
  const { prompt, questionId } = body || {};
  if (typeof prompt !== "string" || !prompt.trim() || !questionId) {
    return json({ error: "prompt and questionId are required" }, 400);
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return json({ error: "Prompt too long", reason: `Keep it under ${MAX_PROMPT_LENGTH} characters.` }, 400);
  }

  const question = questionsData.targets.find(q => q.id === parseInt(questionId));
  if (!question) {
    return json({ error: "Question not found" }, 404);
  }

  const anticheatResult = promptAllowed(prompt, question.target, question.difficulty);
  if (!anticheatResult.ok) {
    return json({ error: "Prompt not allowed", reason: anticheatResult.reason }, 400);
  }

  const player = request.headers.get("CF-Connecting-IP") || "unknown";
  const { success } = await env.PROMPT_LIMITER.limit({ key: player });
  if (!success) {
    return json({ error: "Too many prompts", reason: "Please wait a minute, then try again." }, 429);
  }

  let output;
  try {
    output = await generate(env, prompt);
  } catch (error) {
    console.error("AI request failed:", error);
    return json({
      error: "The AI is not available right now",
      reason: "This is a problem with the game, not your prompt. Please try again later.",
    }, 502);
  }

  const validation = validateOutput(output, question.target, Presets.Intermediate);
  return json({ output, validation, target: question.target });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS });
    }

    if (url.pathname === "/api/current-question" && request.method === "GET") {
      const questionId = parseInt(url.searchParams.get("id") || "1");
      const question = questionsData.targets.find(q => q.id === questionId);
      const hints = hintsData.hints.find(h => h.id === questionId);

      if (!question || !hints) {
        return json({ error: "Question not found" }, 404);
      }
      return json({
        id: question.id,
        difficulty: question.difficulty,
        exemplars: question.exemplars,
        target: question.target,
        hints: { H1: hints.H1, H2: hints.H2, H3: hints.H3 }
      });
    }

    if (url.pathname === "/api/questions" && request.method === "GET") {
      const questions = questionsData.targets.map(q => ({ id: q.id, difficulty: q.difficulty }));
      return json({ questions });
    }

    if (url.pathname === "/api/generate" && request.method === "POST") {
      return handleGenerate(request, env);
    }

    if (url.pathname === "/api/scoring" && request.method === "GET") {
      return json({ instructions: scoringInstructions });
    }

    return new Response("Not found", { status: 404, headers: CORS_HEADERS });
  }
};
