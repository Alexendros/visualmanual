import color from "../color.js";
import { themes } from "./tokens.mjs";
import { pairs } from "./pairs.mjs";

const { light, dark } = themes;
let failed = 0;
for (const theme of [
  ["claro", light],
  ["oscuro", dark],
]) {
  const [name, props] = theme;
  console.log(`\n${name}`);
  for (const [fg, bg, min, label, gate] of pairs) {
    const ratio = color.contrast(props[fg], props[bg]);
    const ok = color.passes(ratio, min);
    if (gate && !ok) failed += 1;
    const mark = !gate ? "nota" : ok ? "ok" : "NO";
    console.log(
      `${mark}  ${ratio.toFixed(2)}  (mín ${min})  ${label}  ${color.hex(props[fg])} sobre ${color.hex(props[bg])}`,
    );
  }
}

if (failed) {
  console.error(`\n${failed} pares no llegan.`);
  process.exit(1);
}
console.log("\ncontraste OK");
