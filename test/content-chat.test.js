/* Pruebas del contenido del chat (assets/js/content.js). Sin dependencias: node test/content-chat.test.js */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const win = {};
new Function("window", fs.readFileSync("assets/js/content.js", "utf8"))(win); // carga limpia con window falso
const chat = win.CONTENT.ui.chat;
for (const k of ["placeholder", "send", "loading", "sourcesLabel", "cost", "error", "notConfigured", "note"]) {
  assert.ok(chat[k] && chat[k].es && chat[k].en, `ui.chat.${k} falta es/en`);
}
assert.ok(Array.isArray(chat.suggestions) && chat.suggestions.length > 0);
for (const id of ["about", "experience", "projects", "stack", "education", "contact"]) {
  assert.ok(chat.sourceNames[id] && chat.sourceNames[id].es && chat.sourceNames[id].en, `sourceNames.${id}`);
}
assert.ok(!("costUnknown" in chat)); // sin costUnknown
assert.ok(!/claude|anthropic/i.test(chat.note.es + chat.note.en)); // la nota no nombra Claude/Anthropic
assert.ok(!/costUsd/.test(fs.readFileSync("assets/js/main.js", "utf8"))); // el cliente no depende de costUsd
const sec = win.CONTENT.ui.sections.chat; // head("chat")
assert.ok(sec.kicker.es && sec.kicker.en && sec.title.es && sec.title.en);
console.log("TOTAL pass=6 fail=0");
