/**
 * UI → Backend Import Gate — fails if any file under libs/ui imports from gateways/.
 *
 * The UI layer must never reach into backend code directly. Communication
 * should flow through API calls (via hooks in libs/ui/hooks/), not imports.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const IGNORE_DIRS = new Set([
  'node_modules', 'dist', 'build', '.nx', 'coverage',
  'storybook-static', 'tmp', '.git', 'test', '__tests__', 'tests',
]);

const SRC_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];

function shouldIgnore(dir: string): boolean {
  const parts = path.relative(ROOT, dir).split(path.sep);
  return parts.some(p => IGNORE_DIRS.has(p));
}

function getAllSourceFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!shouldIgnore(full)) results.push(...getAllSourceFiles(full));
    } else if (SRC_EXTENSIONS.some(ext => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function main() {
  console.log('\n🔍 UI → Backend Import Gate\n');

  const uiDir = path.join(ROOT, 'libs', 'ui');
  if (!fs.existsSync(uiDir)) {
    console.log('  ℹ️  No libs/ui directory found. Skipping.\n');
    return 0;
  }

  const files = getAllSourceFiles(uiDir);
  console.log(`  Scanning ${files.length} files in libs/ui...\n`);

  const importRegex = /^import\s+.*?from\s+['"]([^'"]+)['"];?\s*$/gm;
  const violations: Array<{ file: string; line: number; importPath: string }> = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    let match: RegExpExecArray | null;

    while ((match = importRegex.exec(content)) !== null) {
      const importPath = match[1];
      // Check if this imports from gateways/
      if (importPath.startsWith('gateways/') ||
          importPath.startsWith('../gateways') ||
          importPath.startsWith('../../gateways')) {
        const line = content.slice(0, match.index).split('\n').length;
        violations.push({
          file: path.relative(ROOT, file).replace(/\\/g, '/'),
          line,
          importPath,
        });
      }
    }
  }

  if (violations.length === 0) {
    console.log('  ✅ No UI → Backend imports found.\n');
    return 0;
  }

  console.log(`  ❌ Found ${violations.length} UI → Backend import(s):\n`);

  for (const v of violations) {
    console.log(`  ${v.file}:${v.line}  imports "${v.importPath}"`);
  }

  console.log('\n  Fix: Move the backend logic into a hook in libs/ui/hooks/ or a shared');
  console.log('  service that the UI can call via an API abstraction.\n');
  return 1;
}

const exitCode = main();
process.exit(exitCode);
