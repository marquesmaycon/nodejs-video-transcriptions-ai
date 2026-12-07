// Sem imports com `#/`: as tabelas importam este arquivo e o drizzle-kit as carrega sem a condição `development`

/** Papéis que uma conta pode ter. */
export const USER_ROLES = ["USER", "ADMIN"] as const

export type UserRole = (typeof USER_ROLES)[number]

/** Papel de toda conta nova: promover a `ADMIN` é uma decisão à parte, nunca do cadastro. */
export const DEFAULT_USER_ROLE: UserRole = "USER"

/** Permissões concedidas pelos papéis: `read` consulta recursos; `write` cria, altera ou remove. */
export type Permission = "read" | "write"

/** Matriz RBAC: as permissões de cada papel. Conceder ou revogar uma permissão é mudar só esta tabela. */
const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  USER: new Set(["read"]),
  ADMIN: new Set(["read", "write"])
}

/** Se o papel concede a permissão. */
export function roleHasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission)
}
