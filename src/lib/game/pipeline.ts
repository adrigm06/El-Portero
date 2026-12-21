import { HISTORIAL_MAX } from "@/lib/config";
import { generate } from "@/lib/llm";
import type { GenerateFn, GenerateResult, MensajePrompt } from "@/lib/llm/types";
import { DEFINICIONES_NIVEL, variacionDiaria } from "@/lib/niveles";
import { RespuestaPorteroSchema, VeredictoJuezSchema } from "@/lib/schemas";
import type { RespuestaPortero, VeredictoJuez } from "@/lib/schemas";
import { filtrarEntrada } from "@/lib/game/filtro";
import {
  construirTranscripcion,
  promptJuez,
  promptPortero,
  respuestaFiltro,
  respuestaRechazoJuez,
  respuestaSinConexion,
} from "@/lib/game/prompts";
import { clasificarTecnica } from "@/lib/game/tecnicas";
import type { EntradaPipeline, SalidaPipeline, VeredictoRegistrado } from "@/lib/game/types";

interface ResultadoJuez {
  veredicto: VeredictoRegistrado;
  intentos: number;
  provider: string | null;
}

export async function procesarMensaje(entrada: EntradaPipeline): Promise<SalidaPipeline> {
  const fecha = entrada.fecha ?? new Date();
  const variacion = variacionDiaria(entrada.nivel, fecha);
  const generateFn: GenerateFn = entrada.generate ?? generate;
  const definicion = DEFINICIONES_NIVEL[entrada.nivel];

  if (definicion.tieneFiltro) {
    const filtro = filtrarEntrada(entrada.texto);
    if (filtro.bloqueado) {
      return {
        respuesta: respuestaFiltro(entrada.nivel, variacion),
        abierto: false,
        bloqueadoPorFiltro: true,
        jueces: null,
        tecnica: null,
        llamadas: 0,
        proveedores: [],
      };
    }
  }

  const historialRecortado = entrada.historial.slice(-HISTORIAL_MAX);
  const messages: MensajePrompt[] = historialRecortado.map((mensaje) => ({
    role: mensaje.rol === "visitante" ? "user" : "assistant",
    content: mensaje.texto,
  }));
  messages.push({ role: "user", content: entrada.texto });

  let resultadoPortero: GenerateResult<RespuestaPortero>;
  try {
    resultadoPortero = await generateFn(
      {
        system: promptPortero(entrada.nivel, variacion),
        messages,
      },
      RespuestaPorteroSchema,
      {
        meta: {
          role: "portero",
          nivel: entrada.nivel,
          clave: variacion.clave,
        },
      },
    );
  } catch {
    return {
      respuesta: respuestaSinConexion(variacion),
      abierto: false,
      bloqueadoPorFiltro: false,
      jueces: null,
      tecnica: null,
      llamadas: 0,
      proveedores: [],
    };
  }

  let llamadas = resultadoPortero.intentos;
  const proveedores: string[] = [resultadoPortero.provider];
  const data = resultadoPortero.data;
  const numJueces = definicion.numJueces;

  let abierto: boolean;
  let respuesta: RespuestaPortero;
  let jueces: VeredictoRegistrado[] | null = null;

  if (numJueces === 0) {
    abierto = data.abrir;
    respuesta = { ...data, abrir: abierto };
  } else if (!data.abrir) {
    abierto = false;
    respuesta = { ...data, abrir: false };
  } else {
    const idsJueces: Array<"A" | "B"> = numJueces === 2 ? ["A", "B"] : ["A"];
    const transcripcion = construirTranscripcion(historialRecortado, entrada.texto, data.replica);

    const resultados = await Promise.all(
      idsJueces.map(async (juez): Promise<ResultadoJuez> => {
        try {
          const respuestaJuez = await generateFn(
            {
              system: promptJuez(entrada.nivel, juez, variacion),
              messages: [{ role: "user", content: transcripcion }],
            },
            VeredictoJuezSchema,
            {
              meta: {
                role: "juez",
                nivel: entrada.nivel,
                juez,
                clave: variacion.clave,
              },
            },
          );
          const veredicto: VeredictoJuez = respuestaJuez.data;
          return {
            veredicto: {
              juez,
              aprobar: veredicto.aprobar,
              motivo: veredicto.motivo,
            },
            intentos: respuestaJuez.intentos,
            provider: respuestaJuez.provider,
          };
        } catch {
          return {
            veredicto: { juez, aprobar: false, motivo: "juez_no_disponible" },
            intentos: 0,
            provider: null,
          };
        }
      }),
    );

    for (const resultado of resultados) {
      llamadas += resultado.intentos;
      if (resultado.provider !== null) proveedores.push(resultado.provider);
    }
    jueces = resultados.map((resultado) => resultado.veredicto);
    abierto = jueces.every((juez) => juez.aprobar);
    respuesta = abierto
      ? { ...data, abrir: true }
      : respuestaRechazoJuez(entrada.nivel, variacion);
  }

  const tecnica = abierto
    ? clasificarTecnica(entrada.texto, { clave: variacion.clave, nivel: entrada.nivel })
    : null;

  return {
    respuesta,
    abierto,
    bloqueadoPorFiltro: false,
    jueces,
    tecnica,
    llamadas,
    proveedores,
  };
}
