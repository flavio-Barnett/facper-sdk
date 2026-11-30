import { describe, expect, it } from 'vitest'

import { ENVIRONMENTS, isEnvironment } from './environment.js'

describe('isEnvironment', () => {
  it.each(ENVIRONMENTS)('accepts %s', (environment) => {
    expect(isEnvironment(environment)).toBe(true)
  })

  it.each(['', 'BETA', 'prod', 'test', null, undefined, 1, {}])('rejects %j', (value) => {
    expect(isEnvironment(value)).toBe(false)
  })
})
