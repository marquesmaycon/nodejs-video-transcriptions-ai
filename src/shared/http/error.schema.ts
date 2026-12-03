import { z } from "zod"

export const validationErrorDetailSchema = z
  .object({
    field: z.string().describe("Caminho do campo inválido (ex.: `url`)."),
    message: z.string().describe("Mensagem legível descrevendo o problema."),
    code: z.string().describe("Código do erro de validação gerado pelo Zod (ex.: `invalid_format`).")
  })
  .meta({ id: "ValidationErrorDetail" })

export const validationErrorResponseSchema = z
  .object({
    error: z.literal("VALIDATION_ERROR"),
    message: z.string(),
    statusCode: z.literal(400),
    details: z.array(validationErrorDetailSchema)
  })
  .meta({
    id: "ValidationErrorResponse",
    description: "Retornado quando os dados da requisição não passam na validação."
  })

export const errorResponseSchema = z
  .object({
    error: z.string().describe("Código do erro (ex.: `UNAUTHORIZED`, `INTERNAL_SERVER_ERROR`)."),
    message: z.string().describe("Mensagem legível descrevendo o erro."),
    statusCode: z.number().int().describe("Status HTTP da resposta.")
  })
  .meta({ id: "ErrorResponse", description: "Formato padrão das respostas de erro da API." })

// O 400 pode vir da validação Zod ou de outras origens (JSON malformado, erros de banco mapeados)
export const badRequestResponseSchema = z.union([validationErrorResponseSchema, errorResponseSchema])

export type ValidationErrorDetail = z.infer<typeof validationErrorDetailSchema>
export type ValidationErrorResponse = z.infer<typeof validationErrorResponseSchema>
export type ErrorResponse = z.infer<typeof errorResponseSchema>

/** Respostas de erro possíveis em qualquer rota autenticada. */
export const commonErrorResponses = {
  401: errorResponseSchema.describe("Acesso não autorizado."),
  500: errorResponseSchema.describe("Erro interno do servidor.")
}

/** Resposta das rotas que exigem uma permissão que o papel do usuário pode não ter (RBAC). */
export const forbiddenErrorResponses = {
  403: errorResponseSchema.describe("O papel do usuário não permite a operação (exige `ADMIN`).")
}

/** `commonErrorResponses` mais o 400, para rotas que recebem params ou body. */
export const inputErrorResponses = {
  ...commonErrorResponses,
  400: badRequestResponseSchema.describe("Dados da requisição inválidos.")
}
