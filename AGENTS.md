# ServiceOps Agent Instructions

## Quality Gates

Before committing, run all quality gates. They catch structural issues that
tests and lint miss — circular dependencies, undertested complex functions,
and architectural boundary violations.

### Running

```bash
npm run gates              # run all gates
npm run gates -- --skip=crap-score   # skip a specific gate
```

The gates run in this order:
1. **circular-deps** — fails when folders import each other in a loop
2. **ui-no-backend** — fails when libs/ui imports from gateways/
3. **crap-score** — fails when a function's complexity exceeds its test coverage

### Fixing Failures

- **Circular deps**: Move the shared code down the dependency chain so arrows
  run one way. A circle is usually a sign that something is in the wrong place.
- **UI → Backend**: Move backend logic into a hook under `libs/ui/hooks/` or
  a shared service. The UI must never import backend code directly.
- **CRAP score**: Either write tests for the untested branches, or split the
  function into smaller ones. Both make the code better.

### Rules

- Never raise the limit, exclude a file, or write a test with no assertions
  just to pass a gate.
- Fix violations before turning a new gate on.
- Delete a gate if it annoys more than it helps.
