/**
 * Where a document is sent.
 *
 * - `beta`: SUNAT's public test service. Documents have no legal effect.
 * - `production`: SUNAT's real service. Every accepted document is legally binding.
 * - `mock`: no network at all. Answers like SUNAT, for tests and demos.
 *
 * There is no default on purpose: issuing in production by accident is the most
 * expensive mistake a user of this library can make.
 */
export const ENVIRONMENTS = ['beta', 'production', 'mock'] as const

export type Environment = (typeof ENVIRONMENTS)[number]

/** Narrows an unknown value (for example an env var) to a valid {@link Environment}. */
export function isEnvironment(value: unknown): value is Environment {
  return typeof value === 'string' && (ENVIRONMENTS as readonly string[]).includes(value)
}
