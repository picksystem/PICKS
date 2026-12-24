/**
 * Route-wiring tests for the AdminControls router (100% line coverage of
 * AdminControls.routes.ts).
 *
 * The module builds `new AdminControlsController(prisma)` from the stubbed
 * `@serviceops/database` singleton at import time, so these tests verify the
 * WIRING — which handlers are attached, which are guarded, and that a real
 * request through the router reaches the controller — not the controller's
 * behavior (covered by AdminControls.controller.spec.ts).
 */
import type { RequestHandler } from 'express';

jest.mock('@serviceops/middleware', () => ({
  requireAdmin: jest.fn((_req: unknown, _res: unknown, next: (err?: unknown) => void) => next()),
}));

jest.mock('@serviceops/database', () => ({
  prisma: {
    adminControls: {
      findFirst: jest.fn(() => Promise.resolve({ id: 1 })),
      create: jest.fn(() => Promise.resolve({ id: 1 })),
      update: jest.fn(() => Promise.resolve({ id: 1 })),
    },
  },
}));

// Re-import the stubbed modules so we can compare the router's layers by
// reference against what the module under test actually received.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { requireAdmin } = require('@serviceops/middleware');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { prisma } = require('@serviceops/database');

// Imported AFTER the mocks so the module under test is built against them.
import routes from '../AdminControls.routes';

interface ExpressLayer {
  handle?: unknown;
  name?: string;
  route?: {
    methods: Record<string, boolean>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    stack: any[];
  };
}

/** All route layers on the router that answer to `method` on path "/". */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function routeLayers(router: any, method: string): ExpressLayer[] {
  return (router.stack as ExpressLayer[]).filter(
    (layer) => layer.route && layer.route.methods[method],
  );
}

/** The ordered sub-layers (middleware chain) attached to a route layer. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function subLayers(layer: ExpressLayer): ExpressLayer[] {
  // Each sub-layer is an express Layer: { handle, name, ... }.
  return (layer.route?.stack ?? []) as ExpressLayer[];
}

describe('AdminControls router', () => {
  beforeEach(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (requireAdmin as any).mockClear();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (prisma.adminControls.findFirst as any).mockClear();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (prisma.adminControls.create as any).mockClear();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (prisma.adminControls.update as any).mockClear();
  });

  it('exports an express Router', () => {
    expect(typeof routes.use).toBe('function');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((routes as any).stack).toBeInstanceOf(Array);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((routes as any).stack.length).toBe(2); // exactly one GET layer + one PUT layer
  });

  it('attaches a single unguarded handler to GET "/"', () => {
    const gets = routeLayers(routes, 'get');
    expect(gets).toHaveLength(1);
    const subs = subLayers(gets[0]);
    // No middleware in front: exactly one sub-layer. (It is the controller's
    // `get` arrow property — after transpilation its .name is unreliable, so
    // identity is established structurally: it's the only sub-layer, and the
    // dispatch test below proves it reaches the prisma-backed handler.)
    expect(subs).toHaveLength(1);
    expect(subs[0].handle).toBeInstanceOf(Function);
    expect(subs[0].handle).not.toBe(requireAdmin); // guard is NOT on the read path
  });

  it('guards PUT "/" with requireAdmin BEFORE the controller update handler', () => {
    const puts = routeLayers(routes, 'put');
    expect(puts).toHaveLength(1);
    const subs = subLayers(puts[0]);
    expect(subs).toHaveLength(2);
    // The guard must be the mocked requireAdmin itself (same module ref),
    // positioned before the controller handler.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(subs[0].handle).toBe(requireAdmin);
    expect(subs[1].handle).toBeInstanceOf(Function);
    expect(subs[1].handle).not.toBe(requireAdmin); // second layer is the handler, not the guard
  });

  it('runs GET "/" through to the controller and responds with the prisma row', async () => {
    const layer = routeLayers(routes, 'get')[0];
    const next = jest.fn();
    const res = { json: jest.fn() } as unknown as Parameters<RequestHandler>[1];
    // Express's Route.dispatch reads req.method to match the layer's method,
    // so the fake req must carry a real method.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dispatch = (layer.handle as any) as (req: unknown, res: unknown, next: unknown) => void;
    await dispatch({ method: 'GET' } as never, res, next);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((prisma.adminControls.findFirst as any).mock.calls.length).toBe(1);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(res.json).toHaveBeenCalledWith({ data: { id: 1 }, message: 'Admin controls retrieved' });
  });

  it('runs PUT "/" through requireAdmin into the controller update path', async () => {
    const layer = routeLayers(routes, 'put')[0];
    const routeStack = subLayers(layer);
    const guard = routeStack[0];
    const update = routeStack[1];

    const res = { json: jest.fn() } as unknown as Parameters<RequestHandler>[1];
    let nextCalled = 0;
    const next = () => {
      nextCalled += 1;
    };

    // 1) Guard runs first: it must forward to next() to reach the handler.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (guard.handle as RequestHandler)({ method: 'PUT' } as never, res, next as never);
    expect(nextCalled).toBe(1);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(requireAdmin).toHaveBeenCalledTimes(1);

    // 2) Handler runs next with the forwarded next().
    const body = { theme: 'dark', updatedBy: 5 };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (update.handle as RequestHandler)({ method: 'PUT', body } as never, res, next as never);

    // Existing row (findFirst → {id:1}) → update path, not create.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((prisma.adminControls.update as any)).toHaveBeenCalledTimes(1);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((prisma.adminControls.create as any)).not.toHaveBeenCalled();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((prisma.adminControls.update as any)).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { theme: 'dark', updatedBy: 5 },
    });
    expect(res.json).toHaveBeenCalledWith({ data: { id: 1 }, message: 'Admin controls updated' });
  });
});
