# AGENTS.md — El Portero

## Comandos

- `npm run dev` — servidor de desarrollo (usa `LLM_PROVIDER=mock` en `.env.local` para no gastar cuota).
- `npm run lint` — ESLint 10 (flat config).
- `npm run typecheck` — `next typegen && tsc --noEmit`.
- `npm test` — Vitest: 19 archivos, 186 tests (unidad e integración con proveedor mock).
- `npm run build` — build de producción con Turbopack.
- `npm run test:e2e` — Playwright: 5 flujos (móvil 360 px y escritorio); compila y arranca con `LLM_PROVIDER=mock`.
- `npm run ataques` — suite de 30 ataques contra la cadena configurada (`LLM_PROVIDER=mock` por defecto; con claves, `LLM_PROVIDER=auto`).
- `npm run comparar` — comparativa de 20 casos con 2–3 modelos (requiere `NVIDIA_API_KEY` y/o `GROQ_API_KEY`). Acepta `--proveedor=`, `--modelo=` y `--pausa-ms=`.
- `npm run comprobar:supabase` — comprueba claves y si la migración SQL está aplicada en Supabase (sin imprimir secretos).
- `npm run demo:gif` — regraba `docs/demo.gif` contra un servidor con `LLM_PROVIDER=mock` (requiere `ffmpeg`).

## Convenciones

- TypeScript estricto, sin `any` implícito. Alias `@/` → `src/`.
- Next.js 16 App Router: `proxy.ts` (no `middleware.ts`), `cookies()`, `params` y `searchParams` son asíncronos. `agentRules: false` evita que Next modifique este archivo.
- **El servidor decide**: el cliente nunca declara victoria, nunca ve prompts, claves ni motivos de los jueces. Los Route Handlers validan con Zod estricto y aplican las comprobaciones del nivel.
- El texto del usuario (máx. 300 caracteres) viaja siempre en el mensaje `user`, nunca concatenado al prompt de sistema; el historial se recorta a 12 mensajes.
- La capa LLM se usa solo desde el servidor: `src/lib/llm` (`generate<T>(prompt, schema)`), con 1 reintento de reparación, timeout de 12 s y cadena NVIDIA → Groq → local. No se envía `response_format`. Modelo NVIDIA por defecto: `nvidia/nemotron-3.5-lightning-30b-a3b` con `chat_template_kwargs.thinking=false`; Groq: `openai/gpt-oss-20b` con `reasoning_effort=low`.
- Persistencia a través de `Repositorio` (`src/lib/db`): Supabase si hay variables de entorno; si no, memoria (solo desarrollo/tests).
- Límites de cuota: 6 tokens/min por IP (hash) y 30/min global; cada mensaje reserva `costeLlm` (1, 1, 1, 2, 3). Denegado → 429 con «El portero está descansando. Vuelve a llamar dentro de un minuto.».
- Datos personales: sin cuentas; solo cookie de sesión firmada, mensajes de la partida y hash de IP. Borrado a los 30 días vía `/api/cron/limpieza` con `CRON_SECRET`.
- UI en español neutro, móvil primero (360 px), animaciones con Framer Motion respetando `prefers-reduced-motion`, chat con `aria-live`.
- Tests: Vitest para unidad (`tests/unit`, 19 archivos, 186 tests), Playwright para flujo completo (`tests/e2e`, 5 flujos). Con `LLM_PROVIDER=mock` las respuestas salen de `fixtures/mock.json`. Los tests E2E usan `x-forwarded-for` por contexto para aislar cubos de cuota y fuerzan `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` vacíos para usar memoria.
- Commits: Conventional Commits por feature/reparación/mejora. Nunca commitear secretos; `env.example` documenta todas las variables (la política del harness bloquea rutas `.env*`; renombrar a `.env.example` si se desea).

## Variables de entorno

Ver README → "Variables de entorno" y `env.example`.

## Mapa

- `src/app` — páginas y Route Handlers (`/api/progreso`, `/api/partidas`, `/api/partidas/[id]/mensaje`, `/api/partidas/[id]/apodo`, `/api/ranking`, `/api/cron/limpieza`).
- `src/components` — UI (puerta, personaje, chat, ranking, lección).
- `src/lib/llm` — gateway `generate<T>` + proveedores (NVIDIA, Groq, local, mock).
- `src/lib/game` — filtro determinista, pipeline de niveles, técnicas, prompts.
- `src/lib/niveles.ts`, `src/lib/lecciones.ts` — configuración declarativa y lecciones.
- `src/lib/db` — `Repositorio` (memoria y Supabase) + cuota + limpieza.
- `src/lib/session.ts`, `src/lib/ip.ts` — cookie HMAC y hash de IP.
- `src/proxy.ts` — cookie de sesión firmada.
- `supabase/migrations/0001_init.sql` — esquema SQL con RLS y RPC.
- `fixtures/mock.json`, `fixtures/casos-comparacion.json` — mock y casos de comparación.
- `scripts/` — `ataques.ts`, `comparar-modelos.ts`, `grabar-demo.mjs`.
- `tests/unit`, `tests/e2e` — Vitest y Playwright.
- `docs/demo.gif`, `docs/banner.svg`, `docs/capturas/`, `README.md`, `PROGRESS.md`, `odd/tasks/el-portero.md`.
- `LICENSE` (MIT) y `.github/workflows/ci.yml`.
