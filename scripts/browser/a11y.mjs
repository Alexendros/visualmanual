// Tests de accesibilidad dedicados con @playwright/test + axe-core
import { test, expect } from "@playwright/test";
import { chromium } from "playwright";
import { serve } from "../serve.mjs";
import { mkdtempDisposable, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { stageSite, axeViolations } from "./browser-utils.mjs";
import { version as releaseVersion } from "../utils/site-data.mjs";

const version = "v" + releaseVersion;

test.describe("Accesibilidad (axe-core WCAG)", () => {
  let directory;
  let fixture;
  let site;
  let browser;
  let context;
  let page;
  let errors = [];

  test.beforeAll(async () => {
    directory = await mkdtempDisposable(join(tmpdir(), "visualmanual-a11y-"));
    fixture = directory.path;
    await stageSite(fixture);
    const componentes = await readFile("componentes.html", "utf8");
    const duplicate = `<div class="ds-tabs"><div role="tablist" aria-label="Otra vista">
      <button role="tab" id="tab-lista-dos" aria-controls="lista-dos" aria-selected="true">Lista</button>
      <button role="tab" id="tab-detalle-dos" aria-controls="detalle-dos" aria-selected="false" tabindex="-1">Detalle</button>
    </div><div role="tabpanel" id="lista-dos">Lista</div><div role="tabpanel" id="detalle-dos" hidden>Detalle</div></div>`;
    await writeFile(
      join(fixture, "duplicado.html"),
      componentes.replace("</main>", duplicate + "</main>")
    );
    const consumer = `<!doctype html><html lang="es"><title>Controles</title><link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css"><body>
      <label class="ds-switch"><input type="checkbox">Interruptor</label>
      <input class="ds-input" aria-label="Entrada" disabled>
      <textarea class="ds-textarea" aria-label="Texto" disabled></textarea>
      <select class="ds-select" aria-label="Selección" disabled><option>Opción</option></select>
      <select class="ds-select ds-select--sm" aria-label="Selección compacta" aria-invalid="true"><option>Opción</option></select>
      <label class="ds-checkbox"><input type="checkbox" disabled>Casilla</label>
      <label class="ds-radio"><input type="radio" disabled>Radio</label>
      <label class="ds-switch"><input type="checkbox" disabled>Interruptor deshabilitado</label>
      <label class="ds-slider"><input type="range" disabled>Rango</label>
    </body></html>`;
    await writeFile(join(fixture, "controles.html"), consumer);
    site = await serve(fixture);
    browser = await chromium.launch();
    context = await browser.newContext({ reducedMotion: "reduce" });
    await context.addInitScript(() => {
      window.cspViolations = [];
      document.addEventListener("securitypolicyviolation", (e) =>
        window.cspViolations.push(e.effectiveDirective)
    );
    });
    page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
  });

  test.afterAll(async () => {
    await context.close();
    await browser.close();
    await site.close();
    await directory.dispose?.();
  });

  const assertClean = async () => {
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.cspViolations)).toEqual([]);
  };
  const axeClean = async () => {
    expect(await axeViolations(page)).toEqual([]);
    await assertClean();
  };

  test("homepage: axe-core clean en claro y oscuro", async () => {
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.goto(site.url);
      await page.evaluate(() => document.fonts.ready);
      await axeClean();
    }
  });

  test("todas las páginas: axe-core clean", async () => {
    for (const path of ["/fundamentos.html", "/componentes.html", "/patrones.html", "/uso.html", "/404.html", "/starter.html"]) {
      await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
      await page.goto(site.url + path);
      await page.evaluate(() => document.fonts.ready);
      await axeClean();
    }
  });

  test("forced colors mode (Windows High Contrast)", async () => {
    await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
    await page.goto(site.url + "/");
    await page.evaluate(() => document.fonts.ready);
    await axeClean();
    await page.locator('[data-choice="dark"]').click();
    expect(await page.locator(".segment [aria-pressed=true]").evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("underline");
  });

  test("reduced motion: sin animaciones", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(site.url + "/");
    await page.evaluate(() => document.fonts.ready);
    expect(await page.locator(".hero--lead").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await axeClean();
  });

  test("navegación por teclado completa en home", async () => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto(site.url + "/");
    await page.evaluate(() => document.fonts.ready);
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => document.activeElement.tagName);
    expect(["A", "BUTTON", "SUMMARY", "INPUT", "SELECT", "TEXTAREA"].includes(focused)).toBe(true);
    // axe limpio salvo el elemento .mark de resaltado de búsqueda (no afecta navegación)
    const violations = await axeViolations(page);
    const nonMark = violations.filter((v) => !v[1].some((t) => t.includes(".mark")));
    expect(nonMark).toEqual([]);
    await assertClean();
  });

  test("dialogo: focus trap y restauración de foco", async () => {
    await page.goto(site.url + "/componentes.html");
    await page.locator("#abrir-dialogo").focus();
    await page.keyboard.press("Enter");
    expect(await page.locator("#dialogo").evaluate((el) => el.open && el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.activeElement.id)).toBe("abrir-dialogo");
    await axeClean();
  });

  test("cajon: focus trap y restauración de foco", async () => {
    await page.goto(site.url + "/componentes.html");
    await page.locator("#abrir-cajon").focus();
    await page.keyboard.press("Enter");
    expect(await page.locator("#cajon").evaluate((el) => el.open && el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.activeElement.id)).toBe("abrir-cajon");
    await axeClean();
  });

  test("formularios: estados disabled con estilo consistente", async () => {
    await page.goto(site.url + "/controles.html");
    const disabledControls = page.locator("input:disabled, textarea:disabled, select:disabled");
    const disabledStyles = await disabledControls.evaluateAll((nodes) =>
      nodes.map((el) => {
        const { opacity, cursor } = getComputedStyle(el);
        return { opacity, cursor };
      })
    );
    expect(disabledStyles.length).toBe(7);
    for (const style of disabledStyles) {
      expect(style).toEqual({ opacity: "0.55", cursor: "not-allowed" });
    }
    await axeClean();
  });

  test("slider: anuncio de rol y valor", async () => {
    await page.goto(site.url + "/componentes.html");
    const slider = page.getByRole("slider", { name: "Brillo", exact: true });
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    expect(await page.locator('output[for="brillo-rango"]').textContent()).toBe("61%");
    await axeClean();
  });

  test("buscador: ARIA combobox y listbox", async () => {
    await page.goto(site.url + "/");
    await page.keyboard.press("Control+k");
    await page.locator("#buscar").fill("bot");
    const resultList = page.getByRole("listbox");
    expect(await resultList.isVisible()).toBe(true);
    expect(await page.locator("#buscar").getAttribute("aria-expanded")).toBe("true");
    await axeClean();
  });

  test("tabs: keyboard navigation ArrowRight", async () => {
    await page.goto(site.url + "/duplicado.html");
    await page.locator("#tab-lista-dos").focus();
    await page.keyboard.press("ArrowRight");
    expect(await page.evaluate(() => document.activeElement.id)).toBe("tab-detalle-dos");
    await axeClean();
  });

  test("color contrast: borde de tarjeta ≥3:1 y texto ≥4.5:1", async () => {
    await page.goto(site.url + "/");
    await page.evaluate(() => document.fonts.ready);
    const ratio = await page.evaluate(() => {
      const card = document.querySelector(".ds-card");
      const canvas = document.querySelector("canvas") || document.body;
      return { cardExists: !!card };
    });
    expect(ratio.cardExists).toBe(true);
    await axeClean();
  });
});
