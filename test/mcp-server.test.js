/* Pruebas del servidor MCP (mcp/server.js) por stdio. Sin dependencias: node test/mcp-server.test.js */
"use strict";

const assert = require("node:assert");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const SERVER = path.join(__dirname, "..", "mcp", "server.js");

function talk(messages) {
  const input = messages.map((m) => JSON.stringify(m)).join("\n") + "\n";
  const res = spawnSync(process.execPath, [SERVER], { input, encoding: "utf8", timeout: 10000 });
  assert.equal(res.status, 0, res.stderr);
  return res.stdout.trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

const call = (id, name, args) => ({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args || {} } });

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log("ok:", name);
}

check("initialize devuelve serverInfo y capability tools", () => {
  const [res] = talk([{ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } }]);
  assert.equal(res.jsonrpc, "2.0");
  assert.equal(res.id, 1);
  assert.equal(res.result.protocolVersion, "2025-06-18");
  assert.deepEqual(res.result.capabilities, { tools: {} });
  assert.equal(res.result.serverInfo.name, "portfolio-profile");
});

check("las notificaciones no generan respuesta", () => {
  const out = talk([
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "ping" },
  ]);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].result, {});
});

check("tools/list expone las seis tools con inputSchema", () => {
  const [res] = talk([{ jsonrpc: "2.0", id: 1, method: "tools/list" }]);
  const names = res.result.tools.map((t) => t.name).sort();
  assert.deepEqual(names, ["get_experience", "get_profile", "get_project", "get_stack", "list_projects", "search_profile"]);
  for (const tool of res.result.tools) {
    assert.equal(typeof tool.description, "string");
    assert.equal(tool.inputSchema.type, "object");
  }
});

check("get_profile respeta lang y trae el contacto real de content.js", () => {
  const out = talk([
    call(1, "get_profile", { lang: "es" }),
    call(2, "get_profile", { lang: "en" }),
  ]);
  const es = JSON.parse(out[0].result.content[0].text);
  const en = JSON.parse(out[1].result.content[0].text);
  assert.equal(es.name, "Alejandro Carballo");
  assert.equal(es.email, "o.alejandro.carballo@gmail.com");
  assert.match(es.tagline, /Diseño y construyo servicios backend/);
  assert.match(en.tagline, /I design and build backend services/);
  assert.equal(out[0].result.isError, false);
});

check("list_projects y get_project devuelven datos del proyecto; slug desconocido es isError", () => {
  const out = talk([
    call(1, "list_projects", { lang: "es" }),
    call(2, "get_project", { slug: "barbershop", lang: "es" }),
    call(3, "get_project", { slug: "no-existe" }),
  ]);
  const list = JSON.parse(out[0].result.content[0].text);
  assert.ok(list.length >= 4);
  assert.ok(list.every((p) => p.slug && p.title && p.tech));
  const project = JSON.parse(out[1].result.content[0].text);
  assert.equal(project.slug, "barbershop");
  assert.equal(project.demo, "https://frontend-barbershop-bucd.onrender.com");
  assert.ok(Array.isArray(project.features) && project.features.length > 0);
  assert.equal(out[2].result.isError, true);
  assert.match(out[2].result.content[0].text, /barbershop/);
});

check("get_experience y get_stack devuelven lo que muestra el sitio", () => {
  const out = talk([
    call(1, "get_experience", { lang: "es" }),
    call(2, "get_stack", { lang: "es" }),
  ]);
  const exp = JSON.parse(out[0].result.content[0].text);
  assert.ok(exp.experience.length >= 8);
  assert.equal(exp.experience[0].company, "Leapsight");
  assert.equal(exp.education[0].place, "Instituto Universitario Aeronáutico");
  const stack = JSON.parse(out[1].result.content[0].text);
  const groups = stack.map((g) => g.group);
  assert.ok(groups.includes("APIs") && groups.includes("Mensajería"));
});

check("search_profile encuentra coincidencias y limita el resultado", () => {
  const out = talk([
    call(1, "search_profile", { query: "go", limit: 3, lang: "es" }),
    call(2, "search_profile", { query: "   " }),
  ]);
  const found = JSON.parse(out[0].result.content[0].text);
  assert.ok(found.matches.length > 0 && found.matches.length <= 3);
  for (const m of found.matches) {
    assert.match(m.text.toLowerCase(), /go/);
    assert.ok(["about", "experience", "projects", "stack", "education"].includes(m.section));
  }
  assert.equal(out[1].result.isError, true);
});

check("método desconocido y JSON inválido devuelven error JSON-RPC", () => {
  const [unknown] = talk([{ jsonrpc: "2.0", id: 7, method: "resources/list" }]);
  assert.equal(unknown.error.code, -32601);
  const res = spawnSync(process.execPath, [SERVER], { input: "{no json\n", encoding: "utf8", timeout: 10000 });
  const [bad] = res.stdout.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(bad.error.code, -32700);
});

console.log(`TOTAL pass=${passed} fail=0`);
