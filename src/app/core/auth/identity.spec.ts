import { claimsFromAccessToken } from './claims';
import { isSameUser, isStaff, parseIdentity, serializeIdentity } from './identity';
import { Roles } from './roles';
import { buildAccessToken } from '@testing/build-access-token';

const teacher = claimsFromAccessToken(
  buildAccessToken({ realm_access: { roles: [Roles.Teacher] } }),
);

describe('identity', () => {
  it('should round-trip when serialized and parsed', () => {
    expect(parseIdentity(serializeIdentity(teacher!))).toEqual(teacher);
  });

  it('should return null when the stored value is corrupt', () => {
    expect(parseIdentity('{not json')).toBeNull();
    expect(parseIdentity(null)).toBeNull();
  });

  it('should allow teachers and school admins with a school', () => {
    expect(isStaff(teacher)).toBe(true);
    expect(isStaff({ ...teacher!, roles: [Roles.SchoolAdmin] })).toBe(true);
  });

  it('should not allow users without a school or without a staff role', () => {
    expect(isStaff({ ...teacher!, schoolId: null })).toBe(false);
    expect(isStaff({ ...teacher!, roles: [Roles.SuperAdmin] })).toBe(false);
    expect(isStaff(null)).toBe(false);
  });

  it('should treat a different sub or school as a different user', () => {
    expect(isSameUser(teacher, { ...teacher! })).toBe(true);
    expect(isSameUser(teacher, { ...teacher!, sub: 'other' })).toBe(false);
    expect(isSameUser(teacher, { ...teacher!, schoolId: 'other-school' })).toBe(false);
  });
});
