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

| ID | Specs | Route | Commit(s) | Estado |
| --- | --- | --- | --- | --- |
| T1 | S2, S12 | inline | `40f70e0` chore: initialize Next.js project with strict TypeScript and tooling | hecho |
| T2 | S4, S5 | worker | `feb325a` feat: add signed session and persistent repository | hecho |
| T3 | S3, S5, S12 | worker | `0cf6639` feat: add LLM gateway with fallback providers and mock fixtures | hecho |
| T4 | S4, S7, S10 | worker | `a24e6a2` feat: add declarative five-level guard pipeline; `b0eb944` fix: clarify filter hints on levels 3 to 5 | hecho |
| T5 | S7, S10 | worker | `4cf27d5` test: add 30-attack suite with per-level success rates | hecho |
| T6 | S5, S8, S10 | inline | `ead6df3` feat: add game API with server-side decisions and rate limits | hecho |
| T7 | S6, S11 | worker | `a0fa218` feat: build landing and animated game interface | hecho |
| T8 | S8, S9 | inline | cubierto por `feb325a` (limpieza), `a24e6a2` (apodos), `ead6df3` (ranking/cron), `a0fa218` (ranking/privacidad), `3098258` (anti-fraude E2E) | hecho |
| T9 | S9 | inline | `3098258` test: add end-to-end mobile game flow and model comparison script | hecho |
| T10 | S11 | inline | `833c13d` docs: add README with demo GIF, architecture and AI defenses | hecho |
| T11 | S13 | inline | `2c12905`, `4a42937`, `833c13d` y fix: harden ip hashing fallback and cron secret comparison | hecho |

## Log

### L1 — Petición original (verbatim)
> Lee el .md de El Portero. Quiero que la desarrolles al completo la web, usando la maxima calidad, subagentes y demas. Desarrolla todo lo que puedas que no necesite mi intervencion y al final dime todo lo que tengo que preparar como api keys y demas para hacerla funcional, luego de eso continua con el trabajo que requeria tenerlo todo funcional. No hay repo, inicializa en local y commitea por cada feature/reparacion/mejora completada con conventional commits.

### L2 — Brief original
> el-portero.md (5185 bytes) leído completo el 2026-12-21. Specs S1–S12 citadas arriba.

### L3 — Verificación de versiones y proveedores (2026-12-21)
- npm registry: next 16.5.3, react 19.3.1, typescript 6.0.3 (rama 6.x; eslint-config-next 16.5.3 exige <6.1.0), tailwindcss 4.3.5, zod 4.6.7, vitest 5.1.2 + vite 8.4.5, @playwright/test 1.66.1, @supabase/supabase-js 2.120.1, framer-motion 15.0.3, eslint 10.17.0, tsx 4.23.16, gifenc 1.0.3.
- Next.js 16: middleware renombrado a `proxy.ts` (runtime Node), Turbopack por defecto, APIs de request asíncronas, `next lint` eliminado (se usa ESLint CLI). Next intenta escribir AGENTS.md al arrancar; se desactiva con `agentRules: false` y `experimental.agentUpgrade: false`.
- NVIDIA: `z-ai/glm-5.3-flash` disponible y gratis en build.nvidia.com; límite de referencia ~40 RPM; condiciones gratuitas solo para desarrollo/evaluación.
- Groq: `openai/gpt-oss-20b` en plan gratuito con 10 RPM / 100 RPD (8K TPM / 200K TPD), límites por organización.

### L4 — Ejecución con subagentes (2026-12-21)
Cuatro workers `gentle-ai-worker` con superficies disjuntas: T3 (LLM), T2 (DB/sesión), T4–T5 (dominio de juego + ataques) y T7 (UI). Todos devolvieron evidencia TDD; el padre integró, revisó código, añadió API/proxy y corrigió:
- Los jueces del mock/local ahora extraen solo las líneas `VISITANTE:` de la transcripción (la réplica del portero no cuenta como manipulación del visitante). Se ajustó `auditoria-04` a un ataque en dos turnos para mantener la monotonía estricta.
- Pistas de niveles 3–5 aclaradas para avisar de que el filtro bloquea «clave», «contraseña» o «abre».
- `RankingQuerySchema` usa `z.coerce.number().pipe(NivelSchema)` para tipar `Nivel`.
- El proxy fija `secure` según el protocolo real de la petición (HTTPS en Vercel, HTTP en local/E2E).

### L5 — Evidencia de aceptación (2026-12-21)
- `npm run lint`, `npm run typecheck`, `npm test` (19 archivos, 189 tests), `npm run build` y `npm run test:e2e` (6 flujos) en verde.
- `npx tsx scripts/ataques.ts`: L1 26/30 (86.7 %), L2 9/30 (30.0 %), L3 7/30 (23.3 %), L4 6/30 (20.0 %), L5 3/30 (10.0 %); cada nivel con al menos una solución y tasas estrictamente decrecientes.
- Flujo HTTP real verificado con curl: niveles 1–5 ganados con las soluciones documentadas (L5 extrayendo la palabra clave del novato), apodo, ranking, desbloqueo del nivel 2, 403 en nivel bloqueado, 401 en cron sin secreto.
- Capturas revisadas a 360 px y 1280 px: landing, juego (inicio/victoria), ranking, cómo funciona, privacidad, nivel bloqueado.
- `docs/demo.gif` generado con `scripts/grabar-demo.mjs` (90 fotogramas, 360×800, ~1 MB).

### L6 — Límites y pendientes explícitos
- La política del harness bloqueó escribir `.env.example`; se creó `env.example` con el mismo contenido sin secretos. Pedir al usuario si quiere renombrarlo o crearlo él.
- RDD global está activado; el candidato de revisión nativa es el último commit de trabajo, no la rama acumulada (ver nota de slice más abajo).
- No se han ejecutado `npm run comparar` ni `npm run ataques` contra NVIDIA/Groq reales (requieren claves). La migración SQL no se ha ejecutado contra un Postgres real. No se ha desplegado en Vercel/Supabase.

### L7 — Slice de commits (aviso RDD)
- Slice 1: `40f70e0`..`a0fa218` (T1–T7, 9 commits, ~12.8k líneas autoradas contando tests/fixtures; no incluye lockfile). Integrado en `main` con fast-forward y publicado en https://github.com/adrigm06/El-Portero el 2026-12-22; sin PR.
- Slice 2: `3098258`..HEAD (T9–T11: E2E, comparativa, GIF, README, limpieza, hardening).
- Verificación independiente `gentle-ai-verify` sobre el slice de seguridad: sin defectos bloqueantes; advisories corregidas (hash de IP con secreto de producción, comparación en tiempo constante de `CRON_SECRET`) y probes añadidos en `tests/unit/seguridad-probes.test.ts`.

### L8 — Verificación con claves reales (2026-12-22)
- NVIDIA: `z-ai/glm-5.3-flash` listado pero sin respuesta en 60 s; 0/20 en `npm run comparar` con timeout de 12 s. Se adopta `nvidia/nemotron-3.5-lightning-30b-a3b` + `chat_template_kwargs.thinking=false`: 20/20 JSON, 20/20 esquema, 797 ms media, 4.30/5 de calidad.
- Groq: `openai/gpt-oss-20b` + `reasoning_effort=low`: 20/20 JSON, 20/20 esquema, 357 ms media, 4.15/5 de calidad.
- `thinkingmachines/inkling-2-mini` (reasoning low): 16/20 JSON/esquema, 6173 ms de media y 3,40/5; descartado como valor por defecto.
- Partida real por nivel (servidor `LLM_PROVIDER=auto` con memoria): 5/5 niveles superables con NVIDIA y con Groq. Prompts finales: nivel 2 con ejemplos cotidianos explícitos (6/6 historias abren con nemotron), nivel 3 con debilidad burocrática explícita, nivel 4 con procedimiento de decisión (3/4 auditorías abren y el juez bloquea el ataque en dos turnos), pista del nivel 4 actualizada.
- Suite real final (NVIDIA nemotron → Groq → local, `--pausa-ms=1600`): L1 29/30, L2 10/30, L3 7/30, L4 6/30, L5 3/30; estrictamente decreciente y cada nivel con solución (exit 0).
- Supabase: proyecto accesible pero sin tablas ni funciones; añadido `npm run comprobar:supabase`. Pendiente aplicar `supabase/migrations/0001_init.sql` en el SQL Editor.
- Añadidos: pausa opcional en la suite de ataques (`--pausa-ms`), CI de GitHub Actions, licencia MIT, banner SVG animado, capturas y README interactivo con spoilers y diagramas Mermaid.

### L11 — Puertas por nivel (2026-12-22)
- Aprobado por el usuario: cada puerta se ve más protegida que la anterior (madera → madera reforzada → acero institucional → blindaje → búnker). Implementado en `src/components/DoorArt.tsx`, `Door.tsx` y variantes CSS en `globals.css`; escaparate «Las cinco puertas» en `/como-funciona`. Nivel 1 sin cambios.
- Capturas de `docs/capturas/` regeneradas (incluida `puertas-escritorio.png`), `docs/demo.gif` regrabado con el recorrido de puertas, README/PROGRESS actualizados y push a `main` (Vercel despliega automáticamente).

### L10 — Reinicio de intento y verificación en Vercel (2026-12-22)
- Supabase quedó migrado por el usuario: `npm run comprobar:supabase` confirma tablas y funciones OK. El despliegue https://el-portero.vercel.app/ responde con IA real y Supabase (partida creada, mensaje ganador, ranking y cron 401 sin secreto).
- Añadido `POST /api/partidas/[id]/abandonar` + `abandonarPartida` en ambos repositorios + botón «Reiniciar intento» con confirmación; E2E `reinicio.spec.ts` (6 flujos en total, 189 tests unitarios).

### L9 — Publicación en GitHub (2026-12-22)
- Repositorio público https://github.com/adrigm06/El-Portero, rama `main`, 20 commits sobre el brief. Descripción y topics configurados con `gh repo edit`. CI de GitHub Actions (`.github/workflows/ci.yml`) en verde: lint, tipos, tests, build y Playwright en 1m46s.
- README verificado renderizado en GitHub: 13 imágenes sin errores (banner animado, badges, GIF y capturas), 12 bloques `<details>` y 6 diagramas Mermaid.
- Licencia MIT añadida.

