/* Lectura del perfil desde assets/js/content.js (única fuente de verdad del sitio).
   Lo usan la función del chat (api/chat.js) y el servidor MCP (mcp/server.js). */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const CONTENT_FILE = path.join(__dirname, "..", "assets", "js", "content.js");

let contentCache = null;
function loadContent() {
  if (contentCache) return contentCache;
  const win = {};
  new Function("window", fs.readFileSync(CONTENT_FILE, "utf8"))(win);
  contentCache = win.CONTENT;
  return contentCache;
}

/* Resuelve los textos { es, en } al idioma pedido. */
function localize(value, lang) {
  if (Array.isArray(value)) return value.map((item) => localize(item, lang));
  if (value && typeof value === "object") {
    if ("es" in value || "en" in value) return value[lang] || value.es || value.en || "";
    const out = {};
    for (const key of Object.keys(value)) out[key] = localize(value[key], lang);
    return out;
  }
  return value;
}

module.exports = { loadContent, localize };
