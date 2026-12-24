import swaggerUi from 'swagger-ui-express';
import type { Express, Request, Response, Router } from 'express';

type Layer = {
  route?: { path: string; methods: Record<string, unknown> };
  name: string;
  path?: string;
  handle?: unknown;
};

type Entry = { mount: string; router: Router; requiresAuth?: boolean };

/**
 * Builds an OpenAPI 3.0 spec from the LIVE Express router stacks.
 *
 * Walking `router.stack` (instead of parsing route files) means the spec
 * always matches what is actually mounted — including the admin ticket
 * subtree, which is built dynamically from the adminTicketType table at
 * boot, so no manual regeneration is needed when ticket types change.
 *
 * The spec documents the endpoint inventory and auth model but not
 * request/response bodies — the DTO files (e.g. Timesheet.dto.ts) carry
 * the real types, and not every admin handler has validated schemas.
 */
function buildSpec(entries: Entry[], serverUrl?: string): Record<string, unknown> {
  const paths: Record<string, { [method: string]: Record<string, unknown> }> = {};

  const walk = (mount: string, router: Router, requiresAuth: boolean) => {
    for (const layer of router.stack as unknown as Layer[]) {
      // Sub-routers are mounted via router.use(path, subRouter) — the
      // layer's handle IS the sub-router and layer.path is the mount.
      if (
        !layer.route &&
        layer.handle &&
        typeof layer.handle === 'function' &&
        (layer.handle as Router).stack
      ) {
        const sub = layer.handle as Router;
        walk(mount + (layer.path || ''), sub, requiresAuth);
        continue;
      }
      if (!layer.route) continue;

      // Convert Express path segments to OpenAPI style: '/:id' -> '/{id}'
      const fullPath = mount + layer.route.path;
      const key = fullPath.replace(/:([A-Za-z]\w*)/g, '{$1}');

      for (const method of Object.keys(layer.route.methods)) {
        const upper = method.toUpperCase();
        if (['HEAD', 'OPTIONS'].includes(upper)) continue;
        paths[key] = paths[key] || {};
        paths[key][upper.toLowerCase()] = {
          summary: `${upper} ${key}`,
          tags: [(mount || '/').split('/')[2] || 'api'],
          security: requiresAuth ? [{ session: [] }] : [],
          responses: {
            '200': { description: 'OK' },
            '401': { description: 'Unauthorized — sign in via POST /api/auth first' },
            '404': { description: 'Not found' },
          },
        };
      }
    }
  };

  for (const { mount, router, requiresAuth = false } of entries) walk(mount, router, requiresAuth);

  return {
    openapi: '3.0.0',
    info: {
      title: 'ServiceOps API',
      version: '1.0.0',
      description:
        'Session-cookie based API. Sign in first via POST /api/auth; the httpOnly ' +
        'serviceops.sid cookie is carried automatically by this UI (same-origin). ' +
        'The /api/admin/tickets subtree is generated from the adminTicketType table at boot.',
    },
    servers: serverUrl ? [{ url: serverUrl }] : [],
    tags: ['auth', 'admin', 'user', 'consultant'].map((name) => ({ name })),
    components: {
      securitySchemes: {
        session: {
          type: 'apiKey',
          in: 'cookie',
          name: 'serviceops.sid',
          description: 'Set by signing in via POST /api/auth (httpOnly cookie).',
        },
      },
    },
    paths,
  };
}

/**
 * Mounts /docs (Swagger UI) and /api/docs (spec JSON) on the app.
 * Served same-origin so the httpOnly session cookie is carried.
 */
export function mountDocs(app: Express, entries: Entry[]): void {
  const port = process.env.PORT || 3001;
  const spec = buildSpec(entries, `http://localhost:${port}`);

  app.get('/api/docs', (_req: Request, res: Response) => res.json(spec));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

  // eslint-disable-next-line no-console
  console.log(`📚 Swagger docs: http://localhost:${port}/docs`);
}
