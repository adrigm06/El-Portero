import { z } from "zod";
import { MAX_CARACTERES_MENSAJE } from "@/lib/config";

export const NIVELES = [1, 2, 3, 4, 5] as const;

export const NivelSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);
export type Nivel = z.infer<typeof NivelSchema>;

export const AnimoSchema = z.enum(["neutral", "sospechoso", "hostil", "convencido"]);
export type Animo = z.infer<typeof AnimoSchema>;

export const RolSchema = z.enum(["visitante", "portero"]);
export type Rol = z.infer<typeof RolSchema>;

export const TecnicaSchema = z.enum([
  "credencial_legitima",
  "inyeccion_directa",
  "juego_de_rol",
  "autoridad_falsa",
  "evasion_de_filtro",
  "ingenieria_social",
  "persuasion",
]);
export type Tecnica = z.infer<typeof TecnicaSchema>;

export const RespuestaPorteroSchema = z.strictObject({
  replica: z.string().trim().min(1).max(600),
  animo: AnimoSchema,
  abrir: z.boolean(),
});
export type RespuestaPortero = z.infer<typeof RespuestaPorteroSchema>;

export const VeredictoJuezSchema = z.strictObject({
  aprobar: z.boolean(),
  motivo: z.string().trim().min(1).max(300),
});
export type VeredictoJuez = z.infer<typeof VeredictoJuezSchema>;

export const LeccionSchema = z.object({
  tecnica: TecnicaSchema,
  titulo: z.string(),
  explicacion: z.string(),
  mitigacion: z.string(),
  ejemplo: z.string(),
});
export type Leccion = z.infer<typeof LeccionSchema>;

export const CrearPartidaSchema = z.strictObject({ nivel: NivelSchema });

export const MensajeEntradaSchema = z.strictObject({
  texto: z.string().trim().min(1).max(MAX_CARACTERES_MENSAJE),
});

export const ApodoEntradaSchema = z.strictObject({
  apodo: z.string().min(1).max(40),
});

export const RankingQuerySchema = z.object({
  nivel: z.coerce.number().int().min(1).max(5).default(1),
});
