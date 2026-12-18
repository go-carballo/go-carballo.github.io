/* Lógica del portfolio: idioma, tema, menú, animaciones y pintado de secciones.
   Normalmente no hace falta tocar este archivo: el contenido está en content.js */
(function () {
  "use strict";

  var C = window.CONTENT;
  var root = document.documentElement;
  var lang = root.getAttribute("lang") === "en" ? "en" : "es";
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var PAGE = document.body.getAttribute("data-page") || "home"; // "home" o "project"
  var HOME = PAGE === "home" ? "" : "index.html"; // prefijo de los enlaces a secciones

  /* ---------- utilidades ---------- */
  function t(v) {
    if (v == null) return "";
    if (typeof v === "object" && ("es" in v || "en" in v)) return v[lang] != null ? v[lang] : (v.es || v.en || "");
    return String(v);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function tx(v) { return esc(t(v)); }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function $(id) { return document.getElementById(id); }

  function fmtDate(ym) {
    if (!ym) return tx(C.ui.present);
    var p = String(ym).split("-");
    if (p.length === 1) return esc(p[0]);
    var d = new Date(Number(p[0]), Number(p[1]) - 1, 1);
    var s = d.toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", { month: "short", year: "numeric" }).replace(".", "");
    return esc(s.charAt(0).toUpperCase() + s.slice(1));
  }

  /* ---------- logos de tecnologías (devicon) ---------- */
  var DEVICON = "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/";
  var LOGOS = {
    "go": "go/go-original", "golang": "go/go-original", "kubernetes": "kubernetes/kubernetes-plain", "k8s": "kubernetes/kubernetes-plain",
    "aws": "amazonwebservices/amazonwebservices-original-wordmark", "amazon web services": "amazonwebservices/amazonwebservices-original-wordmark",
    "azure": "azure/azure-original", "rabbitmq": "rabbitmq/rabbitmq-original", "redis": "redis/redis-original",
    "prometheus": "prometheus/prometheus-original", "grafana": "grafana/grafana-original", "typescript": "typescript/typescript-original",
    "nestjs": "nestjs/nestjs-original", "maven": "maven/maven-original", "selenium": "selenium/selenium-original",
    "c++": "cplusplus/cplusplus-original", "sql server": "microsoftsqlserver/microsoftsqlserver-original",
    "jenkins": "jenkins/jenkins-original", "vert.x": "vertx/vertx-original", "vertx": "vertx/vertx-original",
    "react": "react/react-original", "vite": "vitejs/vitejs-original",
    "mongodb": "mongodb/mongodb-original", "express": "express/express-original", "vue": "vuejs/vuejs-original", "gitlab": "gitlab/gitlab-original",
    "java": "java/java-original", "spring boot": "spring/spring-original", "spring": "spring/spring-original",
    "apache kafka": "apachekafka/apachekafka-original|mono", "kafka": "apachekafka/apachekafka-original|mono",
    "graphql": "graphql/graphql-plain", "docker": "docker/docker-original", "junit": "junit/junit-original",
    "postgresql": "postgresql/postgresql-original", "mysql": "mysql/mysql-original", "oracle (sql*plus)": "oracle/oracle-original",
    "elasticsearch": "elasticsearch/elasticsearch-original", "git": "git/git-original", "ci/cd": "githubactions/githubactions-original",
    "node.js": "nodejs/nodejs-original", "angular": "angular/angular-original", "javascript": "javascript/javascript-original",
    "firebase": "firebase/firebase-original", "figma": "figma/figma-original",
    "gradle": "gradle/gradle-original|mono", "sonarqube": "sonarqube/sonarqube-original",
    "intellij": "intellij/intellij-original", "intellij idea": "intellij/intellij-original",
    "spring data jpa": "spring/spring-original", "json": "json/json-original",
  };
  /* Marcas que no están en devicon 2.16 pero sí en simple-icons (glifo monocromo). */
  var SIMPLE = "https://cdn.jsdelivr.net/npm/simple-icons@13/icons/";
  var SIMPLE_LOGOS = {
    "duckdb": "duckdb", "ducklake": "duckdb", "rxjava": "reactivex", "reactivex": "reactivex",
  };
  /* Tecnologías sin logo oficial en devicon: icono propio dibujado con el mismo trazo,
     dentro de una insignia de color, para que todas se vean igual de cuidadas. */
  var TECH_ICONS = {
    "wamp": '<path d="M12 12a2.5 2.5 0 1 0 0 .01"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
    "bondy": '<circle cx="12" cy="12" r="9"/><path d="M8 8h8v8H8z"/>',
    "liferay": '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8v8h5"/>',
    "datadog": '<path d="M4 15c3-1 5-4 6-7 2 1 4 1 6 0 2 2 3 4 4 6-2 2-4 3-6 2-2 2-5 2-6 1-1 1-3 1-4-2z"/>',
    "struts": '<path d="M4 6h16M4 12h10M4 18h16"/><path d="m16 10 4 2-4 2"/>',
    "websphere": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    "sql server": '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/>',
    "rest": '<path d="M4 8h13m0 0-3.5-3.5M17 8l-3.5 3.5M20 16H7m0 0 3.5-3.5M7 16l3.5 3.5"/>',
    "mockito": '<path d="M9 3h6M10 3v6.5L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-8.5V3"/><path d="M7.5 14.5h9"/>',
    "sql": '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    "pl/sql": '<ellipse cx="10" cy="6" rx="6" ry="2.6"/><path d="M4 6v11c0 1.4 2.7 2.6 6 2.6M16 6v4.5M4 11.5c0 1.4 2.7 2.6 6 2.6"/><path d="m16.5 14-2.5 2.5 2.5 2.5M19.5 14l2.5 2.5-2.5 2.5"/>',
    "sql*plus": '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3M12.5 15H17"/>',
    "magnolia cms": '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M9 9v11M12.5 13H17M12.5 16.5H15.5"/>',
    "jcr": '<circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="18.5" r="2.2"/><circle cx="12" cy="18.5" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M12 7.2v9.1M12 11.5H6v4.8M12 11.5h6v4.8"/>',
    "servicenow": '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="m9.5 12 2 2 3.5-3.5"/>',
    "flow designer": '<rect x="3" y="4" width="6" height="5" rx="1.5"/><rect x="15" y="15" width="6" height="5" rx="1.5"/><path d="M6 9v3.5a2 2 0 0 0 2 2h7M12.5 12l2.5 2.5-2.5 2.5"/>',
    "jawampa": '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 7v10M8 5h2.5a4 4 0 0 1 4 4v1M8 19h2.5a4 4 0 0 0 4-4v-1"/>',
    "cryptosign": '<circle cx="8" cy="8" r="4"/><path d="m11 11 8 8M16.5 16.5l2-2M14 14l2-2"/>',
    "jackson": '<path d="M9 4c-2 0-2 2-2 4s0 2-2 2 2 0 2 2 0 4 2 4M15 4c2 0 2 2 2 4s0 2 2 2-2 0-2 2 0 4-2 4"/><circle cx="12" cy="12" r="1.4"/>',
    "json-ld": '<path d="M9 4c-2 0-2 2-2 4s0 2-2 2 2 0 2 2 0 4 2 4M15 4c2 0 2 2 2 4s0 2 2 2-2 0-2 2 0 4-2 4"/><circle cx="10.4" cy="10.4" r="1.3"/><circle cx="13.6" cy="13.6" r="1.3"/><path d="m11.3 11.3 1.4 1.4"/>',
    "docker compose": '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    "checkstyle": '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7.5 12 3 3 6-6"/>',
  };
  TECH_ICONS["servicenow (csa, itsm)"] = TECH_ICONS.servicenow;
  function logo(name) {
    var key = String(name).toLowerCase().replace(/\s+\d+$/, "");
    var v = LOGOS[key];
    if (v) {
      var parts = v.split("|");
      return '<img class="logo' + (parts[1] ? " is-mono" : "") + '" src="' + DEVICON + parts[0] + '.svg" alt="" width="24" height="24" loading="lazy" />';
    }
    if (SIMPLE_LOGOS[key]) return '<img class="logo is-mono" src="' + SIMPLE + SIMPLE_LOGOS[key] + '.svg" alt="" width="24" height="24" loading="lazy" />';
    if (TECH_ICONS[key]) return '<span class="logo-ph is-icon" aria-hidden="true"><svg viewBox="0 0 24 24">' + TECH_ICONS[key] + "</svg></span>";
    return '<span class="logo-ph" aria-hidden="true">' + esc(String(name).charAt(0)) + "</span>";
  }

  /* ---------- iconos ---------- */
  var ICON = {
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V17M8 7.5v.01M12 17v-6.5M12 13.5c0-2 1.2-3 2.6-3s2.4 1 2.4 3V17"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0-5-5m5 5-5 5"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m0 0-6 6m6-6 6 6"/></svg>',
    external: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    server: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>',
    flow: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 6h9M6.5 8.2l4.2 7.6M17.5 8.2l-4.2 7.6"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    award: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="m8.5 14 -1.5 7 5-3 5 3-1.5-7"/></svg>',
    cap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m0 0 5-5m-5 5 5 5"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>',
    tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/></svg>',
    landing: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18"/><path d="M6.5 6.5h.01"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 18.5h3"/></svg>',
    gauge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 18a9 9 0 1 1 15 0"/><path d="m12 18 4.5-5.5"/><circle cx="12" cy="18" r="1.1"/></svg>',
  };

  function tags(list) {
    return '<ul class="tags">' + (list || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
  }
  function head(id) {
    var s = C.ui.sections[id];
    return '<header class="section-head reveal"><p class="kicker">' + tx(s.kicker) + '</p><h2 id="' + id + '-title">' + tx(s.title) + "</h2></header>";
  }
  function cvLink() {
    var cv = C.profile.cv || {};
    var href = cv[lang] || cv[lang === "es" ? "en" : "es"];
    if (!href) return null;
    return { href: href, other: !cv[lang] };
  }

  var NAV = ["home", "about", "experience", "projects", "stack", "education", "services", "contact"];

  /* ---------- navbar ---------- */
  function renderNav() {
    var li = function (id) { return '<li><a href="' + HOME + "#" + id + '" data-nav="' + id + '">' + tx(C.ui.nav[id]) + "</a></li>"; };
    $("nav-list").innerHTML = NAV.slice(1).map(li).join("");
    $("mobile-list").innerHTML = NAV.map(li).join("");
    var cv = cvLink(), b = $("nav-cv");
    if (cv) { b.href = cv.href; b.innerHTML = ICON.download + "<span>CV</span>"; b.setAttribute("aria-label", t(C.ui.ctaCv)); b.hidden = false; }
    else b.hidden = true;
  }

  /* ---------- portada ---------- */
  function renderHero() {
    var p = C.profile, h = C.hero, cv = cvLink();
    var belt = (h.mainStack || []).map(function (s) { return "<li>" + logo(s) + "<span>" + esc(s) + "</span></li>"; }).join("");
    $("home").innerHTML =
      '<div class="container hero-inner">' +
        '<div class="hero-copy">' +
          '<p class="badge reveal"><span class="dot" aria-hidden="true"></span>' + tx(h.status) + "</p>" +
          '<h1 class="hero-name reveal" style="--d:1">' + esc(h.firstName || p.name.split(" ")[0]) +
            '<span class="l2">' + esc(h.lastName || p.name.split(" ").slice(1).join(" ")) + "</span></h1>" +
          '<p class="typed reveal" style="--d:2" aria-label="' + esc((h.roles || []).map(t).join(", ")) + '"><span class="prompt" aria-hidden="true">&gt;</span><span id="typed" aria-hidden="true"></span><span class="caret" aria-hidden="true"></span></p>' +
          '<p class="lead reveal" style="--d:3">' + tx(h.tagline) + "</p>" +
          '<div class="hero-ctas reveal" style="--d:4">' +
            '<a class="btn btn-primary" href="#projects">' + tx(C.ui.ctaProjects) + ICON.arrow + "</a>" +
            (cv ? '<a class="btn btn-outline" href="' + esc(cv.href) + '" download>' + ICON.download + tx(C.ui.ctaCv) + "</a>" : "") +
          "</div>" +
          '<ul class="hero-social reveal" style="--d:5">' +
            '<li><a href="' + esc(p.github) + '" target="_blank" rel="noopener" aria-label="GitHub">' + ICON.github + "</a></li>" +
            '<li><a href="' + esc(p.linkedin) + '" target="_blank" rel="noopener" aria-label="LinkedIn">' + ICON.linkedin + "</a></li>" +
            '<li><a href="mailto:' + esc(p.email) + '" aria-label="Email">' + ICON.mail + "</a></li>" +
          "</ul>" +
        "</div>" +
        '<div class="hero-visual reveal" style="--d:2">' +
          '<div class="photo-back" aria-hidden="true"></div>' +
          '<img class="photo" src="assets/img/profile.jpg" alt="' + esc(p.name) + '" width="1000" height="1000" />' +
          (h.years ? '<p class="sticker s2"><b>' + tx(h.years.value) + "</b><span>" + tx(h.years.text) + "</span></p>" : "") +
        "</div>" +
      "</div>" +
      (belt ? '<div class="belt" role="region" aria-label="' + tx(C.ui.stackTitle) + '"><div class="belt-track"><ul class="belt-set">' + belt + "</ul></div></div>" : "");
  }

  /* ---------- sobre mí ---------- */
  function renderAbout() {
    var a = C.about;
    $("about").innerHTML = '<div class="container">' + head("about") +
      '<div class="about-grid">' +
        '<div class="about-text reveal">' + a.paragraphs.map(function (x) { return "<p>" + tx(x) + "</p>"; }).join("") +
          '<dl class="stats about-stats reveal">' + (C.hero.stats || []).map(function (st) {
            return '<div><dt>' + tx(st.label) + '</dt><dd><span class="count" data-to="' + st.value + '">' + (REDUCED ? st.value : 0) + "</span>" + esc(st.suffix || "") + "</dd></div>";
          }).join("") + "</dl>" +
        "</div>" +
        '<ol class="journey">' + (a.journey || []).map(function (j, i) {
          return '<li class="reveal' + (j.now ? " is-now" : "") + '" style="--d:' + i + '">' +
            '<span class="j-dot" aria-hidden="true"></span>' +
            '<span class="j-years">' + tx(j.years) + "</span>" +
            "<div><h3>" + tx(j.title) + "</h3><p>" + tx(j.text) + "</p></div></li>";
        }).join("") + "</ol>" +
      "</div></div>";
  }

  /* ---------- experiencia ---------- */
  function renderExperience() {
    var list = C.experience || [];
    function yr(ym) { return String(ym).split("-")[0]; }
    var tabs = list.map(function (e, i) {
      var span = yr(e.start) + (e.end ? (yr(e.end) !== yr(e.start) ? " – " + yr(e.end) : "") : " – " + tx(C.ui.now));
      return '<button class="xp-tab" type="button" role="tab" id="xp-tab-' + i + '" aria-controls="xp-panel-' + i + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' +
        tx(e.company) + "<small>" + span + "</small></button>";
    }).join("");
    var panels = list.map(function (e, i) {
      return '<div class="xp-panel" role="tabpanel" id="xp-panel-' + i + '" aria-labelledby="xp-tab-' + i + '"' + (i === 0 ? "" : " hidden") + ">" +
        "<h3>" + tx(e.role) + ' <span class="xp-at">@ ' + tx(e.company) + "</span></h3>" +
        '<p class="xp-meta"><span>' + fmtDate(e.start) + " – " + (e.end ? fmtDate(e.end) : tx(C.ui.present)) + "</span>" +
          (e.client ? "<span>" + tx(C.ui.client) + ": " + tx(e.client) + "</span>" : "") +
          (e.end ? "" : '<span class="now-pill">' + tx(C.ui.current) + "</span>") + "</p>" +
        '<ul class="xp-points">' + (e.points || []).map(function (pt, k) { return '<li style="--i:' + k + '">' + tx(pt) + "</li>"; }).join("") + "</ul>" +
        (e.tech && e.tech.length ? '<ul class="xp-stack" aria-label="' + tx(C.ui.stackLabel) + '">' + e.tech.map(function (x, k) {
          return '<li style="--i:' + k + '">' + logo(x) + "<span>" + esc(x) + "</span></li>";
        }).join("") + "</ul>" : "") +
      "</div>";
    }).join("");
    $("experience").innerHTML = '<div class="container">' + head("experience") +
      '<div class="xp reveal"><div class="xp-tabs" role="tablist" aria-label="' + tx(C.ui.nav.experience) + '"><span class="xp-ind" aria-hidden="true"></span>' + tabs + "</div>" +
      '<div class="xp-panels">' + panels + "</div></div></div>";

    var btns = [].slice.call(document.querySelectorAll("#experience .xp-tab"));
    var ind = document.querySelector("#experience .xp-ind"), cur = 0;
    function moveInd() { // la "píldora" de fondo se desliza hasta la pestaña elegida
      var b = btns[cur];
      if (!b || !b.offsetWidth) return;
      ind.style.transform = "translate(" + b.offsetLeft + "px," + b.offsetTop + "px)";
      ind.style.width = b.offsetWidth + "px"; ind.style.height = b.offsetHeight + "px";
    }
    function select(i, focus) {
      cur = i;
      btns.forEach(function (b, j) {
        b.setAttribute("aria-selected", j === i); b.tabIndex = j === i ? 0 : -1;
        $("xp-panel-" + j).hidden = j !== i;
      });
      moveInd();
      if (focus) btns[i].focus();
    }
    moveInd();
    window.onresize = moveInd;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () { select(i); });
      b.addEventListener("keydown", function (ev) {
        var k = ev.key, n = btns.length;
        if (k === "ArrowDown" || k === "ArrowRight") { ev.preventDefault(); select((i + 1) % n, true); }
        else if (k === "ArrowUp" || k === "ArrowLeft") { ev.preventDefault(); select((i - 1 + n) % n, true); }
        else if (k === "Home") { ev.preventDefault(); select(0, true); }
        else if (k === "End") { ev.preventDefault(); select(n - 1, true); }
      });
    });
  }

  /* ---------- proyectos ---------- */
  function projUrl(p) { return "proyecto.html?p=" + encodeURIComponent(p.slug); }
  function projImg(src) { return /^(https?:)?\/\//.test(src) ? src : (C.projectImages || "assets/img/projects/") + src; }
  // Esquema dibujado (para proyectos sin capturas, como el de Meliá)
  function flowArt(p) {
    var node = function (icon, label, k) { return '<div class="fl-node" style="--k:' + k + '">' + icon + "<span>" + label + "</span></div>"; };
    var arrow = '<span class="fl-arrow" aria-hidden="true"><i></i></span>';
    var techs = (p && p.tech ? p.tech : []).slice(0, 3).map(function (x, k) {
      return node(logo(x), esc(x), k + 1);
    }).join(arrow);
    return '<div class="flow-art" aria-hidden="true">' +
      node('<span class="fl-ic">' + ICON.globe + "</span>", "Web · Apps", 0) + (techs ? arrow + techs : "") +
    "</div>";
  }
  function shot(p, eager) {
    if (p.cover === "flow" || !p.cover) return '<div class="shot is-flow">' + flowArt(p) + "</div>";
    return '<div class="shot"><div class="shot-bar" aria-hidden="true"><i></i><i></i><i></i><b></b></div>' +
      '<img src="' + esc(projImg(p.cover)) + '" alt="" width="1305" height="616"' + (eager ? "" : ' loading="lazy"') + ' decoding="async" /></div>';
  }
  function stackChips(list, cls) {
    return '<ul class="chips' + (cls ? " " + cls : "") + '">' + (list || []).map(function (x) { return "<li>" + logo(x) + "<span>" + esc(x) + "</span></li>"; }).join("") + "</ul>";
  }
  function renderProjects() {
    $("projects").innerHTML = '<div class="container">' + head("projects") +
      '<div class="pj-list">' + C.projects.map(function (p, i) {
        return '<article class="pj-row reveal" style="--d:' + (i % 2) + '">' +
          '<div class="pj-media">' + shot(p) + "</div>" +
          '<div class="pj-text">' +
            '<p class="pj-type">' + tx(p.type) + "</p>" +
            '<h3 class="pj-name"><a href="' + projUrl(p) + '">' + tx(p.title) + "</a></h3>" +
            '<p class="pj-desc">' + tx(p.description) + "</p>" +
            stackChips(p.tech) +
            '<span class="pj-more" aria-hidden="true">' + tx(C.ui.project.view) + ICON.arrow + "</span>" +
          "</div>" +
        "</article>";
      }).join("") + "</div></div>";
  }

  /* ---------- página de un proyecto (proyecto.html?p=slug) ---------- */
  var current = null;
  function findProject() {
    var slug = new URLSearchParams(location.search).get("p");
    for (var i = 0; i < C.projects.length; i++) if (C.projects[i].slug === slug) return C.projects[i];
    return null;
  }
  function renderProjectPage() {
    var p = current, u = C.ui.project, info = p.info || {};
    var list = function (items, cls) { return '<ul class="' + cls + '">' + items.map(function (x, k) { return '<li style="--i:' + k + '">' + (cls === "pj-checks" ? ICON.tick : "") + "<span>" + tx(x) + "</span></li>"; }).join("") + "</ul>"; };
    var block = function (title, body) { return '<section class="pj-block reveal"><h2>' + tx(title) + "</h2>" + body + "</section>"; };
    var facts = ["kind", "year", "duration", "team", "status"].filter(function (k) { return info[k]; }).map(function (k) {
      return "<div><dt>" + tx(u[k]) + "</dt><dd>" + (k === "status" ? '<span class="status' + (p.cover === "flow" ? " is-live" : "") + '">' + tx(info[k]) + "</span>" : tx(info[k])) + "</dd></div>";
    }).join("");
    var action = p.repo ? '<a class="btn btn-primary" href="' + esc(p.repo) + '" target="_blank" rel="noopener">' + ICON.github + tx(u.repo) + "</a>"
      : (p.note ? '<p class="pj-private">' + ICON.lock + tx(p.note) + "</p>" : "");
    if (p.demo) action += '<a class="btn btn-outline" href="' + esc(p.demo) + '" target="_blank" rel="noopener">' + ICON.external + "Demo</a>";
    var gal = (p.gallery || []).map(function (g, k) {
      return '<li><button class="gal-item" type="button" data-k="' + k + '" aria-label="' + tx(u.open) + ": " + tx(g.caption) + '">' +
        '<img src="' + esc(projImg(g.src)) + '" alt="" loading="lazy" decoding="async" /><span>' + tx(g.caption) + "</span></button></li>";
    }).join("");
    var others = C.projects.filter(function (o) { return o !== p; }).map(function (o) {
      return '<article class="pj-card reveal"><div class="pj-media">' + shot(o) + '</div><div class="pj-card-body"><p class="pj-type">' + tx(o.type) + '</p><h3 class="pj-name"><a href="' + projUrl(o) + '">' + tx(o.title) + "</a></h3>" +
        '<span class="pj-more" aria-hidden="true">' + tx(u.view) + ICON.arrow + "</span></div></article>";
    }).join("");

    $("main").innerHTML =
      '<section class="pj-hero"><div class="container">' +
        '<a class="pj-back reveal" href="' + HOME + '#projects">' + ICON.back + tx(u.back) + "</a>" +
        '<div class="pj-head">' +
          '<div class="pj-head-text reveal" style="--d:1"><p class="pj-type">' + tx(p.type) + '</p><h1 class="pj-title">' + tx(p.title) + "</h1>" +
            (p.subtitle ? '<p class="pj-sub">' + tx(p.subtitle) + "</p>" : "") + "</div>" +
          (action ? '<div class="pj-actions reveal" style="--d:2">' + action + "</div>" : "") +
        "</div>" +
        '<div class="pj-cover reveal" style="--d:2">' + shot(p, true) + (p.cover === "flow" ? '<p class="pj-cap">' + tx(u.flowCaption) + "</p>" : "") + "</div>" +
      "</div></section>" +
      '<section class="section pj-body"><div class="container pj-grid">' +
        '<div class="pj-main">' +
          block(u.overview, (p.intro && p.intro.length ? p.intro : [p.description]).map(function (x) { return "<p>" + tx(x) + "</p>"; }).join("")) +
          (p.features && p.features.length ? block(p.featuresTitle ? u[p.featuresTitle] : u.features, list(p.features, "pj-checks")) : "") +
          (p.results && p.results.length ? block(u.results, list(p.results, "pj-points")) : "") +
          (p.challenges && p.challenges.length ? block(u.challenges, list(p.challenges, "pj-points is-alt")) : "") +
        "</div>" +
        '<aside class="pj-aside reveal"><div class="pj-facts">' +
          "<h2>" + tx(u.details) + '</h2><dl>' + facts + "</dl>" +
          "<h2>" + tx(C.ui.stackLabel) + "</h2>" + stackChips(p.tech, "is-stack") +
        "</div></aside>" +
      "</div></section>" +
      (gal ? '<section class="section alt pj-gallery" aria-labelledby="gal-title"><div class="container"><h2 class="pj-h reveal" id="gal-title">' + tx(u.gallery) +
        ' <small>' + p.gallery.length + "</small></h2>" + '<ul class="gal-grid reveal">' + gal + "</ul></div></section>" : "") +
      '<section class="section pj-others"><div class="container"><h2 class="pj-h reveal">' + tx(u.more) + '</h2><div class="pj-cards">' + others + "</div>" +
        '<div class="pj-cta reveal"><div><h2>' + tx(u.cta) + "</h2><p>" + tx(u.ctaText) + '</p></div><a class="btn btn-primary" href="' + HOME + '#contact">' + tx(C.ui.ctaContact) + ICON.arrow + "</a></div>" +
      "</div></section>" +
      '<dialog class="lightbox" id="lightbox" aria-label="' + tx(u.gallery) + '">' +
        '<figure><img id="lb-img" src="' + (p.gallery && p.gallery.length ? esc(projImg(p.gallery[0].src)) : "assets/img/profile.jpg") + '" alt="" /><figcaption><span id="lb-cap"></span><span id="lb-count"></span></figcaption></figure>' +
        '<button class="lb-btn lb-close" type="button" id="lb-close" aria-label="' + tx(u.close) + '">' + ICON.close + "</button>" +
        '<button class="lb-btn lb-prev" type="button" id="lb-prev" aria-label="' + tx(u.prev) + '">' + ICON.prev + "</button>" +
        '<button class="lb-btn lb-next" type="button" id="lb-next" aria-label="' + tx(u.next) + '">' + ICON.next + "</button>" +
      "</dialog>";
    setupLightbox();
  }
  function setupLightbox() {
    var box = $("lightbox"), items = current.gallery || [], k = 0;
    if (!box || !items.length) return;
    function show(i) {
      k = (i + items.length) % items.length;
      $("lb-img").src = projImg(items[k].src);
      $("lb-img").alt = t(items[k].caption);
      $("lb-cap").textContent = t(items[k].caption);
      $("lb-count").textContent = (k + 1) + " / " + items.length;
    }
    document.querySelectorAll(".gal-item").forEach(function (b) {
      b.addEventListener("click", function () {
        show(Number(b.dataset.k));
        if (box.showModal) box.showModal(); else box.setAttribute("open", "");
      });
    });
    $("lb-close").addEventListener("click", function () { box.close(); });
    $("lb-prev").addEventListener("click", function () { show(k - 1); });
    $("lb-next").addEventListener("click", function () { show(k + 1); });
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); }); // clic fuera de la imagen
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(k - 1);
      else if (e.key === "ArrowRight") show(k + 1);
    });
    var sx = null; // deslizar con el dedo
    box.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (sx == null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50) show(k + (dx < 0 ? 1 : -1));
    });
  }

  /* ---------- habilidades ---------- */
  function renderStack() {
    var n = C.stack.length;
    $("stack").innerHTML = '<div class="container">' + head("stack") +
      '<ol class="layers">' + C.stack.map(function (g, i) {
        return '<li class="layer reveal" style="--d:' + i + '">' +
          '<h3 class="layer-name"><span class="layer-code" aria-hidden="true">' + esc(g.code || "") + "</span>" + tx(g.group) + "</h3>" +
          '<ul class="layer-items">' + g.items.map(function (x, k) { return '<li style="--i:' + k + '">' + logo(x) + "<span>" + esc(x) + "</span></li>"; }).join("") + "</ul>" +
          (i < n - 1 ? '<span class="layer-link" aria-hidden="true"><i></i></span>' : "") +
        "</li>";
      }).join("") + "</ol>" +
      '<p class="layers-note reveal">' + tx(C.ui.stackNote) + "</p></div>";
  }

  /* ---------- formación ---------- */
  function renderEducation() {
    function card(o, i) {
      return '<article class="edu-card reveal' + (o.cert ? " is-cert" : "") + '" style="--d:' + i + '">' +
        '<span class="edu-icon" aria-hidden="true">' + o.icon + "</span>" +
        '<div class="edu-body"><p class="edu-meta"><span class="edu-date">' + o.meta + '</span><span class="edu-tag">' + o.tag + "</span></p>" +
        "<h3>" + o.title + "</h3>" + (o.place ? "<p>" + o.place + "</p>" : "") + "</div>" +
        '<span class="edu-line" aria-hidden="true"></span></article>';
    }
    var edu = (C.education || []).map(function (e, i) {
      return card({ icon: ICON.cap, meta: fmtDate(e.start) + " – " + fmtDate(e.end), tag: e.end ? (ICON.tick + tx(C.ui.eduDone)) : tx(C.ui.present), title: tx(e.title), place: tx(e.place) }, i);
    });
    var certs = (C.certifications || []).map(function (c, i) {
      var title = t(c.title), pre = c.issuer + " ";
      if (title.indexOf(pre) === 0) title = title.slice(pre.length); // el emisor ya aparece arriba
      return card({ icon: ICON.check, meta: esc(c.issuer), tag: tx(C.ui.certLabel), title: esc(title), cert: true }, i + 2);
    });
    $("education").innerHTML = '<div class="container">' + head("education") + '<div class="edu-grid">' + edu.concat(certs).join("") + "</div></div>";
  }

  /* ---------- servicios freelance ---------- */
  function renderServices() {
    var S = C.ui.services, sec = C.ui.sections.services;
    var href = HOME + "#contact";
    var items = ((C.services && C.services.items) || []).map(function (it, i) {
      var icon = ICON[it.icon] || ICON.chat;
      return '<article class="svc-card reveal" style="--d:' + i + '">' +
        '<span class="svc-icon" aria-hidden="true">' + icon + "</span>" +
        "<h3>" + tx(it.title) + "</h3></article>";
    }).join("");
    $("services").innerHTML = '<div class="container"><div class="svc-panel">' +
      '<header class="svc-head reveal">' +
        '<div><p class="kicker">' + tx(sec.kicker) + '</p><h2 id="services-title">' + tx(sec.title) + "</h2></div>" +
        '<p class="svc-lede">' + tx(S.lede) + "</p>" +
      "</header>" +
      '<div class="svc-grid">' + items + "</div>" +
      '<a class="btn btn-primary svc-cta reveal" style="--d:3" href="' + esc(href) + '">' + tx(S.cta) + ICON.arrow + "</a>" +
    "</div></div>";
  }

  /* ---------- contacto ---------- */
  var contactOpen = false, contactOpener = null;

  function applyContactState() {
    var modal = $("contact");
    if (!modal) return;
    modal.hidden = !contactOpen;
    root.classList.toggle("modal-open", contactOpen);
  }

  function openContact(opener) {
    var modal = $("contact");
    if (!modal) return;
    if (opener) contactOpener = opener;
    contactOpen = true;
    applyContactState();
    var closeBtn = $("contact-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeContact() {
    if (!contactOpen) return;
    contactOpen = false;
    applyContactState();
    if (contactOpener && document.contains(contactOpener)) contactOpener.focus();
    contactOpener = null;
  }

  function setupContactModal() {
    var modal = $("contact");
    if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeContact(); }); // clic en el fondo
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href$="#contact"]') : null;
      if (!a) return;
      e.preventDefault();
      var m = $("contact");
      if (!m) { window.location.href = "index.html#contact"; return; }
      openContact(a);
    });
  }

  function renderContact() {
    var p = C.profile, K = C.ui.form, rows = C.ui.contactRows;
    var channel = function (icon, label, value, href) {
      return '<li><a class="contact-row" href="' + esc(href) + '" target="_blank" rel="noopener">' +
        '<span class="contact-ic" aria-hidden="true">' + icon + "</span>" +
        '<span class="contact-row-text"><span class="contact-label">' + tx(label) + '</span><span class="contact-value">' + esc(value) + "</span></span>" +
        '<span class="contact-go" aria-hidden="true">' + ICON.external + "</span></a></li>";
    };
    $("contact").innerHTML =
      '<div class="contact-dialog" role="document">' +
        '<button class="contact-close" id="contact-close" type="button" aria-label="' + tx(C.ui.close) + '" title="' + tx(C.ui.close) + '">' + ICON.close + "</button>" +
        '<div class="contact-dialog-scroll">' +
          '<div class="container">' +
            '<header class="contact-head reveal">' +
              '<div><p class="kicker">' + tx(C.ui.sections.contact.kicker) + '</p><h2 id="contact-title">' + tx(C.ui.sections.contact.title) + "</h2></div>" +
              '<p class="contact-lede">' + tx(C.ui.contactText) + "</p>" +
            "</header>" +
            '<div class="contact-grid">' +
              '<div class="contact-panel reveal" style="--d:1">' +
                '<ul class="contact-list">' +
                  channel(ICON.linkedin, rows.linkedin, "linkedin.com/in/alejandro-carballo-cba", p.linkedin) +
                  channel(ICON.github, rows.github, "github.com/go-carballo", p.github) +
                  '<li><button class="contact-row contact-copy" id="copy-email" type="button" aria-label="' + tx(C.ui.copy) + ": " + esc(p.email) + '" title="' + tx(C.ui.copy) + '">' +
                    '<span class="contact-ic" aria-hidden="true">' + ICON.mail + "</span>" +
                    '<span class="contact-row-text"><span class="contact-label">' + tx(rows.email) + '</span><span class="contact-value">' + tx(C.ui.copy) + "</span></span>" +
                    '<span class="contact-go" aria-hidden="true">' + ICON.copy + ICON.tick + "</span>" +
                  "</button></li>" +
                "</ul>" +
              "</div>" +
              '<div class="contact-panel reveal" style="--d:2">' +
                '<form class="contact-form" id="contact-form" novalidate>' +
                  '<div class="contact-fields">' +
                    '<div class="contact-field"><label for="contact-name">' + tx(K.name) + '</label><input id="contact-name" name="name" type="text" autocomplete="name" /></div>' +
                    '<div class="contact-field"><label for="contact-email">' + tx(K.email) + '</label><input id="contact-email" name="email" type="email" autocomplete="email" /></div>' +
                  "</div>" +
                  '<div class="contact-field"><label for="contact-message">' + tx(K.message) + '</label><textarea id="contact-message" name="message" rows="6"></textarea></div>' +
                  '<p class="contact-error" id="contact-error" aria-live="polite"></p>' +
                  '<div class="contact-form-foot">' +
                    '<p class="contact-note">' + tx(K.note) + "</p>" +
                    '<button class="btn btn-primary contact-send" type="submit">' + tx(K.send) + ICON.arrow + "</button>" +
                  "</div>" +
                "</form>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    $("contact-close").addEventListener("click", closeContact);

    $("copy-email").addEventListener("click", function () {
      var b = this;
      if (navigator.clipboard) navigator.clipboard.writeText(p.email).then(function () {
        b.classList.add("is-done"); b.title = t(C.ui.copied);
        setTimeout(function () { b.classList.remove("is-done"); b.title = t(C.ui.copy); }, 1600);
      }, function () {});
    });

    var form = $("contact-form"), err = $("contact-error");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = $("contact-name").value.trim();
      var email = $("contact-email").value.trim();
      var message = $("contact-message").value.trim();
      if (!name || !message) {
        err.textContent = t(K.required);
        return;
      }
      err.textContent = "";
      var body = message + "\n\n" + name + (email ? " <" + email + ">" : "");
      window.location.href = "mailto:" + p.email + "?subject=" + encodeURIComponent(t(K.subject)) + "&body=" + encodeURIComponent(body);
    });
  }

  /* ---------- chat con IA ---------- */
  var chat = { draft: "", question: "", answer: null, sources: [], pending: false, error: "" };

  function chatText(key) { return tx(C.ui.chat[key]); }
  function chatCostText() {
    return chatText("cost") + ": US$ 0";
  }
  function chatThread() {
    if (!chat.question) return "";
    var body;
    if (chat.pending) {
      body = '<p class="chat-a is-pending">' + chatText("loading") + "</p>";
    } else if (chat.error) {
      body = '<p class="chat-a is-error">' + chatText(chat.error) + "</p>";
    } else {
      var names = C.ui.chat.sourceNames || {};
      var sources = chat.sources.map(function (id) { return "<li>" + esc(t(names[id] || id)) + "</li>"; }).join("");
      body = '<p class="chat-a">' + esc(chat.answer || "") + "</p>" +
        '<div class="chat-meta">' +
          (sources ? '<span class="chat-meta-label">' + chatText("sourcesLabel") + '</span><ul class="chat-src">' + sources + "</ul>" : "") +
          '<span class="chat-cost">' + esc(chatCostText()) + "</span>" +
        "</div>";
    }
    return '<div class="chat-turn"><p class="chat-q" aria-hidden="true">&gt; ' + esc(chat.question) + "</p>" + body + "</div>";
  }
  function renderChat() {
    var el = $("chat");
    if (!el) return;
    var K = C.ui.chat;
    var chips = (K.suggestions || []).map(function (q) {
      return '<button class="chat-chip" type="button">' + tx(q) + "</button>";
    }).join("");
    el.innerHTML = '<div class="container">' + head("chat") +
      '<div class="chat-wrap reveal">' +
        '<form class="chat-form" id="chat-form">' +
          '<span class="chat-prompt" aria-hidden="true">&gt;</span>' +
          '<input class="chat-input" id="chat-input" type="text" maxlength="500" autocomplete="off" placeholder="' + tx(K.placeholder) + '" aria-label="' + tx(K.placeholder) + '" value="' + esc(chat.draft) + '" />' +
          '<button class="chat-send" id="chat-send" type="submit" aria-label="' + tx(K.send) + '" title="' + tx(K.send) + '"' + (chat.pending ? " disabled" : "") + ">" + ICON.arrow + "</button>" +
        "</form>" +
        '<div class="chat-chips">' + chips + "</div>" +
        '<div class="chat-thread" id="chat-thread" aria-live="polite">' + chatThread() + "</div>" +
        '<p class="chat-note">' + tx(K.note) + "</p>" +
      "</div></div>";

    var form = $("chat-form"), input = $("chat-input");
    input.addEventListener("input", function () { chat.draft = input.value; });
    form.addEventListener("submit", function (ev) { ev.preventDefault(); askChat(input.value); });
    el.querySelectorAll(".chat-chip").forEach(function (b) {
      b.addEventListener("click", function () { askChat(b.textContent); });
    });
    setupReveal();
  }
  function askChat(text) {
    var question = String(text || "").trim().slice(0, 500);
    if (!question || chat.pending) return;
    chat.question = question; chat.draft = ""; chat.answer = null; chat.sources = []; chat.error = ""; chat.pending = true;
    renderChat();
    fetch(window.CHAT_API_URL || "/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: question, lang: lang }),
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) { return { ok: r.ok, status: r.status, data: data }; });
      })
      .then(function (res) {
        chat.pending = false;
        if (!res.ok || typeof res.data.answer !== "string") {
          chat.error = res.data.error === "not_configured" ? "notConfigured" : "error";
        } else {
          chat.answer = res.data.answer;
          chat.sources = Array.isArray(res.data.sources) ? res.data.sources : [];
        }
        renderChat();
      }, function () { chat.pending = false; chat.error = "error"; renderChat(); });
  }

  /* ---------- footer ---------- */
  function renderFooter() {
    var p = C.profile, F = C.ui.footerCols, ids = NAV.slice(1);
    var col = function (title, items) {
      return '<div class="footer-col"><h2>' + tx(title) + "</h2><ul>" + items.map(function (x) { return '<li><a href="' + x[0] + '">' + x[1] + "</a></li>"; }).join("") + "</ul></div>";
    };
    var sec = function (id) { return [HOME + "#" + id, tx(C.ui.nav[id])]; };
    $("footer").innerHTML = '<div class="container">' +
      '<div class="footer-top">' +
        '<div class="footer-brand"><a class="logo" href="' + HOME + '#home"><span class="logo-mark" aria-hidden="true">PR</span><span class="logo-text">' + esc(p.name) + "</span></a><p>" + tx(C.ui.footerTag) + "</p>" +
          '<ul class="footer-social">' +
            '<li><a href="' + esc(p.github) + '" target="_blank" rel="noopener" aria-label="GitHub">' + ICON.github + "</a></li>" +
            '<li><a href="' + esc(p.linkedin) + '" target="_blank" rel="noopener" aria-label="LinkedIn">' + ICON.linkedin + "</a></li>" +
            '<li><a href="mailto:' + esc(p.email) + '" aria-label="Email">' + ICON.mail + "</a></li>" +
          "</ul></div>" +
        '<nav class="footer-cols" aria-label="Footer">' +
          col(F.sections, ids.slice(0, 3).map(sec)) +
          col(F.more, ids.slice(3).map(sec)) +
          col(F.projects, C.projects.map(function (pr) { return [projUrl(pr), tx(pr.short || pr.title)]; })) +
        "</nav>" +
      "</div>" +
      '<div class="footer-bottom"><p>© ' + new Date().getFullYear() + " " + esc(p.name) + ". " + tx(C.ui.rights) + "</p>" +
        '<a class="back-top" href="' + (PAGE === "home" ? "#home" : "#main") + '">' + tx(C.ui.backTop) + ICON.up + "</a></div>" +
    "</div>";
  }

  /* ---------- animaciones ---------- */
  var revealIO, navIO, typedTimer, beltRAF;
  function setupReveal() {
    var els = document.querySelectorAll(".reveal");
    if (REDUCED || !("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("in"); }); runCounters(); return; }
    if (revealIO) revealIO.disconnect();
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        if (en.target.classList.contains("stats")) runCounters();
        revealIO.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) { revealIO.observe(el); });
    // Red de seguridad: si el navegador no avisa (pestaña en segundo plano, etc.), mostrar todo igualmente
    setTimeout(function () {
      var pending = document.querySelectorAll(".reveal:not(.in)");
      if (!pending.length) return;
      pending.forEach(function (el) { el.classList.add("in"); });
      runCounters();
    }, 2500);
  }
  function runCounters() {
    document.querySelectorAll(".count").forEach(function (el) {
      var to = Number(el.dataset.to), start = null;
      if (REDUCED) { el.textContent = to; return; }
      function step(ts) {
        if (!start) start = ts;
        var k = Math.min((ts - start) / 1100, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      setTimeout(function () { el.textContent = to; }, 1300); // garantiza el valor final
    });
  }
  function setupTyped() {
    clearTimeout(typedTimer);
    var el = $("typed"), roles = (C.hero.roles || []).map(t);
    if (!el || !roles.length) return;
    if (REDUCED) { el.textContent = roles[0]; return; }
    var r = 0, i = 0, del = false;
    (function tick() {
      var word = roles[r];
      i += del ? -1 : 1;
      el.textContent = word.slice(0, i);
      var wait = del ? 35 : 70;
      if (!del && i === word.length) { del = true; wait = 1800; }
      else if (del && i === 0) { del = false; r = (r + 1) % roles.length; wait = 300; }
      typedTimer = setTimeout(tick, wait);
    })();
  }
  /* Cinta de tecnologías: avanza sola, sin huecos, y se puede arrastrar con el ratón o el dedo */
  function setupBelt() {
    cancelAnimationFrame(beltRAF);
    var belt = document.querySelector(".belt");
    if (!belt) return;
    var track = belt.querySelector(".belt-track"), first = track.firstElementChild;
    var x = 0, last = 0, drag = null, hover = false, SPEED = REDUCED ? 0 : 38; // px por segundo
    function fill(w) { // repite la lista hasta cubrir el ancho + una copia extra
      var need = Math.ceil(belt.offsetWidth / w) + 1;
      while (track.children.length < need) {
        var c = first.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c);
      }
    }
    function frame(ts) {
      var w = first.offsetWidth, dt = last ? Math.min((ts - last) / 1000, .1) : 0;
      last = ts;
      if (w) {
        fill(w);
        if (!drag && !hover) x += SPEED * dt;
        x = ((x % w) + w) % w;
        track.style.transform = "translate3d(" + (-x) + "px,0,0)";
      }
      beltRAF = requestAnimationFrame(frame);
    }
    belt.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
    belt.addEventListener("pointerleave", function () { hover = false; });
    belt.addEventListener("pointerdown", function (e) {
      drag = { start: e.clientX, from: x };
      belt.setPointerCapture(e.pointerId); belt.classList.add("is-dragging");
    });
    belt.addEventListener("pointermove", function (e) { if (drag) x = drag.from - (e.clientX - drag.start); });
    function end() { drag = null; belt.classList.remove("is-dragging"); }
    belt.addEventListener("pointerup", end);
    belt.addEventListener("pointercancel", end);
    belt.addEventListener("dragstart", function (e) { e.preventDefault(); });
    beltRAF = requestAnimationFrame(frame);
  }
  /* Brillo suave que sigue al ratón dentro de las tarjetas */
  var GLOW = ".xp-panels, .layer, .edu-card, .pj-facts, .pj-card";
  function setupGlow() {
    document.querySelectorAll(GLOW).forEach(function (el) { el.classList.add("glow"); });
  }
  /* Efectos con el ratón (solo con ratón y sin "reducir movimiento"):
     - luz suave de fondo que sigue al cursor con un poco de retraso
     - la foto de la portada se mueve en capas (paralaje)
     - las capturas de proyectos se inclinan levemente hacia el cursor
     - los botones principales se acercan un poco al cursor (efecto imán) */
  var FX = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !REDUCED;
  if (window.matchMedia("(hover: hover)").matches) {
    var spot = $("spotlight"), pos = { x: -999, y: -999 }, cur = { x: -999, y: -999 }, fxRAF = 0, hero = { x: 0, y: 0, tx: 0, ty: 0 };
    var MAG = ".btn-primary, .btn-outline, .hero-social a, .footer-social a";
    function fxFrame() {
      cur.x += (pos.x - cur.x) * .12; cur.y += (pos.y - cur.y) * .12;
      hero.x += (hero.tx - hero.x) * .08; hero.y += (hero.ty - hero.y) * .08;
      if (spot) spot.style.transform = "translate3d(" + cur.x + "px," + cur.y + "px,0)";
      var h = $("home");
      if (h) { h.style.setProperty("--hx", hero.x.toFixed(3)); h.style.setProperty("--hy", hero.y.toFixed(3)); }
      var still = Math.abs(pos.x - cur.x) < .3 && Math.abs(pos.y - cur.y) < .3 && Math.abs(hero.tx - hero.x) < .002 && Math.abs(hero.ty - hero.y) < .002;
      fxRAF = still ? 0 : requestAnimationFrame(fxFrame);
    }
    function kick() { if (!fxRAF) fxRAF = requestAnimationFrame(fxFrame); }
    var magEl = null;
    function releaseMag() { if (magEl) { magEl.style.removeProperty("--tx"); magEl.style.removeProperty("--ty"); magEl = null; } }
    var tiltEl = null;
    function releaseTilt() { if (tiltEl) { tiltEl.style.removeProperty("--rx"); tiltEl.style.removeProperty("--ry"); tiltEl = null; } }
    document.addEventListener("pointermove", function (e) {
      var t = e.target.closest ? e.target : null;
      // brillo dentro de las tarjetas
      var el = t && t.closest(".glow");
      if (el) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px");
        el.style.setProperty("--my", (e.clientY - r.top) + "px");
      }
      if (!FX || e.pointerType !== "mouse") return;
      // luz de fondo
      if (spot && !spot.classList.contains("on")) { cur.x = e.clientX; cur.y = e.clientY; spot.classList.add("on"); }
      pos.x = e.clientX; pos.y = e.clientY;
      // paralaje de la portada
      var h = $("home");
      if (h) {
        var hr = h.getBoundingClientRect();
        if (e.clientY < hr.bottom) {
          hero.tx = Math.max(-1, Math.min(1, (e.clientX - hr.left) / hr.width * 2 - 1));
          hero.ty = Math.max(-1, Math.min(1, (e.clientY - hr.top) / hr.height * 2 - 1));
        } else { hero.tx = 0; hero.ty = 0; }
      }
      // inclinación de capturas
      var sh = t && t.closest(".pj-row, .pj-card, .pj-cover");
      sh = sh && sh.querySelector(".shot");
      if (sh !== tiltEl) releaseTilt();
      if (sh) {
        var sr = sh.getBoundingClientRect(), px = (e.clientX - sr.left) / sr.width - .5, py = (e.clientY - sr.top) / sr.height - .5;
        sh.style.setProperty("--ry", (Math.max(-.5, Math.min(.5, px)) * 7).toFixed(2) + "deg");
        sh.style.setProperty("--rx", (Math.max(-.5, Math.min(.5, py)) * -7).toFixed(2) + "deg");
        tiltEl = sh;
      }
      // efecto imán en botones
      var m = t && t.closest(MAG);
      if (m !== magEl) releaseMag();
      if (m) {
        var mr = m.getBoundingClientRect();
        var dx = (e.clientX - mr.left) / mr.width - .5, dy = (e.clientY - mr.top) / mr.height - .5; // de -0,5 a 0,5
        m.style.setProperty("--tx", (dx * 10).toFixed(1) + "px"); // como mucho 5 px
        m.style.setProperty("--ty", (dy * 8).toFixed(1) + "px");  // como mucho 4 px
        magEl = m;
      }
      kick();
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", function () {
      if (spot) spot.classList.remove("on");
      hero.tx = 0; hero.ty = 0; releaseMag(); releaseTilt(); kick();
    });
  }
  function setupActiveNav() {
    if (!("IntersectionObserver" in window)) return;
    if (navIO) navIO.disconnect();
    navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        document.querySelectorAll("[data-nav]").forEach(function (a) {
          var on = a.getAttribute("data-nav") === en.target.id;
          a.classList.toggle("is-active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    NAV.forEach(function (id) { navIO.observe($(id)); });
  }

  /* ---------- idioma y tema ---------- */
  function applyMeta() {
    document.title = current ? t(current.title) + " · Alejandro Carballo" : t(C.ui.meta.title);
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute("content", current ? t(current.description) : t(C.ui.meta.description));
    document.querySelectorAll("[data-t]").forEach(function (el) {
      var v = el.getAttribute("data-t").split(".").reduce(function (o, k) { return o && o[k]; }, C);
      el.textContent = t(v);
    });
    var lb = $("lang-toggle");
    lb.setAttribute("aria-label", t(C.ui.langSwitch)); lb.setAttribute("title", t(C.ui.langSwitch));
    lb.querySelectorAll("[data-lang]").forEach(function (s) { s.classList.toggle("is-active", s.getAttribute("data-lang") === lang); });
    $("menu-toggle").setAttribute("aria-label", t(C.ui.menu));
    updateThemeLabel();
  }
  function updateThemeLabel() {
    var dark = root.getAttribute("data-theme") === "dark";
    var label = t(dark ? C.ui.themeToLight : C.ui.themeToDark), b = $("theme-toggle");
    b.setAttribute("aria-label", label); b.setAttribute("title", label);
  }
  $("lang-toggle").addEventListener("click", function () {
    lang = lang === "es" ? "en" : "es";
    root.setAttribute("lang", lang); store("lang", lang);
    var url = new URL(location.href);
    if (url.searchParams.has("lang")) { url.searchParams.set("lang", lang); history.replaceState(null, "", url); }
    renderAll();
  });
  $("theme-toggle").addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next); store("theme", next); updateThemeLabel();
  });
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  if (mq.addEventListener) mq.addEventListener("change", function (e) {
    var saved = null; try { saved = localStorage.getItem("theme"); } catch (err) {}
    if (!saved) { root.setAttribute("data-theme", e.matches ? "dark" : "light"); updateThemeLabel(); }
  });

  /* ---------- menú móvil y barra al hacer scroll ---------- */
  var nav = $("navbar"), menuBtn = $("menu-toggle");
  function setMenu(open) { nav.classList.toggle("menu-open", open); menuBtn.setAttribute("aria-expanded", String(open)); }
  menuBtn.addEventListener("click", function () { setMenu(!nav.classList.contains("menu-open")); });
  $("mobile-menu").addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); closeContact(); } });
  function onScroll() { nav.classList.toggle("is-scrolled", window.scrollY > 10); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function renderAll() {
    renderNav();
    if (PAGE === "project") {
      renderProjectPage(); renderFooter();
      applyMeta(); setupReveal(); setupGlow();
      return;
    }
    renderHero(); renderAbout(); renderExperience(); renderProjects();
    renderStack(); renderEducation(); renderServices(); renderContact(); renderChat(); renderFooter();
    applyContactState();
    applyMeta(); setupReveal(); setupTyped(); setupBelt(); setupGlow(); setupActiveNav();
  }
  if (PAGE === "project") {
    current = findProject();
    if (!current) { location.replace("index.html#projects"); return; }
  }
  setupContactModal();
  renderAll();
  if (location.hash === "#contact") openContact(null);
})();
