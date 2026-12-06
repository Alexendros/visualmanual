import js from '@eslint/js'
import prettierRecommended from 'eslint-config-prettier'
import globals from 'globals'

export default [
  {
    ignores: [
      'node_modules/**',
      'v*/**',
      'dist/**',
      'test-results/**',
      'playwright-report/**',
      'visual-diffs/**',
      'package-lock.json'
    ]
  },
  js.configs.recommended,
  {
    // Reglas comunes a todo el proyecto
    files: ['**/*.mjs', '**/*.js'],
    languageOptions: {
      sourceType: 'module',
      ecmaVersion: 'latest'
    },
    rules: {
      semi: ['error', 'never'],
      quotes: ['error', 'single'],
      indent: ['error', 2],
      'comma-dangle': ['error', 'never'],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      eqeqeq: ['warn', 'always'],
      curly: ['warn', 'all'],
      'no-console': 'off',
      'no-plusplus': 'off',
      'no-empty': ['warn', { allowEmptyCatch: true }],
      'no-regex-spaces': 'error'
    }
  },
  {
    // Bibliotecas del navegador (catalog.js, color.js, tests y utilidades de browser)
    files: [
      'catalog.js',
      'catalog-logic.js',
      'color.js',
      'starter-theme.js',
      'scripts/browser/**/*.mjs',
      'scripts/browser.mjs',
      'scripts/font-check.mjs'
    ],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        VisualManualCatalog: 'readonly',
        VisualManualColor: 'readonly'
      }
    }
  },
  {
    // Scripts de Node (generadores, release, utilidades)
    files: ['scripts/**/*.mjs', 'playwright.config.mjs'],
    languageOptions: {
      globals: { ...globals.node }
    }
  },
  prettierRecommended
]
