import { describe, expectTypeOf, it } from 'vitest'
import type { Customer, SaleInput, SaleItem } from './types.js'

// These checks run in `pnpm typecheck`: a @ts-expect-error that stops failing breaks the build.
describe('SaleItem type', () => {
  it('accepts exactly one of price or priceWithIgv', () => {
    expectTypeOf({ description: 'x', quantity: 1, price: 10 }).toExtend<SaleItem>()
    expectTypeOf({ description: 'x', quantity: '1', priceWithIgv: '11.80' }).toExtend<SaleItem>()

    // @ts-expect-error -- both prices at once must not compile
    const both: SaleItem = { description: 'x', quantity: 1, price: 10, priceWithIgv: 11.8 }
    // @ts-expect-error -- a line without price must not compile
    const none: SaleItem = { description: 'x', quantity: 1 }
    expectTypeOf(both).toEqualTypeOf<SaleItem>()
    expectTypeOf(none).toEqualTypeOf<SaleItem>()
  })
})

describe('Customer type', () => {
  it('requires a document number unless the type is none', () => {
    expectTypeOf({ documentType: 'none' as const }).toExtend<Customer>()
    expectTypeOf({
      documentType: 'dni' as const,
      documentNumber: '01234567',
      legalName: 'Ana',
    }).toExtend<Customer>()

    // @ts-expect-error -- a DNI customer without number must not compile
    const missing: Customer = { documentType: 'dni', legalName: 'Ana' }
    // @ts-expect-error -- a customer without document cannot carry a number
    const extra: Customer = { documentType: 'none', documentNumber: '01234567' }
    expectTypeOf(missing).toEqualTypeOf<Customer>()
    expectTypeOf(extra).toEqualTypeOf<Customer>()
  })
})

describe('SaleInput type', () => {
  it('only allows PEN or USD', () => {
    expectTypeOf<SaleInput['currency']>().toEqualTypeOf<'PEN' | 'USD' | undefined>()
  })
})
