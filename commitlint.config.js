export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'core',
        'xml',
        'signer',
        'transport',
        'cdr',
        'errors',
        'client',
        'testing',
        'deps',
        'ci',
        'docs',
        'release',
        'repo',
      ],
    ],
    'subject-case': [2, 'always', 'lower-case'],
    'header-max-length': [2, 'always', 72],
  },
}
