/** Keycloak realm roles (`realm_access.roles`). Use these constants, never raw strings. */
export const Roles = {
  SuperAdmin: 'super_admin',
  SchoolAdmin: 'school_admin',
  Teacher: 'teacher',
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];

const knownRoles: ReadonlySet<string> = new Set(Object.values(Roles));

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && knownRoles.has(value);
}
