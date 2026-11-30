# Glossary

Names used in the code and the SUNAT term they stand for.

| Code                                         | SUNAT / Peru                                 | Notes                                   |
| -------------------------------------------- | -------------------------------------------- | --------------------------------------- |
| `invoice`                                    | Factura electrónica (01)                     | Requires a customer with RUC            |
| `receipt`                                    | Boleta de venta electrónica (03)             | Customer document optional below S/ 700 |
| `creditNote`                                 | Nota de crédito (07)                         |                                         |
| `debitNote`                                  | Nota de débito (08)                          | v1                                      |
| `dailySummary`                               | Resumen diario (RC)                          | v1                                      |
| `voidedDocuments`                            | Comunicación de baja (RA)                    | v1                                      |
| `despatch`                                   | Guía de remisión electrónica (09)            | v1                                      |
| `issuer`                                     | Emisor                                       |                                         |
| `customer`                                   | Adquirente / cliente                         |                                         |
| `legalName`                                  | Razón social                                 |                                         |
| `tradeName`                                  | Nombre comercial                             |                                         |
| `series`                                     | Serie                                        | e.g. `F001`, `B001`                     |
| `number`                                     | Correlativo                                  | 1 to 99999999                           |
| `price`                                      | Valor unitario (without IGV)                 |                                         |
| `priceWithIgv`                               | Precio unitario (with IGV)                   |                                         |
| `taxed` / `exempt` / `unaffected` / `export` | Gravado / exonerado / inafecto / exportación | Catálogo 07                             |
| `ruc`, `igv`, `ubigeo`, `sol`, `cdr`         | Not translated                               |                                         |
| `environment`                                | Ambiente: beta / producción                  | Plus `mock`, offline                    |
