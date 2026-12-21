# AGENTS.md — El Portero

## Comandos

- `npm run dev` — servidor de desarrollo (usa `LLM_PROVIDER=mock` en `.env.local` para no gastar cuota).
- `npm run lint` — ESLint 10 (flat config).
- `npm run typecheck` — `next typegen && tsc --noEmit`.
- `npm test` — Vitest (unidad e integración con proveedor mock).
- `npm run build` — build de producción con Turbopack.
- `npm run test:e2e` — Playwright (móvil 360 px); levanta la app con `LLM_PROVIDER=mock`.
- `npm run ataques` — suite de 30 ataques contra la cadena configurada (`LLM_PROVIDER=mock` por defecto; con claves, `LLM_PROVIDER=auto`).
- `npm run comparar` — comparativa de modelos con 20 casos (requiere claves).

## Convenciones

- TypeScript estricto, sin `any` implícito. Alias `@/` → `src/`.
- Next.js 16 App Router: `proxy.ts` (no `middleware.ts`), `cookies()`, `params` y `searchParams` son asíncronos.
- **El servidor decide**: el cliente nunca declara victoria, nunca ve prompts, claves ni motivos de los jueces. Los Route Handlers validan con Zod y aplican las comprobaciones del nivel.
- El texto del usuario (máx. 300 caracteres) viaja siempre en el mensaje `user`, nunca concatenado al prompt de sistema.
- La capa LLM se usa solo desde el servidor: `src/lib/llm` (`generate<T>(prompt, schema)`).
- Persistencia a través de `Repositorio` (`src/lib/db`): Supabase si hay variables de entorno; si no, memoria (solo desarrollo/tests).
- Límites de cuota: 6 tokens/min por IP (hash) y 30/min global; cada mensaje reserva `costeLlm` (1, 1, 1, 2, 3).
- Datos personales: sin cuentas; solo cookie de sesión firmada, mensajes de la partida y hash de IP. Borrado a los 30 días.
- UI en español neutro, móvil primero (360 px), animaciones con Framer Motion respetando `prefers-reduced-motion`, chat con `aria-live`.
- Tests: Vitest para unidad (`tests/unit`), Playwright para flujo completo (`tests/e2e`). Con `LLM_PROVIDER=mock` las respuestas salen de `fixtures/mock.json`.
- Commits: Conventional Commits por feature/reparación/mejora. Nunca commitear secretos; la plantilla de variables se documenta en README y AGENTS (pendiente de crear `.env.example`, bloqueado por la política del harness).
- Variables de entorno: ver README → "Variables de entorno".

## Mapa

- `src/app` — páginas y Route Handlers (`/api/partidas`, `/api/partidas/[id]/mensaje`, `/api/partidas/[id]/apodo`, `/api/ranking`, `/api/cron/limpieza`).
- `src/components` — UI (puerta, personaje, chat, ranking, lección).
- `src/lib/llm` — gateway `generate<T>` + proveedores (NVIDIA, Groq, local, mock).
- `src/lib/game` — filtro determinista, pipeline de niveles, técnicas.
- `src/lib/niveles.ts`, `src/lib/lecciones.ts` — configuración declarativa y lecciones.
- `src/lib/db` — `Repositorio` (memoria y Supabase) + cuota + limpieza.
- `src/lib/session.ts` — cookie HMAC.
- `supabase/migrations` — esquema SQL con RLS.
- `fixtures/mock.json` — respuestas fijas del proveedor mock.
- `odd/tasks/el-portero.md` — especificación y tareas (ODD).
- `PROGRESS.md` — estado, decisiones y pendientes.
