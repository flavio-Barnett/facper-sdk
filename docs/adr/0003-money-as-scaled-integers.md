# 3. Money as scaled integers with half-away-from-zero rounding

Date: 2026-11-30 · Status: accepted

## Context

JavaScript numbers are binary floating point: `0.1 + 0.2` is `0.30000000000000004` and `Math.round(1.005 * 100) / 100` is `1`, not `1.01`. A one-cent difference between line totals and document totals is enough for SUNAT to reject or observe an invoice, and a rejected invoice consumes its number.

## Decision

- Every amount is a `Decimal`: an immutable wrapper around a `bigint` holding the value times 10^10. Ten decimals match the n(12,10) format SUNAT allows for unit values and prices.
- Addition and subtraction are exact. Multiplication and division round to 10 decimals.
- Rounding is half away from zero (1.005 → 1.01, -2.5 → -3), the convention for money in Peru.
- Amounts are rounded to 2 decimals only where the XML requires it, never in between.
- No dependency (`big.js`, `decimal.js`): `bigint` is native in every supported runtime and the needed operations are small enough to own and test exhaustively.

## Consequences

Code must never do arithmetic on raw `number` amounts; reviewers reject it. User input may still arrive as `number`; it is converted with `Decimal.from`, which reads the shortest decimal representation, so `1.005` stays `1.005`.
