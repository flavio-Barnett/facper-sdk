// @ts-check
import { defineConfig } from 'eslint/config'
import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import { flatConfigs as importX } from 'eslint-plugin-import-x'
import n from 'eslint-plugin-n'
import security from 'eslint-plugin-security'
import globals from 'globals'
import { configs as tsConfigs } from 'typescript-eslint'

export default defineConfig(
  { ignores: ['dist', 'coverage', 'node_modules', 'test/fixtures', 'docs/sunat'] },

  js.configs.recommended,
  ...tsConfigs.strictTypeChecked,
  ...tsConfigs.stylisticTypeChecked,
  importX.recommended,
  importX.typescript,
  security.configs.recommended,

  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        projectService: { allowDefaultProject: ['eslint.config.js', 'commitlint.config.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      'import-x/resolver': { typescript: true, node: true },
    },
    rules: {
      // No escape hatches in library code
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description' },
      ],
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/consistent-type-exports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
        {
          selector: 'interface',
          format: ['PascalCase'],
          custom: { regex: '^I[A-Z]', match: false },
        },
        {
          selector: 'variable',
          modifiers: ['const', 'global'],
          format: ['camelCase', 'UPPER_CASE', 'PascalCase'],
        },
        {
          selector: 'variable',
          types: ['boolean'],
          format: ['PascalCase'],
          prefix: ['is', 'has', 'should', 'can'],
          filter: { regex: '^[A-Z_]+$', match: false },
        },
      ],
      eqeqeq: ['error', 'always'],
      'no-console': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'child_process', message: 'Not allowed in library code.' },
            { name: 'node:child_process', message: 'Not allowed in library code.' },
          ],
        },
      ],
      'import-x/no-cycle': 'error',
      'import-x/no-default-export': 'error',
      'import-x/no-extraneous-dependencies': [
        'error',
        { devDependencies: ['**/*.test.ts', 'test/**', 'scripts/**', '*.config.*'] },
      ],
    },
  },

  // Node-specific checks for library code
  { files: ['src/**/*.ts'], ...n.configs['flat/recommended-module'] },
  {
    files: ['src/**/*.ts'],
    rules: {
      'n/no-missing-import': 'off', // TypeScript resolves imports
      'n/no-unsupported-features/node-builtins': ['error', { version: '>=18.0.0' }],
      'n/no-unsupported-features/es-syntax': 'off',
    },
  },

  // Config files and tests may use default exports and dev tools
  {
    files: ['*.config.*', 'eslint.config.js', 'commitlint.config.js'],
    rules: { 'import-x/no-default-export': 'off' },
  },
  {
    files: ['**/*.test.ts', 'test/**'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      'security/detect-non-literal-fs-filename': 'off',
    },
  },
  {
    files: ['test/smoke/**', 'scripts/**/*.mjs'],
    ...tsConfigs.disableTypeChecked,
  },
  {
    // Smoke tests import the built package by name, as a user would
    files: ['test/smoke/**'],
    rules: {
      'import-x/no-unresolved': 'off',
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  prettier,
)
