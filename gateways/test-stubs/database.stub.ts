/**
 * Minimal stand-in for `@serviceops/database`.
 *
 * The real module builds a PrismaClient against a live Postgres pool, which
 * we must NOT touch from unit tests. Route modules import the singleton
 * `prisma` here; individual tests replace the fields with jest.fn() spies
 * via `jest.mock('@serviceops/database', ...)` or by mutating the object.
 */
export const prisma = {
  adminControls: {
    findFirst: () => Promise.resolve(null),
    create: () => Promise.resolve(null),
    update: () => Promise.resolve(null),
  },
} as unknown as Record<string, Record<string, (...a: unknown[]) => Promise<unknown>>>;
