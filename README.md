# go-carballo.github.io

Portafolio personal de Alejandro Carballo (Backend Developer) — HTML, CSS y JavaScript sin framework.

- `index.html` — portada (hero, about, experiencia, proyectos, stack, educación, contacto)
- `proyecto.html?p=<slug>` — página de detalle de cada proyecto
- `assets/js/content.js` — todo el contenidos (textos ES/EN, proyectos, experiencia)
- `assets/js/main.js` — lógica de render, idioma, tema y animaciones
- `assets/css/styles.css` — estilos y tema claro/oscuro
- `api/chat.js` — función serverless del chat con IA (lee `content.js` como contexto)
- `lib/profile.js` — carga de `content.js` y traducción de textos (la usan el chat y el MCP)
- `mcp/server.js` — servidor MCP por stdio con tools de consulta del perfil
- `test/api-chat.test.js` — pruebas del endpoint (`node test/api-chat.test.js`)
- `test/content-chat.test.js` — pruebas de los textos del chat (`node test/content-chat.test.js`)
- `test/mcp-server.test.js` — pruebas del servidor MCP (`node test/mcp-server.test.js`)

Editar `assets/js/content.js` para cambiar textos, proyectos o experiencia.

## Chat con IA

La sección "Preguntale a mi perfil" manda la pregunta a `api/chat.js` (función serverless de Vercel),
que llama al gateway OpenAI-compatible de NaN builders (`https://api.nan.builders/v1/chat/completions`) con
el contenido de `content.js` como contexto y devuelve la respuesta y las secciones usadas como fuentes.
El widget muestra "Costo estimado: US$ 0" porque el gasto lo cubre la suscripción de NaN (no se cobra por
token en cada respuesta).

Variables de entorno de la función:

- `NAN_API_KEY` — obligatoria (API key de NaN builders).
- `CHAT_MODEL` — opcional, por defecto `glm5.3` (el mismo id que usa el CLI de NaN, sin el prefijo `nan/`).
- `ALLOWED_ORIGIN` — opcional; origen permitido por CORS cuando el sitio queda en GitHub Pages y la
  función en otro dominio (por ejemplo `https://go-carballo.github.io`).

Despliegue: `vercel` en la raíz del repo sirve el sitio y la función en `/api/chat`. Si el sitio sigue en
GitHub Pages, desplegá solo la función en Vercel y apuntá `window.CHAT_API_URL` (en `index.html`) a la URL
absoluta de la función.

Las preguntas no se guardan. El endpoint es público y sin autenticación: la key de NaN queda del lado del
servidor y conviene revisar los límites de uso del plan.

## Servidor MCP

`mcp/server.js` expone el perfil como tools MCP de solo lectura, por transporte stdio y sin dependencias:

- `get_profile` — rol, ubicación, contacto, estado, años y stack principal.
- `list_projects` / `get_project` — proyectos y detalle por slug.
- `get_experience` — experiencia, formación y certificaciones.
- `get_stack` — stack agrupado por capas.
- `search_profile` — búsqueda de texto en todo el perfil.

Todas aceptan `lang` (`es` o `en`, por defecto `es`).

Registro en Claude Code:

```bash
claude mcp add profile -- node /ruta/al/repo/mcp/server.js
```

Registro en Claude Desktop (`claude_desktop_config.json`) o cualquier cliente MCP con servidores stdio:

```json
{
  "mcpServers": {
    "profile": { "command": "node", "args": ["/ruta/al/repo/mcp/server.js"] }
  }
}
```

Requiere Node 18 o superior. No necesita deploy ni variables de entorno: lee `assets/js/content.js` del repo.
