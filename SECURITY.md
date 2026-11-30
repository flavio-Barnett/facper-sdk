# Security policy

facper handles digital certificates and SOL credentials of real companies. We treat security reports as the highest priority.

## Reporting a vulnerability

**Do not open a public issue.** Report it privately through
[GitHub Security Advisories](https://github.com/flavio-Barnett/facper-sdk/security/advisories/new).

Include the affected version, how to reproduce it and the impact. Never include real credentials, certificates or taxpayer data.

- We acknowledge the report within **72 hours**.
- We send a fix plan within **7 days**.
- We publish a patched version and an advisory, and credit you unless you prefer otherwise.

## Supported versions

Only the latest minor release receives security fixes while the project is in `0.x`.

## What we do to keep users safe

- At most two runtime dependencies, reviewed on every change.
- Secrets are never written to logs, errors or serialized objects; a test enforces it.
- Releases are published only from GitHub Actions, with npm provenance.
- CodeQL, dependency review, gitleaks and Dependabot run on the repository.
