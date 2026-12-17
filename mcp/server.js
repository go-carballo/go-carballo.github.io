#!/usr/bin/env node
/* Servidor MCP (transporte stdio) del portafolio.
   Expone el perfil de assets/js/content.js como tools de consulta, solo lectura.
   Sin dependencias: habla JSON-RPC 2.0 por stdin/stdout, un mensaje por línea. */
"use strict";

const readline = require("node:readline");
const { loadContent, localize } = require("../lib/profile");

const SERVER_NAME = "portfolio-profile";
const SERVER_VERSION = "1.0.0";
const PROTOCOL_VERSION = "2025-06-18";
const LANGS = ["es", "en"];

const LANG_SCHEMA = {
  type: "object",
  properties: { lang: { type: "string", enum: LANGS, description: "Idioma de la respuesta (por defecto es)." } },
  additionalProperties: false,
};

const TOOLS = [
  {
    name: "get_profile",
    description: "Datos básicos de Alejandro Carballo: rol, ubicación, contacto, estado, años de experiencia y stack principal.",
    inputSchema: LANG_SCHEMA,
  },
  {
    name: "list_projects",
    description: "Lista los proyectos del portafolio con título, descripción corta, tecnologías y links.",
    inputSchema: LANG_SCHEMA,
  },
  {
    name: "get_project",
    description: "Detalle de un proyecto por slug (barbershop, catering, node-redis, cli-interactive).",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Slug del proyecto, tal como lo devuelve list_projects." },
        lang: { type: "string", enum: LANGS },
      },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "get_experience",
    description: "Experiencia laboral, formación y certificaciones.",
    inputSchema: LANG_SCHEMA,
  },
  {
    name: "get_stack",
    description: "Stack técnico agrupado por capas (APIs, servicios, mensajería, datos, infraestructura, calidad).",
    inputSchema: LANG_SCHEMA,
  },
  {
    name: "search_profile",
    description: "Busca un texto en todo el perfil (proyectos, experiencia, stack, sobre mí) y devuelve coincidencias cortas.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Texto a buscar, por ejemplo una tecnología o empresa." },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Máximo de coincidencias (por defecto 5)." },
        lang: { type: "string", enum: LANGS },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
];

function langOf(args) {
  return args && args.lang === "en" ? "en" : "es";
}

function projectSummary(p, lang) {
  const t = (v) => localize(v, lang);
  return {
    slug: p.slug,
    title: t(p.title),
    type: t(p.type),
    subtitle: t(p.subtitle),
    description: t(p.description),
    tech: p.tech,
    repo: p.repo,
    demo: p.demo,
  };
}

function projectDetail(p, lang) {
  const t = (v) => localize(v, lang);
  return Object.assign(projectSummary(p, lang), {
    info: t(p.info),
    intro: t(p.intro),
    features: t(p.features),
    results: t(p.results),
    challenges: t(p.challenges),
  });
}

/* Cada entrada es un texto localizado buscable con su sección de origen. */
function searchableEntries(lang) {
  const c = loadContent();
  const t = (v) => localize(v, lang);
  const entries = [];

  (c.about.paragraphs || []).forEach((p) => entries.push({ section: "about", text: t(p) }));
  (c.about.highlights || []).forEach((h) => entries.push({ section: "about", text: t(h.title) + ": " + t(h.text) }));
  (c.about.facts || []).forEach((f) => entries.push({ section: "about", text: t(f.label) + ": " + t(f.value) }));

  (c.experience || []).forEach((job) => {
    entries.push({ section: "experience", text: t(job.role) + " · " + job.company + (job.client ? " (" + job.client + ")" : "") });
    (job.points || []).forEach((pt) => entries.push({ section: "experience", text: job.company + ": " + t(pt) }));
    if (job.tech) entries.push({ section: "experience", text: job.company + " tech: " + job.tech.join(", ") });
  });

  (c.projects || []).forEach((p) => {
    entries.push({ section: "projects", id: p.slug, text: t(p.title) + " — " + t(p.description) });
    (p.intro || []).forEach((line) => entries.push({ section: "projects", id: p.slug, text: t(p.short || p.title) + ": " + t(line) }));
    (p.features || []).forEach((f) => entries.push({ section: "projects", id: p.slug, text: t(p.short || p.title) + ": " + t(f) }));
    if (p.tech) entries.push({ section: "projects", id: p.slug, text: t(p.short || p.title) + " tech: " + p.tech.join(", ") });
  });

  (c.stack || []).forEach((group) => {
    const label = t(group.group);
    (group.items || []).forEach((item) => entries.push({ section: "stack", text: label + ": " + item }));
  });

  (c.education || []).forEach((e) => entries.push({ section: "education", text: t(e.title) + " · " + e.place }));

  return entries;
}

function searchProfile(query, limit, lang) {
  const needle = String(query).trim().toLowerCase();
  if (!needle) return { query, matches: [] };
  const tokens = needle.split(/\s+/).filter(Boolean);
  const entries = searchableEntries(lang);
  const hits = entries.filter((entry) => {
    const hay = entry.text.toLowerCase();
    return hay.includes(needle) || tokens.every((token) => hay.includes(token));
  });
  return { query, matches: hits.slice(0, limit).map(({ section, id, text }) => (id ? { section, id, text } : { section, text })) };
}

/* Devuelve el resultado de la tool o un Error con mensaje legible. */
function runTool(name, args) {
  const c = loadContent();
  const lang = langOf(args);
  const t = (v) => localize(v, lang);

  switch (name) {
    case "get_profile":
      return {
        name: c.profile.name,
        role: c.profile.role,
        location: c.profile.location,
        email: c.profile.email,
        linkedin: c.profile.linkedin,
        github: c.profile.github,
        status: t(c.hero.status),
        tagline: t(c.hero.tagline),
        years: t(c.hero.years.value),
        stats: (c.hero.stats || []).map((s) => ({ value: s.value, label: t(s.label) })),
        mainStack: c.hero.mainStack,
        about: t(c.about.paragraphs),
        facts: t(c.about.facts),
      };
    case "list_projects":
      return (c.projects || []).map((p) => projectSummary(p, lang));
    case "get_project": {
      const slug = args && typeof args.slug === "string" ? args.slug.trim() : "";
      const project = (c.projects || []).find((p) => p.slug === slug);
      if (!project) {
        const slugs = (c.projects || []).map((p) => p.slug).join(", ");
        throw new Error(`Proyecto no encontrado: "${slug}". Slugs disponibles: ${slugs}`);
      }
      return projectDetail(project, lang);
    }
    case "get_experience":
      return {
        experience: (c.experience || []).map((job) => ({
          role: t(job.role),
          company: job.company,
          client: job.client,
          start: job.start,
          end: job.end,
          points: t(job.points),
          tech: job.tech,
        })),
        education: t(c.education),
        certifications: t(c.certifications),
      };
    case "get_stack":
      return (c.stack || []).map((group) => ({ group: t(group.group), code: group.code, items: group.items }));
    case "search_profile": {
      const query = args && typeof args.query === "string" ? args.query : "";
      if (!query.trim()) throw new Error("Falta el campo query.");
      const limit = Math.min(Math.max(Number(args.limit) || 5, 1), 20);
      return searchProfile(query, limit, lang);
    }
    default:
      throw new Error("Tool desconocida: " + name);
  }
}

function toolResult(payload, isError) {
  return {
    content: [{ type: "text", text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2) }],
    isError: Boolean(isError),
  };
}

/* Procesa un mensaje JSON-RPC. Devuelve la respuesta o null si es notificación. */
function handleMessage(message) {
  if (!message || typeof message !== "object" || message.jsonrpc !== "2.0") {
    return { jsonrpc: "2.0", id: message && message.id != null ? message.id : null, error: { code: -32600, message: "Invalid Request" } };
  }
  const isNotification = message.id == null;
  const reply = (result) => (isNotification ? null : { jsonrpc: "2.0", id: message.id, result });
  const fail = (code, text) => (isNotification ? null : { jsonrpc: "2.0", id: message.id, error: { code, message: text } });

  switch (message.method) {
    case "initialize": {
      const requested = message.params && message.params.protocolVersion;
      return reply({
        protocolVersion: typeof requested === "string" ? requested : PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      });
    }
    case "notifications/initialized":
    case "notifications/cancelled":
      return null;
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      const params = message.params || {};
      if (!params.name) return fail(-32602, "Falta params.name");
      try {
        return reply(toolResult(runTool(params.name, params.arguments || {})));
      } catch (err) {
        return reply(toolResult(err && err.message ? err.message : "Error al ejecutar la tool", true));
      }
    }
    default:
      return fail(-32601, "Method not found: " + message.method);
  }
}

function start() {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let response;
    try {
      response = handleMessage(JSON.parse(trimmed));
    } catch (err) {
      response = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } };
    }
    if (response) process.stdout.write(JSON.stringify(response) + "\n");
  });
}

if (require.main === module) start();

module.exports = { handleMessage, runTool, TOOLS };
