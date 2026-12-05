import js from '@eslint/js'
import prettierRecommended from 'eslint-config-prettier'
import jsdocPlugin from 'eslint-plugin-jsdoc'

// Globales de entorno de navegador (catalog.js, catalog-logic.js, color.js, scripts/browser/*)
const browserGlobals = {
  document: 'readonly',
  window: 'readonly',
  navigator: 'readonly',
  location: 'readonly',
  history: 'readonly',
  localStorage: 'readonly',
  sessionStorage: 'readonly',
  matchMedia: 'readonly',
  getComputedStyle: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  fetch: 'readonly',
  requestAnimationFrame: 'readonly',
  ResizeObserver: 'readonly',
  DOMMatrixReadOnly: 'readonly',
  MutationObserver: 'readonly',
  VisualManualCatalog: 'readonly',
  VisualManualColor: 'readonly',
  VisualManualTheme: 'readonly',
  performance: 'readonly',
  PerformanceObserver: 'readonly',
  Storage: 'readonly',
  clearTimeout: 'readonly',
  setTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  module: 'readonly',
  exports: 'readonly'
}

// Globales de Node para scripts de generación y configuración
const nodeGlobals = {
  process: 'readonly',
  Buffer: 'readonly',
  console: 'readonly',
  __dirname: 'readonly',
  structuredClone: 'readonly',
  performance: 'readonly',
  URL: 'readonly',
  fetch: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly'
}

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
    // Reglas comunes
    files: ['**/*.mjs', '**/*.js'],
    languageOptions: {
      sourceType: 'module',
      ecmaVersion: 2022
    },
    plugins: {
      jsdoc: jsdocPlugin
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
      'no-regex-spaces': 'error',
      'jsdoc/require-jsdoc': ['off']
    }
  },
  {
    // Archivos del navegador: globales de DOM
    files: ['catalog.js', 'catalog-logic.js', 'color.js', 'scripts/browser/**/*.mjs'],
    languageOptions: {
      globals: browserGlobals
    },
    rules: {
      'no-undef': 'off'
    }
  },
  {
    // Scripts de Node (generadores, utilidades): globales de Node + JSDoc
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: nodeGlobals
    },
    rules: {
      'no-undef': 'off',
      'jsdoc/require-jsdoc': [
        'warn',
        {
          require: {
            FunctionDeclaration: true,
            ArrowFunctionExpression: true,
            FunctionExpression: false
          }
        }
      ],
      'jsdoc/require-description': ['warn'],
      'jsdoc/require-param': ['warn']
    }
  },
  {
    // playwright.config.mjs: globals de Node y process
    files: ['playwright.config.mjs'],
    languageOptions: {
      globals: nodeGlobals
    },
    rules: {
      'no-undef': 'off'
    }
  },
  {
    // Scripts con top-level await y explicit resource management (await using)
    files: ['scripts/browser.mjs', 'scripts/utils/replace.mjs'],
    languageOptions: {
      sourceType: 'module',
      ecmaVersion: 'latest',
      globals: nodeGlobals
    },
    rules: {
      'no-undef': 'off'
    }
  },
  prettierRecommended
]
