import type { MensajePublico, PartidaPublica } from "@/lib/api-types";
import type { MensajeGuardado, Partida } from "@/lib/db/types";

export function aPartidaPublica(partida: Partida): PartidaPublica {
  return {
    id: partida.id,
    nivel: partida.nivel,
    mensajes: partida.mensajes,
    superado: partida.superado,
    apodo: partida.apodo,
    tecnica: partida.tecnica,
  };
}

export function aMensajePublico(mensaje: MensajeGuardado): MensajePublico {
  return { rol: mensaje.rol, texto: mensaje.texto };
}
