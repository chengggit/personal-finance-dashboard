import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

// Flat ESLint config. Prettier (eslint-config-prettier) is last so it
// disables stylistic rules that would fight the formatter.
export default [
  { ignores: ['dist/**', 'node_modules/**', '.agents/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Classic hooks rules only. react-hooks v6's `recommended` preset also
    // enables React Compiler diagnostics (set-state-in-effect,
    // preserve-manual-memoization, ...) which this pre-compiler codebase
    // would fail thousands of times; enable them per-file when migrating.
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  {
    // Node-side files: the API, CLI and dev runner.
    files: [
      'vite.config.ts',
      'eslint.config.js',
      'server/**/*.ts',
      'scripts/**/*.mjs',
      'bin/**/*.mjs',
    ],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  prettier,
]
