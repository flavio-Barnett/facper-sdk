# Contributing to facper

People will issue legally binding tax documents with this library. A bug here can cost a company money or a fine. These rules exist so that anyone, from a first-time contributor to the maintainer, can change the code without breaking it.

## Setup

Requirements: Node 22 or later (see `.nvmrc`) and pnpm 10 (`corepack enable`).

```sh
git clone https://github.com/flavio-Barnett/facper-sdk.git
cd facper-sdk
pnpm install        # also installs the git hooks
pnpm check          # everything CI runs; must pass before you push
```

Optional but recommended: install [gitleaks](https://github.com/gitleaks/gitleaks) so the pre-commit hook can scan for secrets.

## Workflow

1. Start from an up-to-date `main`: `git switch main && git pull`.
2. Create a short-lived branch: `git switch -c feat/core-money`.
3. Commit small steps using Conventional Commits.
4. Open a PR using the template. CI must be green and one approval is required.
5. The PR is squash-merged; its title becomes the commit on `main`.

Nobody pushes to `main` directly, including the maintainer.

## Naming

| What                    | Rule                                                                                                                | Example                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Branch                  | `type/kebab-description`                                                                                            | `feat/core-money`, `fix/rounding-half-up` |
| Commit and PR title     | `type(scope): lower-case imperative subject`, max 72 chars                                                          | `feat(core): add amount to words`         |
| Types                   | `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `perf`, `ci`, `build`, `revert`                                 |                                           |
| Scopes                  | `core`, `xml`, `signer`, `transport`, `cdr`, `errors`, `client`, `testing`, `deps`, `ci`, `docs`, `release`, `repo` |                                           |
| Files                   | `kebab-case.ts`, test next to it as `kebab-case.test.ts`                                                            | `amount-to-words.ts`                      |
| Types and interfaces    | `PascalCase`, no `I` prefix                                                                                         | `SaleInput`                               |
| Functions and variables | `camelCase`, functions start with a verb                                                                            | `calculateTotals`                         |
| Global constants        | `UPPER_SNAKE_CASE`                                                                                                  | `IGV_RATE`                                |
| Booleans                | `is`, `has`, `should`, `can` prefix                                                                                 | `isExpired`                               |
| Local error codes       | `FACPER_` + `UPPER_SNAKE_CASE`                                                                                      | `FACPER_INVALID_RUC`                      |

All code, identifiers, comments, JSDoc and commits are in English. SUNAT terms with no exact translation stay as they are, in lower case: `ruc`, `igv`, `ubigeo`, `sol`, `cdr`. See [docs/glossary.md](docs/glossary.md).

## Code rules

The linter enforces most of these; the rest are checked in review.

- No `any`, no `@ts-ignore`, no non-null assertions (`!`), no `console` in `src/`.
- Every exported function has an explicit return type and JSDoc.
- Money never uses raw `number` arithmetic. Use the helpers in `src/core/money`.
- Layers only import downwards: `client` → `cdr` / `transport` → `signer` → `xml` → `core`. `core` imports nothing from the others and must run in a browser.
- Functions in `core` and `xml` are pure: no network, no clock, no randomness. Pass dates in.
- Errors from SUNAT are returned as data (`result.ok === false`), never thrown.
- Never log, throw or serialize a password, private key or certificate.
- No new runtime dependency without a written justification in the PR and the maintainer's approval.
- No `TODO` without a linked issue.

## Tests

- Every behavior has a test. A bug fix starts with a test that fails.
- Unit tests live next to the code. Integration tests against SUNAT beta live in `test/integration/` and run nightly.
- Coverage thresholds: 90% overall, 95% in `src/core`. CI fails below them.
- XML output is compared byte by byte with reviewed fixtures. Changing a fixture requires explaining why in the PR.
- Test certificates are self-signed and generated for tests. Never commit a real certificate or real taxpayer data.

## Changesets and releases

If users can see your change, run `pnpm changeset` and describe it in one line. CI requires a changeset when `src/` changes. Releases are published from GitHub Actions only; nobody runs `npm publish` from a laptop.

`package.json` has `"private": true` until the first release. This stops the release workflow from publishing anything to npm by accident. The PR that prepares `0.1.0` removes that line, and that PR needs the maintainer's approval.

## Architecture decisions

Decisions that are not obvious are recorded in `docs/adr/`. Read them before changing how something works, and add a new ADR when you change a decision.
