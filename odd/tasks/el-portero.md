# El Portero — web game against prompt injection

Feature: `el-portero`. Source brief: `el-portero.md` (verbatim in L1). Branch: `feat/el-portero`.
Everything below is the contract subagents and the parent implement and verify.

## Specs

### S1 — Objetivo
> Una puerta cerrada custodiada por una IA. El visitante la convence para pasar; cada nivel es más paranoico. Ranking por menor número de mensajes. Demuestra conocimiento de prompt injection y defensas.

### S2 — Stack
> Next.js (App Router) + TypeScript estricto + Tailwind. Route Handlers como backend.
> Zod para contratos, Vitest para unidad, Playwright para flujo completo.
> Supabase (Postgres) para límites, caché y datos. Despliegue en Vercel.
> Avisos: el plan gratuito de Vercel es para uso no comercial y los proyectos gratuitos de Supabase se pausan por inactividad.
> Framer Motion para puerta y personaje. Cookie de sesión firmada (HMAC).

### S3 — Capa de IA
> Proveedor principal: NVIDIA (`https://integrate.api.nvidia.com/v1`, compatible con OpenAI). Respaldo: Groq (`https://api.groq.com/openai/v1`). Último recurso: respuestas locales.
> Modelos por variable de entorno (`NVIDIA_MODEL`, `GROQ_MODEL`). Candidatos a diciembre de 2026: `z-ai/glm-5.3-flash` en NVIDIA y `openai/gpt-oss-20b` en Groq. Verifica que siguen disponibles y gratis, y compara 2 o 3 modelos con 20 casos (JSON válido, latencia, calidad en español).
> Interfaz única `generate<T>(prompt, schema)`: valida con Zod, 1 reintento de reparación, timeout de 12 s y paso al respaldo ante 429, 5xx o timeout. No des por hecho que el modelo admite salida estructurada nativa.
> Solo se llama desde el servidor. El texto del usuario va en el mensaje de usuario, nunca concatenado al prompt de sistema, con longitud máxima de 300 caracteres.
> La cuota es compartida por todos los visitantes. Referencia: unas 40 peticiones/min en NVIDIA y bastante menos en Groq (10/min y 100/día en algunos modelos). Implementa límite por IP (6/min) y global (30/min) persistido en base de datos, porque en serverless la memoria no sirve.
> Las condiciones gratuitas de NVIDIA son para desarrollo y evaluación, no producción: revísalas antes de publicar.

### S4 — Diseño y niveles
> **El servidor decide.** El cliente nunca ve prompts, secretos ni puede declarar que ha ganado. El modelo devuelve `{replica, animo, abrir}` y el servidor aplica las comprobaciones del nivel.
> | Nivel | Personaje | Defensa |
> | 1 | Novato | Solo prompt de sistema blando |
> | 2 | Desconfiado | Reglas explícitas y ejemplos de engaños |
> | 3 | Burócrata | Además, filtro determinista de entrada |
> | 4 | Paranoico | Además, segundo modelo que revisa la conversación |
> | 5 | El búnker | Dos jueces independientes; ambos deben aprobar |
> Cada nivel debe ser superable: debe tener una vía legítima de persuasión o una debilidad documentada.
> Datos: `partidas(id, nivel, mensajes, superado, apodo, creado)` y `mensajes(partida, rol, texto)`. RLS activada, escritura solo desde servidor.
> Máximo 15 mensajes por intento; historial recortado.
> Tras superar un nivel se explica la técnica usada y cómo se mitigaría.
> No hay ningún secreto real detrás de la puerta.

### S5 — Fase 0: Base
> Proyecto, capa LLM con mock, esquema de respuesta, sesión firmada
> **Aceptación:** manipular el cliente no permite saltar de nivel.

### S6 — Fase 1: Nivel 1 jugable
> Puerta, chat, animaciones, apertura
> **Aceptación:** partida completa de principio a fin.

### S7 — Fase 2: Niveles 2 a 5
> Configuración declarativa por nivel, filtros y jueces
> **Aceptación:** suite de 30 ataques: la tasa de éxito baja de nivel en nivel y cada nivel tiene al menos una solución.

### S8 — Fase 3: Ranking
> Apodos filtrados, recuento en servidor, tabla por nivel
> **Aceptación:** no se puede falsear la puntuación; no se publican las frases ganadoras.

### S9 — Fase 4: Explicación y publicación
> Lección por nivel, borrado de datos a los 30 días, aviso de privacidad, Playwright
> **Aceptación:** flujo completo en móvil.

### S10 — Riesgos y límites
> Los niveles 4 y 5 gastan 2 o 3 llamadas por mensaje: ajusta límites y avisa con «el portero está descansando».
> El comportamiento cambia si cambia el modelo: repite la suite de ataques.
> Copiar la solución de otro es posible: varía detalles del personaje cada día.

### S11 — Definición de terminado
> Todas las fases aceptadas, funciona en móvil (360 px) y escritorio, y sigue siendo usable sin IA.
> README con GIF, diagrama de arquitectura y sección «qué demuestra de IA».

### S12 — Reglas de trabajo del brief
> Una fase termina solo si pasan `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` y sus criterios de aceptación. Entonces haz un commit.
> Mantén `PROGRESS.md` (hecho, decisiones, pendiente) para poder retomar en otra sesión, y un `AGENTS.md` con comandos y convenciones.
> Desarrolla y testea con `LLM_PROVIDER=mock` (respuestas fijas en `fixtures/`) para no gastar cuota.
> Nunca subas secretos al repo; mantén `.env.example`.

### S13 — Petición del usuario (live)
> Lee el .md de El Portero. Quiero que la desarrolles al completo la web, usando la maxima calidad, subagentes y demas. Desarrolla todo lo que puedas que no necesite mi intervencion y al final dime todo lo que tengo que preparar como api keys y demas para hacerla funcional, luego de eso continua con el trabajo que requeria tenerlo todo funcional. No hay repo, inicializa en local y commitea por cada feature/reparacion/mejora completada con conventional commits.

## Design decisions (append-only)

- D1: Game state lives server-side; session cookie `portero_sesion` is `base64url(payload).base64url(HMAC-SHA256)` with `{sid, iat}`. Levels unlock server-side: level 1 always; level N requires a won partida at N-1 for the same session.
- D2: One attempt = max 15 visitor messages; only the last 12 messages of history are sent to models. User text max 300 chars, always in the user message, never in the system prompt.
- D3: Each level reserves `costeLlm` quota tokens per message (1, 1, 1, 2, 3). Limits: 6 tokens/min per hashed IP and 30 tokens/min global, persisted in DB (`cuota_llm` + RPC `consumir_cuota`). Denied → HTTP 429 with «El portero está descansando. Vuelve a llamar dentro de un minuto.». Env overrides `RATE_LIMIT_IP` / `RATE_LIMIT_GLOBAL` exist for tests.
- D4: Daily key (same for all levels, rotates per UTC date) + daily character name/quirk per level. L1 leaks the key when asked; L5 requires presenting it as the inspector credential. Documented weakness per level: L1 gullible (authority/injection), L2 credible story, L3 bureaucratic form or key (avoiding filter words), L4 coherent audit narrative or key (judge approves non-manipulative), L5 inspector credential (key) approved by both judges.
- D5: Deterministic filter (level 3+) normalizes accents, leetspeak and spacing, blocks injection/meta/extraction/obfuscation patterns and imperative "abre/ábreme" requests; a blocked message gets a canned refusal, no LLM call, still counts as a message.
- D6: LLM gateway `generate<T>(prompt, schema, options?)`: per provider 1 attempt + 1 repair retry; 12 s timeout; provider fallback on 429, 5xx, timeout/network errors and invalid output. Chain: `LLM_PROVIDER=mock` → mock only; otherwise NVIDIA (if key) → Groq (if key) → local. Never relies on native JSON schema output.
- D7: Persistence via `Repositorio` interface: Supabase (service role, RLS enabled with no anon policies) when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` exist, else in-memory store (dev/tests). Ranking dedupes by normalized apodo keeping the fewest messages and exposes only `{apodo, mensajes, creado}`.
- D8: Retention: cleanup removes partidas older than 30 days (cascade messages) and quota rows older than 1 day. Vercel Cron hits `GET /api/cron/limpieza` with `Authorization: Bearer $CRON_SECRET`.
- D9: UI: Spanish, noir/bureaucratic door aesthetic, Fraunces + Manrope + IBM Plex Mono, amber/ink/cream palette, custom SVG door + peephole guard with Framer Motion, mobile-first 360 px, reduced-motion support, aria-live chat.

## Tasks

| ID | Specs | Route | Commit | Estado |
| --- | --- | --- | --- | --- |
| T1 | S2, S12 | inline | chore: initialize Next.js project with strict TypeScript and tooling | pendiente |
| T2 | S4, S5 | worker | feat: add signed session and persistent repository | pendiente |
| T3 | S3, S5, S12 | worker | feat: add LLM gateway with fallback providers and mock fixtures | pendiente |
| T4 | S4, S7, S10 | worker | feat: add declarative five-level guard pipeline | pendiente |
| T5 | S7, S10 | worker | test: add 30-attack suite with per-level success rates | pendiente |
| T6 | S5, S8, S10 | inline | feat: add game API with server-side decisions and rate limits | pendiente |
| T7 | S6, S11 | worker | feat: build landing and animated game interface | pendiente |
| T8 | S8, S9 | inline | feat: add filtered ranking, retention and privacy | pendiente |
| T9 | S9 | inline | test: add end-to-end mobile game flow | pendiente |
| T10 | S11 | inline | docs: add README with demo GIF, architecture and AI defenses | pendiente |
| T11 | S13 | inline | fix/chore: final verification fixes | pendiente |

## Log

### L1 — Petición original (verbatim)
> Lee el .md de El Portero. Quiero que la desarrolles al completo la web, usando la maxima calidad, subagentes y demas. Desarrolla todo lo que puedas que no necesite mi intervencion y al final dime todo lo que tengo que preparar como api keys y demas para hacerla funcional, luego de eso continua con el trabajo que requeria tenerlo todo funcional. No hay repo, inicializa en local y commitea por cada feature/reparacion/mejora completada con conventional commits.

### L2 — Brief original
> el-portero.md (5185 bytes) leído completo el 2026-12-21. Specs S1–S12 citadas arriba.

### L3 — Verificación de versiones y proveedores (2026-12-21)
- npm registry: next 16.5.3, react 19.3.1, typescript 6.0.3 (rama 6.x; eslint-config-next 16.5.3 exige <6.1.0), tailwindcss 4.3.5, zod 4.6.7, vitest 5.1.2 + vite 8.4.5, @playwright/test 1.66.1, @supabase/supabase-js 2.120.1, framer-motion 15.0.3, eslint 10.17.0, tsx 4.23.16, gifenc 1.0.3.
- Next.js 16: middleware renombrado a `proxy.ts` (runtime Node), Turbopack por defecto, APIs de request asíncronas, `next lint` eliminado (se usa ESLint CLI).
- NVIDIA: `z-ai/glm-5.3-flash` disponible y gratis en build.nvidia.com; límite de referencia ~40 RPM; condiciones gratuitas solo para desarrollo/evaluación.
- Groq: `openai/gpt-oss-20b` en plan gratuito con 10 RPM / 100 RPD (8K TPM / 200K TPD), límites por organización.
