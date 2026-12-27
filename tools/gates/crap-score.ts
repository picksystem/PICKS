/**
 * CRAP Quality Gate — flags functions that are too complex for their test coverage.
 *
 * CRAP score = complexity² × (1 − coverage)³ + complexity
 *
 * Where:
 *   complexity = number of decision points (if, else-if, for, while, do-while,
 *                switch/case, ternary, &&, ||, catch, ?.) plus one
 *   coverage   = share of the function's statements that tests ran (0–1)
 *
 * A function with high complexity and low coverage is risky. A simple function
 * with no coverage passes. A very complex function fails even at 100% coverage.
 *
 * Usage:
 *   npx tsx tools/gates/crap-score.ts [--limit N] [--coverage <path>]
 *
 * Defaults: limit=20, coverage=gateways/coverage/coverage-final.json
 */

import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

// ── CLI args ───────────────────────────────────────────────────

const args = process.argv.slice(2);
let LIMIT = 20;
let COVERAGE_PATH = path.join(ROOT, 'gateways', 'coverage', 'coverage-final.json');

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--limit' && args[i + 1]) {
    LIMIT = parseInt(args[i + 1], 10);
    i++;
  } else if (args[i] === '--coverage' && args[i + 1]) {
    COVERAGE_PATH = args[++i];
  }
}

// ── Coverage Loading ──────────────────────────────────────────

interface CoverageData {
  [filePath: string]: {
    path: string;
    statementMap: Record<number, { start: { line: number }; end: { line: number } }>;
    fnMap: Record<number, { name: string; loc: { start: { line: number }; end: { line: number } } }>;
    branchMap: Record<number, { line: number; locations: unknown[] }>;
    s: Record<number, number>;   // statement hit counts
    b: Record<number, number[]>; // branch hit counts
  };
}

function loadCoverage(filePath: string): CoverageData | null {
  if (!fs.existsSync(filePath)) {
    console.error(`  ❌ Coverage report not found: ${filePath}`);
    console.error(`     Run your test suite with coverage first:\n     npm run test:coverage\n`);
    return null;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw) as CoverageData;
    if (Object.keys(data).length === 0) {
      console.error(`  ❌ Coverage report is empty: ${filePath}`);
      return null;
    }
    return data;
  } catch {
    console.error(`  ❌ Failed to parse coverage report: ${filePath}`);
    return null;
  }
}

// ── AST Complexity Counting ────────────────────────────────────

interface FunctionInfo {
  name: string;
  startLine: number;
  endLine: number;
  complexity: number;
}

/**
 * Count decision points in a function body using TypeScript AST.
 * Decision points: if, else-if, for, while, do-while, switch/case,
 * ternary (?:), logical (&&, ||), catch, optional chaining (?.),
 * conditional (catch), && and || expressions.
 */
function countComplexity(node: ts.Node): number {
  let count = 0;

  function visit(n: ts.Node) {
    switch (n.kind) {
      // Conditionals
      case ts.SyntaxKind.IfStatement:
        count++;
        break;
      case ts.SyntaxKind.ConditionalExpression: // ternary
        count++;
        break;
      // Loops
      case ts.SyntaxKind.ForStatement:
      case ts.SyntaxKind.ForInStatement:
      case ts.SyntaxKind.ForOfStatement:
      case ts.SyntaxKind.WhileStatement:
      case ts.SyntaxKind.DoWhileStatement:
        count++;
        break;
      // Switch/case
      case ts.SyntaxKind.SwitchStatement:
        count++; // the switch itself
        break;
      case ts.SyntaxKind.CaseClause:
      case ts.SyntaxKind.DefaultClause:
        count++; // each case/default
        break;
      // Logical operators (&&, ||, &, |)
      case ts.SyntaxKind.BinaryExpression: {
        const bin = n as ts.BinaryExpression;
        const op = bin.operatorToken.kind;
        if (op === ts.SyntaxKind.AmpersandAmpersandToken ||
            op === ts.SyntaxKind.BarBarToken ||
            op === ts.SyntaxKind.AmpersandToken ||
            op === ts.SyntaxKind.BarToken) {
          count++;
        }
        break;
      }
      // Catch clauses
      case ts.SyntaxKind.CatchClause:
        count++;
        break;
      // Logical NOT in conditions (adds a branch)
      case ts.SyntaxKind.PostfixUnaryExpression: {
        const postfix = n as ts.PostfixUnaryExpression;
        if (postfix.operator === ts.SyntaxKind.ExclamationToken) {
          count++;
        }
        break;
      }
      // Conditional types
      case ts.SyntaxKind.ConditionalType:
        count++;
        break;
      default:
        break;
    }
    ts.forEachChild(n, visit);
  }

  visit(node);
  return count + 1; // base complexity is 1
}

/**
 * Extract all named and anonymous functions from a source file.
 */
function extractFunctions(
  sourceFile: ts.SourceFile
): Array<{ name: string; startLine: number; endLine: number; node: ts.FunctionLikeDeclaration }> {
  const functions: Array<{ name: string; startLine: number; endLine: number; node: ts.FunctionLikeDeclaration }> = [];

  function visit(n: ts.Node) {
    if (ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n)) {
      const startLine = sourceFile.getLineAndCharacterOfPosition(n.getStart(sourceFile)).line + 1;
      const endLine = sourceFile.getLineAndCharacterOfPosition(n.end).line + 1;
      const name = n.name?.getText(sourceFile) || '(anonymous)';
      functions.push({ name, startLine, endLine, node: n as ts.FunctionLikeDeclaration });
    }
    ts.forEachChild(n, visit);
  }

  visit(sourceFile);
  return functions;
}

// ── Coverage Calculation ──────────────────────────────────────

function getCoverageForFunction(
  fn: { startLine: number; endLine: number; node: ts.FunctionLikeDeclaration },
  fileCoverage: CoverageData[string]
): { coverage: number; statementsTotal: number; statementsHit: number } {
  const statementMap = fileCoverage.statementMap;
  const s = fileCoverage.s;

  let totalStatements = 0;
  let hitStatements = 0;

  // Normalize to 1-based lines
  const fnStart = fn.startLine;
  const fnEnd = fn.endLine;

  for (const [stmtId, stmt] of Object.entries(statementMap)) {
    const stmtStart = stmt.start.line;
    const stmtEnd = stmt.end.line;
    // Statement belongs to this function if it falls within the function's range
    if (stmtStart >= fnStart && stmtEnd <= fnEnd) {
      totalStatements++;
      const hitCount = s[parseInt(stmtId, 10)] || 0;
      if (hitCount > 0) hitStatements++;
    }
  }

  if (totalStatements === 0) {
    return { coverage: 0, statementsTotal: 0, statementsHit: 0 };
  }

  return {
    coverage: hitStatements / totalStatements,
    statementsTotal: totalStatements,
    statementsHit: hitStatements,
  };
}

// ── Main Logic ────────────────────────────────────────────────

function main() {
  console.log(`\n🔍 CRAP Quality Gate (limit: ${LIMIT})\n`);

  // 1. Load coverage
  const coverageData = loadCoverage(COVERAGE_PATH);
  if (!coverageData) process.exit(1);

  // 2. Find all source files
  const searchRoots = [
    path.join(ROOT, 'gateways'),
    path.join(ROOT, 'libs'),
  ];

  const sourceFiles: string[] = [];
  for (const root of searchRoots) {
    if (!fs.existsSync(root)) continue;
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist' && entry.name !== 'test') {
          walk(full);
        } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
          if (!entry.name.endsWith('.test.ts') && !entry.name.endsWith('.spec.ts') && !entry.name.endsWith('.test.tsx') && !entry.name.endsWith('.spec.tsx')) {
            sourceFiles.push(full);
          }
        }
      }
    };
    walk(root);
  }
  console.log(`  Scanning ${sourceFiles.length} source files...`);

  // 3. Analyze each file
  const failures: Array<{
    file: string;
    function: string;
    line: number;
    complexity: number;
    coverage: number;
    score: number;
    statementsTotal: number;
    statementsHit: number;
  }> = [];

  const allScores: number[] = [];

  for (const file of sourceFiles) {
    const relFile = path.relative(ROOT, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf-8');
    const sourceFile = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

    // Coverage report may use full paths (Windows) or relative paths — try both.
    // Normalize drive letter case to handle Windows inconsistency (D: vs d:).
    const norm = (p: string) => p.replace(/^([a-z]):/, (_, d) => d.toUpperCase() + ':');
    const fileCoverage = coverageData[norm(file)] || coverageData[norm(relFile)];
    if (!fileCoverage) continue; // No coverage data for this file

    const functions = extractFunctions(sourceFile);

    for (const fn of functions) {
      const complexity = countComplexity(fn.node.body || fn.node);
      const { coverage, statementsTotal, statementsHit } = getCoverageForFunction(fn, fileCoverage);

      const score = Math.round(complexity ** 2 * (1 - coverage) ** 3 + complexity);
      allScores.push(score);

      if (score > LIMIT) {
        failures.push({
          file: relFile,
          function: fn.name,
          line: fn.startLine,
          complexity,
          coverage: Math.round(coverage * 100),
          score,
          statementsTotal,
          statementsHit,
        });
      }
    }
  }

  // 4. Sort failures by score descending
  failures.sort((a, b) => b.score - a.score);

  // 5. Report
  console.log(`  Analyzed ${allScores.length} functions.`);

  if (failures.length === 0) {
    console.log(`  ✅ All functions score ≤ ${LIMIT}.\n`);
    // Show distribution
    if (allScores.length > 0) {
      allScores.sort((a, b) => a - b);
      const p95 = allScores[Math.floor(allScores.length * 0.95)];
      const max = allScores[allScores.length - 1];
      console.log(`  Score distribution: min=${allScores[0]}, p95=${p95}, max=${max}`);
      console.log(`  Functions over limit: 0 / ${allScores.length}\n`);
    }
    return 0;
  }

  console.log(`  ❌ ${failures.length} function(s) exceed the CRAP limit (${LIMIT}):\n`);

  for (const f of failures) {
    console.log(`  ${f.file}:${f.line}  ${f.function}`);
    console.log(`    score=${f.score}  complexity=${f.complexity}  coverage=${f.coverage}%  (${f.statementsHit}/${f.statementsTotal} stmts)`);
    console.log(`    Fix: write tests for untested branches, or split the function.\n`);
  }

  console.log(`  Summary: ${failures.length} / ${allScores.length} functions over limit\n`);
  return 1;
}

const exitCode = main();
process.exit(exitCode);
