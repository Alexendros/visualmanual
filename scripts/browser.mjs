import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, copyFile, cp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { serve } from "./serve.mjs";

const fixture = await mkdtemp(join(tmpdir(), "visualmanual-"));
for (const file of ["index.html", "tokens.css", "components.css", "docs.css", "color.js", "catalog.js", "favicon.svg", "vercel.json"]) {
  await copyFile(file, join(fixture, file));
}
await cp("fonts", join(fixture, "fonts"), { recursive: true });
const html = await readFile("index.html", "utf8");
const duplicate = `<div class="ds-tabs"><div role="tablist" aria-label="Otra vista">
  <button role="tab" id="tab-lista-dos" aria-controls="lista-dos" aria-selected="true">Lista</button>
  <button role="tab" id="tab-detalle-dos" aria-controls="detalle-dos" aria-selected="false" tabindex="-1">Detalle</button>
</div><div role="tabpanel" id="lista-dos">Lista</div><div role="tabpanel" id="detalle-dos" hidden>Detalle</div></div>`;
await writeFile(join(fixture, "duplicado.html"), html.replace("</main>", duplicate + "</main>").replace('data-open-dialog="dialogo"', 'data-open-dialog="ausente"'));
const consumer = '<!doctype html><html lang="es"><title>Consumo</title><h1>Título</h1><a href="#">Enlace</a><table><tr><td>Dato</td></tr></table><button>Normal</button><button class="ds-button">Guardar</button></html>';
await writeFile(join(fixture, "consumer.html"), consumer.replace("<title>", '<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css"><title>'));
await writeFile(join(fixture, "control.html"), consumer);
// Activa la rama sRGB en un motor moderno para probar el archivo distribuido.
const tokenCSS = await readFile("tokens.css", "utf8");
await writeFile(join(fixture, "reserva.css"), tokenCSS.replace("@supports not (color: oklch(0 0 0))", "@media all"));
await writeFile(join(fixture, "reserva.html"), html.replace('href="tokens.css"', 'href="reserva.css"'));
const site = await serve(fixture);
const browser = await chromium.launch();
const errors = [];
const context = await browser.newContext({ reducedMotion: "reduce" });
await context.addInitScript(() => {
  window.cspViolations = [];
  document.addEventListener("securitypolicyviolation", e => window.cspViolations.push(e.effectiveDirective));
});
const page = await context.newPage();
page.on("pageerror", error => errors.push(error.message));
const focused = () => page.evaluate(() => document.activeElement.id);
const press = key => page.keyboard.press(key);
const assertClean = async () => {
  assert.deepEqual(errors, []);
  assert.deepEqual(await page.evaluate(() => window.cspViolations), []);
};
try {
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto(site.url);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    assert.match(await page.locator("[data-hex]").first().textContent(), /^#[a-f0-9]{6}$/);
    const slider = page.getByRole("slider", { name: "Brillo", exact: true });
    await slider.focus();
    await press("ArrowRight");
    assert.equal(await page.locator('output[for="brillo-rango"]').textContent(), "61%");
    assert.equal(await page.locator(".ds-spin").evaluate(el => getComputedStyle(el).animationName), "none");

    await page.locator("#mostrar-aviso").focus();
    await press("Tab");
    const nextAfterOpener = await page.evaluate(() => document.activeElement.outerHTML);
    await page.locator("#mostrar-aviso").focus();
    await press("Enter");
    for (let step = 0; step < 8 && await focused() !== "cerrar-aviso"; step++) await press("Tab");
    assert.equal(await focused(), "cerrar-aviso");
    const ratio = await page.evaluate(() => {
      const outline = getComputedStyle(document.querySelector("#cerrar-aviso"));
      if (outline.outlineStyle === "none" || parseFloat(outline.outlineWidth) < 2) return 0;
      return VisualManualColor.contrast(outline.outlineColor, getComputedStyle(document.querySelector("#aviso")).backgroundColor);
    });
    console.log(theme, "foco del aviso", ratio.toFixed(2));
    assert(ratio >= 3, "Foco del aviso por debajo de 3:1");
    await press("Enter");
    assert.equal(await focused(), "mostrar-aviso");
    await press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.outerHTML), nextAfterOpener);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    assert.deepEqual(axe.violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
    await assertClean();
  }
  for (const [opener, dialog] of [["abrir-dialogo", "dialogo"], ["abrir-cajon", "cajon"]]) {
    await page.locator("#" + opener).focus();
    await press("Enter");
    assert(await page.locator("#" + dialog).evaluate(el => el.open && el.contains(document.activeElement)));
    await press("Escape");
    assert.equal(await focused(), opener);
  }
  await page.locator("#ejemplo-nombre button").focus();
  await press("Enter");
  assert.equal(await focused(), "nombre-vacio");
  assert(await page.locator("#guardando").evaluate(el => !el.dispatchEvent(new MouseEvent("click", { cancelable: true }))));
  await page.clock.install();
  await page.locator("#mostrar-aviso").focus();
  await press("Enter");
  await page.locator("#cerrar-aviso").focus();
  await page.clock.fastForward(6100);
  assert(await page.locator("#aviso").isVisible());
  await page.locator("#abrir-cajon").focus();
  await page.clock.fastForward(6100);
  assert(await page.locator("#aviso").isHidden());
  assert.equal(await focused(), "abrir-cajon");
  await page.emulateMedia({ forcedColors: "active" });
  await page.locator('[data-choice="dark"]').click();
  assert.equal(await page.locator(".segment [aria-pressed=true]").evaluate(el => getComputedStyle(el).textDecorationLine), "underline");
  assert.equal(await page.evaluate(() => localStorage.getItem("visualmanual-theme")), "dark");
  assert.equal(await page.locator(".ds-switch input:disabled").evaluate(el => getComputedStyle(el).cursor), "not-allowed");
  const check = page.locator(".ds-check input").first();
  await check.focus();
  const checked = await check.isChecked();
  await press("Space");
  assert.notEqual(await check.isChecked(), checked);
  await page.goto(site.url + "/duplicado.html");
  await page.locator("#tab-lista-dos").focus();
  await press("ArrowRight");
  assert.equal(await focused(), "tab-detalle-dos");
  assert.equal(await page.locator("#tab-lista").getAttribute("aria-selected"), "true");
  await assertClean();

  await page.emulateMedia({ forcedColors: "none" });
  await page.goto(site.url + "/reserva.html");
  for (const theme of ["light", "dark"]) {
    await page.locator(`[data-choice="${theme}"]`).click();
    const palette = await page.locator("html").evaluate(el => {
      const css = getComputedStyle(el);
      return ["--ds-background", "--ds-shadow", "--ds-scrim"].map(name => css.getPropertyValue(name).trim());
    });
    assert.match(palette[0], /^#[0-9a-f]{6}$/);
    assert.match(palette[1], /#[0-9a-f]{8}$/);
    assert.match(palette[2], /^#[0-9a-f]{8}$/);
    assert(await page.locator("[data-ratio]").evaluateAll(nodes => nodes.every(el => /^\d+\.\d+:1$/.test(el.textContent))));
  }
  await assertClean();

  const file = pathToFileURL(join(fixture, "index.html")).href;
  await page.goto(file);
  assert.match(await page.locator("[data-hex]").first().textContent(), /^#[a-f0-9]{6}$/);
  await page.locator("#abrir-dialogo").click();
  assert(await page.locator("#dialogo").isVisible());

  const passive = await browser.newContext({ javaScriptEnabled: false, colorScheme: "dark" });
  const local = await passive.newPage();
  await local.goto(file);
  assert.equal(await local.locator("html").evaluate(el => getComputedStyle(el).colorScheme), "dark");
  await passive.close();

  const sample = async name => {
    await page.goto(pathToFileURL(join(fixture, name + ".html")).href);
    return page.evaluate(() => [...document.querySelectorAll("h1,a,table,button")].map(el => {
      const css = getComputedStyle(el);
      return [css.fontFamily, css.fontVariantNumeric, css.borderRadius, css.padding, css.backgroundColor];
    }));
  };
  await page.emulateMedia({ forcedColors: "none", colorScheme: "light" });
  const plain = await sample("control");
  const styled = await sample("consumer");
  assert.deepEqual(styled.slice(0, 4), plain.slice(0, 4));
  assert.notDeepEqual(styled[4], plain[4]);
  await assertClean();
  console.log("Chromium", browser.version(), "OK · HTTP con CSP, archivo local y consumo aislado.");
} finally {
  await browser.close();
  await site.close();
}
