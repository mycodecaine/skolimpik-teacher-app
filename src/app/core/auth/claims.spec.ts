import { buildAccessToken } from '@testing/build-access-token';
import { claimsFromAccessToken, decodeJwtPayload, parseClaims } from './claims';
import { Roles } from './roles';

describe('claims', () => {
  it('should read roles and school_id when the access token has them', () => {
    const claims = claimsFromAccessToken(
      buildAccessToken({ realm_access: { roles: ['school_admin', 'teacher'] } }),
    );

    expect(claims).toEqual({
      sub: 'user-1',
      schoolId: 'school-1',
      roles: [Roles.SchoolAdmin, Roles.Teacher],
      displayName: 'Teacher A',
      email: 'teacher@example.com',
    });
  });

  it('should return a null schoolId when the token has no school_id', () => {
    const claims = claimsFromAccessToken(buildAccessToken({ school_id: undefined }));

    expect(claims?.schoolId).toBeNull();
  });

  it('should ignore unknown and duplicate roles when parsing realm_access', () => {
    const claims = parseClaims({
      sub: 'user-1',
      realm_access: { roles: ['offline_access', 'teacher', 'teacher', 42] },
    });

    expect(claims?.roles).toEqual([Roles.Teacher]);
  });

  it('should return no roles when realm_access is missing', () => {
    expect(parseClaims({ sub: 'user-1' })?.roles).toEqual([]);
  });

  it('should fall back to preferred_username when name is missing', () => {
    const claims = parseClaims({ sub: 'user-1', preferred_username: 'teacher.a' });

    expect(claims?.displayName).toBe('teacher.a');
  });

  it('should return null when the payload has no sub', () => {
    expect(parseClaims({ school_id: 'school-1' })).toBeNull();
  });

  it('should decode non-ASCII names when the payload is UTF-8', () => {
    const claims = claimsFromAccessToken(buildAccessToken({ name: 'Cikgu Ä' }));

    expect(claims?.displayName).toBe('Cikgu Ä');
  });

  it('should return null when the token is malformed', () => {
    expect(decodeJwtPayload('not-a-jwt')).toBeNull();
    expect(decodeJwtPayload('a.%%%.c')).toBeNull();
    expect(claimsFromAccessToken('')).toBeNull();
  });
});
