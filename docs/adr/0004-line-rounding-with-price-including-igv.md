# 4. Line rounding when the price includes IGV

Date: 2026-11-30

## Status

Accepted

## Context

Most shops in Peru price products with IGV included: a coffee costs S/ 10.00. The textbook calculation
(`unitValue = 10 / 1.18`, `lineValue = r2(quantity × unitValue)`, `igv = r2(lineValue × 0.18)`) gives a base
of 8.47 and an IGV of 1.52, so the customer is charged **S/ 9.99**. Shop owners notice that céntimo, their
cash register disagrees with the invoice, and they blame the library.

## Decision

The calculation depends on which price the user gave:

- `price` (without IGV): `lineValue = r2(quantity × price)`, `igv = r2(lineValue × rate)`. IGV is added on top.
- `priceWithIgv`: `lineTotal = r2(quantity × priceWithIgv)`, `lineValue = r2(lineTotal / (1 + rate))`,
  `igv = lineTotal − lineValue`. The amount the customer sees is kept exact: S/ 10.00 = 8.47 + 1.53.

With `priceWithIgv`, the line IGV differs from `r2(lineValue × rate)` by at most S/ 0.01. A property test
enforces that bound for random inputs. Totals are always the sum of the lines; Facper never spreads a total
back over the lines.

## Consequences

- What the user charges and what the XML says always match.
- SUNAT accepts a small difference between the IGV and base × rate. The exact tolerance (per line and per
  document) comes from the official validation rules spreadsheet and must be confirmed in SUNAT beta before
  the first release [verificar]. If it turns out to be stricter than one céntimo per line, this ADR is revisited.
- Rounding is half away from zero on 2 decimals, as decided in ADR 0003.
