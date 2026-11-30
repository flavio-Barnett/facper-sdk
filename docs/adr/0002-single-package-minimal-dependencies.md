# 2. Single package with minimal runtime dependencies

Date: 2026-11-30 · Status: accepted

## Context

Competing libraries split into many packages or depend on heavy libraries (axios, SOAP clients, PDF engines). Users pay for that in install size, security exposure and version conflicts. The library handles company certificates and credentials, so every dependency is part of its attack surface.

## Decision

- Ship one npm package, `facper`, with subpath exports. Only framework integrations (for example NestJS) get separate packages.
- Allow at most two runtime dependencies for the MVP: `fflate` (ZIP) and `node-forge` (reading `.pfx` files). XML, SOAP and canonicalization are written in-house.
- Support Node 18+ at runtime (tested by importing the build), Bun and Deno; ESM and CommonJS.
- Development tooling requires Node 22+.

## Consequences

More code to own and test, especially the XML signature, which is verified in tests against an independent implementation. In exchange, the install is small and auditable, and no third-party package can leak a user's certificate.
