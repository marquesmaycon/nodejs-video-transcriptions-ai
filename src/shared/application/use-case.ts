/**
 * Contrato dos use cases: recebem um DTO de entrada e devolvem um DTO de saída.
 * A camada de aplicação nunca expõe entidades de domínio para fora dela.
 */
export interface UseCase<Input, Output> {
  execute(input: Input): Promise<Output>
}
