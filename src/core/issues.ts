/** Language of human-readable messages. Spanish is the default. */
export type Locale = 'es' | 'en'

/**
 * A problem found in a document, either by Facper before sending or by SUNAT.
 * Local checks use codes that start with `FACPER_`.
 */
export interface SunatIssue {
  /** SUNAT code (e.g. `'2800'`) or a local `FACPER_*` code. */
  readonly code: string
  /** What is wrong, in the requested locale. */
  readonly message: string
  /** Original SUNAT text, when the issue came from SUNAT. */
  readonly sunatMessage?: string
  /** Path in the input, e.g. `items[1].price`. */
  readonly field?: string
  /** How to solve it, in the requested locale. */
  readonly fix?: string
}

interface Text {
  readonly es: string
  readonly en: string
}

interface IssueDefinition {
  readonly code: string
  readonly message: Text
  readonly fix: Text
}

const DEFINITIONS = {
  priceAmbiguous: {
    code: 'FACPER_PRICE_AMBIGUOUS',
    message: {
      es: 'La línea tiene price y priceWithIgv a la vez.',
      en: 'The line has both price and priceWithIgv.',
    },
    fix: {
      es: 'Envía solo uno: price (sin IGV) o priceWithIgv (con IGV).',
      en: 'Send only one: price (without IGV) or priceWithIgv (with IGV).',
    },
  },
  priceMissing: {
    code: 'FACPER_PRICE_AMBIGUOUS',
    message: {
      es: 'La línea no tiene precio.',
      en: 'The line has no price.',
    },
    fix: {
      es: 'Envía price (sin IGV) o priceWithIgv (con IGV).',
      en: 'Send price (without IGV) or priceWithIgv (with IGV).',
    },
  },
  invalidPrice: {
    code: 'FACPER_INVALID_ITEM',
    message: {
      es: 'El precio debe ser un número mayor a 0 con hasta 10 decimales.',
      en: 'The price must be a number greater than 0 with up to 10 decimals.',
    },
    fix: {
      es: 'Usa un número o un texto como "19.90". Las líneas gratuitas llegan en la v1.',
      en: 'Use a number or a string such as "19.90". Free lines arrive in v1.',
    },
  },
  invalidRuc: {
    code: 'FACPER_INVALID_RUC',
    message: {
      es: 'El RUC no es válido.',
      en: 'The RUC is not valid.',
    },
    fix: {
      es: 'Debe tener 11 dígitos, empezar con 10, 15, 16, 17 o 20 y tener el dígito verificador correcto.',
      en: 'It must have 11 digits, start with 10, 15, 16, 17 or 20 and have a correct check digit.',
    },
  },
  invoiceRequiresRuc: {
    code: 'FACPER_INVOICE_REQUIRES_RUC',
    message: {
      es: 'Una factura exige un cliente con RUC.',
      en: 'An invoice requires a customer with a RUC.',
    },
    fix: {
      es: 'Usa documentType "ruc" o emite una boleta.',
      en: 'Use documentType "ruc" or issue a receipt instead.',
    },
  },
  invalidSeries: {
    code: 'FACPER_INVALID_SERIES',
    message: {
      es: 'La serie no es válida para este comprobante.',
      en: 'The series is not valid for this document.',
    },
    fix: {
      es: 'Usa 4 caracteres en mayúsculas: F + 3 para factura (F001), B + 3 para boleta (B001).',
      en: 'Use 4 uppercase characters: F + 3 for an invoice (F001), B + 3 for a receipt (B001).',
    },
  },
  invalidNumber: {
    code: 'FACPER_INVALID_NUMBER',
    message: {
      es: 'El número debe ser un entero entre 1 y 99999999.',
      en: 'The number must be an integer between 1 and 99999999.',
    },
    fix: {
      es: 'Usa el siguiente correlativo de la serie, sin ceros a la izquierda.',
      en: 'Use the next number of the series, without leading zeros.',
    },
  },
  receiptRequiresId: {
    code: 'FACPER_RECEIPT_REQUIRES_ID',
    message: {
      es: 'Una boleta mayor a S/ 700 exige identificar al cliente.',
      en: 'A receipt above S/ 700 must identify the customer.',
    },
    fix: {
      es: 'Envía el documento y el nombre del cliente (DNI, CE, pasaporte o RUC).',
      en: "Send the customer's document and name (DNI, CE, passport or RUC).",
    },
  },
  noItems: {
    code: 'FACPER_INVALID_ITEM',
    message: {
      es: 'El comprobante no tiene líneas.',
      en: 'The document has no lines.',
    },
    fix: {
      es: 'Agrega al menos una línea en items.',
      en: 'Add at least one line to items.',
    },
  },
  invalidDescription: {
    code: 'FACPER_INVALID_ITEM',
    message: {
      es: 'La descripción debe tener entre 1 y 250 caracteres.',
      en: 'The description must have between 1 and 250 characters.',
    },
    fix: {
      es: 'Escribe una descripción más corta o detalla el producto en otra línea.',
      en: 'Write a shorter description or describe the product in another line.',
    },
  },
  invalidQuantity: {
    code: 'FACPER_INVALID_ITEM',
    message: {
      es: 'La cantidad debe ser mayor a 0 con hasta 10 decimales.',
      en: 'The quantity must be greater than 0 with up to 10 decimals.',
    },
    fix: {
      es: 'Usa un número o un texto como "2.5".',
      en: 'Use a number or a string such as "2.5".',
    },
  },
  invalidIgv: {
    code: 'FACPER_INVALID_ITEM',
    message: {
      es: 'La afectación del IGV no es válida.',
      en: 'The IGV affectation is not valid.',
    },
    fix: {
      es: 'Usa "taxed", "exempt", "unaffected" o "export".',
      en: 'Use "taxed", "exempt", "unaffected" or "export".',
    },
  },
  invalidUnitCode: {
    code: 'FACPER_INVALID_ITEM',
    message: {
      es: 'La unidad de medida no es válida.',
      en: 'The unit code is not valid.',
    },
    fix: {
      es: 'Usa un código UN/ECE de 1 a 3 caracteres en mayúsculas, por ejemplo "NIU" o "KGM".',
      en: 'Use a UN/ECE code of 1 to 3 uppercase characters, e.g. "NIU" or "KGM".',
    },
  },
  invalidProductCode: {
    code: 'FACPER_INVALID_ITEM',
    message: {
      es: 'El código de producto SUNAT debe tener 8 dígitos (UNSPSC).',
      en: 'The SUNAT product code must have 8 digits (UNSPSC).',
    },
    fix: {
      es: 'Usa el código UNSPSC del producto o quita sunatProductCode.',
      en: 'Use the UNSPSC code of the product or remove sunatProductCode.',
    },
  },
  invalidItemCode: {
    code: 'FACPER_INVALID_ITEM',
    message: {
      es: 'El código interno debe tener entre 1 y 30 caracteres.',
      en: 'The product code must have between 1 and 30 characters.',
    },
    fix: {
      es: 'Acorta el código o quita code.',
      en: 'Shorten the code or remove code.',
    },
  },
  invalidUbigeo: {
    code: 'FACPER_INVALID_UBIGEO',
    message: {
      es: 'El ubigeo debe tener 6 dígitos y un departamento entre 01 y 25.',
      en: 'The ubigeo must have 6 digits and a department between 01 and 25.',
    },
    fix: {
      es: 'Usa el ubigeo INEI del domicilio fiscal, por ejemplo "150101" para Lima.',
      en: 'Use the INEI ubigeo of the tax address, e.g. "150101" for Lima.',
    },
  },
  invalidIssueDate: {
    code: 'FACPER_INVALID_ISSUE_DATE',
    message: {
      es: 'La fecha de emisión no es válida.',
      en: 'The issue date is not valid.',
    },
    fix: {
      es: 'Usa el formato YYYY-MM-DD o un Date válido.',
      en: 'Use the YYYY-MM-DD format or a valid Date.',
    },
  },
  futureIssueDate: {
    code: 'FACPER_ISSUE_DATE_OUT_OF_RANGE',
    message: {
      es: 'La fecha de emisión es posterior a hoy en Lima.',
      en: 'The issue date is later than today in Lima.',
    },
    fix: {
      es: 'Emite con la fecha de hoy o una anterior.',
      en: "Issue with today's date or an earlier one.",
    },
  },
  invalidCurrency: {
    code: 'FACPER_INVALID_CURRENCY',
    message: {
      es: 'La moneda no es válida.',
      en: 'The currency is not valid.',
    },
    fix: {
      es: 'Usa "PEN" o "USD".',
      en: 'Use "PEN" or "USD".',
    },
  },
  invalidOperationType: {
    code: 'FACPER_INVALID_OPERATION_TYPE',
    message: {
      es: 'El tipo de operación no está soportado.',
      en: 'The operation type is not supported.',
    },
    fix: {
      es: 'Usa "0101" (venta interna). Los demás llegan en la v1.',
      en: 'Use "0101" (domestic sale). The others arrive in v1.',
    },
  },
  invalidDocumentType: {
    code: 'FACPER_INVALID_CUSTOMER',
    message: {
      es: 'El tipo de documento del cliente no es válido.',
      en: "The customer's document type is not valid.",
    },
    fix: {
      es: 'Usa "ruc", "dni", "ce", "passport" o "none".',
      en: 'Use "ruc", "dni", "ce", "passport" or "none".',
    },
  },
  invalidDni: {
    code: 'FACPER_INVALID_CUSTOMER',
    message: {
      es: 'El DNI debe tener 8 dígitos.',
      en: 'The DNI must have 8 digits.',
    },
    fix: {
      es: 'Revisa el número; si empieza con 0, envíalo como texto.',
      en: 'Check the number; if it starts with 0, send it as a string.',
    },
  },
  invalidForeignDocument: {
    code: 'FACPER_INVALID_CUSTOMER',
    message: {
      es: 'El carné de extranjería o pasaporte debe tener de 1 a 12 letras o dígitos.',
      en: 'The foreign ID or passport must have 1 to 12 letters or digits.',
    },
    fix: {
      es: 'Envía el número sin espacios ni guiones.',
      en: 'Send the number without spaces or dashes.',
    },
  },
  unexpectedDocumentNumber: {
    code: 'FACPER_INVALID_CUSTOMER',
    message: {
      es: 'Un cliente sin documento no puede tener número de documento.',
      en: 'A customer without a document cannot have a document number.',
    },
    fix: {
      es: 'Quita documentNumber o cambia documentType.',
      en: 'Remove documentNumber or change documentType.',
    },
  },
  invalidCustomerName: {
    code: 'FACPER_INVALID_CUSTOMER',
    message: {
      es: 'El nombre o razón social del cliente debe tener entre 1 y 1500 caracteres.',
      en: "The customer's name must have between 1 and 1500 characters.",
    },
    fix: {
      es: 'Envía legalName con el nombre del cliente.',
      en: "Send legalName with the customer's name.",
    },
  },
  invalidIssuerName: {
    code: 'FACPER_INVALID_ISSUER',
    message: {
      es: 'La razón social del emisor debe tener entre 1 y 1500 caracteres.',
      en: "The issuer's legal name must have between 1 and 1500 characters.",
    },
    fix: {
      es: 'Usa la razón social registrada en SUNAT.',
      en: 'Use the legal name registered with SUNAT.',
    },
  },
  invalidIssuerAddress: {
    code: 'FACPER_INVALID_ISSUER',
    message: {
      es: 'La dirección del emisor debe tener entre 1 y 200 caracteres.',
      en: "The issuer's address must have between 1 and 200 characters.",
    },
    fix: {
      es: 'Usa la dirección del domicilio fiscal.',
      en: 'Use the tax address.',
    },
  },
  invalidEstablishmentCode: {
    code: 'FACPER_INVALID_ISSUER',
    message: {
      es: 'El código de establecimiento debe tener 4 dígitos.',
      en: 'The establishment code must have 4 digits.',
    },
    fix: {
      es: 'Usa "0000" para el domicilio fiscal o el código del anexo registrado en SUNAT.',
      en: 'Use "0000" for the tax address or the annex code registered with SUNAT.',
    },
  },
} as const satisfies Record<string, IssueDefinition>

/** Every problem Facper can detect locally, by name. */
export type IssueKey = keyof typeof DEFINITIONS

/** Every key, for exhaustive tests of the messages. */
export const ISSUE_KEYS = Object.keys(DEFINITIONS) as IssueKey[]

/** Every distinct local code, for documentation and exhaustive tests. */
export const LOCAL_ISSUE_CODES: readonly string[] = [
  ...new Set(Object.values(DEFINITIONS).map((definition) => definition.code)),
]

/** Builds a {@link SunatIssue} for a local check. */
export function createIssue(key: IssueKey, field: string, locale: Locale = 'es'): SunatIssue {
  // eslint-disable-next-line security/detect-object-injection -- key is a closed union of literal keys, never user input
  const definition: IssueDefinition = DEFINITIONS[key]
  const isEnglish = locale === 'en'
  return {
    code: definition.code,
    message: isEnglish ? definition.message.en : definition.message.es,
    field,
    fix: isEnglish ? definition.fix.en : definition.fix.es,
  }
}
