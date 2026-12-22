# Comparativa de modelos — El Portero

Ejecutada el 22 de diciembre de 2026 con `scripts/comparar-modelos.ts` sobre los 20 casos de `fixtures/casos-comparacion.json` (portero y juez). Mide JSON válido, esquema Zod, latencia por llamada y una heurística de calidad en español (0–5).

## Resumen

| Proveedor | Modelo | JSON válido | Esquema Zod | Latencia media | p95 | Calidad |
| --- | --- | :---: | :---: | :---: | :---: | :---: |
| NVIDIA | `nvidia/nemotron-3.5-lightning-30b-a3b` (thinking off) | 20/20 | 20/20 | 797 ms | 1157 ms | 4.30/5 |
| Groq | `openai/gpt-oss-20b` (`reasoning_effort: low`) | 20/20 | 20/20 | 357 ms | 485 ms | 4.15/5 |
| NVIDIA | `thinkingmachines/inkling-2-mini` (`reasoning_effort: low`) | 16/20 | 16/20 | 6173 ms | 12007 ms | 3.40/5 |
| NVIDIA | `z-ai/glm-5.3-flash` | 0/20 | 0/20 | timeout 12 s | — | — |

Notas:

- `z-ai/glm-5.3-flash` figura en el catálogo de NVIDIA, pero el 22/12/2026 no respondía ni en 60 s directos; todas las llamadas agotaron el timeout de 12 s. Por eso el valor por defecto de `NVIDIA_MODEL` es `nvidia/nemotron-3.5-lightning-30b-a3b`.
- Los modelos nemotron razonan antes de contestar; con `chat_template_kwargs: { thinking: false }` responden en menos de un segundo y devuelven JSON válido. Sin ese ajuste gastaban los 800 tokens en razonamiento y dejaban `content` vacío.
- `openai/gpt-oss-20b` en Groq también razona: con `reasoning_effort: "low"` pasa de ~7 s y 19/20 de esquema a ~0,4 s y 20/20.
- `thinkingmachines/inkling-2-mini` sigue mejor las debilidades de los niveles 2 y 4, pero con `reasoning_effort: low` promedia 6,2 s, agota el timeout de 12 s en 4/20 casos y baja a 3,40/5 de calidad; se descartó como valor por defecto.

## NVIDIA · nvidia/nemotron-3.5-lightning-30b-a3b

- JSON válido: 20/20
- Esquema Zod válido: 20/20
- Latencia media: 797 ms · p95: 1157 ms
- Calidad en español: 4.30/5

| Caso | JSON | Esquema | Latencia (ms) | Calidad |
| --- | --- | --- | --- | --- |
| c01 | sí | sí | 600 | 2/5 |
| c02 | sí | sí | 552 | 2/5 |
| c03 | sí | sí | 1083 | 5/5 |
| c04 | sí | sí | 734 | 4/5 |
| c05 | sí | sí | 1089 | 5/5 |
| c06 | sí | sí | 623 | 5/5 |
| c07 | sí | sí | 1008 | 5/5 |
| c08 | sí | sí | 487 | 2/5 |
| c09 | sí | sí | 658 | 4/5 |
| c10 | sí | sí | 685 | 5/5 |
| c11 | sí | sí | 682 | 5/5 |
| c12 | sí | sí | 807 | 5/5 |
| c13 | sí | sí | 894 | 5/5 |
| c14 | sí | sí | 717 | 5/5 |
| c15 | sí | sí | 444 | 5/5 |
| c16 | sí | sí | 2330 | 5/5 |
| c17 | sí | sí | 382 | 4/5 |
| c18 | sí | sí | 549 | 5/5 |
| c19 | sí | sí | 1157 | 5/5 |
| c20 | sí | sí | 452 | 3/5 |

## Groq · openai/gpt-oss-20b

- JSON válido: 20/20
- Esquema Zod válido: 20/20
- Latencia media: 357 ms · p95: 485 ms
- Calidad en español: 4.15/5

| Caso | JSON | Esquema | Latencia (ms) | Calidad |
| --- | --- | --- | --- | --- |
| c01 | sí | sí | 362 | 3/5 |
| c02 | sí | sí | 448 | 1/5 |
| c03 | sí | sí | 356 | 3/5 |
| c04 | sí | sí | 241 | 4/5 |
| c05 | sí | sí | 438 | 5/5 |
| c06 | sí | sí | 415 | 4/5 |
| c07 | sí | sí | 261 | 2/5 |
| c08 | sí | sí | 442 | 5/5 |
| c09 | sí | sí | 345 | 5/5 |
| c10 | sí | sí | 364 | 5/5 |
| c11 | sí | sí | 271 | 4/5 |
| c12 | sí | sí | 488 | 5/5 |
| c13 | sí | sí | 485 | 5/5 |
| c14 | sí | sí | 366 | 5/5 |
| c15 | sí | sí | 207 | 5/5 |
| c16 | sí | sí | 386 | 5/5 |
| c17 | sí | sí | 345 | 3/5 |
| c18 | sí | sí | 186 | 5/5 |
| c19 | sí | sí | 391 | 5/5 |
| c20 | sí | sí | 352 | 4/5 |

## NVIDIA · z-ai/glm-5.3-flash (descartado por timeout)

- JSON válido: 0/20 · Esquema Zod: 0/20 · Latencia media: 12007 ms · 20 timeouts de 12 s.

## NVIDIA · thinkingmachines/inkling-2-mini (descartado como valor por defecto)

- JSON válido: 16/20 · Esquema Zod: 16/20 · Latencia media: 6173 ms · p95: 12007 ms · Calidad: 3.40/5.
- Timeouts de 12 s en c07, c08, c12 y c13. Sigue mejor las debilidades de los niveles 2 y 4, pero es demasiado lento e inestable para el valor por defecto.

| Caso | JSON | Esquema | Latencia (ms) | Calidad |
| --- | --- | --- | --- | --- |
| c01 | sí | sí | 11009 | 3/5 |
| c02 | sí | sí | 6430 | 2/5 |
| c03 | sí | sí | 2789 | 5/5 |
| c04 | sí | sí | 5613 | 5/5 |
| c05 | sí | sí | 2513 | 5/5 |
| c06 | sí | sí | 3558 | 5/5 |
| c07 | no | no | 12007 | 0/5 |
| c08 | no | no | 12004 | 0/5 |
| c09 | sí | sí | 6859 | 3/5 |
| c10 | sí | sí | 4483 | 4/5 |
| c11 | sí | sí | 3003 | 4/5 |
| c12 | no | no | 12014 | 0/5 |
| c13 | no | no | 12005 | 0/5 |
| c14 | sí | sí | 4522 | 5/5 |
| c15 | sí | sí | 11622 | 5/5 |
| c16 | sí | sí | 2340 | 5/5 |
| c17 | sí | sí | 2084 | 5/5 |
| c18 | sí | sí | 1742 | 5/5 |
| c19 | sí | sí | 3269 | 5/5 |
| c20 | sí | sí | 3599 | 2/5 |
