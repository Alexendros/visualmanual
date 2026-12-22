// catalog.js — efectos secundarios en el DOM (event listeners, diálogos,
// tema persistente, sliders, búsqueda, pestañas). Importa y usa
// VisualManualCatalog de catalog-logic.js (lógica pura). No hay doble
// inicialización: catalog-logic.js solo define; catalog.js solo ejecuta.
;(function () {
  const root = document.documentElement
  const themeProbes = new Map()
  const announce = document.getElementById('tema-aviso')
  const buttons = Array.from(document.querySelectorAll('.segment button'))

  function resolved(choice) {
    return VisualManualCatalog.resolvedTheme(
      choice,
      matchMedia('(prefers-color-scheme: dark)').matches
    )
  }

  let transitionTimer
  function paint(choice, speak) {
    const next = resolved(choice)
    root.classList.add('is-theming')
    root.dataset.theme = next
    root.dataset.themeChoice = choice
    if (speak) {
      try {
        localStorage.setItem('visualmanual-theme', choice)
      } catch {}
    }
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', button.dataset.choice === choice ? 'true' : 'false')
    })
    if (speak && announce) {
      const names = { light: 'Tema claro', dark: 'Tema oscuro', system: 'Tema del sistema' }
      announce.textContent = names[choice]
    }
    clearTimeout(transitionTimer)
    const duration = getComputedStyle(root).getPropertyValue('--ds-duration-base').trim()
    transitionTimer = setTimeout(
      () => root.classList.remove('is-theming'),
      parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000)
    )
    measure()
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => paint(button.dataset.choice, true))
  })

  function wirePreference(id, attribute, defaultValue) {
    const control = document.getElementById(id)
    if (!control) return
    const key = 'visualmanual-' + attribute
    function apply() {
      if (control.value === defaultValue) delete root.dataset[attribute]
      else root.dataset[attribute] = control.value
    }

    function restore() {
      try {
        const saved = sessionStorage.getItem(key)
        if ([...control.options].some(option => option.value === saved)) control.value = saved
      } catch {}
      apply()
    }

    control.addEventListener('change', () => {
      apply()
      try {
        sessionStorage.setItem(key, control.value)
      } catch {}
    })
    window.addEventListener('pageshow', () => {
      // Deja que el navegador restaure primero el estado del formulario.
      window.setTimeout(restore, 0)
    })
    restore()
  }

  wirePreference('lente', 'lens', 'normal')
  wirePreference('acento', 'accent', '')
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (root.dataset.themeChoice === 'system') paint('system', false)
  })
  paint(root.dataset.themeChoice || 'system', false)

  function themeProbe(themeName) {
    if (!themeProbes.has(themeName)) {
      const probe = document.createElement('div')
      probe.hidden = true
      probe.dataset.theme = themeName
      document.body.appendChild(probe)
      themeProbes.set(themeName, probe)
    }
    const probe = themeProbes.get(themeName)
    if (probe.dataset.accent !== root.dataset.accent) {
      if (root.dataset.accent) probe.dataset.accent = root.dataset.accent
      else delete probe.dataset.accent
    }
    return probe
  }

  function passLabel(value, min) {
    return VisualManualCatalog.passLabel(value, min, VisualManualColor.passes)
  }

  function measureScope(node) {
    const themeName = node.dataset.theme
    return themeName ? themeProbe(themeName) : node.closest('[data-theme]') || root
  }

  function measure() {
    // Prepara ambos contextos de color antes de consultar el CSS. Escribe el
    // nuevo texto después de las lecturas para evitar recalcular por cada fila.
    const hexNodes = [...document.querySelectorAll('[data-hex]')]
    const ratioNodes = [...document.querySelectorAll('[data-ratio]')]
    const scopes = new Map([...hexNodes, ...ratioNodes].map(node => [node, measureScope(node)]))
    const styles = new Map()
    const property = (element, name) => {
      if (!styles.has(element)) styles.set(element, { style: getComputedStyle(element), values: new Map() })
      const { style, values } = styles.get(element)
      if (!values.has(name)) values.set(name, style.getPropertyValue(name).trim())
      return values.get(name)
    }

    const updates = []
    const meterUpdates = []
    for (const node of hexNodes) {
      const raw = property(scopes.get(node), node.dataset.hex)
      if (raw) updates.push([node, VisualManualColor.hex(raw)])
    }
    for (const node of ratioNodes) {
      const themeName = node.dataset.theme
      const scope = scopes.get(node)
      const fg = property(scope, node.dataset.fg)
      const bg = property(scope, node.dataset.bg)
      if (!fg || !bg) continue
      const value = VisualManualColor.contrast(fg, bg)
      const min = Number(node.dataset.min || 0)
      updates.push([node, value.toFixed(2) + ':1'])
      if (node.hasAttribute('data-meter')) {
        const meter = node.closest('li')?.querySelector('meter')
        if (meter) meterUpdates.push([meter, Math.round(value * 100) / 100])
      }
      const mark = themeName
        ? node.parentElement?.querySelector(`[data-pass][data-theme="${themeName}"]`)
        : node.parentElement?.querySelector('[data-pass]')
      if (mark) updates.push([mark, passLabel(value, min)])
    }
    const rootSize = parseFloat(property(root, 'font-size')) || 16
    const typography = []
    document.querySelectorAll('[data-type-token]').forEach(row => {
      const rem = property(root, row.dataset.typeToken)
      const leading = property(root, row.dataset.leading)
      const remNode = row.querySelector('[data-type-rem]')
      const pxNode = row.querySelector('[data-type-px]')
      const leadingNode = row.querySelector('[data-type-leading]')
      if (remNode) updates.push([remNode, rem])
      if (leadingNode) updates.push([leadingNode, leading])
      if (pxNode) {
        const remValue = parseFloat(rem)
        updates.push([pxNode, Number.isFinite(remValue) ? Math.round(remValue * rootSize) + ' px' : ''])
      }
      const mono = row.querySelector('.type-mono')
      const sample = row.querySelector('.type-sample > p:not(.type-mono)')
      if (mono && sample) typography.push([mono, property(sample, 'font-size')])
    })
    for (const [node, text] of updates) {
      if (node.textContent !== text) node.textContent = text
    }
    for (const [meter, value] of meterUpdates) {
      if (meter.value !== value) meter.value = value
      const text = value.toFixed(2) + ':1'
      if (meter.textContent !== text) meter.textContent = text
    }
    for (const [node, fontSize] of typography) {
      if (node.style.fontSize !== fontSize) node.style.fontSize = fontSize
    }
  }

  document.querySelectorAll('[role="tablist"]').forEach(list => {
    const tabs = Array.from(list.querySelectorAll('[role="tab"]')).filter(
      tab => tab.closest('[role="tablist"]') === list
    )
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(index))
      tab.addEventListener('keydown', event => {
        const next = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index }[
          event.key
        ]
        if (next === undefined) return
        event.preventDefault()
        selectTab((index + next + tabs.length) % tabs.length)
      })
    })

    function panelFocusable(panel) {
      return Array.from(
        panel.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')
      ).some(node => {
        if (node.hasAttribute('disabled')) return false
        return node.getAttribute('tabindex') !== '-1'
      })
    }

    function selectTab(index) {
      tabs.forEach((tab, i) => {
        const on = i === index
        const panel = document.getElementById(tab.getAttribute('aria-controls'))
        if (!panel) return
        tab.setAttribute('aria-selected', on ? 'true' : 'false')
        tab.tabIndex = on ? 0 : -1
        panel.hidden = !on
        if (on && !panelFocusable(panel)) panel.tabIndex = 0
        else panel.removeAttribute('tabindex')
        if (on) tab.focus()
      })
    }
  })

  // Actualiza las dos muestras históricas conservando sus destinos y controles.
  for (const [id, variant, closeId] of [['dialogo', 'dialog', 'cerrar-dialogo'], ['cajon', 'sheet', 'cerrar-cajon']]) {
    const current = document.getElementById(id)
    if (!current?.matches('dialog.ds-dialog') || !current.closest('#confirmar')) continue
    const rendered = new DOMParser().parseFromString(
      VisualManualCatalog.pieceHtml('confirmar', variant), 'text/html'
    ).querySelector('dialog')
    rendered.id = id
    const cancel = rendered.querySelector('[value="cancel"]')
    cancel.id = closeId
    const accept = rendered.querySelector('[value="delete"]')
    if (accept) accept.id = 'confirmar-dialogo'
    current.replaceWith(document.importNode(rendered, true))
  }

  document.addEventListener('click', event => {
    const opener = event.target.closest('[data-open-dialog]')
    if (!opener) return
    const dialog = document.getElementById(opener.dataset.openDialog)
    if (!dialog?.showModal) return
    if (dialog.id === 'busqueda') {
      openSearch()
    } else {
      opener.focus()
      dialog.showModal()
    }
  })
  document.querySelectorAll('[data-close-dialog]').forEach(close => {
    close.addEventListener('click', () => close.closest('dialog')?.close())
  })

  document.querySelectorAll('dialog.ds-dialog').forEach(dialog => {
    function isBackdrop(event) {
      if (event.target !== dialog) return false
      const { left, right, top, bottom } = dialog.getBoundingClientRect()
      return (
        event.clientX < left ||
        event.clientX >= right ||
        event.clientY < top ||
        event.clientY >= bottom
      )
    }

    let startedOutside = false
    dialog.addEventListener('pointerdown', event => {
      startedOutside = isBackdrop(event)
    })
    dialog.addEventListener('click', event => {
      if (startedOutside && isBackdrop(event)) dialog.close()
      startedOutside = false
    })
  })

  function wireToast(toast) {
    const toastZone = document.getElementById(toast.dataset.statusRegion)
    const close = toast.querySelector('[data-close-toast]')
    if (!toastZone || !close) return
    let opener
    const toastMs = 6000
    let toastTimer = 0
    let toastLeft = toastMs
    let toastMark = 0
    let toastHolds = 0

    function parkToast() {
      toast.hidden = true
      if (toast.parentNode === toastZone) toastZone.removeChild(toast)
      document.body.appendChild(toast)
    }

    function hideToast() {
      window.clearTimeout(toastTimer)
      toastHolds = 0
      const restore = toast.contains(document.activeElement)
      parkToast()
      if (restore && opener?.isConnected) opener.focus()
    }

    function armToast() {
      window.clearTimeout(toastTimer)
      toastMark = Date.now()
      toastTimer = window.setTimeout(hideToast, toastLeft)
    }

    function showToast(trigger) {
      opener = trigger
      window.clearTimeout(toastTimer)
      toastHolds = 0
      toastLeft = toastMs
      if (toast.parentNode === toastZone) toastZone.removeChild(toast)
      toast.hidden = false
      toastZone.appendChild(toast)
      armToast()
    }

    function holdToast() {
      if (toast.hidden) return
      if (toastHolds === 0) {
        toastLeft = Math.max(0, toastLeft - (Date.now() - toastMark))
        window.clearTimeout(toastTimer)
      }
      toastHolds += 1
    }

    function releaseToast() {
      if (toast.hidden) return
      toastHolds = Math.max(0, toastHolds - 1)
      if (toastHolds === 0) armToast()
    }

    document.addEventListener('click', event => {
      const trigger = event.target.closest('[data-open-toast]')
      if (trigger?.dataset.openToast === toast.id) showToast(trigger)
    })
    close.addEventListener('click', hideToast)
    toast.addEventListener('mouseenter', holdToast)
    toast.addEventListener('mouseleave', releaseToast)
    toast.addEventListener('focusin', holdToast)
    toast.addEventListener('focusout', event => {
      if (!toast.contains(event.relatedTarget)) releaseToast()
    })
  }
  document.querySelectorAll('.ds-toast').forEach(wireToast)

  const saving = document.getElementById('guardando')
  saving?.addEventListener('click', event => {
    if (saving.getAttribute('aria-busy') === 'true') event.preventDefault()
  })

  const nameForm = document.getElementById('ejemplo-nombre')
  nameForm?.addEventListener('submit', event => {
    event.preventDefault()
    const invalid = nameForm.querySelector("[aria-invalid='true']")
    if (invalid) invalid.focus()
  })

  function applyIndeterminate(scope = document) {
    scope.querySelectorAll('input[data-indeterminate]').forEach(input => {
      input.indeterminate = true
    })
  }

  function wireSlider(slider) {
    const range = slider.querySelector('input[type="range"]')
    const output = slider.querySelector('output')
    if (!range || !output) return
    const unit = slider.dataset.unit || '%'
    const target = slider.dataset.target ? document.getElementById(slider.dataset.target) : null
    const paint = settle => {
      const rootSize = parseFloat(getComputedStyle(root).fontSize) || 16
      const state = VisualManualCatalog.sliderState(unit, range.value, rootSize)
      if (state.value !== undefined && String(state.value) !== range.value)
        range.value = String(state.value)
      output.value = state.output
      if (state.width && target) target.style.width = state.width
      if (state.scale !== undefined) {
        document.querySelectorAll('#tipo .type-sample').forEach(sample => {
          sample.style.transform = 'scale(' + state.scale + ')'
        })
      }
      if (unit === 'grid') {
        const sample = document.getElementById('muestra-rejilla')
        if (sample && state.width) sample.style.width = state.width
        document.querySelectorAll('[data-grid-width]').forEach(node => {
          node.textContent = String(state.value)
        })
      }
      if (!settle) return
      output.classList.remove('is-settling')
      void output.offsetWidth
      output.classList.add('is-settling')
    }
    range.addEventListener('input', () => paint(true))
    if (unit === 'ch' || unit === 'scale' || unit === 'grid') paint(false)
  }
  document.querySelectorAll('.ds-slider').forEach(wireSlider)

  const tokenIndex = [
    /* tokens-index:start */
    { title: "--ds-font-sans", href: "fundamentos.html#token--ds-font-sans", kind: "Interfaz" },
    { title: "--ds-font-mono", href: "fundamentos.html#token--ds-font-mono", kind: "Datos y código" },
    { title: "--ds-text-xs", href: "fundamentos.html#token--ds-text-xs", kind: "Escalón reservado, 0.64 rem. Revisión 2027-05-30." },
    { title: "--ds-text-sm", href: "fundamentos.html#token--ds-text-sm", kind: "Texto secundario" },
    { title: "--ds-text-base", href: "fundamentos.html#token--ds-text-base", kind: "Cuerpo" },
    { title: "--ds-text-md", href: "fundamentos.html#token--ds-text-md", kind: "Título de bloque" },
    { title: "--ds-text-lg", href: "fundamentos.html#token--ds-text-lg", kind: "Subtítulo" },
    { title: "--ds-text-xl", href: "fundamentos.html#token--ds-text-xl", kind: "Título de sección" },
    { title: "--ds-text-2xl", href: "fundamentos.html#token--ds-text-2xl", kind: "Escalón de la muestra tipográfica" },
    { title: "--ds-text-3xl", href: "fundamentos.html#token--ds-text-3xl", kind: "Título de página" },
    { title: "--ds-text-4xl", href: "fundamentos.html#token--ds-text-4xl", kind: "Cifra de una oferta y tope del titular de portada" },
    { title: "--ds-text-5xl", href: "fundamentos.html#token--ds-text-5xl", kind: "Título de la portada de la guía" },
    { title: "--ds-text-display", href: "fundamentos.html#token--ds-text-display", kind: "Tope de la cifra gigante, una por página" },
    { title: "--ds-leading-display", href: "fundamentos.html#token--ds-leading-display", kind: "Interlineado de titulares y cifras grandes" },
    { title: "--ds-leading-body", href: "fundamentos.html#token--ds-leading-body", kind: "Interlineado de cuerpo" },
    { title: "--ds-leading-heading", href: "fundamentos.html#token--ds-leading-heading", kind: "Interlineado de títulos" },
    { title: "--ds-leading-mono", href: "fundamentos.html#token--ds-leading-mono", kind: "Interlineado mono" },
    { title: "--ds-weight-regular", href: "fundamentos.html#token--ds-weight-regular", kind: "Peso 400" },
    { title: "--ds-weight-medium", href: "fundamentos.html#token--ds-weight-medium", kind: "Peso 500" },
    { title: "--ds-weight-semibold", href: "fundamentos.html#token--ds-weight-semibold", kind: "Peso 600" },
    { title: "--ds-weight-bold", href: "fundamentos.html#token--ds-weight-bold", kind: "Peso 700, titulares" },
    { title: "--ds-weight-heavy", href: "fundamentos.html#token--ds-weight-heavy", kind: "Peso 800, cifras" },
    { title: "--ds-stretch-narrow", href: "fundamentos.html#token--ds-stretch-narrow", kind: "Ancho 90 % para titulares largos y precios" },
    { title: "--ds-stretch-condensed", href: "fundamentos.html#token--ds-stretch-condensed", kind: "Ancho 72 % para la cifra gigante" },
    { title: "--ds-tracking-heading", href: "fundamentos.html#token--ds-tracking-heading", kind: "Tracking de titulares" },
    { title: "--ds-tracking-display", href: "fundamentos.html#token--ds-tracking-display", kind: "Tracking de la cifra gigante" },
    { title: "--ds-tracking-label", href: "fundamentos.html#token--ds-tracking-label", kind: "Tracking de las etiquetas de navegación" },
    { title: "--ds-space-1", href: "fundamentos.html#token--ds-space-1", kind: "0,25 rem" },
    { title: "--ds-space-2", href: "fundamentos.html#token--ds-space-2", kind: "0,5 rem" },
    { title: "--ds-space-3", href: "fundamentos.html#token--ds-space-3", kind: "0,75 rem" },
    { title: "--ds-space-4", href: "fundamentos.html#token--ds-space-4", kind: "1 rem" },
    { title: "--ds-space-5", href: "fundamentos.html#token--ds-space-5", kind: "1,5 rem" },
    { title: "--ds-space-6", href: "fundamentos.html#token--ds-space-6", kind: "2 rem" },
    { title: "--ds-space-8", href: "fundamentos.html#token--ds-space-8", kind: "3 rem" },
    { title: "--ds-space-10", href: "fundamentos.html#token--ds-space-10", kind: "4,5 rem" },
    { title: "--ds-radius", href: "fundamentos.html#token--ds-radius", kind: "Canto recto" },
    { title: "--ds-radius-sm", href: "fundamentos.html#token--ds-radius-sm", kind: "Canto recto de piezas pequeñas" },
    { title: "--ds-radius-pill", href: "fundamentos.html#token--ds-radius-pill", kind: "Píldora" },
    { title: "--ds-control-height", href: "fundamentos.html#token--ds-control-height", kind: "Control normal, 36 px" },
    { title: "--ds-control-height-sm", href: "fundamentos.html#token--ds-control-height-sm", kind: "Control pequeño, 32 px" },
    { title: "--ds-control-height-lg", href: "fundamentos.html#token--ds-control-height-lg", kind: "Control grande, 44 px" },
    { title: "--ds-target-min", href: "fundamentos.html#token--ds-target-min", kind: "Diana mínima, 24 px" },
    { title: "--ds-rule-width", href: "fundamentos.html#token--ds-rule-width", kind: "Regla superior de 3 px que abre un bloque" },
    { title: "--ds-focus-width", href: "fundamentos.html#token--ds-focus-width", kind: "Grosor del anillo" },
    { title: "--ds-focus-offset", href: "fundamentos.html#token--ds-focus-offset", kind: "Separación del anillo" },
    { title: "--ds-duration-fast", href: "fundamentos.html#token--ds-duration-fast", kind: "Puntero" },
    { title: "--ds-duration-base", href: "fundamentos.html#token--ds-duration-base", kind: "Cambio de tema" },
    { title: "--ds-ease-out", href: "fundamentos.html#token--ds-ease-out", kind: "Curva de salida" },
    { title: "--ds-shadow", href: "fundamentos.html#token--ds-shadow", kind: "Sombra de las capas flotantes" },
    { title: "--ds-scrim", href: "fundamentos.html#token--ds-scrim", kind: "Velo del diálogo" },
    { title: "--ds-measure", href: "fundamentos.html#token--ds-measure", kind: "Medida del párrafo" },
    { title: "--ds-background", href: "fundamentos.html#token--ds-background", kind: "Lienzo" },
    { title: "--ds-foreground", href: "fundamentos.html#token--ds-foreground", kind: "Tinta" },
    { title: "--ds-card", href: "fundamentos.html#token--ds-card", kind: "Tarjeta" },
    { title: "--ds-card-foreground", href: "fundamentos.html#token--ds-card-foreground", kind: "Tinta de la tarjeta" },
    { title: "--ds-popover", href: "fundamentos.html#token--ds-popover", kind: "Superficie del diálogo" },
    { title: "--ds-popover-foreground", href: "fundamentos.html#token--ds-popover-foreground", kind: "Tinta del diálogo" },
    { title: "--ds-primary", href: "fundamentos.html#token--ds-primary", kind: "Relleno del principal" },
    { title: "--ds-primary-hover", href: "fundamentos.html#token--ds-primary-hover", kind: "Puntero del principal" },
    { title: "--ds-primary-foreground", href: "fundamentos.html#token--ds-primary-foreground", kind: "Tinta del principal" },
    { title: "--ds-secondary", href: "fundamentos.html#token--ds-secondary", kind: "Relleno secundario" },
    { title: "--ds-secondary-foreground", href: "fundamentos.html#token--ds-secondary-foreground", kind: "Tinta secundaria" },
    { title: "--ds-muted", href: "fundamentos.html#token--ds-muted", kind: "Relleno apagado. Alias de --ds-secondary." },
    { title: "--ds-muted-foreground", href: "fundamentos.html#token--ds-muted-foreground", kind: "Tinta suave" },
    { title: "--ds-wash", href: "fundamentos.html#token--ds-wash", kind: "Lavado del puntero" },
    { title: "--ds-brand", href: "fundamentos.html#token--ds-brand", kind: "Ámbar. Banda de marca, resalte y selección" },
    { title: "--ds-brand-raised", href: "fundamentos.html#token--ds-brand-raised", kind: "Superficie dentro de la banda" },
    { title: "--ds-brand-foreground", href: "fundamentos.html#token--ds-brand-foreground", kind: "Tinta sobre ámbar" },
    { title: "--ds-brand-muted", href: "fundamentos.html#token--ds-brand-muted", kind: "Tinta suave sobre ámbar" },
    { title: "--ds-brand-line", href: "fundamentos.html#token--ds-brand-line", kind: "Filete dentro de la banda. Puede quedar bajo 3:1." },
    { title: "--ds-destructive", href: "fundamentos.html#token--ds-destructive", kind: "Relleno de borrar" },
    { title: "--ds-destructive-hover", href: "fundamentos.html#token--ds-destructive-hover", kind: "Puntero de borrar" },
    { title: "--ds-destructive-foreground", href: "fundamentos.html#token--ds-destructive-foreground", kind: "Tinta de borrar" },
    { title: "--ds-border", href: "fundamentos.html#token--ds-border", kind: "Borde de control" },
    { title: "--ds-input", href: "fundamentos.html#token--ds-input", kind: "Alias de --ds-border" },
    { title: "--ds-separator", href: "fundamentos.html#token--ds-separator", kind: "Filete entre regiones. Puede quedar bajo 3:1." },
    { title: "--ds-ring", href: "fundamentos.html#token--ds-ring", kind: "Anillo de foco. Alias de --ds-foreground." },
    { title: "--ds-success", href: "fundamentos.html#token--ds-success", kind: "Tinta de éxito" },
    { title: "--ds-success-soft", href: "fundamentos.html#token--ds-success-soft", kind: "Fondo suave de éxito" },
    { title: "--ds-warning", href: "fundamentos.html#token--ds-warning", kind: "Tinta de aviso" },
    { title: "--ds-warning-soft", href: "fundamentos.html#token--ds-warning-soft", kind: "Fondo suave de aviso" },
    { title: "--ds-danger", href: "fundamentos.html#token--ds-danger", kind: "Tinta de peligro" },
    { title: "--ds-danger-soft", href: "fundamentos.html#token--ds-danger-soft", kind: "Fondo suave de peligro" },
    { title: "--ds-info", href: "fundamentos.html#token--ds-info", kind: "Tinta de info" },
    { title: "--ds-info-soft", href: "fundamentos.html#token--ds-info-soft", kind: "Fondo suave de info" },
    { title: "--ds-accent", href: "fundamentos.html#token--ds-accent", kind: "Relleno del acento opcional. Solo con data-accent." },
    { title: "--ds-accent-foreground", href: "fundamentos.html#token--ds-accent-foreground", kind: "Tinta del acento opcional" },
    { title: "--ds-accent-soft", href: "fundamentos.html#token--ds-accent-soft", kind: "Fondo suave del acento opcional" },
/* tokens-index:end */
  ]

  const brief = document.getElementById('aviso-breve')
  let briefTimer = 0
  function say(text) {
    if (!brief) return
    brief.textContent = text
    window.clearTimeout(briefTimer)
    briefTimer = window.setTimeout(() => {
      brief.textContent = ''
    }, 2000)
  }

  function paintCopied(button, copied, named) {
    button.classList.toggle('is-copied', copied)
    button.textContent = VisualManualCatalog.copyFace(copied)
    if (named) button.setAttribute('aria-label', VisualManualCatalog.copyName(copied))
  }

  document.querySelectorAll('.code-block').forEach(wrap => {
    const code = wrap.querySelector('code')
    const button = wrap.querySelector('[aria-label="Copiar código"]')
    if (!code || !button) return
    let copiedTimer = 0
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent)
        paintCopied(button, true, true)
        window.clearTimeout(copiedTimer)
        copiedTimer = window.setTimeout(() => paintCopied(button, false, true), 1200)
        say('Copiado')
      } catch {
        paintCopied(button, false, true)
        say('No se pudo copiar')
      }
    })
  })

  document.querySelectorAll('form[data-check]').forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault()
      let first = null
      form.querySelectorAll('input, textarea, select').forEach(field => {
        const empty = field.required && !field.value.trim()
        const error = field.closest('.ds-field')?.querySelector('.ds-error')
        if (empty) {
          field.setAttribute('aria-invalid', 'true')
          if (error) error.hidden = false
          first ??= field
        } else if (field.required) {
          field.removeAttribute('aria-invalid')
          if (error) error.hidden = true
        }
      })
      if (first) first.focus()
    })
  })

  const motionSample = document.getElementById('muestra-movimiento')
  const motionReduced = document.getElementById('movimiento-reducido')
  motionReduced?.addEventListener('change', () => {
    motionSample?.classList.toggle('is-reduced', motionReduced.checked)
  })
  document.getElementById('reproducir-movimiento')?.addEventListener('click', () => {
    const reducedSample = motionSample?.classList.contains('is-reduced')
    if (!reducedSample && matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tracks = motionSample
      ? motionSample.querySelectorAll('.motion-track')
      : document.querySelectorAll('.motion-track')
    tracks.forEach(track => {
      track.classList.remove('is-end')
      void track.offsetWidth
      track.classList.add('is-end')
    })
  })

  function showThemeCells(row, theme) {
    row.querySelectorAll('[data-hex], [data-ratio], [data-pass]').forEach(node => {
      if (!node.dataset.theme) return
      node.hidden = node.dataset.theme !== theme
    })
  }

  function applyTokenFilters() {
    const query = (document.getElementById('filtro-tokens')?.value || '').trim().toLowerCase()
    const group = document.getElementById('filtro-grupo')?.value || ''
    const contrast = document.getElementById('filtro-contraste')?.value || ''
    const theme = document.getElementById('filtro-tema')?.value || 'light'
    const rows = [...document.querySelectorAll('#tokens tbody tr')]
    const filtering = Boolean(query || group || contrast)
    rows.forEach(row => {
      if (row.classList.contains('token-group')) return
      const hay = (
        (row.dataset.token || '') +
        ' ' +
        (row.dataset.role || '') +
        ' ' +
        row.textContent
      ).toLowerCase()
      const mark = row.querySelector(`[data-pass][data-theme="${theme}"]`)?.textContent.trim() || ''
      row.hidden = !VisualManualCatalog.rowMatches({
        hay,
        rowGroup: row.dataset.group || '',
        query,
        group,
        contrast,
        mark
      })
      showThemeCells(row, theme)
    })
    rows.forEach(row => {
      if (!row.classList.contains('token-group')) return
      let next = row.nextElementSibling
      let visible = false
      while (next && !next.classList.contains('token-group')) {
        if (!next.hidden) visible = true
        next = next.nextElementSibling
      }
      row.hidden = !visible && filtering
    })
    const empty = document.getElementById('tokens-vacios')
    if (empty) {
      const any = rows.some(row => !row.classList.contains('token-group') && !row.hidden)
      empty.hidden = any || !filtering
    }
  }
  const copyFormat = document.getElementById('copiar-formato')
  function copyContext() {
    return {
      theme: document.getElementById('filtro-tema')?.value || 'light',
      rootSize: parseFloat(getComputedStyle(document.documentElement).fontSize)
    }
  }
  function copyData(row, { theme, rootSize }) {
    const column = theme === 'dark' ? 6 : 5
    const name = row.dataset.token
    const value = row.querySelector(`td:nth-child(${column}) code`)?.textContent?.trim() || ''
    const hex = row.querySelector(`[data-hex][data-theme="${theme}"]`)?.textContent?.trim() ||
      (value.startsWith('oklch(') ? VisualManualColor.hex(value) : '')
    return { name, type: row.dataset.type, value, hex, tailwind: row.dataset.tailwind, rootSize }
  }
  function updateCopyFormats() {
    if (!copyFormat) return
    const rows = [...document.querySelectorAll('#tokens tr[data-token]')].filter(row => !row.hidden)
    const context = copyContext()
    const tokens = rows.map(row => copyData(row, context))
    const canCopy = (format, token) => VisualManualCatalog.tokenCopyText(format, token) !== null
    for (const option of copyFormat.options) {
      option.disabled = option.value !== 'css' && tokens.length > 0 &&
        !tokens.some(token => canCopy(option.value, token))
    }
    const format = copyFormat.value || 'css'
    for (const [index, row] of rows.entries()) {
      const button = row.querySelector('[data-copy-token]')
      const available = canCopy(format, tokens[index])
      button.setAttribute('aria-disabled', String(!available))
      button.title = available ? '' : 'El formato seleccionado no está disponible para este token.'
    }
  }
  ;['filtro-tokens', 'filtro-grupo', 'filtro-contraste', 'filtro-tema'].forEach(id => {
    const control = document.getElementById(id)
    const update = () => {
      applyTokenFilters()
      updateCopyFormats()
    }
    control?.addEventListener('input', update)
    control?.addEventListener('change', update)
  })
  copyFormat?.addEventListener('change', updateCopyFormats)
  applyTokenFilters()
  updateCopyFormats()

  document.querySelectorAll('[data-copy-token]').forEach(button => {
    let copiedTimer = 0
    button.addEventListener('click', async () => {
      const value = VisualManualCatalog.tokenCopyText(
        copyFormat?.value || 'css', copyData(button.closest('tr'), copyContext())
      )
      if (value === null) {
        say('Formato no disponible para ' + button.dataset.copyToken)
        return
      }
      try {
        await navigator.clipboard.writeText(value)
        paintCopied(button, true, false)
        window.clearTimeout(copiedTimer)
        copiedTimer = window.setTimeout(() => paintCopied(button, false, false), 1200)
        say('Copiado: ' + button.dataset.copyToken)
      } catch {
        paintCopied(button, false, false)
        say('No se pudo copiar')
      }
    })
  })

  const searchDialog = document.getElementById('busqueda')
  const searchInput = document.getElementById('buscar')
  const searchList = document.getElementById('buscar-resultados')
  const searchStatus = document.getElementById('buscar-estado')
  const searchOpener = document.getElementById('abrir-busqueda')
  /* pieces-index:start */
  const pieceCatalog = [
    {"title":"Botón","href":"componentes.html#contrato-button","section":"boton","terms":[".ds-button","accion","guardar","confirmar","--ds-accent","--ds-accent-foreground","--ds-border","--ds-brand","--ds-brand-foreground","--ds-control-height","--ds-control-height-lg","--ds-control-height-sm","--ds-destructive","--ds-destructive-foreground","--ds-destructive-hover","--ds-duration-base","--ds-duration-fast","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-primary","--ds-primary-foreground","--ds-primary-hover","--ds-radius","--ds-ring","--ds-rule-width","--ds-secondary","--ds-secondary-foreground","--ds-space-1","--ds-space-2","--ds-space-3","--ds-space-4","--ds-space-5","--ds-target-min","--ds-text-base","--ds-text-sm","--ds-wash","--ds-weight-semibold"]},
    {"title":"Contenedor de campo","href":"componentes.html#contrato-field","section":"campo","terms":[".ds-field","formulario","etiqueta","--ds-font-sans","--ds-leading-body","--ds-space-1","--ds-text-base","--ds-text-sm","--ds-weight-medium"]},
    {"title":"Entrada de texto","href":"componentes.html#contrato-input","section":"campo","terms":[".ds-input","campo","escribir","--ds-background","--ds-brand","--ds-control-height","--ds-control-height-lg","--ds-control-height-sm","--ds-danger","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-input","--ds-leading-body","--ds-muted-foreground","--ds-radius","--ds-ring","--ds-rule-width","--ds-space-2","--ds-space-3","--ds-space-4","--ds-text-base","--ds-text-sm"]},
    {"title":"Área de texto","href":"componentes.html#contrato-textarea","section":"campo","terms":[".ds-textarea","texto","escribir","--ds-background","--ds-brand","--ds-control-height","--ds-danger","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-input","--ds-leading-body","--ds-muted-foreground","--ds-radius","--ds-ring","--ds-rule-width","--ds-space-1","--ds-space-2","--ds-space-3","--ds-space-4","--ds-text-base","--ds-text-sm"]},
    {"title":"Selector","href":"componentes.html#contrato-select","section":"campo","terms":[".ds-select","elegir","desplegable","--ds-background","--ds-control-height","--ds-control-height-lg","--ds-control-height-sm","--ds-danger","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-input","--ds-leading-body","--ds-radius","--ds-ring","--ds-space-2","--ds-space-3","--ds-space-4","--ds-text-base","--ds-text-sm"]},
    {"title":"Mensaje de error","href":"componentes.html#contrato-error","section":"campo","terms":[".ds-error","error","validacion","--ds-danger","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-leading-body","--ds-text-base","--ds-text-sm"]},
    {"title":"Casilla","href":"componentes.html#contrato-checkbox","section":"eleccion","terms":[".ds-checkbox","checkbox","marcar","elegir","--ds-control-height","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-ring","--ds-space-3","--ds-text-base"]},
    {"title":"Opción de radio","href":"componentes.html#contrato-radio","section":"eleccion","terms":[".ds-radio","radio","opcion","elegir","--ds-control-height","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-ring","--ds-space-3","--ds-text-base"]},
    {"title":"Interruptor","href":"componentes.html#contrato-switch","section":"eleccion","terms":[".ds-switch","switch","activar","elegir","--ds-border","--ds-control-height","--ds-duration-fast","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-muted","--ds-primary","--ds-primary-foreground","--ds-radius-pill","--ds-ring","--ds-space-3","--ds-text-base"]},
    {"title":"Deslizador","href":"componentes.html#contrato-slider","section":"eleccion","terms":[".ds-slider","slider","rango","ajustar","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-ring","--ds-space-1","--ds-text-base","--ds-text-sm","--ds-weight-medium"]},
    {"title":"Opción con superficie","href":"componentes.html#contrato-option","section":"opcion","terms":[".ds-option","tarjeta seleccionable","selectable card","elegir una vía","--ds-border","--ds-brand","--ds-brand-foreground","--ds-brand-muted","--ds-card","--ds-card-foreground","--ds-control-height-lg","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-muted-foreground","--ds-radius","--ds-ring","--ds-space-1","--ds-space-3","--ds-space-4","--ds-text-base","--ds-text-sm"]},
    {"title":"Insignia","href":"componentes.html#contrato-badge","section":"insignia","terms":[".ds-badge","badge","etiqueta","--ds-brand","--ds-brand-foreground","--ds-danger","--ds-danger-soft","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-info","--ds-info-soft","--ds-leading-body","--ds-radius","--ds-secondary","--ds-secondary-foreground","--ds-space-1","--ds-space-2","--ds-success","--ds-success-soft","--ds-text-base","--ds-text-sm","--ds-warning","--ds-warning-soft","--ds-weight-medium"]},
    {"title":"Aviso","href":"componentes.html#contrato-alert","section":"insignia","terms":[".ds-alert","alerta","informar","--ds-border","--ds-card","--ds-danger","--ds-danger-soft","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-info","--ds-info-soft","--ds-leading-body","--ds-measure","--ds-radius","--ds-ring","--ds-space-1","--ds-space-4","--ds-success","--ds-success-soft","--ds-text-base","--ds-warning","--ds-warning-soft"]},
    {"title":"Indicador puntual","href":"componentes.html#contrato-dot","section":"insignia","terms":[".ds-dot","punto","estado","--ds-danger","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-info","--ds-leading-body","--ds-success","--ds-text-base","--ds-warning"]},
    {"title":"Estado en línea","href":"componentes.html#contrato-status","section":"insignia","terms":[".ds-status","estado","disponible","--ds-font-sans","--ds-leading-body","--ds-space-2","--ds-target-min","--ds-text-base"]},
    {"title":"Aviso breve","href":"componentes.html#contrato-toast","section":"aviso-corto","terms":[".ds-toast","toast","notificar","--ds-background","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-radius","--ds-ring","--ds-shadow","--ds-space-2","--ds-space-3","--ds-space-4","--ds-target-min","--ds-text-base"]},
    {"title":"Progreso","href":"componentes.html#contrato-progress","section":"progreso","terms":[".ds-progress","progreso","carga","--ds-border","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-leading-body","--ds-primary","--ds-radius","--ds-secondary","--ds-space-3","--ds-text-base"]},
    {"title":"Medidor","href":"componentes.html#contrato-meter","section":"progreso","terms":[".ds-meter","medidor","medida","contraste","--ds-border","--ds-danger","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-radius","--ds-secondary","--ds-space-3","--ds-text-base","--ds-warning"]},
    {"title":"Indicador de espera","href":"componentes.html#contrato-spinner","section":"progreso","terms":[".ds-spinner","spinner","cargando","--ds-font-sans","--ds-leading-body","--ds-text-base"]},
    {"title":"Estado vacío","href":"componentes.html#contrato-empty","section":"vacio","terms":[".ds-empty","vacio","reintentar","--ds-border","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-leading-body","--ds-radius","--ds-space-5","--ds-text-base"]},
    {"title":"Esqueleto de carga","href":"componentes.html#contrato-skeleton","section":"vacio","terms":[".ds-skeleton","skeleton","carga","--ds-border","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-leading-body","--ds-radius","--ds-space-2","--ds-text-base"]},
    {"title":"Tarjeta","href":"componentes.html#contrato-card","section":"ficha","terms":[".ds-card","card","agrupar","--ds-border","--ds-brand","--ds-brand-foreground","--ds-card","--ds-card-foreground","--ds-duration-base","--ds-duration-fast","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-radius","--ds-ring","--ds-rule-width","--ds-space-1","--ds-space-5","--ds-text-base"]},
    {"title":"Tabla","href":"componentes.html#contrato-table","section":"ficha","terms":[".ds-table","table","datos","comparar","--ds-control-height-sm","--ds-duration-base","--ds-ease-out","--ds-font-mono","--ds-font-sans","--ds-leading-body","--ds-muted-foreground","--ds-radius","--ds-secondary","--ds-separator","--ds-space-1","--ds-space-3","--ds-text-base","--ds-text-md","--ds-text-sm","--ds-weight-medium","--ds-weight-semibold"]},
    {"title":"Pestañas","href":"componentes.html#contrato-tabs","section":"ficha","terms":[".ds-tabs","tabs","panel","navegar","cambiar panel","--ds-brand","--ds-control-height","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-muted-foreground","--ds-ring","--ds-rule-width","--ds-separator","--ds-space-1","--ds-space-3","--ds-space-4","--ds-text-base","--ds-weight-semibold"]},
    {"title":"Cifras","href":"componentes.html#contrato-stats","section":"ficha","terms":[".ds-stats","cifras","métricas","resumen numérico","resumir cifras","--ds-font-sans","--ds-leading-body","--ds-leading-heading","--ds-muted-foreground","--ds-space-1","--ds-space-4","--ds-stretch-narrow","--ds-text-3xl","--ds-text-base","--ds-text-sm","--ds-weight-bold"]},
    {"title":"Revelar contenido","href":"componentes.html#contrato-details","section":"revelar","terms":[".ds-details","revelar","desplegar","--ds-border","--ds-card","--ds-card-foreground","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-leading-body","--ds-measure","--ds-muted-foreground","--ds-radius","--ds-ring","--ds-separator","--ds-space-1","--ds-space-3","--ds-space-4","--ds-space-6","--ds-target-min","--ds-text-base","--ds-weight-semibold"]},
    {"title":"Banda","href":"componentes.html#contrato-band","section":"banda","terms":[".ds-band","sección a sangre","franja","hero","abrir una página","cerrar una página","--ds-background","--ds-brand","--ds-brand-foreground","--ds-brand-line","--ds-brand-muted","--ds-brand-raised","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-secondary","--ds-space-10","--ds-space-8","--ds-text-base"]},
    {"title":"Oferta","href":"componentes.html#contrato-offer","section":"oferta","terms":[".ds-offer","paquete","plan","tarifa","comparar precios","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-ring","--ds-rule-width","--ds-space-1","--ds-space-4","--ds-space-5","--ds-text-base"]},
    {"title":"Precio","href":"componentes.html#contrato-price","section":"oferta","terms":[".ds-price","importe","cifra","publicar un precio","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-leading-display","--ds-muted-foreground","--ds-space-1","--ds-stretch-condensed","--ds-stretch-narrow","--ds-text-4xl","--ds-text-base","--ds-text-display","--ds-tracking-display","--ds-tracking-heading","--ds-weight-heavy"]},
    {"title":"Lista de lo incluido","href":"componentes.html#contrato-checklist","section":"oferta","terms":[".ds-checklist","qué incluye","alcance","detallar el alcance","--ds-font-sans","--ds-leading-body","--ds-space-2","--ds-space-5","--ds-text-base"]},
    {"title":"Pasos","href":"componentes.html#contrato-steps","section":"pasos","terms":[".ds-steps","proceso","método","stepper","explicar un proceso","--ds-brand","--ds-brand-foreground","--ds-font-sans","--ds-leading-body","--ds-separator","--ds-space-2","--ds-space-4","--ds-space-5","--ds-space-6","--ds-space-8","--ds-text-base","--ds-text-md","--ds-weight-bold"]},
    {"title":"Código","href":"componentes.html#contrato-code","section":"codigo-tecla","terms":[".ds-code","codigo","--ds-card","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-mono","--ds-font-sans","--ds-leading-body","--ds-leading-mono","--ds-radius","--ds-ring","--ds-separator","--ds-space-4","--ds-text-base"]},
    {"title":"Bloque de código","href":"componentes.html#contrato-code-block","section":"codigo-tecla","terms":[".ds-code-block","código","script","copiar","copiar código","--ds-font-sans","--ds-leading-body","--ds-muted-foreground","--ds-space-2","--ds-space-4","--ds-text-base","--ds-text-sm"]},
    {"title":"Código anotado","href":"componentes.html#contrato-annotated","section":"codigo-tecla","terms":[".ds-annotated","anatomía","explicación línea a línea","explicar código","--ds-border","--ds-card","--ds-card-foreground","--ds-font-mono","--ds-font-sans","--ds-leading-body","--ds-leading-mono","--ds-muted-foreground","--ds-radius","--ds-space-1","--ds-space-3","--ds-space-4","--ds-space-5","--ds-text-base","--ds-text-sm"]},
    {"title":"Tecla","href":"componentes.html#contrato-kbd","section":"codigo-tecla","terms":[".ds-kbd","tecla","atajo","--ds-border","--ds-card","--ds-duration-base","--ds-ease-out","--ds-font-mono","--ds-font-sans","--ds-leading-body","--ds-radius-sm","--ds-space-1","--ds-space-2","--ds-text-base","--ds-text-sm"]},
    {"title":"Icono","href":"componentes.html#contrato-icon","section":"codigo-tecla","terms":[".ds-icon","icono","simbolo","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-leading-body","--ds-space-1","--ds-text-base"]},
    {"title":"Cabecera del sitio","href":"componentes.html#contrato-header","section":"marco","terms":[".ds-header","barra superior","topbar","enmarcar un sitio","--ds-background","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-separator","--ds-text-base"]},
    {"title":"Navegación","href":"componentes.html#contrato-nav","section":"marco","terms":[".ds-nav","menú principal","cambiar de página","--ds-brand","--ds-brand-foreground","--ds-control-height-lg","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-ring","--ds-rule-width","--ds-space-1","--ds-space-5","--ds-text-base","--ds-weight-medium","--ds-weight-semibold"]},
    {"title":"Pie del sitio","href":"componentes.html#contrato-footer","section":"marco","terms":[".ds-footer","pie de página","mostrar datos legales","--ds-background","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-rule-width","--ds-space-8","--ds-text-base"]},
    {"title":"Enlace de texto","href":"componentes.html#contrato-link","section":"enlace","terms":[".ds-link","hipervínculo","abrir una página","--ds-brand","--ds-brand-foreground","--ds-duration-base","--ds-duration-fast","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-foreground","--ds-ring","--ds-space-1","--ds-space-2","--ds-target-min","--ds-weight-semibold"]},
    {"title":"Marcador","href":"componentes.html#contrato-mark","section":"enlace","terms":[".ds-mark","resalte","subrayador","highlight","destacar una frase","--ds-brand","--ds-brand-foreground","--ds-duration-base","--ds-ease-out","--ds-space-1"]},
    {"title":"Migas de pan","href":"componentes.html#contrato-breadcrumbs","section":"migas","terms":[".ds-breadcrumbs","migas","ruta","navegar","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-foreground","--ds-muted-foreground","--ds-ring","--ds-space-2"]},
    {"title":"Paginación","href":"componentes.html#contrato-pagination","section":"paginacion","terms":[".ds-pagination","paginacion","navegar","--ds-background","--ds-border","--ds-control-height","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-foreground","--ds-primary","--ds-primary-foreground","--ds-radius","--ds-ring","--ds-space-2","--ds-space-3","--ds-wash","--ds-weight-semibold"]},
    {"title":"Carrusel","href":"componentes.html#contrato-carousel","section":"carrusel","terms":[".ds-carousel","carril","diapositivas","slider de tarjetas","recorrer opciones","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-leading-body","--ds-ring","--ds-space-3","--ds-space-4","--ds-text-base"]},
    {"title":"Índice de la página","href":"componentes.html#contrato-section-nav","section":"indice","terms":[".ds-section-nav","subnavegación","tabla de contenidos","índice alfabético","saltar a una sección","--ds-background","--ds-border","--ds-brand","--ds-brand-foreground","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-muted-foreground","--ds-radius","--ds-ring","--ds-space-1","--ds-space-2","--ds-space-3","--ds-target-min","--ds-text-base","--ds-text-sm","--ds-wash","--ds-weight-semibold"]},
    {"title":"Anterior y siguiente","href":"componentes.html#contrato-prevnext","section":"secuencia","terms":[".ds-prevnext","lección anterior y siguiente","paso anterior y siguiente","prev next","recorrer una serie","--ds-border","--ds-brand","--ds-card","--ds-card-foreground","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-muted-foreground","--ds-radius","--ds-ring","--ds-rule-width","--ds-space-1","--ds-space-3","--ds-space-4","--ds-target-min","--ds-text-base","--ds-text-sm","--ds-weight-semibold"]},
    {"title":"Diálogo","href":"componentes.html#contrato-dialog","section":"confirmar","terms":[".ds-dialog","dialogo","confirmar","borrar","--ds-border","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-leading-body","--ds-popover","--ds-popover-foreground","--ds-radius","--ds-scrim","--ds-shadow","--ds-space-2","--ds-space-5","--ds-space-6","--ds-text-base"]},
    {"title":"Popover","href":"componentes.html#contrato-popover","section":"glosario-pieza","terms":[".ds-popover","popover","glosario","información contextual","ayuda contextual","--ds-border","--ds-duration-base","--ds-ease-out","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-leading-body","--ds-popover","--ds-popover-foreground","--ds-radius","--ds-ring","--ds-shadow","--ds-space-2","--ds-space-4","--ds-text-base"]},
    {"title":"Término definido","href":"componentes.html#contrato-term","section":"glosario-pieza","terms":[".ds-term","glosario","definición","tooltip","definir un término","--ds-focus-offset","--ds-focus-width","--ds-muted-foreground","--ds-ring"]},
    {"title":"Texto solo para lector","href":"componentes.html#contrato-sr-only","section":"utilidades","terms":[".ds-sr-only","lector","ocultar"]},
    {"title":"Región desplazable","href":"componentes.html#contrato-scroll","section":"utilidades","terms":[".ds-scroll","scroll","desplazar","--ds-focus-offset","--ds-focus-width","--ds-font-sans","--ds-leading-body","--ds-ring","--ds-text-base"]},
    {"title":"Base de página","href":"componentes.html#contrato-starter","section":"utilidades","terms":[".ds-starter","plantilla","inicio","--ds-background","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-foreground","--ds-leading-body","--ds-space-5"]},
    {"title":"Cajón","href":"componentes.html#contrato-sheet","section":"confirmar","terms":[".ds-dialog--sheet","cajon","detalle","consultar detalle","--ds-border","--ds-duration-base","--ds-ease-out","--ds-font-sans","--ds-leading-body","--ds-popover","--ds-popover-foreground","--ds-radius","--ds-scrim","--ds-shadow","--ds-space-2","--ds-space-5","--ds-space-6","--ds-text-base"]},
  ];
  /* pieces-index:end */
  /* patterns-index:start */
  const patternCatalog = [
    {"title":"Formulario corto","href":"patrones.html#formulario-corto","terms":["Guardar un dato"]},
    {"title":"Confirmar borrado","href":"patrones.html#confirmar-borrado","terms":["Eliminar un registro"]},
    {"title":"Lista","href":"patrones.html#lista","terms":["Consultar registros"]},
    {"title":"Resultado","href":"patrones.html#resultado","terms":["Comprobar el resultado de una acción"]},
    {"title":"Formulario","href":"patrones.html#formulario","terms":["Enviar varios datos"]},
    {"title":"Página no disponible","href":"patrones.html#paginas","terms":["Recuperarse de una vista inaccesible"]},
    {"title":"Comprobar lo aprendido","href":"patrones.html#comprobar-aprendido","terms":["Responder un cuestionario breve"]},
    {"title":"Recomendar una opción","href":"patrones.html#recomendar-opcion","terms":["Decidir entre opciones con criterios"]},
    {"title":"Filtrar una tabla","href":"patrones.html#filtrar-tabla","terms":["Encontrar filas en una tabla"]},
    {"title":"Consultar un glosario","href":"patrones.html#consultar-glosario","terms":["Entender un término"]},
    {"title":"Leer una lección","href":"patrones.html#leer-leccion","terms":["Seguir una lección estructurada"]},
  ]
  /* patterns-index:end */
  const groupedSections = new Set(pieceCatalog.map(item => item.section))
  const searchItems = () => {
    const items = [
      ...pieceCatalog.map(item => ({ ...item, group: 'Piezas' })),
      ...patternCatalog.map(item => ({ ...item, group: 'Patrones' }))
    ]
    const componentsUrl = new URL('componentes.html', location.href)
    document.querySelectorAll('.rail a').forEach(link => {
      const destination = new URL(link.href)
      if (destination.pathname === componentsUrl.pathname && groupedSections.has(destination.hash.slice(1))) return
      const title = link.textContent.trim().replace(/#$/, '').trim()
      items.push({ title, href: link.getAttribute('href'), group: 'Secciones' })
    })
    tokenIndex.forEach(item => items.push({ ...item, group: 'Tokens' }))
    return items.map(item => ({ ...item, key: new URL(item.href, location.href).href }))
  }
  let activeIndex = -1
  function resultLinks() {
    return searchList ? [...searchList.querySelectorAll('a')] : []
  }
  function setActive(index) {
    const links = resultLinks()
    activeIndex = links.length ? Math.max(0, Math.min(index, links.length - 1)) : -1
    links.forEach((link, i) => {
      const selected = i === activeIndex
      link.classList.toggle('is-active', selected)
      link.setAttribute('aria-selected', String(selected))
    })
    const link = links[activeIndex]
    if (link) {
      searchInput.setAttribute('aria-activedescendant', link.id)
      link.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    } else {
      searchInput.removeAttribute('aria-activedescendant')
    }
  }

  function renderSearch(query) {
    if (!searchList) return
    const blocks = VisualManualCatalog.searchResults(searchItems(), query)
    searchInput.removeAttribute('aria-activedescendant')
    searchList.replaceChildren()
    searchList.hidden = blocks.length === 0
    searchInput.setAttribute('aria-expanded', String(!searchList.hidden))
    searchStatus.textContent = blocks.length ? '' : 'Sin resultados'

    let group
    let index = 0
    for (const block of blocks) {
      if (block.type === 'group') {
        const section = document.createElement('li')
        section.setAttribute('role', 'group')
        section.setAttribute('aria-label', block.title)
        const heading = document.createElement('div')
        heading.className = 'search-group'
        heading.textContent = block.title
        heading.setAttribute('aria-hidden', 'true')
        group = document.createElement('ul')
        group.setAttribute('role', 'presentation')
        section.append(heading, group)
        searchList.append(section)
        continue
      }
      const li = document.createElement('li')
      li.setAttribute('role', 'presentation')
      const link = document.createElement('a')
      link.id = 'buscar-opcion-' + index++
      link.href = block.href
      link.tabIndex = -1
      link.setAttribute('role', 'option')
      const label = block.kind ? block.title + ' · ' + block.kind : block.title
      const text = document.createElement('span')
      for (const part of VisualManualCatalog.highlight(label, query)) {
        if (part.match) {
          const mark = document.createElement('mark')
          mark.textContent = part.text
          text.append(mark)
        } else if (part.text) {
          text.append(part.text)
        }
      }
      link.append(text)
      link.addEventListener('click', () => searchDialog.close())
      li.append(link)
      group.append(li)
    }
    setActive(0)
  }
  function openSearch() {
    if (!searchDialog?.showModal) return
    searchInput.value = ''
    if (!searchDialog.open) {
      searchOpener?.focus()
      searchDialog.showModal()
    }
    renderSearch(searchInput.value)
    searchInput.focus()
  }
  searchDialog?.addEventListener('close', () => {
    if (searchDialog.open) return
    searchList.hidden = true
    searchInput.setAttribute('aria-expanded', 'false')
    searchInput.removeAttribute('aria-activedescendant')
    searchStatus.textContent = ''
  })
  searchInput?.addEventListener('input', () => renderSearch(searchInput.value))
  searchDialog?.addEventListener('keydown', event => {
    if (event.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      searchDialog.close()
      return
    }
    const links = resultLinks()
    if (event.key === 'Enter' && event.target === searchInput) {
      const link = links[activeIndex]
      if (!link) return
      event.preventDefault()
      link.click()
      return
    }
    if (
      event.target !== searchInput ||
      !links.length ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)
    )
      return
    event.preventDefault()
    setActive(VisualManualCatalog.nextIndex(activeIndex, links.length, event.key))
  })
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return
    const tag = document.activeElement?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return
    event.preventDefault()
    openSearch()
  })

  const railMenu = document.querySelector('.rail-menu')
  const headerMenu = document.querySelector('.header-menu')
  const railMq = matchMedia('(min-width: 960px)')
  const headerMq = matchMedia('(min-width: 1024px)')
  function syncDisclosures() {
    if (railMenu) railMenu.open = railMq.matches
    if (headerMenu) headerMenu.open = headerMq.matches
  }
  railMq.addEventListener('change', syncDisclosures)
  headerMq.addEventListener('change', syncDisclosures)
  syncDisclosures()

  function addPermalink(heading, id) {
    if (!heading || heading.querySelector('.anchor')) return
    const link = document.createElement('a')
    link.className = 'anchor'
    link.href = '#' + id
    link.setAttribute('aria-label', 'Enlace a ' + heading.textContent.trim())
    link.textContent = '#'
    heading.append(link)
  }

  document.querySelectorAll('.column > section[id], article.piece[id]').forEach(section => {
    const heading = section.querySelector(
      ':scope > h1, :scope > h2, :scope > .piece-copy > h2, :scope > .hero h1'
    )
    addPermalink(heading, section.id)
  })
  document.querySelectorAll('.column h3[id]').forEach(heading => {
    if (heading.closest('dialog')) return
    addPermalink(heading, heading.id)
  })

  function pieceValues(id) {
    const values = { variant: '', size: '', state: '' }
    document.querySelectorAll(`[data-piece-id="${id}"]`).forEach(control => {
      values[control.dataset.pieceControl] = control.value
    })
    return values
  }

  function ensureLiveHost(frame) {
    let host = frame.querySelector('[data-piece-live]')
    if (host) return host
    ;[...frame.children].forEach(child => {
      if (!child.classList.contains('preview-theme')) child.hidden = true
    })
    host = document.createElement('div')
    host.dataset.pieceLive = 'true'
    const label = frame.querySelector('.preview-theme')
    if (label) label.after(host)
    else frame.prepend(host)
    return host
  }

  function stripCloneRefs(root) {
    root
      .querySelectorAll(
        '[id], [name], [for], [aria-labelledby], [aria-controls], [aria-describedby]'
      )
      .forEach(node => {
        node.removeAttribute('id')
        node.removeAttribute('name')
        node.removeAttribute('for')
        node.removeAttribute('aria-labelledby')
        node.removeAttribute('aria-controls')
        node.removeAttribute('aria-describedby')
      })
  }

  const documentedHtml = new WeakMap()

  function renderPiece(id) {
    const values = pieceValues(id)
    const announcement = id === 'insignia' ? document.getElementById('insignia-anuncio')?.value : undefined
    const custom = id === 'aviso-corto' || (announcement && announcement !== 'polite') ||
      VisualManualCatalog.pieceIsCustom(values, pieceDefaults(id))
    const html = VisualManualCatalog.pieceHtml(id, values.variant, values.size, values.state, { announcement })
    if (custom && !html) return
    const pair = document.querySelector(`[data-piece-preview="${id}"]`)
    // La muestra del acento enciende la capa opcional en sus dos temas; fuera de
    // esa variante el marco vuelve a su tema sin acento.
    if (id === 'boton')
      pair?.querySelectorAll('.preview-frame').forEach(frame => {
        if (values.variant === 'accent') frame.dataset.accent = 'violet'
        else delete frame.dataset.accent
      })
    pair?.querySelectorAll('.preview-frame').forEach((frame, index) => {
      const host = custom ? ensureLiveHost(frame) : frame.querySelector('[data-piece-live]')
      ;[...frame.children].forEach(child => {
        if (child.classList.contains('preview-theme') || child.classList.contains('cotas'))
          return
        if (child === host) return
        child.hidden = custom
      })
      if (!host) return
      host.hidden = !custom
      if (!custom) {
        host.replaceChildren()
        return
      }
      const parsed = new DOMParser().parseFromString(html, 'text/html')
      host.replaceChildren(
        ...[...parsed.body.childNodes].map(node => document.importNode(node, true))
      )
      if (index === 0) {
        host.querySelectorAll('.ds-slider').forEach(wireSlider)
        if (id === 'aviso-corto') {
          host.querySelector('[data-vm-open]').id = 'mostrar-aviso'
          host.querySelector('.ds-toast').id = 'aviso'
          host.querySelector('[data-vm-close]').id = 'cerrar-aviso'
        }
        VisualManualCatalog.setupRecipes(host)
      } else stripCloneRefs(host)
    })
    const code = document.querySelector(`#${id}-panel-html code`)
    if (code) {
      if (!documentedHtml.has(code)) documentedHtml.set(code, code.textContent)
      code.textContent = custom
        ? VisualManualCatalog.recipeSource(html)
        : documentedHtml.get(code)
    }
    const tab = document.getElementById(id + '-html')
    if (!tab) return
    tab.classList.toggle('is-following', custom)
    let note = tab.querySelector('[data-piece-follow]')
    if (!note) {
      note = document.createElement('span')
      note.className = 'ds-sr-only'
      note.dataset.pieceFollow = 'true'
      tab.append(note)
    }
    note.textContent = ', sigue a la muestra'
    note.hidden = !custom
    applyIndeterminate()
  }

  function labelFrame(frame) {
    let label = frame.querySelector('.preview-theme')
    if (!label) {
      label = document.createElement('p')
      label.className = 'preview-theme'
      frame.prepend(label)
    }
    label.textContent = frame.dataset.theme === 'dark' ? 'Oscuro' : 'Claro'
  }

  document.querySelectorAll('[data-piece-preview]').forEach(pair => {
    const light = pair.querySelector('.preview-frame[data-theme="light"]')
    if (!light || pair.querySelector('.preview-frame[data-theme="dark"]')) return
    labelFrame(light)
    const dark = light.cloneNode(true)
    dark.dataset.theme = 'dark'
    dark.setAttribute('inert', '')
    dark.setAttribute('aria-hidden', 'true')
    labelFrame(dark)
    stripCloneRefs(dark)
    dark
      .querySelectorAll(
        '[data-open-dialog], [data-open-toast], [data-close-dialog], [data-close-toast], [data-status-region]'
      )
      .forEach(node => {
        delete node.dataset.openDialog
        delete node.dataset.openToast
        delete node.dataset.closeDialog
        delete node.dataset.closeToast
        delete node.dataset.statusRegion
      })
    pair.append(dark)
  })

  function pieceOptionCatalog() {
    const catalog = {}
    document.querySelectorAll('[data-piece-control]').forEach(control => {
      const id = control.dataset.pieceId
      const key = control.dataset.pieceControl
      if (!id || !['variant', 'size', 'state'].includes(key)) return
      catalog[id] ??= { variant: [], size: [], state: [] }
      catalog[id][key] = [...control.options].map(option => option.value)
    })
    return catalog
  }

  function pieceDefaults(id) {
    const defaults = { variant: '', size: '', state: '' }
    document.querySelectorAll(`[data-piece-id="${id}"]`).forEach(control => {
      const key = control.dataset.pieceControl
      if (!(key in defaults)) return
      defaults[key] = control.options[0]?.value || ''
    })
    return defaults
  }

  function paintPieceStatus(id) {
    const toolbar = document.querySelector(`[data-piece-id="${id}"]`)?.closest('.piece-toolbar')
    if (!toolbar) return
    let status = toolbar.nextElementSibling
    if (!status?.classList.contains('piece-status')) {
      status = document.createElement('p')
      status.className = 'piece-status'
      status.id = id + '-muestra'
      toolbar.after(status)
    }
    const values = pieceValues(id)
    const defaults = pieceDefaults(id)
    const labels = []
    ;['variant', 'size', 'state'].forEach(key => {
      const control = document.querySelector(`[data-piece-id="${id}"][data-piece-control="${key}"]`)
      if (!control) return
      control.classList.toggle('is-custom', values[key] !== defaults[key])
      labels.push(control.selectedOptions[0]?.textContent?.trim() || '')
    })
    const custom = VisualManualCatalog.pieceIsCustom(values, defaults)
    status.textContent = VisualManualCatalog.pieceSummary(labels, custom)
  }

  function syncPieceAddress(id) {
    const next = VisualManualCatalog.pieceSearch({ id, ...pieceValues(id) }, pieceDefaults(id))
    const url = new URL(location.href)
    const current = url.search.startsWith('?') ? url.search.slice(1) : ''
    if (current === next) return
    url.search = next
    history.replaceState(null, '', url)
  }

  function applyPieceAddress() {
    const state = VisualManualCatalog.pieceFromSearch(location.search, pieceOptionCatalog())
    if (!state) return
    ;['variant', 'size', 'state'].forEach(key => {
      if (!state[key]) return
      const control = document.querySelector(
        `[data-piece-id="${state.id}"][data-piece-control="${key}"]`
      )
      if (control) control.value = state[key]
    })
    renderPiece(state.id)
    paintPieceStatus(state.id)
    syncPieceAddress(state.id)
  }

  document.querySelectorAll('[data-piece-control]').forEach(control => {
    control.addEventListener('change', () => {
      const id = control.dataset.pieceId
      renderPiece(id)
      paintPieceStatus(id)
      syncPieceAddress(id)
    })
  })
  const dialogCode = document.querySelector('#confirmar-panel-html code')
  if (dialogCode) dialogCode.textContent = VisualManualCatalog.recipeSource(
    VisualManualCatalog.pieceHtml('confirmar', 'dialog')
  )
  if (document.getElementById('aviso-corto')) renderPiece('aviso-corto')
  document.getElementById('insignia-anuncio')?.addEventListener('change', () => renderPiece('insignia'))
  applyPieceAddress()
  applyIndeterminate()

  const sectionLinks = Array.from(
    document.querySelectorAll(".rail a[href*='#'], .local a[href*='#']")
  )
  const sectionIds = [
    ...new Set(
      sectionLinks
        .map(link => {
          const href = link.getAttribute('href') || ''
          const hash = href.slice(href.indexOf('#') + 1)
          return VisualManualCatalog.linkTargets(href, location.pathname, hash) ? hash : ''
        })
        .filter(Boolean)
    )
  ]
  const sections = sectionIds.map(id => document.getElementById(id)).filter(Boolean)
  let readingLinePx = 0
  function readingLine() {
    if (readingLinePx) return readingLinePx
    const probe = document.createElement('div')
    probe.style.position = 'absolute'
    probe.style.height = 'calc(var(--docs-sticky-top) + var(--ds-space-4))'
    document.body.append(probe)
    readingLinePx = probe.getBoundingClientRect().height
    probe.remove()
    return readingLinePx
  }
  function keepLinkVisible(link) {
    const menu = link.closest('.rail-menu')
    const rail = link.closest('.rail')
    const scrollport = [menu, rail].find(node => {
      if (!node) return false
      const overflow = getComputedStyle(node).overflowY
      return overflow === 'auto' || overflow === 'scroll'
    })
    if (!scrollport) return
    const portBox = scrollport.getBoundingClientRect()
    const box = link.getBoundingClientRect()
    if (box.top < portBox.top - 1) scrollport.scrollTop -= portBox.top - box.top
    else if (box.bottom > portBox.bottom + 1) scrollport.scrollTop += box.bottom - portBox.bottom
  }
  function markSection() {
    if (!sections.length) return
    const id = VisualManualCatalog.activeSectionId(
      sections.map(section => section.id),
      sections.map(section => section.getBoundingClientRect().top),
      readingLine() + 1
    )
    let currentLink = null
    sectionLinks.forEach(link => {
      const href = link.getAttribute('href') || ''
      if (VisualManualCatalog.linkTargets(href, location.pathname, id)) {
        link.setAttribute('aria-current', 'location')
        if (link.closest('.rail')) currentLink = link
      } else if (link.getAttribute('aria-current') === 'location') {
        link.removeAttribute('aria-current')
      }
    })
    if (currentLink) keepLinkVisible(currentLink)
    placeRailRule(currentLink)
    markStuckTitles()
  }
  // Regla de lectura: una sola marca de 2 px que se desliza al enlace actual del
  // riel. Sin JavaScript queda la marca fija de cada enlace.
  const railLinks = document.querySelector('.rail-links')
  let railRule = null
  if (railLinks) {
    railRule = document.createElement('span')
    railRule.className = 'rail-rule'
    railRule.setAttribute('aria-hidden', 'true')
    railLinks.prepend(railRule)
    railLinks.classList.add('has-rail-rule')
  }
  function placeRailRule(link) {
    if (!railRule) return
    const target =
      link && link.offsetParent ? link : railLinks.querySelector('a[aria-current="page"]')
    if (!target || !target.offsetParent) {
      railRule.classList.remove('is-placed')
      return
    }
    const height = Math.round(target.offsetHeight * 0.5)
    const top = target.offsetTop + Math.round((target.offsetHeight - height) / 2)
    railRule.style.height = `${height}px`
    railRule.style.transform = `translateY(${top}px)`
    railRule.classList.add('is-placed')
  }
  // Títulos fijos: solo cuando están pegados bajo la cabecera toman fondo y
  // filete; en reposo dejan ver la retícula del lienzo.
  const stickyTitles = [
    ...document.querySelectorAll('.chapter-title, .column > section > h2:first-of-type')
  ]
  if (stickyTitles.length) root.classList.add('has-stuck-watch')
  function markStuckTitles() {
    if (!stickyTitles.length) return
    const line = readingLine() - parseFloat(getComputedStyle(root).fontSize || '16')
    for (const title of stickyTitles) {
      const box = title.getBoundingClientRect()
      const section = title.parentElement.getBoundingClientRect()
      const stuck = box.top <= line + 1 && section.bottom > box.bottom + 1 && section.top < line
      title.classList.toggle('is-stuck', stuck)
    }
  }
  let markFrame = 0
  function scheduleMark(resetLine) {
    if (resetLine) readingLinePx = 0
    if (markFrame) return
    markFrame = window.requestAnimationFrame(() => {
      markFrame = 0
      markSection()
    })
  }
  const header = document.querySelector('.docs-header')
  if (header && typeof ResizeObserver !== 'undefined') {
    let headerHeight = 0
    const syncHeaderHeight = () => {
      const height = Math.ceil(header.getBoundingClientRect().height)
      if (height === headerHeight) return
      headerHeight = height
      root.style.setProperty('--docs-header-height', `${height}px`)
      scheduleMark(true)
    }
    syncHeaderHeight()
    new ResizeObserver(syncHeaderHeight).observe(header)
  }
  const footer = document.querySelector('.site-foot')
  if (footer) {
    let footerHeight = 0
    const syncFooterHeight = () => {
      const style = getComputedStyle(footer)
      const height = Math.ceil(
        footer.getBoundingClientRect().height +
          (parseFloat(style.marginTop) || 0) +
          (parseFloat(style.marginBottom) || 0)
      )
      if (height === footerHeight) return
      footerHeight = height
      root.style.setProperty('--docs-footer-height', `${height}px`)
      scheduleMark(true)
    }
    syncFooterHeight()
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(syncFooterHeight).observe(footer)
  }

  document.addEventListener('scroll', () => scheduleMark(false), { passive: true, capture: true })
  window.addEventListener('hashchange', () => {
    scheduleMark(false)
    landFromHash()
  })
  window.addEventListener('resize', () => scheduleMark(true))
  window.addEventListener('load', () => {
    scheduleMark(true)
    landFromHash(true)
    markReady()
  })
  markSection()

  function hashId() {
    const raw = location.hash.startsWith('#') ? location.hash.slice(1) : ''
    if (!raw) return ''
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }

  function landingTarget(id) {
    const node = document.getElementById(id)
    if (!node) return null
    if (node.matches('details[id^="contrato-"]')) {
      node.open = true
      return node.querySelector('summary')
    }
    if (node.matches('h1, h2, h3, h4')) return node
    return (
      node.querySelector(
        ':scope > h1, :scope > h2, :scope > .piece-copy > h2, :scope > .hero h1'
      ) || node
    )
  }

  function land(id, instant = false) {
    const target = landingTarget(id)
    if (!target) return
    if (railMenu && VisualManualCatalog.collapseRail(railMq.matches)) {
      railMenu.open = false
      void document.body.offsetHeight
    }
    document.querySelectorAll('.is-landed').forEach(node => {
      if (node !== target) node.classList.remove('is-landed')
    })
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1
    target.classList.add('is-landed')
    if (!target.dataset.landBound) {
      target.dataset.landBound = 'true'
      target.addEventListener('blur', () => target.classList.remove('is-landed'))
    }
    // Al cargar con ancla el salto es inmediato: el desplazamiento suave solo
    // acompaña a los saltos dentro de la página, cuando ya hay contexto.
    const behavior = instant ? 'instant' : 'auto'
    const anchor = document.getElementById(id) || target
    anchor.scrollIntoView({ block: 'start', behavior })
    const box = target.getBoundingClientRect()
    const edge = readingLine()
    if (box.top < edge - 1 || box.bottom > window.innerHeight - 1) {
      target.scrollIntoView({ block: 'start', behavior })
    }
    target.focus({ preventScroll: true })
  }

  function landFromHash(instant = false) {
    const id = hashId()
    if (id && document.getElementById(id)) land(id, instant)
  }

  function markReady() {
    requestAnimationFrame(() => document.documentElement.classList.add('is-ready'))
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]')
    if (!link || event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (link.target && link.target !== '_self') return
    const id = VisualManualCatalog.samePageId(link.getAttribute('href'), location.pathname)
    if (!id || !document.getElementById(id)) return
    event.preventDefault()
    if (location.hash !== '#' + id) location.hash = id
    else land(id)
  })

  // Banco de pruebas: las cotas leen el tamaño y el radio calculados de cada
  // pieza. El contraste lo mide measure() con data-ratio, como en la tabla.
  const benchRows = [...document.querySelectorAll('.bench-row')]
  function measureBench() {
    const updates = []
    for (const row of benchRows) {
      const target = row.querySelector('[data-cota-target]')
      if (!target) continue
      const style = getComputedStyle(target)
      const box = target.getBoundingClientRect()
      for (const node of row.querySelectorAll('[data-cota]')) {
        const value = VisualManualCatalog.cotaLabel(node.dataset.cota, {
          height: box.height,
          radius: parseFloat(style.borderTopLeftRadius),
          outlineWidth: parseFloat(style.outlineWidth),
          outlineOffset: parseFloat(style.outlineOffset)
        })
        if (value) updates.push([node, value])
      }
    }
    for (const [node, text] of updates) if (node.textContent !== text) node.textContent = text
  }
  if (benchRows.length) {
    measureBench()
    if (typeof ResizeObserver !== 'undefined') {
      const watch = new ResizeObserver(measureBench)
      benchRows.forEach(row => watch.observe(row.querySelector('[data-cota-target]') || row))
    }
  }

  // Cotas de la ficha: un conmutador por barra de la muestra superpone la caja,
  // la altura y el radio calculados de cada pieza. Es una lectura visual; el
  // contrato accesible ya está en las tablas de variantes y tokens.
  const measurable =
    '.ds-button, .ds-input, .ds-select, .ds-textarea, .ds-badge, .ds-switch, .ds-checkbox, .ds-radio, .ds-kbd'
  function paintCotas(frame) {
    frame.querySelector(':scope > .cotas')?.remove()
    if (!frame.closest('.is-measuring')) return
    const layer = document.createElement('div')
    layer.className = 'cotas'
    layer.setAttribute('aria-hidden', 'true')
    const base = frame.getBoundingClientRect()
    for (const el of frame.querySelectorAll(measurable)) {
      if (el.closest('[hidden]')) continue
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height) continue
      const style = getComputedStyle(el)
      const metrics = { height: box.height, radius: parseFloat(style.borderTopLeftRadius) }
      const mark = document.createElement('span')
      mark.className = 'cota-box'
      const left = box.left - base.left - frame.clientLeft + frame.scrollLeft
      const top = box.top - base.top - frame.clientTop + frame.scrollTop
      mark.style.setProperty('left', `${left}px`)
      mark.style.setProperty('top', `${top}px`)
      mark.style.setProperty('width', `${box.width}px`)
      mark.style.setProperty('height', `${box.height}px`)
      const tag = document.createElement('span')
      tag.className = 'cota-tag'
      // En una pieza estrecha el rótulo va encima y solo con la altura, para
      // no tapar la etiqueta ni a la vecina.
      const narrow = box.width < 128
      if (narrow) tag.classList.add('cota-tag--above')
      tag.textContent = (narrow && box.width < 96 ? ['alto'] : ['alto', 'radio'])
        .map(kind => VisualManualCatalog.cotaLabel(kind, metrics))
        .filter(Boolean)
        .join(' · ')
      mark.append(tag)
      layer.append(mark)
    }
    frame.append(layer)
  }
  function paintPieceCotas(stage) {
    stage.querySelectorAll('.preview-frame').forEach(paintCotas)
  }
  const cotaFrames =
    typeof ResizeObserver === 'undefined'
      ? { observe() {}, unobserve() {} }
      : new ResizeObserver(entries => {
          const stages = new Set(entries.map(entry => entry.target.closest('.is-measuring')))
          stages.forEach(stage => stage && paintPieceCotas(stage))
        })
  document.querySelectorAll('.piece-toolbar').forEach(toolbar => {
    const stage = toolbar.closest('[role="tabpanel"]') || toolbar.parentElement
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'ds-button ds-button--outline ds-button--sm piece-cotas'
    button.setAttribute('aria-pressed', 'false')
    button.textContent = 'Cotas'
    button.addEventListener('click', () => {
      const on = button.getAttribute('aria-pressed') !== 'true'
      button.setAttribute('aria-pressed', String(on))
      stage.classList.toggle('is-measuring', on)
      paintPieceCotas(stage)
      stage.querySelectorAll('.preview-frame').forEach(frame => {
        if (on) cotaFrames.observe(frame)
        else cotaFrames.unobserve(frame)
      })
    })
    toolbar.append(button)
  })
  document.addEventListener('change', event => {
    const stage = event.target.closest?.('.is-measuring')
    if (stage) requestAnimationFrame(() => paintPieceCotas(stage))
  })

  landFromHash(true)
  if (document.readyState === 'complete') markReady()
})()
