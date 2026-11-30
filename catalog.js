(function () {
  const root = document.documentElement;
  const announce = document.getElementById("tema-aviso");
  const buttons = Array.from(document.querySelectorAll(".segment button"));

  function resolved(choice) {
    if (choice === "dark") return "dark";
    if (choice === "light") return "light";
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  let transitionTimer;
  function paint(choice, speak) {
    const next = resolved(choice);
    root.classList.add("is-theming");
    root.dataset.theme = next;
    root.dataset.themeChoice = choice;
    if (speak) {
      try { localStorage.setItem("visualmanual-theme", choice); } catch {}
    }
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.choice === choice ? "true" : "false");
    });
    if (speak && announce) {
      const names = { light: "Tema claro", dark: "Tema oscuro", system: "Tema del sistema" };
      announce.textContent = names[choice];
    }
    clearTimeout(transitionTimer);
    const duration = getComputedStyle(root).getPropertyValue("--ds-duration-base").trim();
    transitionTimer = setTimeout(() => root.classList.remove("is-theming"), parseFloat(duration) * (duration.endsWith("ms") ? 1 : 1000));
    measure();
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => paint(button.dataset.choice, true));
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (root.dataset.themeChoice === "system") paint("system", false);
  });
  paint(root.dataset.themeChoice || "system", false);

  function measure() {
    document.querySelectorAll("[data-hex]").forEach((node) => {
      const scope = node.closest("[data-theme]") || root;
      node.textContent = VisualManualColor.hex(getComputedStyle(scope).getPropertyValue(node.dataset.hex));
    });
    document.querySelectorAll("[data-ratio]").forEach((node) => {
      const scope = node.closest("[data-theme]") || root;
      const style = getComputedStyle(scope);
      const fg = style.getPropertyValue(node.dataset.fg);
      const bg = style.getPropertyValue(node.dataset.bg);
      const value = VisualManualColor.contrast(fg, bg);
      const min = Number(node.dataset.min || 0);
      node.textContent = value.toFixed(2) + ":1";
      const mark = node.parentElement?.querySelector("[data-pass]");
      if (mark) mark.textContent = min ? (VisualManualColor.passes(value, min) ? "pasa" : "no llega") : "";
    });
    const rootSize = parseFloat(getComputedStyle(root).fontSize) || 16;
    document.querySelectorAll("[data-type-token]").forEach((row) => {
      const style = getComputedStyle(root);
      const rem = style.getPropertyValue(row.dataset.typeToken).trim();
      const leading = style.getPropertyValue(row.dataset.leading).trim();
      const remNode = row.querySelector("[data-type-rem]");
      const pxNode = row.querySelector("[data-type-px]");
      const leadingNode = row.querySelector("[data-type-leading]");
      if (remNode) remNode.textContent = rem;
      if (leadingNode) leadingNode.textContent = leading;
      if (pxNode) {
        const remValue = parseFloat(rem);
        pxNode.textContent = Number.isFinite(remValue) ? Math.round(remValue * rootSize) + " px" : "";
      }
      const mono = row.querySelector(".type-mono");
      const sample = row.querySelector(".type-sample > p:not(.type-mono)");
      if (mono && sample) mono.style.fontSize = getComputedStyle(sample).fontSize;
    });
  }

  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = Array.from(list.querySelectorAll('[role="tab"]')).filter(tab => tab.closest('[role="tablist"]') === list);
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
        if (!panel) return;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        panel.hidden = !on;
        if (on && !panelFocusable(panel)) panel.tabIndex = 0;
        else panel.removeAttribute("tabindex");
        if (on) tab.focus();
      });
    }
  });

  document.querySelectorAll("[data-open-dialog]").forEach(opener => {
    const dialog = document.getElementById(opener.dataset.openDialog);
    if (dialog?.showModal) opener.addEventListener("click", () => dialog.showModal());
  });
  document.querySelectorAll("[data-close-dialog]").forEach(close => {
    close.addEventListener("click", () => close.closest("dialog")?.close());
  });

  function wireToast(toast) {
    const toastZone = document.getElementById(toast.dataset.statusRegion);
    const close = toast.querySelector("[data-close-toast]");
    if (!toastZone || !close) return;
    let opener;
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
      const restore = toast.contains(document.activeElement);
      parkToast();
      if (restore && opener?.isConnected) opener.focus();
    }

    function armToast() {
      window.clearTimeout(toastTimer);
      toastMark = Date.now();
      toastTimer = window.setTimeout(hideToast, toastLeft);
    }

    function showToast(event) {
      opener = event.currentTarget;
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

    document.querySelectorAll("[data-open-toast]").forEach(trigger => {
      if (trigger.dataset.openToast === toast.id) trigger.addEventListener("click", showToast);
    });
    close.addEventListener("click", hideToast);
    toast.addEventListener("mouseenter", holdToast);
    toast.addEventListener("mouseleave", releaseToast);
    toast.addEventListener("focusin", holdToast);
    toast.addEventListener("focusout", (event) => {
      if (!toast.contains(event.relatedTarget)) releaseToast();
    });
  }
  document.querySelectorAll(".ds-toast").forEach(wireToast);

  const saving = document.getElementById("guardando");
  saving?.addEventListener("click", (event) => {
    if (saving.getAttribute("aria-busy") === "true") event.preventDefault();
  });

  const nameForm = document.getElementById("ejemplo-nombre");
  nameForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = nameForm.querySelector("[aria-invalid='true']");
    if (invalid) invalid.focus();
  });

  document.querySelectorAll(".ds-slider").forEach(slider => {
    const range = slider.querySelector('input[type="range"]');
    const output = slider.querySelector("output");
    if (!range || !output) return;
    const unit = slider.dataset.unit || "%";
    const target = slider.dataset.target ? document.getElementById(slider.dataset.target) : null;
    const paint = (settle) => {
      if (unit === "ch") {
        output.value = range.value + " caracteres";
        if (target) target.style.width = range.value + "ch";
      } else {
        output.value = range.value + "%";
      }
      if (!settle) return;
      output.classList.remove("is-settling");
      void output.offsetWidth;
      output.classList.add("is-settling");
    };
    range.addEventListener("input", () => paint(true));
    if (unit === "ch") paint(false);
  });

  const tokenIndex = [
/* tokens-index:start */
    { title: "--ds-font-sans", href: "fundamentos.html#tokens", kind: "Interfaz" },
    { title: "--ds-font-mono", href: "fundamentos.html#tokens", kind: "Datos y código" },
    { title: "--ds-text-xs", href: "fundamentos.html#tokens", kind: "Reservado. Revisión 2027-05-30." },
    { title: "--ds-text-sm", href: "fundamentos.html#tokens", kind: "Texto secundario" },
    { title: "--ds-text-base", href: "fundamentos.html#tokens", kind: "Cuerpo" },
    { title: "--ds-text-md", href: "fundamentos.html#tokens", kind: "Título de bloque" },
    { title: "--ds-text-lg", href: "fundamentos.html#tokens", kind: "Subtítulo" },
    { title: "--ds-text-xl", href: "fundamentos.html#tokens", kind: "Título de sección" },
    { title: "--ds-text-2xl", href: "fundamentos.html#tokens", kind: "Paso grande de la escala" },
    { title: "--ds-text-3xl", href: "fundamentos.html#tokens", kind: "Título de página" },
    { title: "--ds-leading-body", href: "fundamentos.html#tokens", kind: "Interlineado de cuerpo" },
    { title: "--ds-leading-heading", href: "fundamentos.html#tokens", kind: "Interlineado de título" },
    { title: "--ds-leading-mono", href: "fundamentos.html#tokens", kind: "Interlineado mono" },
    { title: "--ds-weight-regular", href: "fundamentos.html#tokens", kind: "Peso 400" },
    { title: "--ds-weight-medium", href: "fundamentos.html#tokens", kind: "Peso 500" },
    { title: "--ds-weight-semibold", href: "fundamentos.html#tokens", kind: "Peso 600" },
    { title: "--ds-space-1", href: "fundamentos.html#tokens", kind: "0,25 rem" },
    { title: "--ds-space-2", href: "fundamentos.html#tokens", kind: "0,5 rem" },
    { title: "--ds-space-3", href: "fundamentos.html#tokens", kind: "0,75 rem" },
    { title: "--ds-space-4", href: "fundamentos.html#tokens", kind: "1 rem" },
    { title: "--ds-space-5", href: "fundamentos.html#tokens", kind: "1,5 rem" },
    { title: "--ds-space-6", href: "fundamentos.html#tokens", kind: "2 rem" },
    { title: "--ds-space-8", href: "fundamentos.html#tokens", kind: "3 rem" },
    { title: "--ds-space-10", href: "fundamentos.html#tokens", kind: "4,5 rem" },
    { title: "--ds-radius", href: "fundamentos.html#tokens", kind: "Canto de 8 px" },
    { title: "--ds-radius-sm", href: "fundamentos.html#tokens", kind: "Canto de 6 px" },
    { title: "--ds-radius-pill", href: "fundamentos.html#tokens", kind: "Píldora" },
    { title: "--ds-control-height", href: "fundamentos.html#tokens", kind: "Control normal, 36 px" },
    { title: "--ds-control-height-sm", href: "fundamentos.html#tokens", kind: "Control pequeño, 32 px" },
    { title: "--ds-control-height-lg", href: "fundamentos.html#tokens", kind: "Control grande, 44 px" },
    { title: "--ds-target-min", href: "fundamentos.html#tokens", kind: "Diana mínima, 24 px" },
    { title: "--ds-focus-width", href: "fundamentos.html#tokens", kind: "Grosor del anillo" },
    { title: "--ds-focus-offset", href: "fundamentos.html#tokens", kind: "Separación del anillo" },
    { title: "--ds-duration-fast", href: "fundamentos.html#tokens", kind: "Puntero" },
    { title: "--ds-duration-base", href: "fundamentos.html#tokens", kind: "Cambio de tema" },
    { title: "--ds-ease-out", href: "fundamentos.html#tokens", kind: "Curva de salida" },
    { title: "--ds-shadow", href: "fundamentos.html#tokens", kind: "Sombra corta" },
    { title: "--ds-scrim", href: "fundamentos.html#tokens", kind: "Velo del diálogo" },
    { title: "--ds-measure", href: "fundamentos.html#tokens", kind: "Medida del párrafo" },
    { title: "--ds-background", href: "fundamentos.html#tokens", kind: "Lienzo" },
    { title: "--ds-foreground", href: "fundamentos.html#tokens", kind: "Tinta" },
    { title: "--ds-card", href: "fundamentos.html#tokens", kind: "Tarjeta" },
    { title: "--ds-card-foreground", href: "fundamentos.html#tokens", kind: "Tinta de la tarjeta" },
    { title: "--ds-popover", href: "fundamentos.html#tokens", kind: "Superficie del diálogo" },
    { title: "--ds-popover-foreground", href: "fundamentos.html#tokens", kind: "Tinta del diálogo" },
    { title: "--ds-primary", href: "fundamentos.html#tokens", kind: "Relleno del principal" },
    { title: "--ds-primary-hover", href: "fundamentos.html#tokens", kind: "Puntero del principal" },
    { title: "--ds-primary-foreground", href: "fundamentos.html#tokens", kind: "Tinta del principal" },
    { title: "--ds-secondary", href: "fundamentos.html#tokens", kind: "Relleno secundario" },
    { title: "--ds-secondary-foreground", href: "fundamentos.html#tokens", kind: "Tinta secundaria" },
    { title: "--ds-muted", href: "fundamentos.html#tokens", kind: "Relleno apagado" },
    { title: "--ds-muted-foreground", href: "fundamentos.html#tokens", kind: "Texto suave" },
    { title: "--ds-wash", href: "fundamentos.html#tokens", kind: "Lavado del puntero" },
    { title: "--ds-destructive", href: "fundamentos.html#tokens", kind: "Relleno de borrar" },
    { title: "--ds-destructive-hover", href: "fundamentos.html#tokens", kind: "Puntero de borrar" },
    { title: "--ds-destructive-foreground", href: "fundamentos.html#tokens", kind: "Tinta de borrar" },
    { title: "--ds-border", href: "fundamentos.html#tokens", kind: "Borde de control" },
    { title: "--ds-input", href: "fundamentos.html#tokens", kind: "Alias de --ds-border" },
    { title: "--ds-separator", href: "fundamentos.html#tokens", kind: "Filete entre regiones. Puede quedar bajo 3:1." },
    { title: "--ds-ring", href: "fundamentos.html#tokens", kind: "Anillo de foco" },
    { title: "--ds-success", href: "fundamentos.html#tokens", kind: "Texto de éxito" },
    { title: "--ds-success-soft", href: "fundamentos.html#tokens", kind: "Fondo suave de éxito" },
    { title: "--ds-warning", href: "fundamentos.html#tokens", kind: "Texto de aviso" },
    { title: "--ds-warning-soft", href: "fundamentos.html#tokens", kind: "Fondo suave de aviso" },
    { title: "--ds-danger", href: "fundamentos.html#tokens", kind: "Texto de peligro" },
    { title: "--ds-danger-soft", href: "fundamentos.html#tokens", kind: "Fondo suave de peligro" },
    { title: "--ds-info", href: "fundamentos.html#tokens", kind: "Texto de info" },
    { title: "--ds-info-soft", href: "fundamentos.html#tokens", kind: "Fondo suave de info" },
/* tokens-index:end */
  ];

  const brief = document.getElementById("aviso-breve");
  let briefTimer = 0;
  function say(text) {
    if (!brief) return;
    brief.hidden = false;
    brief.textContent = text;
    window.clearTimeout(briefTimer);
    briefTimer = window.setTimeout(() => { brief.hidden = true; }, 2000);
  }

  document.querySelectorAll(".code-block").forEach((wrap) => {
    const code = wrap.querySelector("code");
    const button = wrap.querySelector('[aria-label="Copiar código"]');
    if (!code || !button) return;
    let copiedTimer = 0;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.classList.add("is-copied");
        window.clearTimeout(copiedTimer);
        copiedTimer = window.setTimeout(() => button.classList.remove("is-copied"), 1200);
        say("Copiado");
      } catch {
        button.classList.remove("is-copied");
        say("No se pudo copiar");
      }
    });
  });

  document.querySelectorAll("form[data-check]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      let first = null;
      form.querySelectorAll("input, textarea, select").forEach((field) => {
        const empty = field.required && !field.value.trim();
        const error = field.closest(".ds-field")?.querySelector(".ds-error");
        if (empty) {
          field.setAttribute("aria-invalid", "true");
          if (error) error.hidden = false;
          first ??= field;
        } else if (field.required) {
          field.removeAttribute("aria-invalid");
          if (error) error.hidden = true;
        }
      });
      if (first) first.focus();
    });
  });

  document.getElementById("reproducir-movimiento")?.addEventListener("click", () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll(".motion-track").forEach((track) => {
      track.classList.remove("is-end");
      void track.offsetWidth;
      track.classList.add("is-end");
    });
  });

  const tokenFilter = document.getElementById("filtro-tokens");
  tokenFilter?.addEventListener("input", () => {
    const query = tokenFilter.value.trim().toLowerCase();
    const rows = [...document.querySelectorAll("#tokens tbody tr")];
    rows.forEach((row) => {
      if (row.classList.contains("token-group")) return;
      const hay = ((row.dataset.token || "") + " " + (row.dataset.role || "") + " " + row.textContent).toLowerCase();
      row.hidden = Boolean(query) && !hay.includes(query);
    });
    rows.forEach((row) => {
      if (!row.classList.contains("token-group")) return;
      let next = row.nextElementSibling;
      let visible = false;
      while (next && !next.classList.contains("token-group")) {
        if (!next.hidden) visible = true;
        next = next.nextElementSibling;
      }
      row.hidden = Boolean(query) && !visible;
    });
  });

  const searchDialog = document.getElementById("busqueda");
  const searchInput = document.getElementById("buscar");
  const searchList = document.getElementById("buscar-resultados");
  const searchOpener = document.getElementById("abrir-busqueda");
  const searchItems = () => {
    const items = [];
    document.querySelectorAll(".rail a").forEach((link) => {
      items.push({ title: link.textContent.trim(), href: link.getAttribute("href"), kind: "Sección" });
    });
    tokenIndex.forEach((item) => items.push(item));
    return items;
  };
  function renderSearch(query) {
    if (!searchList) return;
    const needle = query.trim().toLowerCase();
    const found = searchItems().filter((item) => !needle || (item.title + " " + item.kind).toLowerCase().includes(needle)).slice(0, 12);
    searchList.replaceChildren();
    if (!found.length) {
      const empty = document.createElement("li");
      empty.textContent = "Sin resultados";
      searchList.append(empty);
      return;
    }
    found.forEach((item) => {
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = item.href;
      link.textContent = item.title + " · " + item.kind;
      link.addEventListener("click", () => searchDialog.close());
      li.append(link);
      searchList.append(li);
    });
  }
  function openSearch() {
    if (!searchDialog?.showModal) return;
    renderSearch("");
    if (searchInput) searchInput.value = "";
    if (!searchDialog.open) {
      searchOpener?.focus();
      searchDialog.showModal();
    }
    searchInput?.focus();
  }
  searchOpener?.addEventListener("click", () => {
    renderSearch("");
    searchInput?.focus();
  });
  searchInput?.addEventListener("input", () => renderSearch(searchInput.value));
  document.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || document.activeElement?.isContentEditable) return;
    event.preventDefault();
    openSearch();
  });

  const railMenu = document.querySelector(".rail-menu");
  const railMq = matchMedia("(min-width: 960px)");
  function syncRailMenu() {
    if (!railMenu) return;
    railMenu.open = railMq.matches;
  }
  railMq.addEventListener("change", syncRailMenu);
  syncRailMenu();

  document.querySelectorAll(".column > section[id], article.piece[id]").forEach((section) => {
    const heading = section.querySelector("h1, h2");
    if (!heading || heading.querySelector(".anchor")) return;
    const link = document.createElement("a");
    link.className = "anchor";
    link.href = "#" + section.id;
    link.setAttribute("aria-label", "Enlace a esta sección");
    link.textContent = "#";
    heading.append(link);
  });
  document.querySelectorAll(".column h3[id]").forEach((heading) => {
    if (heading.closest("dialog") || heading.querySelector(".anchor")) return;
    const link = document.createElement("a");
    link.className = "anchor";
    link.href = "#" + heading.id;
    link.setAttribute("aria-label", "Enlace a esta sección");
    link.textContent = "#";
    heading.append(link);
  });

  const sectionLinks = Array.from(document.querySelectorAll(".rail a[href^='#'], .local a[href^='#']"));
  const sections = [...new Set(sectionLinks.map((link) => link.getAttribute("href").slice(1)))]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = "#" + entry.target.id;
        sectionLinks.forEach((link) => {
          if (link.getAttribute("href") === id) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    sections.forEach((section) => seen.observe(section));
  }
})();
