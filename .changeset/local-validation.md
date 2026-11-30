---
'facper': patch
---

Add local validation for facturas and boletas before anything is sent: RUC check digit, series, number, issue date in Lima time, customer documents, lines, exactly one of `price` or `priceWithIgv`, the S/ 700 rule for anonymous boletas and the issuer data. Every rule reports all problems at once as `SunatIssue` objects with a `FACPER_*` code, the exact field and a fix in Spanish or English. Internal for now; not yet part of the public API.
