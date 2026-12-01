import { z } from "zod"

export const signUpBodySchema = z
  .object({
    firstName: z.string().describe("Primeiro nome.").meta({ example: "Maria" }),
    lastName: z.string().describe("Sobrenome.").meta({ example: "Silva" }),
    email: z.string().describe("E-mail da conta.").meta({ example: "maria.silva@example.com" }),
    password: z.string().describe("Senha da conta.").meta({ example: "s3nh4-f0rt3" }),
    confirmPassword: z.string().describe("Repetição da senha.").meta({ example: "s3nh4-f0rt3" })
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    path: ["confirmPassword"],
    error: "As senhas não coincidem."
  })
  .meta({ id: "SignUpBody" })

export const signUpResponseSchema = z
  .object({
    message: z.string().describe("Mensagem de confirmação.").meta({ example: "Usuário cadastrado com sucesso." })
  })
  .meta({ id: "SignUpResponse" })

export type SignUpBody = z.infer<typeof signUpBodySchema>
