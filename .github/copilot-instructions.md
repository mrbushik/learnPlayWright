## Purpose
This repository contains Playwright end-to-end tests. These instructions give an AI coding agent the minimal, codebase-specific context needed to be immediately productive: how tests are organized, where to look for patterns, and the exact developer workflows (commands and files) used here.

## Quick summary
- Test framework: @playwright/test (devDependency in `package.json`).
- Tests live in `./tests` (see `playwright.config.ts` -> `testDir: './tests'`).
- HTML test reporter is enabled; reports are written to `playwright-report/` (open `playwright-report/index.html`).

## How to run tests (discovered from this repo)
- Run all tests: `npx playwright test` (there are no npm scripts in `package.json`).
- Run a single project (example): `npx playwright test --project=chromium`.
- Run a single spec by name: `npx playwright test -g "has title"` (matches test title in `tests/cart.spec.ts`).
- Run headed (visible) for debugging: `npx playwright test --headed --workers=1`.
- Open HTML report: `npx playwright show-report` and view `playwright-report/index.html`.
- Open a trace captured on retry: `npx playwright show-trace <path-to-trace>` (traces are produced when `trace: 'on-first-retry'` in `playwright.config.ts`).

## Architecture & conventions (what to inspect)
- `playwright.config.ts` is authoritative: it configures multi-browser `projects`, `fullyParallel: true`, `retries` and `trace: 'on-first-retry'`. Any change to test runtime should be made here or in environment variables.
- Tests are plain Playwright tests under `tests/` (example: `tests/cart.spec.ts`).
- Project contains pattern placeholders for local test helpers:
  - `tests/fixtures/cart.ts` — intended location for custom fixtures (file exists but is currently empty).
  - `tests/models/cart.ts` — intended location for page models/helpers (file exists but is currently empty).
  When adding helpers, prefer exporting small, composable functions or Playwright fixtures (not global state).

## Data flow & expected patterns
- Tests use Playwright's built-in fixtures (e.g., `{ page }`) directly. Example test in `tests/cart.spec.ts` navigates to `https://playwright.dev/` and asserts title/heading.
- For domain data or flows (shopping cart), follow the repository pattern: put reusable actions in `tests/models/` and test-specific fixtures in `tests/fixtures/` and import them from specs.

## Debugging and CI notes
- `forbidOnly` is set to fail when `process.env.CI` is truthy — CI expects no `test.only` left behind.
- `retries` and `workers` are conditional on `process.env.CI` in `playwright.config.ts`. To reproduce CI behavior locally, run with `CI=1 npx playwright test`.
- The reporter is `html` (see `playwright-report/index.html`), so the canonical CI artifact is the HTML report and test-results directory.

## Files to inspect when making changes
- `playwright.config.ts` — primary runtime configuration.
- `package.json` — currently has no `scripts`. Use `npx playwright ...` commands or add scripts if you propose changes.
- `tests/*.spec.ts` — example specs and the place to add tests.
- `tests/fixtures/*.ts` and `tests/models/*.ts` — intended extension points for fixtures and page models.

## Examples for common edits
- Add a new test: create `tests/new-feature.spec.ts` that imports helpers from `tests/models/*`.
- Add a fixture: export a Playwright fixture from `tests/fixtures/cart.ts` and register it in a test with `test.use({ /* fixture */ })` or via `test.extend`.

## Safety and constraints
- Avoid modifying `playwright.config.ts` without running tests; changes there alter CI behavior (workers/retries/trace).
- Keep helpers small and test-scoped; there is no global test harness in this repo.

## Where I looked
- `package.json` — devDependencies show `@playwright/test`; no scripts were defined.
- `playwright.config.ts` — testDir, projects, reporter, trace, retries.
- `tests/cart.spec.ts` — concrete example of Playwright tests.
- `tests/fixtures/cart.ts`, `tests/models/cart.ts` — present but empty (placeholders).

---
If any of these files are incomplete or you want a different tone/level of detail (more examples, added recommended npm scripts, or standard helper templates), tell me which parts to expand and I will update this file.
