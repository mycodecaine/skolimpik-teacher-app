import { parseClaims, type UserClaims } from './claims';
import { Roles } from './roles';

/**
 * Who is signed in, kept in secure storage so the app opens offline (plan TA-1, section 5).
 * The teacher's own name and email are shown in Settings; never logged.
 */
export type Identity = UserClaims;

export function serializeIdentity(identity: Identity): string {
  return JSON.stringify({
    sub: identity.sub,
    school_id: identity.schoolId,
    realm_access: { roles: identity.roles },
    name: identity.displayName,
    email: identity.email,
  });
}

export function parseIdentity(raw: string | null): Identity | null {
  if (!raw) {
    return null;
  }
  try {
    return parseClaims(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Teachers and school admins with a school may use the app (TA-1.3). */
export function isStaff(identity: Identity | null): boolean {
  return (
    !!identity?.schoolId &&
    (identity.roles.includes(Roles.Teacher) || identity.roles.includes(Roles.SchoolAdmin))
  );
}

/** A different person or school signing in means the local data belongs to someone else. */
export function isSameUser(a: Identity | null, b: Identity | null): boolean {
  return !!a && !!b && a.sub === b.sub && a.schoolId === b.schoolId;
}
