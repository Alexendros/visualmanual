(function () {
  const root = document.documentElement;
  const announce = document.getElementById("tema-aviso");
  const buttons = Array.from(document.querySelectorAll(".segment button"));

  function resolved(choice) {
    if (choice === "dark") return "dark";
    if (choice === "light") return "light";
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function paint(choice, speak) {
    const next = resolved(choice);
    root.classList.add("is-theming");
    root.dataset.theme = next;
    root.dataset.themeChoice = choice;
    try { localStorage.setItem("visualmanual-theme", choice); } catch (e) {}
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.choice === choice ? "true" : "false");
    });
    if (speak) {
      const names = { light: "Tema claro", dark: "Tema oscuro", system: "Tema del sistema" };
      announce.textContent = names[choice];
    }
    window.setTimeout(() => root.classList.remove("is-theming"), 280);
    measure();
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => paint(button.dataset.choice, true));
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (root.dataset.themeChoice === "system") paint("system", false);
  });
  paint(root.dataset.themeChoice || "system", false);

  function gammaByte(channel) {
    const clipped = Math.min(1, Math.max(0, channel));
    const encoded = clipped <= 0.0031308 ? 12.92 * clipped : 1.055 * clipped ** (1 / 2.4) - 0.055;
    return encoded * 255;
  }

  function oklabBytes(body) {
    const parts = body.trim().split(/[,\s/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const unit = (token) => (token.endsWith("%") ? parseFloat(token) / 100 : parseFloat(token));
    const L = unit(parts[0]);
    const a = unit(parts[1]);
    const b = unit(parts[2]);
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;
    const l = l_ ** 3;
    const m = m_ ** 3;
    const s = s_ ** 3;
    const out = [
      gammaByte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      gammaByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      gammaByte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
    if (parts[3] != null) out.push(unit(parts[3]));
    return out;
  }

  function channels(color) {
    if (!color) return null;
    const rgb = color.match(/rgba?\(([^)]+)\)/i);
    if (rgb) {
      const parts = rgb[1].split(/[,\s/]+/).filter(Boolean);
      const nums = parts.map((token) => (token.endsWith("%") ? (parseFloat(token) / 100) * 255 : parseFloat(token)));
      return nums.slice(0, 4);
    }
    const lab = color.match(/oklab\(([^)]+)\)/i);
    if (lab) return oklabBytes(lab[1]);
    const lch = color.match(/oklch\(([^)]+)\)/i);
    if (lch) {
      const parts = lch[1].trim().split(/[,\s/]+/).filter(Boolean);
      if (parts.length < 3) return null;
      const L = parts[0].endsWith("%") ? parseFloat(parts[0]) / 100 : parseFloat(parts[0]);
      const C = parts[1] === "none" ? 0 : parseFloat(parts[1]);
      const H = parts[2] === "none" ? 0 : parseFloat(parts[2]);
      const a = C * Math.cos((H * Math.PI) / 180);
      const b = C * Math.sin((H * Math.PI) / 180);
      return oklabBytes(L + " " + a + " " + b + (parts[3] ? " / " + parts[3] : ""));
    }
    return null;
  }

  function linear(channel) {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }

  function lum(rgb) {
    return 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
  }

  function composite(fg, bg) {
    const a = fg.length > 3 ? fg[3] : 1;
    const alpha = a > 1 ? a / 255 : a;
    return [0, 1, 2].map((i) => fg[i] * alpha + bg[i] * (1 - alpha));
  }

  function contrast(fgColor, bgColor) {
    const fg = channels(fgColor);
    const bg = channels(bgColor);
    if (!fg || !bg) return null;
    const over = composite(fg, bg);
    const l1 = lum(over);
    const l2 = lum(bg);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  function read(scope, name) {
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;left:0;top:0;width:1px;height:1px;pointer-events:none;";
    probe.style.backgroundColor = "var(" + name + ")";
    scope.appendChild(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  }

  function hex(color) {
    const rgb = channels(color);
    if (!rgb) return "";
    return "#" + rgb.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
  }

  function measure() {
    document.querySelectorAll("[data-hex]").forEach((node) => {
      const scope = node.closest("[data-theme]") || root;
      node.textContent = hex(read(scope, node.dataset.hex));
    });
    document.querySelectorAll("[data-ratio]").forEach((node) => {
      const scope = node.closest("[data-theme]") || root;
      const fg = read(scope, node.dataset.fg);
      const bg = read(scope, node.dataset.bg);
      const value = contrast(fg, bg);
      const min = Number(node.dataset.min || 0);
      if (value == null) {
        node.textContent = "";
        return;
      }
      const shown = value.toFixed(2) + ":1";
      node.textContent = min && value + 0.02 < min ? shown + " no llega" : shown;
    });
  }

  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(index));
    tab.addEventListener("keydown", (event) => {
      const next = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index }[event.key];
      if (next == null) return;
      event.preventDefault();
      selectTab((index + next + tabs.length) % tabs.length);
    });
  });

  function panelFocusable(panel) {
    return Array.from(panel.querySelectorAll("a[href], button, input, select, textarea, [tabindex]")).some((node) => {
      if (node.hasAttribute("disabled")) return false;
      return node.getAttribute("tabindex") !== "-1";
    });
  }

  function selectTab(index) {
    tabs.forEach((tab, i) => {
      const on = i === index;
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      if (on && !panelFocusable(panel)) panel.tabIndex = 0;
      else panel.removeAttribute("tabindex");
      if (on) tab.focus();
    });
  }

  function wireDialog(openId, dialogId, closeIds) {
    const open = document.getElementById(openId);
    const dialog = document.getElementById(dialogId);
    open.addEventListener("click", () => dialog.showModal());
    closeIds.forEach((id) => {
      document.getElementById(id).addEventListener("click", () => dialog.close());
    });
  }

  wireDialog("abrir-dialogo", "dialogo", ["cerrar-dialogo", "confirmar-dialogo"]);
  wireDialog("abrir-cajon", "cajon", ["cerrar-cajon"]);

  const toast = document.getElementById("aviso");
  const toastZone = document.getElementById("aviso-zona");
  const toastMs = 6000;
  let toastTimer = 0;
  let toastLeft = toastMs;
  let toastMark = 0;
  let toastHolds = 0;

  function parkToast() {
    toast.hidden = true;
    if (toast.parentNode === toastZone) toastZone.removeChild(toast);
    document.body.appendChild(toast);
  }

  function hideToast() {
    window.clearTimeout(toastTimer);
    toastHolds = 0;
    parkToast();
  }

  function armToast() {
    window.clearTimeout(toastTimer);
    toastMark = Date.now();
    toastTimer = window.setTimeout(hideToast, toastLeft);
  }

  function showToast() {
    window.clearTimeout(toastTimer);
    toastHolds = 0;
    toastLeft = toastMs;
    if (toast.parentNode === toastZone) toastZone.removeChild(toast);
    toast.hidden = false;
    toastZone.appendChild(toast);
    armToast();
  }

  function holdToast() {
    if (toast.hidden) return;
    if (toastHolds === 0) {
      toastLeft = Math.max(0, toastLeft - (Date.now() - toastMark));
      window.clearTimeout(toastTimer);
    }
    toastHolds += 1;
  }

  function releaseToast() {
    if (toast.hidden) return;
    toastHolds = Math.max(0, toastHolds - 1);
    if (toastHolds === 0) armToast();
  }

  document.getElementById("mostrar-aviso").addEventListener("click", showToast);
  document.getElementById("cerrar-aviso").addEventListener("click", hideToast);
  toast.addEventListener("mouseenter", holdToast);
  toast.addEventListener("mouseleave", releaseToast);
  toast.addEventListener("focusin", holdToast);
  toast.addEventListener("focusout", (event) => {
    if (!toast.contains(event.relatedTarget)) releaseToast();
  });

  const saving = document.getElementById("guardando");
  saving.addEventListener("click", (event) => {
    if (saving.getAttribute("aria-busy") === "true") event.preventDefault();
  });

  const nameForm = document.getElementById("ejemplo-nombre");
  nameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = nameForm.querySelector("[aria-invalid='true']");
    if (invalid) invalid.focus();
  });

  const range = document.getElementById("brillo-rango");
  const output = document.getElementById("brillo");
  range.addEventListener("input", () => {
    output.textContent = range.value + "%";
    output.classList.remove("is-settling");
    void output.offsetWidth;
    output.classList.add("is-settling");
  });

  const links = Array.from(document.querySelectorAll(".rail a"));
  const sections = links.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => link.removeAttribute("aria-current"));
        const current = links.find((link) => link.getAttribute("href") === "#" + entry.target.id);
        if (current) current.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    sections.forEach((section) => seen.observe(section));
  }
})();
