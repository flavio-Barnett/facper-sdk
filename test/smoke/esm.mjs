// Imports the built package the way an ESM user would.
import assert from 'node:assert/strict'

import { ENVIRONMENTS, isEnvironment } from 'facper'

assert.deepEqual(ENVIRONMENTS, ['beta', 'production', 'mock'])
assert.equal(isEnvironment('beta'), true)
process.stdout.write('esm smoke ok\n')
