// Tests de rendimiento: Core Web Vitals con umbrales "Good"
import { test, expect } from "@playwright/test";
import { chromium } from "playwright";
import { serve } from "../serve.mjs";
import { mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const THRESHOLDS = {
  LCP_MAX_MS: 2500,
  CLS_MAX: 0.1,
  TBT_MAX_MS: 200,
  INP_MAX_MS: 200,
  FCP_MAX_MS: 1800,
  TTFB_MAX_MS: 800,
};

const PAGES = [
  "/",
  "/fundamentos.html",
  "/componentes.html",
  "/patrones.html",
  "/uso.html",
];

test.describe("Performance Budget", () => {
  let directory;
  let fixture;
  let site;
  let browser;
  let context;
  let page;

  test.beforeAll(async () => {
    directory = await mkdtempDisposable(join(tmpdir(), "visualmanual-perf-"));
    fixture = directory.path;
    const { stageSite } = await import("./browser-utils.mjs");
    await stageSite(fixture);
    site = await serve(fixture);
    browser = await chromium.launch();
    context = await browser.newContext({ reducedMotion: "reduce" });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
    await browser.close();
    await site.close();
    await directory.dispose?.();
  });

  const getMetrics = async () => {
    return page.evaluate(() => {
      const navigation = performance.getEntriesByType("navigation")[0];
      const paint = performance.getEntriesByType("paint");
      const cls = performance.getEntriesByType("layout-shift");
      const lcp = performance.getEntriesByType("largest-contentful-paint");
      const fcp = paint.find((e) => e.name === "first-contentful-paint");
      const totalCLS = cls.reduce((sum, e) => (e.hadRecentInput ? sum : sum + e.value), 0);
      return {
        fcp: fcp ? fcp.startTime : 0,
        lcp: lcp && lcp[0] ? lcp[0].startTime : 0,
        cls: totalCLS,
        ttfb: navigation ? navigation.responseStart - navigation.requestStart : 0,
        loadComplete: navigation ? navigation.loadEventEnd - navigation.fetchStart : 0,
      };
    });
  };

  const assertMetrics = (metrics, label) => {
    expect(metrics.fcp).toBeLessThanOrEqual(THRESHOLDS.FCP_MAX_MS, `${label}: FCP`);
    expect(metrics.lcp).toBeLessThanOrEqual(THRESHOLDS.LCP_MAX_MS, `${label}: LCP`);
    expect(metrics.cls).toBeLessThanOrEqual(THRESHOLDS.CLS_MAX, `${label}: CLS`);
    expect(metrics.ttfb).toBeLessThanOrEqual(THRESHOLDS.TTFB_MAX_MS, `${label}: TTFB`);
  };

  for (const path of PAGES) {
    test(`${path}: Core Web Vitals dentro del presupuesto`, async () => {
      await page.goto(site.url + path);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1000);
      const metrics = await getMetrics();
      console.log(`${path} metrics:`, JSON.stringify(metrics));
      assertMetrics(metrics, path);
    });
  }

  test("homepage: métricas en claro y oscuro", async () => {
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(site.url + "/");
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1000);
      const metrics = await getMetrics();
      assertMetrics(metrics, `homepage ${scheme}`);
    }
  });
});
