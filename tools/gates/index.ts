#!/usr/bin/env node
/**
 * Gate Runner — runs all quality gates and reports results.
 *
 * Usage:
 *   npm run gates              # run all gates, exit non-zero on any failure
 *   npm run gates -- --skip=circular-deps  # skip a specific gate
 *
 * Gates run in order: circular-deps → ui-no-backend → crap-score
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const ROOT = process.cwd();
const TSX = path.join(ROOT, 'node_modules', '.bin', 'tsx.cmd');

const args = process.argv.slice(2);
const skipGates = new Set(
  args
    .filter(a => a.startsWith('--skip='))
    .map(a => a.replace('--skip=', ''))
);

const GATES = [
  {
    name: 'circular-deps',
    label: 'Circular Dependencies',
    script: path.join(ROOT, 'tools', 'gates', 'circular-deps.ts'),
  },
  {
    name: 'ui-no-backend',
    label: 'UI → Backend Boundary',
    script: path.join(ROOT, 'tools', 'gates', 'ui-no-backend-import.ts'),
  },
  {
    name: 'crap-score',
    label: 'CRAP Score',
    script: path.join(ROOT, 'tools', 'gates', 'crap-score.ts'),
    extraArgs: ['--limit', '20'],
  },
];

function runGate(gate: typeof GATES[0]): Promise<{ name: string; exitCode: number }> {
  return new Promise(resolve => {
    if (skipGates.has(gate.name)) {
      console.log(`\n⏭  Skipping: ${gate.label}\n`);
      resolve({ name: gate.name, exitCode: 0 });
      return;
    }

    const gateArgs = [...(gate.extraArgs || [])];
    const child = spawn(process.platform === 'win32' ? TSX.replace('.cmd', '.cmd') : TSX, [gate.script, ...gateArgs], {
      cwd: ROOT,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });

    child.on('close', code => {
      resolve({ name: gate.name, exitCode: code ?? 0 });
    });
  });
}

async function main() {
  console.log('\n═══════════════════════════════════════');
  console.log('  Quality Gates');
  console.log('═══════════════════════════════════════');

  let failed = 0;

  for (const gate of GATES) {
    const result = await runGate(gate);
    if (result.exitCode !== 0) {
      failed++;
      console.log(`  ❌ ${gate.label} — FAILED (exit ${result.exitCode})\n`);
    } else {
      console.log(`  ✅ ${gate.label} — passed\n`);
    }
  }

  console.log('═══════════════════════════════════════');
  if (failed > 0) {
    console.log(`  Result: ${failed} gate(s) failed`);
    console.log('═══════════════════════════════════════\n');
    process.exit(1);
  } else {
    console.log('  Result: All gates passed');
    console.log('═══════════════════════════════════════\n');
    process.exit(0);
  }
}

main();
