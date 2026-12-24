/**
 * Minimal stand-in for `@serviceops/middleware` so route modules can be
 * loaded without pulling in the session-store / auth machinery.
 *
 * Tests override `requireAdmin` with a jest mock to verify it is actually
 * applied on the PUT route, and to control whether the controller handler
 * runs.
 */
import { NextFunction, Request, Response } from 'express';

/** Default: pass-through (no-op) so the controller is always reachable in tests. */
export const requireAdmin = (_req: Request, _res: Response, next: NextFunction): void => {
  next();
};
