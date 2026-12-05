// Configuración centralizada de tests e2e con Playwright
// Fuente única para proyectos, umbrales, viewports y temas.

import { devices } from "@playwright/test";

export const TEST_CONFIG = {
  // Umbrales de rendimiento (Core Web Vitals - "Good")
  PERFORMANCE: {
    LCP_MAX_MS: 2500,
    CLS_MAX: 0.1,
    TBT_MAX_MS: 200,
    INP_MAX_MS: 200,
    FCP_MAX_MS: 1800,
    TTFB_MAX_MS: 800,
  },

  // Umbrales de regresión visual
  VISUAL: {
    THRESHOLD: 0.002, // 0.2% de diferencia de píxeles
    MAX_DIFF_PIXELS: 50,
  },

  // Viewports por dispositivo
  VIEWPORTS: {
    mobile: { width: 320, height: 800 },
    tablet: { width: 768, height: 800 },
    desktop: { width: 1280, height: 800 },
    mobileSmall: { width: 375, height: 800 },
  },

  // Temas de color
  COLOR_SCHEMES: ["light", "dark", "no-preference"],

  // Tags de axe-core
  AXE_TAGS: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],

  // Rutas
  PATHS: {
    BASELINE_DIR: "scripts/browser/fixtures/baseline",
    ACTUAL_DIR: "scripts/browser/fixtures/actual",
    RESULTS_DIR: "test-results",
    SNAPSHOT_DIR: "scripts/browser/fixtures/baseline",
  },

  // Configuración de proyectos de Playwright
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 5"] },
    },
    {
      name: "mobile-safari",
      use: { ...devices["iPhone 12"] },
    },
  ],

  // Retries para tests flaky
  retries: 2,

  // Timeouts
  timeout: 60000,
  expect: {
    timeout: 10000,
    toHaveScreenshot: {
      threshold: 0.002,
      maxDiffPixels: 50,
    },
  },
};

// Páginas principales del sitio (sin extensión .html)
export const MAIN_PAGES = [
  "/",
  "/fundamentos.html",
  "/componentes.html",
  "/patrones.html",
  "/uso.html",
];

// Componentes con pieza propia (para tests de catálogo)
export const PIECE_IDS = [
  "boton",
  "campo",
  "eleccion",
  "insignia",
  "aviso-corto",
  "progreso",
  "vacio",
  "ficha",
  "revelar",
  "codigo-tecla",
  "migas",
  "paginacion",
  "confirmar",
  "glosario-pieza",
  "utilidades",
];

export default TEST_CONFIG;
