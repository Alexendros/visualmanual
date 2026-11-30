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
      const shown = value.toFixed(2) + ":1";
      node.textContent = min && !VisualManualColor.passes(value, min) ? shown + " no llega" : shown;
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
    range.addEventListener("input", () => {
      output.value = range.value + "%";
      output.classList.remove("is-settling");
      void output.offsetWidth;
      output.classList.add("is-settling");
    });
  });

  const links = Array.from(document.querySelectorAll(".rail a"));
  const sections = links.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => link.removeAttribute("aria-current"));
        const current = links.find((link) => link.getAttribute("href") === "#" + entry.target.id);
        if (current) current.setAttribute("aria-current", "location");
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    sections.forEach((section) => seen.observe(section));
  }
})();
