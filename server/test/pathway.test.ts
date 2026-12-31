import { describe, expect, it } from 'vitest';
import type { Database } from '../src/db/client';
import { resolvePathway } from '../src/modules/pathway/service';

describe('resolvePathway', () => {
  it('throws 404 when no pathway row exists', async () => {
    const db = {
      select: () => ({
        from: () => ({
          orderBy: () => ({
            limit: async () => [],
          }),
        }),
      }),
    } as unknown as Database;

    await expect(resolvePathway(db)).rejects.toMatchObject({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Pathway not found',
    });
  });
});
