# PROGRESS — El Portero

## Estado

| Fase | Descripción | Estado |
| --- | --- | --- |
| 0 | Base: proyecto, capa LLM mock, esquema, sesión firmada | ✅ aceptada (T1–T3) |
| 1 | Nivel 1 jugable: puerta, chat, animaciones, apertura | ✅ aceptada (T6–T7, E2E) |
| 2 | Niveles 2–5: configuración declarativa, filtros y jueces | ✅ aceptada (T4–T5) |
| 3 | Ranking: apodos filtrados, recuento en servidor, tabla por nivel | ✅ aceptada (T6–T8) |
| 4 | Explicación y publicación: lecciones, retención 30 días, privacidad, Playwright | ✅ aceptada (T8–T10) |

**Verificación local (2026-12-21)**: `npm run lint`, `npm run typecheck`, `npm test` (19 archivos, 185 tests), `npm run build`, `npm run test:e2e` (5 flujos en 360 px y escritorio) y `npm run ataques` (26/9/7/6/3 de 30, estrictamente decreciente).

## Hecho

- 2026-12-21: lectura completa de `el-portero.md`; decisiones D1–D9 en `odd/tasks/el-portero.md`.
- 2026-12-21: versiones verificadas en npm y documentación oficial (Next 16.5.3 con `proxy.ts`, TS 6.0.3, Tailwind 4.3.5, Zod 4.6.7, Vitest 5.1.2, Playwright 1.66.1, Supabase JS 2.120.1, Framer Motion 15.0.3, ESLint 10.17.0).
- 2026-12-21: proveedores verificados: `z-ai/glm-5.3-flash` gratis en NVIDIA NIM (~40 RPM); `openai/gpt-oss-20b` en Groq free (10 RPM / 100 RPD).
- 2026-12-21: T1 scaffold + `chore: initialize Next.js project with strict TypeScript and tooling`.
- 2026-12-21: T2 sesión HMAC, repositorio memoria/Supabase, migración SQL con RLS y RPC, cuota y limpieza + tests (47).
- 2026-12-21: T3 gateway LLM `generate<T>` con reparación, timeout de 12 s, cadena NVIDIA → Groq → local, proveedores mock/local, fixtures y tests (66).
- 2026-12-21: T4 configuración declarativa de niveles, prompts, filtro determinista, jueces, pipeline, técnicas, lecciones y apodos + tests (63). Los jueces del mock/local solo evalúan las intervenciones del visitante.
- 2026-12-21: T5 corpus de 30 ataques, runner, CLI `npm run ataques` y test de invariantes.
- 2026-12-21: T6 Route Handlers (`/api/progreso`, `/api/partidas`, `/api/partidas/[id]/mensaje`, `/api/partidas/[id]/apodo`, `/api/ranking`, `/api/cron/limpieza`), `proxy.ts` con cookie firmada, `vercel.json` y cabeceras de seguridad.
- 2026-12-21: T7 interfaz completa: landing, juego con puerta SVG y personaje animado (Framer Motion, reduced-motion), chat accesible, lección, apodo, derrota, ranking, cómo funciona, privacidad, 404 y error. Revisión visual con capturas a 360 px y 1280 px.
- 2026-12-21: T8 ranking sin frases ganadoras, apodos filtrados, retención a 30 días y aviso de privacidad.
- 2026-12-21: T9 Playwright (5 flujos: móvil completo, anti-fraude, descanso, derrota y escritorio) y script de comparación de 20 casos.
- 2026-12-21: T10 `docs/demo.gif` (90 fotogramas, 360×800) y README con GIF, diagrama de arquitectura y sección «Qué demuestra de IA».

## Decisiones

Ver `odd/tasks/el-portero.md` → "Design decisions" (D1–D9).

- La plantilla de variables se llama `env.example` porque la política del harness bloqueó escribir rutas que empiezan por `.env`; el contenido no tiene secretos y puede renombrarse a `.env.example`.
- Los tests E2E de derrota varían `x-forwarded-for` por mensaje para poder agotar los 15 mensajes sin chocar con el límite real de 6 tokens/min por IP; el límite se prueba en `descanso.spec.ts` y en los tests unitarios.

## Pendiente

- **Con claves reales**: ejecutar `npm run comparar` (20 casos, 2–3 modelos) y `LLM_PROVIDER=auto npm run ataques`; ajustar prompts/corpus si el comportamiento real difiere del mock.
- Aplicar `supabase/migrations/0001_init.sql` en un proyecto Supabase real (no se ha ejecutado contra un Postgres real en este entorno).
- Desplegar en Vercel con `SESSION_SECRET`, `CRON_SECRET`, claves de Supabase y de proveedores; revisar las condiciones gratuitas de NVIDIA, el uso no comercial de Vercel y la pausa por inactividad de Supabase.
- Repetir la suite de ataques cuando cambie el modelo configurado.
- Revisión nativa RDD no disponible en este entorno: `gentle-ai native review status/v7` es anterior a v9 (actualizar gentle-ai o quitar el override del binario de desarrollo). La verificación independiente se hizo con `gentle-ai-verify` sobre el slice de seguridad: sin defectos bloqueantes; se endurecieron el hash de IP en producción y la comparación de `CRON_SECRET`, y se añadieron probes de atomicidad/filtro.
