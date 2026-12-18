#!/usr/bin/env node
/* Servidor local de desarrollo: sirve el sitio estático y monta api/chat.js en /api/chat.
   Uso: NAN_API_KEY=sk-... node scripts/dev-server.js  →  http://127.0.0.1:4173 */
"use strict";

const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const root = path.join(__dirname, "..");
const chatHandler = require("../api/chat.js");
const port = Number(process.env.PORT) || 4173;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".pdf": "application/pdf",
};

const server = http.createServer((req, res) => {
  if (req.url.split("?")[0] === "/api/chat") {
    chatHandler(req, res);
    return;
  }
  const urlPath = decodeURIComponent(req.url.split("?")[0]);
  const file = path.join(root, urlPath === "/" ? "index.html" : urlPath);
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403);
    res.end("forbidden");
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(data);
  });
});

server.listen(port, "127.0.0.1", () => {
  const key = process.env.NAN_API_KEY ? "con NAN_API_KEY" : "SIN NAN_API_KEY (el chat responderá 'no configurado')";
  console.log(`Sitio local en http://127.0.0.1:${port} — ${key}`);
});
