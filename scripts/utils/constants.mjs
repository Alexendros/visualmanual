// Constantes centralizadas de VisualManual
// Fuente única de umbrales, selectores, rutas y configuración compartida.

export const THRESHOLDS = {
  CONTRAST_TEXT: 4.5,
  CONTRAST_UI: 3,
  TARGET_MIN_PX: 24,
  FOCUS_WIDTH_PX: 2,
  FOCUS_OFFSET_PX: 2
}

export const SELECTORS = {
  DS_COMPONENT: /\.ds-[a-z0-9-]+/,
  SKIP_CLASSES: [
    'is-focus',
    'is-hover',
    'is-settling',
    'is-copied',
    'is-custom',
    'is-following',
    'is-landed',
    'is-reduced'
  ],
  BEM_MODIFIER: /--/,
  BEM_ELEMENT: /__/,
  STATE_PREFIXES: ['is-', 'ds-is-', 'has-', 'aria-']
}

export const PATHS = {
  ROOT: new URL('../', import.meta.url),
  TOKENS_CSS: 'tokens.css',
  COMPONENTS_CSS: 'components.css',
  DOCS_CSS: 'docs.css',
  CATALOG_JS: 'catalog.js',
  CATALOG_LOGIC_JS: 'catalog-logic.js',
  COLOR_JS: 'color.js',
  VERSION_FILE: 'VERSION',
  CHANGELOG: 'CHANGELOG.md',
  SITIO_JSON: 'sitio.json',
  PIEZAS_JSON: 'piezas.json',
  ICONS_SVG: 'icons.svg',
  VERCEL_JSON: 'vercel.json',
  FONTS_DIR: 'fonts/',
  PAGES: ['index.html', 'fundamentos.html', 'componentes.html', 'patrones.html', 'uso.html'],
  GENERATED: [
    'tokens.json',
    'tailwind.snippet.js',
    'content/manifest.json',
    'sitemap.xml',
    'robots.txt',
    '404.html'
  ]
}

export const CSP = {
  INLINE_SCRIPT_HASH: 'sha256-qBv2jJbMl6MNo6hKIqF0V4+extg0P9hsQFYLjit5q5w=',
  STYLE_HASH_STARTER: 'sha256-251szCVs9aNoEPB1j7A+RtdbhEBSX3QlrDTdhNtjSFY=',
  POLICY_BASE:
    "default-src 'self'; script-src 'self' 'sha256-qBv2jJbMl6MNo6hKIqF0V4+extg0P9hsQFYLjit5q5w='; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
  POLICY_STARTER:
    "default-src 'self'; script-src 'self' 'sha256-qBv2jJbMl6MNo6hKIqF0V4+extg0P9hsQFYLjit5q5w='; style-src 'self' 'sha256-251szCVs9aNoEPB1j7A+RtdbhEBSX3QlrDTdhNtjSFY='; font-src 'self'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'"
}

export const MARKERS = {
  ICONS_SPRITE: ['<!-- icons-sprite -->', '<!-- /icons-sprite -->'],
  RAIL: ['<!-- rail:start -->', '<!-- rail:end -->'],
  TOKENS_TABLE: ['<!-- tokens:start -->', '<!-- tokens:end -->'],
  GRUPOS: ['<!-- grupos:start -->', '<!-- grupos:end -->'],
  TEMA_COLOR: ['<!-- tema-color:start -->', '<!-- tema-color:end -->'],
  PIE: ['<!-- pie:start -->', '<!-- pie:end -->'],
  CAMBIOS: ['<!-- cambios:start -->', '<!-- cambios:end -->'],
  PIEZAS: ['<!-- piezas:start -->', '<!-- piezas:end -->'],
  CHIPS_CSS: ['/* chips:start */', '/* chips:end */'],
  TOKENS_INDEX_JS: ['/* tokens-index:start */', '/* tokens-index:end */'],
  PIECES_INDEX_JS: ['/* pieces-index:start */', '/* pieces-index:end */'],
  RESERVA_TOKENS: '/* Reserva generada por make tokens. */'
}

export const BROWSER = {
  VIEWPORTS: [320, 768, 1280],
  COLOR_SCHEMES: ['light', 'dark'],
  AXE_TAGS: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
  ROUTES_BASE: [
    '/',
    '/fundamentos.html',
    '/componentes.html',
    '/patrones.html',
    '/uso.html',
    '/404.html',
    '/starter.html'
  ],
  MISSING_ROUTE: '/ruta/anidada/inexistente.html'
}

export const REGEX = {
  TOKEN: /--ds-[\w-]+/g,
  DS_CLASS_ROOT: /\.ds-([a-z0-9-]+)/g,
  BEM_VARIANT: /\.ds-([a-z0-9]+)--[a-z0-9-]+/g,
  VAR_REF: /var\((--ds-[\w-]+)\)/g,
  OKLCH: /oklch\([^)]+\)/g,
  HEX_COLOR: /^#([0-9a-f]{6})([0-9a-f]{2})?$/i,
  VERSION: /^\d+\.\d+\.\d+$/,
  ISO_DATE_UTC: /^\d{4}-\d{2}-\d{2}T00:00:00Z$/,
  CDN_LINK:
    /href="https:\/\/visualmanual\.alexendros\.dev\/v\d+\.\d+\.\d+\/(tokens\.css|components\.css)" integrity="sha384-[^"]+"/g,
  LOCAL_ASSET: /(["`])v\d+\.\d+\.\d+\/(tokens\.css|components\.css|fonts\/)(?=["`])/g
}

export const THEME_DEFAULTS = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system'
}

export const PIECE_COMPOSE = {
  FICHA_COMPOSES: ['scroll']
}
