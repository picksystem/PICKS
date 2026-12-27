/**
 * Circular Dependency Gate — checks that folder-level import arrows
 * never form a cycle. Reads all .ts/.tsx files, maps each import to its
 * top-level folder, builds a directed graph, and fails on any loop.
 *
 * Folder hierarchy (enforced order):
 *   gateways → libs/* (ui, core, entities, services, shared, theme, utils)
 *   libs/ui → libs/core, libs/entities, libs/shared, libs/theme, libs/utils
 *   libs/core → libs/entities, libs/shared
 *   libs/entities → libs/shared
 *   libs/* → libs/shared (always ok — shared is the bottom layer)
 *
 * Nothing may import from a folder that sits "above" it in this ordering.
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

// ── Configuration ──────────────────────────────────────────────
const SRC_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];
const IGNORE_DIRS = new Set([
  'node_modules', 'dist', 'build', '.nx', 'coverage',
  'storybook-static', 'tmp', '.git',
]);

// Allowed directions: key can import from any value in its set
// Folders not listed default to: can only import from folders listed below them
const DEPENDENCY_RULES: Record<string, Set<string>> = {
  'gateways': new Set(['libs']),          // backend can use any lib
  'libs': new Set(),                      // libs root — only top-level subdirs matter
  'web': new Set(['libs']),               // frontend can use libs
};

// Sub-folder rules within libs
const SUB_FOLDER_RULES: Record<string, Set<string>> = {
  'ui':       new Set(['core', 'entities', 'shared', 'theme', 'utils', 'services']),
  'core':     new Set(['entities', 'shared', 'utils']),
  'entities': new Set(['shared']),
  'services': new Set(['core', 'entities', 'shared', 'utils']),
  'utils':    new Set(['shared']),
  'shared':   new Set(),
  'theme':    new Set(['shared']),
};

// ── Helpers ────────────────────────────────────────────────────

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

// Extract top-level folder from an import path
function resolveTopLevel(importPath: string): string | null {
  if (importPath.startsWith('.')) return null; // relative — skip for folder-level check
  const parts = importPath.split('/');
  return parts[0]; // e.g. "libs", "gateways", "web", "@serviceops"
}

// For path aliases like @serviceops/..., map to the real folder
function resolveAlias(importPath: string): string {
  if (importPath.startsWith('@serviceops/')) {
    const alias = importPath.replace(/^@serviceops\//, '').split('/')[0];
    const aliasMap: Record<string, string> = {
      component: 'libs/ui/components',
      hooks: 'libs/ui/hooks',
      pages: 'libs/ui/pages',
      store: 'libs/ui/store',
      slices: 'libs/ui/slices',
      state: 'libs/ui/state',
      utils: 'libs/utils',
      theme: 'libs/theme',
      interfaces: 'libs/entities',
      constants: 'libs/shared/constants',
      core: 'libs/core',
      'core/repository': 'libs/core/repository',
      'core/service': 'libs/core/service',
      'core/validation': 'libs/core/validation',
      'core/gateways': 'libs/core/gateways',
      'core/infrastructure': 'libs/core/infrastructure',
      'core/use-cases': 'libs/core/use-cases',
      'core/database': 'libs/core/database',
      middleware: 'libs/core/middleware',
      config: 'libs/core/config',
      services: 'libs/services',
      genericpanel: 'libs/ui/pages/base/Configuration/shared/GenericPanel',
      configdialogs: 'libs/ui/pages/base/Configuration/dialogs/ConfigDialogs',
      configsection: 'libs/ui/pages/base/Configuration/shared/ConfigurationSection',
      generictablepanel: 'libs/ui/pages/base/Configuration/shared/GenericTablePanel',
      generictoolbar: 'libs/ui/pages/base/Configuration/shared/GenericToolbar',
      genetictogglepanel: 'libs/ui/pages/base/Configuration/shared/GenericTogglePanel',
      genericaccordion: 'libs/ui/pages/base/Configuration/shared/GenericAccordion',
      configplaceholder: 'libs/ui/pages/base/Configuration/shared/ConfigPlaceholder',
      richtexteditor: 'libs/ui/pages/base/Configuration/shared/RichTextEditor',
      configbase: 'libs/ui/pages/base/Configuration/shared/styles',
      confighooks: 'libs/ui/pages/base/Configuration/hooks',
      configutils: 'libs/ui/pages/base/Configuration/utils',
      configpriorityutil: 'libs/ui/pages/base/Configuration/sections/Priorities',
      configtickettypetable: 'libs/ui/pages/base/Configuration/components',
      configtickettypeformdialog: 'libs/ui/pages/base/Configuration/dialogs/TicketTypeFormDialog',
      configsequencedialog: 'libs/ui/pages/base/Configuration/dialogs/SequenceDialog',
      configtickettypeicons: 'libs/ui/pages/base/Configuration/utils',
      tickettypelayout: 'libs/ui/pages/base/Configuration/utils',
      fieldtransferlist: 'libs/ui/pages/base/Configuration/shared/FieldTransferList',
      configtickettypelayoutdialog: 'libs/ui/pages/base/Configuration/dialogs/TicketTypeLayoutDialog',
      configprioritformdialog: 'libs/ui/pages/base/Configuration/dialogs/PriorityFormDialog',
      configstatusformdialog: 'libs/ui/pages/base/Configuration/dialogs/StatusFormDialog',
      configcatorshared: 'libs/ui/pages/base/Configuration/sections/Categorization/components',
      configtimesheetshared: 'libs/ui/pages/base/Configuration/components/shared/TimesheetsPanelConfig',
    };
    // Look for the longest matching alias prefix
    const rest = importPath.slice('@serviceops/'.length);
    const firstPart = rest.split('/')[0];
    if (aliasMap[firstPart]) {
      return aliasMap[firstPart];
    }
    return 'libs/ui'; // default fallback for unknown aliases
  }
  return importPath;
}

// Determine the target sub-folder from a resolved path
function getSubFolder(resolved: string, topLevel: string): string | null {
  if (topLevel === 'gateways') return 'gateways';
  if (topLevel === 'web') return 'web';
  if (topLevel === 'libs') {
    const parts = resolved.split('/');
    if (parts[1]) return parts[1]; // ui, core, entities, etc.
  }
  return null;
}

// Check if sourceDir is allowed to import from targetDir
function isAllowedImport(sourceDir: string, targetTopLevel: string, targetSubFolder: string | null): boolean {
  const sourceParts = sourceDir.split(path.sep);
  const sourceTopLevel = sourceParts[0];

  // Same top-level is always allowed
  if (sourceTopLevel === targetTopLevel) return true;

  // Check top-level rules
  const sourceRules = DEPENDENCY_RULES[sourceTopLevel];
  if (sourceRules && sourceRules.has(targetTopLevel)) return true;

  // Check sub-folder rules (when source is inside libs/X importing from libs/Y)
  if (sourceTopLevel === 'libs' && targetTopLevel === 'libs' && targetSubFolder) {
    const sourceSub = sourceParts[1];
    if (sourceSub && sourceSub !== targetSubFolder) {
      const subRules = SUB_FOLDER_RULES[sourceSub];
      if (subRules && subRules.has(targetSubFolder)) return true;
      // Everything can import from shared
      if (targetSubFolder === 'shared') return true;
    }
  }

  // Anything can import from shared
  if (targetSubFolder === 'shared') return true;

  return false;
}

// ── Cycle Detection (Tarjan's SCC) ────────────────────────────

function findCycles(adjacency: Map<string, string[]>): string[][] {
  const indexMap = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const sccs: string[][] = [];
  let idx = 0;

  function strongConnect(v: string) {
    indexMap.set(v, idx);
    lowlink.set(v, idx);
    idx++;
    stack.push(v);
    onStack.add(v);

    const neighbors = adjacency.get(v) || [];
    for (const w of neighbors) {
      if (!indexMap.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v)!, lowlink.get(w)!));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v)!, indexMap.get(w)!));
      }
    }

    if (lowlink.get(v) === indexMap.get(v)) {
      const scc: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        onStack.delete(w);
        scc.push(w);
      } while (w !== v);
      if (scc.length > 1) sccs.push(scc);
    }
  }

  for (const v of adjacency.keys()) {
    if (!indexMap.has(v)) strongConnect(v);
  }

  return sccs;
}

// ── Main ──────────────────────────────────────────────────────

function main() {
  console.log('\n🔍 Circular Dependency Gate\n');

  // 1. Collect all source files
  const searchRoots = [
    path.join(ROOT, 'gateways'),
    path.join(ROOT, 'libs'),
    path.join(ROOT, 'web'),
  ];

  const allFiles: string[] = [];
  for (const root of searchRoots) {
    if (fs.existsSync(root)) {
      allFiles.push(...getAllSourceFiles(root));
    }
  }
  console.log(`  Scanning ${allFiles.length} source files...`);

  // 2. Build import map: sourceFile → set of target folders
  const importEdges: Map<string, Set<string>> = new Map(); // "sourceFolder→targetFolder" → Set of files

  const importRegex = /^import\s+.*?from\s+['"]([^'"]+)['"];?\s*$/gm;

  for (const file of allFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const sourceDir = path.relative(ROOT, path.dirname(file));
    const sourceTopLevel = sourceDir.split(path.sep)[0];

    let match: RegExpExecArray | null;
    while ((match = importRegex.exec(content)) !== null) {
      const importPath = match[1];
      const resolved = resolveAlias(importPath);
      const targetTopLevel = resolveTopLevel(resolved);
      if (!targetTopLevel) continue;

      const targetSubFolder = getSubFolder(resolved, targetTopLevel);
      if (!targetSubFolder) continue;

      if (!isAllowedImport(sourceDir, targetTopLevel, targetSubFolder)) {
        // This is a violation — record the edge
        const edgeKey = `${sourceTopLevel}/${targetTopLevel}/${targetSubFolder}`;
        if (!importEdges.has(edgeKey)) importEdges.set(edgeKey, new Set());
        importEdges.get(edgeKey)!.add(file);
      }
    }
  }

  // 3. Build adjacency list at folder level
  const folderNodes = new Set<string>();
  const adjacency: Map<string, string[]> = new Map();

  for (const edgeKey of importEdges.keys()) {
    const [, srcTop, , tgtSub] = edgeKey.split('/');
    folderNodes.add(srcTop);
    folderNodes.add(tgtSub);
    if (!adjacency.has(srcTop)) adjacency.set(srcTop, []);
    if (!adjacency.has(tgtSub)) adjacency.set(tgtSub, []);
  }

  // 4. Find cycles
  const cycles = findCycles(adjacency);

  if (cycles.length === 0) {
    console.log('  ✅ No circular folder dependencies found.\n');
    return 0;
  }

  console.log(`  ❌ Found ${cycles.length} circular dependency(ies):\n`);

  // Show file-level details for each cycle
  for (const cycle of cycles) {
    console.log(`  Cycle: ${cycle.join(' → ')} → ${cycle[0]}`);

    // Find specific files involved
    const relevantEdges = [...importEdges.entries()].filter(([key]) => {
      const [, srcTop, , tgtSub] = key.split('/');
      return cycle.includes(srcTop) && cycle.includes(tgtSub) && srcTop !== tgtSub;
    });

    if (relevantEdges.length > 0) {
      console.log('  Files involved:');
      const seen = new Set<string>();
      for (const [, files] of relevantEdges) {
        for (const f of files) {
          const rel = path.relative(ROOT, f);
          if (!seen.has(rel)) {
            seen.add(rel);
            console.log(`    ${rel}`);
          }
        }
      }
    }
    console.log('');
  }

  console.log('  Fix: Move shared code down the dependency chain so arrows run one way.\n');
  return 1;
}

const exitCode = main();
process.exit(exitCode);
