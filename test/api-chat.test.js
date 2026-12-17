/* Pruebas del endpoint del chat (api/chat.js). Sin dependencias: node test/api-chat.test.js */
"use strict";

const assert = require("node:assert");
const path = require("node:path");

process.chdir(path.join(__dirname, "..")); // el handler lee assets/js/content.js desde process.cwd()

const CHAT_MODULE = path.join(__dirname, "..", "api", "chat.js");
let handler = require(CHAT_MODULE);

let passed = 0;
function check(name, fn) {
  return fn().then(() => { passed += 1; }, (err) => { console.error("FAIL:", name); throw err; });
}

function invoke(args) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 0,
      headers: {},
      body: "",
      setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
      end(chunk) { this.body = chunk || ""; resolve(this); },
    };
    handler({ method: args.method || "POST", headers: args.headers || {}, body: args.body }, res);
  });
}
const json = (body) => JSON.stringify(body);
const parse = (res) => JSON.parse(res.body);

function reload(env) {
  for (const key of ["CHAT_MODEL", "NAN_API_KEY"]) delete process.env[key];
  Object.assign(process.env, env);
  delete require.cache[require.resolve(CHAT_MODULE)];
  handler = require(CHAT_MODULE);
}

/* Respuesta OpenAI-compatible (gateway de NaN builders). */
const okFetch = (content) => async (url, opts) => {
  okFetch.lastCall = { url, opts, body: JSON.parse(opts.body) };
  return { ok: true, status: 200, async json() { return { choices: [{ message: { role: "assistant", content } }] }; } };
};

(async () => {
  reload({ NAN_API_KEY: "nan-test-key", ALLOWED_ORIGIN: "https://go-carballo.github.io" });
  // Ninguna prueba sale a la red: todo fetch queda simulado.
  global.fetch = okFetch("ok");

  await check("GET devuelve 405", async () => {
    const res = await invoke({ method: "GET" });
    assert.equal(res.statusCode, 405);
    assert.equal(parse(res).error, "method_not_allowed");
  });

  await check("OPTIONS responde 204 con CORS para el origen permitido", async () => {
    const res = await invoke({ method: "OPTIONS", headers: { origin: "https://go-carballo.github.io" } });
    assert.equal(res.statusCode, 204);
    assert.equal(res.headers["access-control-allow-origin"], "https://go-carballo.github.io");
    assert.equal(res.headers["vary"], "Origin");
  });

  await check("CORS no se otorga a otro origen", async () => {
    const res = await invoke({ body: json({ question: "x" }), headers: { origin: "https://go-carballo.github.io.evil.example" } });
    assert.equal(res.headers["access-control-allow-origin"], undefined);
  });

  await check("JSON inválido devuelve 400", async () => {
    const res = await invoke({ body: "{no json" });
    assert.equal(res.statusCode, 400);
    assert.equal(parse(res).error, "invalid_json");
  });

  await check("pregunta vacía, no-string o de más de 500 caracteres devuelve 400; 500 caracteres pasa", async () => {
    for (const question of ["   ", 42, "a".repeat(501)]) {
      const res = await invoke({ body: json({ question }) });
      assert.equal(res.statusCode, 400, JSON.stringify(question));
      assert.equal(parse(res).error, "invalid_question");
    }
    const res = await invoke({ body: json({ question: "a".repeat(500) }) });
    assert.equal(res.statusCode, 200);
  });

  await check("cuerpo de más de 4096 bytes devuelve 413", async () => {
    const res = await invoke({ body: json({ question: "x", pad: "y".repeat(5000) }) });
    assert.equal(res.statusCode, 413);
    assert.equal(parse(res).error, "body_too_large");
  });

  await check("sin NAN_API_KEY devuelve 503 not_configured", async () => {
    reload({});
    const res = await invoke({ body: json({ question: "¿Stack?" }) });
    assert.equal(res.statusCode, 503);
    assert.equal(parse(res).error, "not_configured");
    reload({ NAN_API_KEY: "nan-test-key" });
  });

  await check("respuesta feliz: llama al gateway OpenAI-compatible con el perfil de content.js y devuelve answer/sources", async () => {
    global.fetch = okFetch('```json\n{"answer":"Usa Java y Go.","sources":["stack","inventada","experience","about","projects"]}\n```');
    const res = await invoke({ body: json({ question: "¿Con qué tecnologías trabaja?", lang: "es" }) });
    assert.equal(res.statusCode, 200);
    const out = parse(res);
    assert.equal(out.answer, "Usa Java y Go.");
    assert.deepEqual(out.sources, ["stack", "experience", "about"]);
    assert.equal(out.costUsd, undefined); // con suscripción no hay costo por token

    const call = okFetch.lastCall;
    assert.equal(call.url, "https://api.nan.builders/v1/chat/completions");
    assert.equal(call.opts.headers.authorization, "Bearer nan-test-key");
    assert.equal(call.body.model, "glm5.3");
    assert.equal(call.body.max_tokens, 400);
    assert.equal(call.body.messages.length, 2);
    assert.equal(call.body.messages[0].role, "system");
    assert.match(call.body.messages[0].content, /PROFILE:/);
    assert.match(call.body.messages[0].content, /Spring Boot/); // perfil real, no duplicado
    assert.match(call.body.messages[0].content, /Spanish/);
    assert.doesNotMatch(call.body.messages[0].content, /Preguntale a mi perfil/); // sin textos de la interfaz
    assert.deepEqual(call.body.messages[1], { role: "user", content: "¿Con qué tecnologías trabaja?" });
    assert.equal(res.headers["cache-control"], "no-store");
  });

  await check("lang=en pide inglés, un texto sin JSON se devuelve tal cual y CHAT_MODEL se respeta", async () => {
    reload({ NAN_API_KEY: "nan-test-key", CHAT_MODEL: "deepseek-v4-flash" });
    global.fetch = okFetch("He works with Java.");
    const res = await invoke({ body: json({ question: "Stack?", lang: "en" }) });
    const out = parse(res);
    assert.equal(okFetch.lastCall.body.model, "deepseek-v4-flash");
    assert.match(okFetch.lastCall.body.messages[0].content, /English/);
    assert.equal(out.answer, "He works with Java.");
    assert.deepEqual(out.sources, []);
    reload({ NAN_API_KEY: "nan-test-key" });
  });

  await check("fallas del gateway devuelven 502 sin filtrar detalles", async () => {
    global.fetch = async () => ({ ok: false, status: 529, async json() { return {}; } });
    let res = await invoke({ body: json({ question: "Hola" }) });
    assert.equal(res.statusCode, 502);
    assert.equal(parse(res).error, "upstream_error");

    global.fetch = async () => { throw new Error("network down"); };
    res = await invoke({ body: json({ question: "Hola" }) });
    assert.equal(res.statusCode, 502);
    assert.equal(parse(res).error, "upstream_unavailable");

    global.fetch = async () => ({ ok: true, status: 200, async json() { return { choices: [] }; } });
    res = await invoke({ body: json({ question: "Hola" }) });
    assert.equal(res.statusCode, 502);
    assert.equal(parse(res).error, "empty_answer");
  });

  console.log(`TOTAL pass=${passed} fail=0`);
})().catch((err) => { console.error(err); process.exit(1); });
