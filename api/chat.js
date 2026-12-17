/* Endpoint del chat del portafolio (función serverless de Vercel).
   POST { question, lang } -> { answer, sources }
   Usa la suscripción de NaN builders (gateway OpenAI-compatible).
   El perfil sale de assets/js/content.js: única fuente de verdad del sitio. */

const { loadContent, localize } = require("../lib/profile");

const API_URL = "https://api.nan.builders/v1/chat/completions";
const MODEL = process.env.CHAT_MODEL || "glm5.3";
const MAX_QUESTION_CHARS = 500;
const MAX_BODY_BYTES = 4096;
const MAX_OUTPUT_TOKENS = 400;
const SECTIONS = ["about", "experience", "projects", "stack", "education", "contact"];

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(body));
}

function applyCors(req, res) {
  const allowed = process.env.ALLOWED_ORIGIN;
  const origin = req.headers && req.headers.origin;
  if (allowed && origin && origin === allowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
}

function readBody(req) {
  if (req.body != null) {
    return Promise.resolve(typeof req.body === "string" ? req.body : JSON.stringify(req.body));
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("body_too_large"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/* Solo lo que un visitante puede preguntar: nada de textos de la interfaz. */
function profileSnapshot(lang) {
  const c = loadContent();
  return localize({
    profile: c.profile,
    hero: { status: c.hero.status, tagline: c.hero.tagline, years: c.hero.years, stats: c.hero.stats, mainStack: c.hero.mainStack },
    about: c.about,
    experience: c.experience,
    education: c.education,
    projects: c.projects.map((p) => ({
      slug: p.slug, title: p.title, subtitle: p.subtitle, description: p.description,
      info: p.info, intro: p.intro, features: p.features, tech: p.tech, repo: p.repo, demo: p.demo,
    })),
    stack: c.stack,
  }, lang);
}

function systemPrompt(lang) {
  const language = lang === "en" ? "English" : "Spanish (Rioplatense)";
  return [
    "You are the assistant embedded in Alejandro Carballo's portfolio website.",
    "Answer only with facts from the PROFILE below. If the profile does not answer the question, say so briefly and point to the contact email from the profile.",
    `Reply in ${language}.`,
    "Keep the answer under 80 words, plain text, no markdown.",
    'Respond with ONLY a JSON object: {"answer": string, "sources": string[]}.',
    `"sources" lists up to three section ids the answer used, chosen from: ${SECTIONS.join(", ")}.`,
    "",
    "PROFILE:",
    JSON.stringify(profileSnapshot(lang)),
  ].join("\n");
}

function parseModelText(text) {
  const trimmed = String(text || "").trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed.answer === "string" && parsed.answer.trim()) {
      const sources = Array.isArray(parsed.sources)
        ? parsed.sources.filter((s) => SECTIONS.includes(s)).slice(0, 3)
        : [];
      return { answer: parsed.answer.trim(), sources };
    }
  } catch (e) { /* sin JSON válido: se usa el texto tal cual */ }
  return { answer: trimmed, sources: [] };
}

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") return json(res, 405, { error: "method_not_allowed" });

  let payload;
  try {
    const raw = await readBody(req);
    if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return json(res, 413, { error: "body_too_large" });
    payload = JSON.parse(raw || "{}");
  } catch (err) {
    if (err && err.message === "body_too_large") return json(res, 413, { error: "body_too_large" });
    return json(res, 400, { error: "invalid_json" });
  }

  const question = typeof payload.question === "string" ? payload.question.trim() : "";
  if (question.length < 1 || question.length > MAX_QUESTION_CHARS) {
    return json(res, 400, { error: "invalid_question" });
  }
  const lang = payload.lang === "en" ? "en" : "es";

  const apiKey = process.env.NAN_API_KEY;
  if (!apiKey) {
    console.error("chat: missing NAN_API_KEY");
    return json(res, 503, { error: "not_configured" });
  }

  let upstream;
  try {
    upstream = await fetch(API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_OUTPUT_TOKENS,
        messages: [
          { role: "system", content: systemPrompt(lang) },
          { role: "user", content: question },
        ],
      }),
    });
  } catch (err) {
    console.error("chat: upstream request failed", err && err.message);
    return json(res, 502, { error: "upstream_unavailable" });
  }

  if (!upstream.ok) {
    console.error("chat: upstream error", upstream.status);
    return json(res, 502, { error: "upstream_error" });
  }

  const data = await upstream.json().catch(() => null);
  const choice = data && Array.isArray(data.choices) ? data.choices[0] : null;
  const text = choice && choice.message && typeof choice.message.content === "string" ? choice.message.content : "";
  if (!text.trim()) return json(res, 502, { error: "empty_answer" });

  const { answer, sources } = parseModelText(text);
  return json(res, 200, { answer, sources });
};
