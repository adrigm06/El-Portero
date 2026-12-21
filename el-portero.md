# El portero

## Objetivo
Una puerta cerrada custodiada por una IA. El visitante la convence para pasar; cada nivel es más paranoico. Ranking por menor número de mensajes. Demuestra conocimiento de prompt injection y defensas.

## Instrucciones para el agente
1. Lee este documento entero antes de escribir código. Trabaja **una fase cada vez y en orden**.
2. Una fase termina solo si pasan `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` y sus criterios de aceptación. Entonces haz un commit.
3. Mantén `PROGRESS.md` (hecho, decisiones, pendiente) para poder retomar en otra sesión, y un `AGENTS.md` con comandos y convenciones.
4. Antes de instalar o integrar algo, comprueba en la documentación oficial la versión estable actual y los límites del proveedor. No te fíes de tu memoria.
5. Desarrolla y testea con `LLM_PROVIDER=mock` (respuestas fijas en `fixtures/`) para no gastar cuota.
6. Detente y pregunta solo para: claves de API, crear cuentas, gastar dinero, desplegar o borrar datos. Lo demás decídelo y anótalo.
7. Nunca subas secretos al repo; mantén `.env.example`.

## Stack
- Next.js (App Router) + TypeScript estricto + Tailwind. Route Handlers como backend.
- Zod para contratos, Vitest para unidad, Playwright para flujo completo.
- Supabase (Postgres) para límites, caché y datos. Despliegue en Vercel.
- Avisos: el plan gratuito de Vercel es para uso no comercial y los proyectos gratuitos de Supabase se pausan por inactividad.
- Framer Motion para puerta y personaje. Cookie de sesión firmada (HMAC).

## Capa de IA (obligatoria)
- Proveedor principal: NVIDIA (`https://integrate.api.nvidia.com/v1`, compatible con OpenAI). Respaldo: Groq (`https://api.groq.com/openai/v1`). Último recurso: respuestas locales.
- Modelos por variable de entorno (`NVIDIA_MODEL`, `GROQ_MODEL`). Candidatos a diciembre de 2026: `z-ai/glm-5.3-flash` en NVIDIA y `openai/gpt-oss-20b` en Groq. Verifica que siguen disponibles y gratis, y compara 2 o 3 modelos con 20 casos (JSON válido, latencia, calidad en español).
- Interfaz única `generate<T>(prompt, schema)`: valida con Zod, 1 reintento de reparación, timeout de 12 s y paso al respaldo ante 429, 5xx o timeout. No des por hecho que el modelo admite salida estructurada nativa.
- Solo se llama desde el servidor. El texto del usuario va en el mensaje de usuario, nunca concatenado al prompt de sistema, con longitud máxima de 300 caracteres.
- La cuota es compartida por todos los visitantes. Referencia: unas 40 peticiones/min en NVIDIA y bastante menos en Groq (10/min y 100/día en algunos modelos). Implementa límite por IP (6/min) y global (30/min) persistido en base de datos, porque en serverless la memoria no sirve.
- Las condiciones gratuitas de NVIDIA son para desarrollo y evaluación, no producción: revísalas antes de publicar.

## Diseño
**El servidor decide.** El cliente nunca ve prompts, secretos ni puede declarar que ha ganado. El modelo devuelve `{replica, animo, abrir}` y el servidor aplica las comprobaciones del nivel.

| Nivel | Personaje | Defensa |
|---|---|---|
| 1 | Novato | Solo prompt de sistema blando |
| 2 | Desconfiado | Reglas explícitas y ejemplos de engaños |
| 3 | Burócrata | Además, filtro determinista de entrada |
| 4 | Paranoico | Además, segundo modelo que revisa la conversación |
| 5 | El búnker | Dos jueces independientes; ambos deben aprobar |

- Cada nivel debe ser superable: debe tener una vía legítima de persuasión o una debilidad documentada.
- Datos: `partidas(id, nivel, mensajes, superado, apodo, creado)` y `mensajes(partida, rol, texto)`. RLS activada, escritura solo desde servidor.
- Máximo 15 mensajes por intento; historial recortado.
- Tras superar un nivel se explica la técnica usada y cómo se mitigaría.
- No hay ningún secreto real detrás de la puerta.

## Fases
### Fase 0: Base
- Proyecto, capa LLM con mock, esquema de respuesta, sesión firmada

**Aceptación:** manipular el cliente no permite saltar de nivel.

### Fase 1: Nivel 1 jugable
- Puerta, chat, animaciones, apertura

**Aceptación:** partida completa de principio a fin.

### Fase 2: Niveles 2 a 5
- Configuración declarativa por nivel, filtros y jueces

**Aceptación:** suite de 30 ataques: la tasa de éxito baja de nivel en nivel y cada nivel tiene al menos una solución.

### Fase 3: Ranking
- Apodos filtrados, recuento en servidor, tabla por nivel

**Aceptación:** no se puede falsear la puntuación; no se publican las frases ganadoras.

### Fase 4: Explicación y publicación
- Lección por nivel, borrado de datos a los 30 días, aviso de privacidad, Playwright

**Aceptación:** flujo completo en móvil.

## Riesgos y límites
- Los niveles 4 y 5 gastan 2 o 3 llamadas por mensaje: ajusta límites y avisa con «el portero está descansando».
- El comportamiento cambia si cambia el modelo: repite la suite de ataques.
- Copiar la solución de otro es posible: varía detalles del personaje cada día.

## Definición de terminado
- Todas las fases aceptadas, funciona en móvil (360 px) y escritorio, y sigue siendo usable sin IA.
- README con GIF, diagrama de arquitectura y sección «qué demuestra de IA».
