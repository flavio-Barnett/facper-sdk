# facper

Facturación electrónica SUNAT (Perú) para TypeScript y JavaScript: calcula el IGV, valida, arma el XML UBL 2.1, firma y envía en pocas líneas.

> **Estado: en construcción.** Todavía no hay una versión publicada. No lo uses para emitir comprobantes reales.

```ts
import { createFacper } from 'facper'

const sunat = createFacper({
  environment: 'beta',
  issuer: {
    ruc: '20000000001',
    legalName: 'MI EMPRESA SAC',
    ubigeo: '150101',
    address: 'AV. LIMA 123',
  },
  sol: { user: 'MODDATOS', password: 'moddatos' },
  certificate: { pfx: './certificate.pfx', password: process.env.CERT_PASSWORD },
})

const result = await sunat.invoice({
  series: 'F001',
  number: 1,
  customer: { documentType: 'ruc', documentNumber: '20123456786', legalName: 'CLIENTE SAC' },
  items: [{ description: 'Laptop', quantity: 2, priceWithIgv: 3540 }],
})
```

_Esta es la API objetivo de la versión 0.1; aún no está implementada._

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir un PR. Para reportar una vulnerabilidad, sigue [SECURITY.md](SECURITY.md).

## Licencia

[MIT](LICENSE). Proyecto independiente: no es un producto oficial de SUNAT ni está afiliado a ella.
