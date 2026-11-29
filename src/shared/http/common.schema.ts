import { z } from "zod"

/** Exemplo de id (nanoid) usado na documentação dos campos que referenciam um vídeo. */
export const VIDEO_ID_EXAMPLE = "V1StGXR8_Z5jdHi6B-myT"

/** Campos de auditoria presentes em todos os recursos; espalhe no fim do `z.object`. */
export const timestampsShape = {
  created_at: z.date().describe("Data de criação (ISO 8601)."),
  updated_at: z.date().describe("Data da última atualização (ISO 8601).")
}
