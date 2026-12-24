import fs from 'node:fs';
import path from 'node:path';
import type { Alias } from 'vite';

/**
 * Vite `resolve.alias` entries derived from `tsconfig.base.json`'s
 * `compilerOptions.paths`, so a standalone `vite build` (e.g. the Vercel
 * pipeline, which builds the app WITHOUT Nx) resolves the same module names
 * the tsconfigs do: `@serviceops/*`, `libs/*`, `gateways/*`, `web/*`, …
 *
 * tsconfig.base.json is JSONC (it carries `//` comment lines), so it cannot
 * be statically imported — we read it and strip line comments at runtime.
 *
 * Ordering: Vite applies alias entries first-match-first, so wildcard
 * patterns (`@serviceops/component/*`) are emitted before their exact-match
 * siblings (`@serviceops/component`) — otherwise `@serviceops/component/Button`
 * would be swallowed by the exact entry and resolve to `index.ts/Button`.
 */
export function tsconfigBaseAliases(root: string): Alias[] {
  const raw = fs.readFileSync(path.join(root, 'tsconfig.base.json'), 'utf8');
  const json = raw
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
  const base = JSON.parse(json) as {
    compilerOptions: { paths: Record<string, string[]> };
  };

  const exact: Alias[] = [];
  const wildcard: Alias[] = [];
  for (const [pattern, targets] of Object.entries(base.compilerOptions.paths)) {
    for (const target of targets) {
      const absTarget = path.resolve(root, target).split(path.sep).join('/');
      if (!pattern.includes('*') && !target.includes('*')) {
        // Exact module name; Vite's string alias also matches `name/sub` paths.
        exact.push({ find: pattern, replacement: absTarget });
      } else {
        // Wildcard pattern (e.g. `libs/*` -> `./libs/*`).
        const find = new RegExp(
          `^${pattern
            .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
            .replace(/\*/g, '(.*)')}$`,
        );
        // `$1` is consumed by Vite's alias matching at runtime — escape it so
        // this string literally contains `$1` for the replacement.
        wildcard.push({ find, replacement: absTarget.replace(/\*/g, '$$1') });
      }
    }
  }
  return [...wildcard, ...exact];
}
