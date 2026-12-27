import { describe, expect, it } from 'vitest';
import { adminUserIdsSchema } from '../../src/config/env.js';

const id = '00000000-0000-4000-8000-00000000000A';

describe('ADMIN_USER_IDS', () => {
  it('defaults to nobody', () => {
    expect(adminUserIdsSchema.parse(undefined)).toEqual([]);
    expect(adminUserIdsSchema.parse('')).toEqual([]);
  });

  it('reads a comma-separated list', () => {
    expect(adminUserIdsSchema.parse(` ${id} , `)).toEqual([id.toLowerCase()]);
  });

  it('refuses a value that is not a user ID', () => {
    expect(adminUserIdsSchema.safeParse('someone@example.com').success).toBe(false);
  });
});
