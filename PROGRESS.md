# PROGRESS — El Portero

## Estado

| Fase | Descripción | Estado |
| --- | --- | --- |
| 0 | Base: proyecto, capa LLM mock, esquema, sesión firmada | en curso |
| 1 | Nivel 1 jugable: puerta, chat, animaciones, apertura | pendiente |
| 2 | Niveles 2–5: configuración declarativa, filtros y jueces | pendiente |
| 3 | Ranking: apodos filtrados, recuento en servidor, tabla por nivel | pendiente |
| 4 | Explicación y publicación: lecciones, retención 30 días, privacidad, Playwright | pendiente |

## Hecho

- 2026-12-21: lectura completa de `el-portero.md`; decisiones D1–D9 en `odd/tasks/el-portero.md`.
- 2026-12-21: versiones verificadas en npm y documentación oficial (Next 16.5.3 con `proxy.ts`, TS 6.0.3, Tailwind 4.3.5, Zod 4.6.7, Vitest 5.1.2, Playwright 1.66.1, Supabase JS 2.120.1, Framer Motion 15.0.3).
- 2026-12-21: proveedores verificados: `z-ai/glm-5.3-flash` gratis en NVIDIA NIM (~40 RPM); `openai/gpt-oss-20b` en Groq free (10 RPM / 100 RPD).
- 2026-12-21: scaffold Next.js 16 + TS 6 + Tailwind 4 + ESLint 10 + Vitest 5 + Playwright.

## Decisiones

Ver `odd/tasks/el-portero.md` → "Design decisions" (D1–D9).

## Pendiente

- Implementar T1–T11 (ver `odd/tasks/el-portero.md`).
- `.env.example`: la escritura de esa ruta fue bloqueada por la política de seguridad del harness; pedir al usuario un plan alternativo explícito (o que lo cree él) y dejar las variables documentadas en README.
- Con claves reales: comparar 2–3 modelos con 20 casos (`npm run comparar`), ejecutar la suite de ataques contra el proveedor real (`npm run ataques`), aplicar la migración en Supabase, desplegar en Vercel y revisar las condiciones de uso gratuitas de NVIDIA antes de publicar.
- Grabar el GIF de demostración para el README.
