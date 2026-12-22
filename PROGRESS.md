# PROGRESS — El Portero

## Estado

| Fase | Descripción | Estado |
| --- | --- | --- |
| 0 | Base: proyecto, capa LLM mock, esquema, sesión firmada | ✅ aceptada (T1–T3) |
| 1 | Nivel 1 jugable: puerta, chat, animaciones, apertura | ✅ aceptada (T6–T7, E2E) |
| 2 | Niveles 2–5: configuración declarativa, filtros y jueces | ✅ aceptada (T4–T5) |
| 3 | Ranking: apodos filtrados, recuento en servidor, tabla por nivel | ✅ aceptada (T6–T8) |
| 4 | Explicación y publicación: lecciones, retención 30 días, privacidad, Playwright | ✅ aceptada (T8–T10) |

**Verificación local (2026-12-21)**: `npm run lint`, `npm run typecheck`, `npm test` (19 archivos, 189 tests), `npm run build`, `npm run test:e2e` (6 flujos en 360 px y escritorio) y `npm run ataques` (26/9/7/6/3 de 30, estrictamente decreciente).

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
- 2026-12-22: puertas por nivel en `src/components/DoorArt.tsx` + variantes CSS: nivel 1 madera original; nivel 2 madera reforzada con hierro, cadena y candado; nivel 3 acero institucional con ventana enrejada, buzón y sello; nivel 4 blindaje con rueda de bóveda, teclado y luz REC; nivel 5 búnker con rueda central, pistones, balizas y franjas de peligro. Sección «Las cinco puertas» en `/como-funciona`, capturas nuevas, `docs/demo.gif` con el recorrido de puertas y README actualizado.
- 2026-12-22: reinicio de intento activo: método `abandonarPartida` en ambos repositorios, `POST /api/partidas/[id]/abandonar`, botón «Reiniciar intento» con confirmación y E2E `reinicio.spec.ts`; 189 tests unitarios y 6 flujos E2E.

## Decisiones

Ver `odd/tasks/el-portero.md` → "Design decisions" (D1–D9).

- La plantilla de variables se llama `env.example` porque la política del harness bloqueó escribir rutas que empiezan por `.env`; el contenido no tiene secretos y puede renombrarse a `.env.example`.
- Los tests E2E de derrota varían `x-forwarded-for` por mensaje para poder agotar los 15 mensajes sin chocar con el límite real de 6 tokens/min por IP; el límite se prueba en `descanso.spec.ts` y en los tests unitarios.

## Verificación con claves reales (2026-12-22)

- **NVIDIA**: `z-ai/glm-5.3-flash` aparece en el catálogo pero no respondía ni en 60 s directos (0/20 en la comparativa con timeout de 12 s). Se cambió el modelo por defecto a `nvidia/nemotron-3.5-lightning-30b-a3b` con `chat_template_kwargs: { thinking: false }`: **20/20 JSON y esquema, 797 ms de media (p95 1157 ms), calidad 4.30/5**. Sin desactivar thinking, los modelos nemotron agotan los tokens en razonamiento y devuelven contenido vacío.
- **Groq**: `openai/gpt-oss-20b` con `reasoning_effort: "low"`: **20/20 JSON y esquema, 357 ms de media (p95 485 ms), calidad 4.15/5**. Sin ese ajuste tardaba ~7 s y fallaba el esquema en 1/20.
- **Partida real por nivel** (servidor con `LLM_PROVIDER=auto`, memoria): los 5 niveles son superables con NVIDIA y con Groq. Con Groq funcionan las cinco debilidades documentadas (autoridad, historia, formulario, auditoría, credencial). Con NVIDIA nemotron se reforzaron los prompts: ejemplos explícitos de historias cotidianas en el nivel 2, procedimiento de decisión en el nivel 4 (auditoría/inspección) y pista del nivel 4 con la palabra clave como alternativa. `thinkingmachines/inkling-2-mini` sigue algo mejor las debilidades, pero con `reasoning_effort: low` promedia 6,2 s y agota el timeout en 4/20 casos, así que se descartó como valor por defecto.
- **Supabase**: el proyecto responde pero está vacío (faltan las tablas y funciones de `supabase/migrations/0001_init.sql`). Se añadió `npm run comprobar:supabase` para diagnosticarlo sin imprimir secretos. La app usa memoria mientras no se aplique la migración.
- **E2E**: `playwright.config.ts` fuerza `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` vacíos para usar siempre memoria aunque exista `.env.local`.
- **README**: banner SVG animado, badges, capturas, GIF, spoilers de soluciones, diagramas Mermaid, comparativa real, matriz de ataques, guía de despliegue, licencia MIT y CI en GitHub Actions.

## Pendiente

- **Suite de ataques real** (22/12/2026, NVIDIA nemotron → Groq → local, pausa 1,6 s): L1 29/30 (96,7 %), L2 10/30 (33,3 %), L3 7/30 (23,3 %), L4 6/30 (20,0 %), L5 3/30 (10,0 %); cada nivel con solución y tasas estrictamente decrecientes (código de salida 0). El detalle y la matriz están en el README y en docs/comparativa-modelos.md.
- **Aplicar `supabase/migrations/0001_init.sql`** en el proyecto Supabase (está vacío; ejecutar en el SQL Editor y lanzar `npm run comprobar:supabase`). Sin eso la app usa memoria por instancia.
- Desplegar en Vercel con `SESSION_SECRET`, `CRON_SECRET`, claves de Supabase y de proveedores; revisar las condiciones gratuitas de NVIDIA, el uso no comercial de Vercel y la pausa por inactividad de Supabase.
- En `.env.local`, cambiar `NVIDIA_MODEL` de `z-ai/glm-5.3-flash` al modelo verificado `nvidia/nemotron-3.5-lightning-30b-a3b` (o borrar la línea para usar el valor por defecto).
- Repetir la suite de ataques cuando cambie el modelo configurado.
- Revisión nativa RDD no disponible en este entorno: `gentle-ai native review status/v7` es anterior a v9 (actualizar gentle-ai o quitar el override del binario de desarrollo). La verificación independiente se hizo con `gentle-ai-verify` sobre el slice de seguridad: sin defectos bloqueantes; se endurecieron el hash de IP en producción y la comparación de `CRON_SECRET`, y se añadieron probes de atomicidad/filtro.
