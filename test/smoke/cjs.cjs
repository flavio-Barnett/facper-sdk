// Requires the built package the way a CommonJS user would.
const assert = require('node:assert/strict')

const { ENVIRONMENTS, isEnvironment } = require('facper')

assert.deepEqual(ENVIRONMENTS, ['beta', 'production', 'mock'])
assert.equal(isEnvironment('production'), true)
process.stdout.write('cjs smoke ok\n')
