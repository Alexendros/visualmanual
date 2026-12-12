// VisualManualCatalog — lógica pura sin efectos en el DOM.
// Funciones de utilidad: resolución de tema, generadores de marcado de piezas,
// búsqueda, resaltado, navegación por sección, copia de tokens, formateo de HTML.
// Se importa desde catalog.js, que se encarga de los efectos secundarios (event
// listeners, diálogos, tema persistente, sliders). No hay doble inicialización:
// catalog-logic.js solo define; catalog.js solo ejecuta.
const VisualManualCatalog = (() => {
  function resolvedTheme(choice, prefersDark) {
    if (choice === 'dark') return 'dark'
    if (choice === 'light') return 'light'
    return prefersDark ? 'dark' : 'light'
  }

  function passLabel(value, min, passes) {
    if (!min) return ''
    return passes(value, min) ? 'pasa' : 'no llega'
  }

  function classList(...parts) {
    return parts.filter(Boolean).join(' ')
  }

  function attr(name, on) {
    return on ? ' ' + name : ''
  }

  const buttonLabels = {
    primary: 'Guardar',
    secondary: 'Secundario',
    outline: 'Cancelar',
    ghost: 'Fantasma',
    link: 'Enlace',
    destructive: 'Eliminar',
    accent: 'Destacar'
  }

  const closeIcon =
    '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"></path></svg>'

  const toneLabels = {
    neutral: 'Neutro',
    info: 'Información',
    success: 'Éxito',
    warning: 'Aviso',
    danger: 'Peligro'
  }

  function interaction(state, options = {}) {
    return {
      tone: options.tone ?? (Object.hasOwn(toneLabels, state) ? state : 'neutral'),
      announcement: options.announcement ?? 'polite',
      focus: options.focus ?? (state === 'focus' ? 'ring' : 'none'),
      availability:
        options.availability ?? (['busy', 'disabled'].includes(state) ? state : 'enabled')
    }
  }

  const liveRole = announcement =>
    ({ polite: ' role="status"', assertive: ' role="alert"' })[announcement] || ''
  const focusClass = focus => (focus === 'none' ? '' : ' is-focus')
  const focusInset = focus => (focus === 'inset' ? ' data-focus-inset' : '')

  function recipeTabs() {
    return `<div class="ds-tabs" data-vm-recipe="tabs">
<div role="tablist" aria-label="Vista">
<button type="button" role="tab" id="vm-lista" aria-controls="vm-panel-lista" aria-selected="true">Lista</button>
<button type="button" role="tab" id="vm-detalle" aria-controls="vm-panel-detalle" aria-selected="false" tabindex="-1">Detalle</button>
</div>
<section role="tabpanel" id="vm-panel-lista" aria-labelledby="vm-lista" tabindex="0">Registros disponibles.</section>
<section role="tabpanel" id="vm-panel-detalle" aria-labelledby="vm-detalle" tabindex="0" hidden>Información del registro.</section>
</div>`
  }

  function recipeDialog(sheet) {
    return `<div data-vm-recipe="dialog">
<button type="button" class="ds-button ds-button--outline" data-vm-open>Abrir ${sheet ? 'cajón' : 'diálogo'}</button>
<dialog class="ds-dialog${sheet ? ' ds-dialog--sheet' : ''}" aria-modal="true" aria-label="${sheet ? 'Detalle' : 'Eliminar registro'}">
<h3>${sheet ? 'Detalle' : 'Eliminar registro'}</h3>
<p>${sheet ? 'Información del registro seleccionado.' : 'Confirma que quieres eliminar el registro.'}</p>
<form method="dialog" class="cluster">
<button class="ds-button ds-button--outline" value="cancel" autofocus>${sheet ? 'Cerrar' : 'Cancelar'}</button>
${sheet ? '' : '<button class="ds-button ds-button--destructive" value="delete">Eliminar</button>'}
</form>
</dialog>
</div>`
  }

  function recipeToast(announcement) {
    return `<div data-vm-recipe="toast">
<div class="cluster"><button type="button" class="ds-button ds-button--secondary" data-vm-open>Mostrar aviso</button></div>
<div${liveRole(announcement)} data-vm-message class="ds-sr-only"></div>
<div class="ds-toast" hidden><span>Registro guardado. Es un ejemplo de esta página.</span><button type="button" data-vm-close>Cerrar</button></div>
</div>`
  }

  // La muestra y el fragmento copiado ejecutan la misma función.
  function setupRecipes(root) {
    for (const control of root.querySelectorAll('[data-focus-inset]')) {
      control.style.outlineOffset = 'calc(-1 * var(--ds-focus-width))'
    }
    for (const recipe of root.querySelectorAll('[data-vm-recipe]:not([data-vm-ready])')) {
      recipe.dataset.vmReady = ''
      if (recipe.dataset.vmRecipe === 'tabs') {
        const tabs = [...recipe.querySelectorAll('[role="tab"]')]
        const panels = [...recipe.querySelectorAll('[role="tabpanel"]')]
        let instance = 0
        while (recipe.ownerDocument.getElementById('vm-tab-' + instance + '-0')) instance += 1
        function select(index, focus) {
          tabs.forEach((tab, position) => {
            const active = position === index
            tab.setAttribute('aria-selected', String(active))
            tab.tabIndex = active ? 0 : -1
            panels[position].hidden = !active
          })
          if (focus) tabs[index].focus()
        }
        tabs.forEach((tab, index) => {
          tab.id = 'vm-tab-' + instance + '-' + index
          const panel = panels[index]
          panel.id = 'vm-panel-' + instance + '-' + index
          tab.setAttribute('aria-controls', panel.id)
          panel.setAttribute('aria-labelledby', tab.id)
          tab.addEventListener('click', () => select(index, true))
          tab.addEventListener('keydown', event => {
            const next = {
              ArrowLeft: (index + tabs.length - 1) % tabs.length,
              ArrowRight: (index + 1) % tabs.length,
              Home: 0,
              End: tabs.length - 1
            }[event.key]
            if (next === undefined) return
            event.preventDefault()
            select(next, true)
          })
        })
        select(0, false)
        continue
      }
      const opener = recipe.querySelector('[data-vm-open]')
      if (recipe.dataset.vmRecipe === 'dialog') {
        const dialog = recipe.querySelector('dialog')
        opener.addEventListener('click', () => {
          opener.focus()
          dialog.showModal()
        })
        dialog.addEventListener('close', () => {
          const document = recipe.ownerDocument
          const focused = document.activeElement
          if (focused === document.body || dialog.contains(focused)) opener.focus()
        })
        continue
      }
      const toast = recipe.querySelector('.ds-toast')
      const message = recipe.querySelector('[data-vm-message]')
      const holds = new Set()
      let remaining = 6000
      let started
      let timer
      function dismiss() {
        clearTimeout(timer)
        const restore = toast.contains(recipe.ownerDocument.activeElement)
        toast.hidden = true
        holds.clear()
        if (restore) opener.focus()
      }
      function arm() {
        clearTimeout(timer)
        started = Date.now()
        timer = setTimeout(dismiss, remaining)
      }
      function hold(reason) {
        if (!holds.size) {
          remaining = Math.max(0, remaining - (Date.now() - started))
          clearTimeout(timer)
        }
        holds.add(reason)
      }
      function release(reason) {
        if (holds.delete(reason) && !holds.size) arm()
      }
      opener.addEventListener('click', () => {
        toast.hidden = false
        message.textContent = ''
        requestAnimationFrame(() => {
          if (!toast.hidden) message.textContent = toast.querySelector('span').textContent
        })
        holds.clear()
        remaining = 6000
        arm()
      })
      toast.querySelector('[data-vm-close]').addEventListener('click', dismiss)
      toast.addEventListener('mouseenter', () => hold('pointer'))
      toast.addEventListener('mouseleave', () => release('pointer'))
      toast.addEventListener('focusin', () => hold('focus'))
      toast.addEventListener('focusout', event => {
        if (!toast.contains(event.relatedTarget)) release('focus')
      })
    }
  }

  function recipeSource(markup) {
    const html = formatPieceHtml(markup)
    if (!/data-vm-recipe=|data-focus-inset/.test(markup)) return html
    return html + '\n<script>\n(' + setupRecipes.toString() + ')(document)\n</script>'
  }

  const pieceMarkup = {
    boton(variant, size, state, options) {
      const { focus, availability } = interaction(state, options)
      const busy = availability === 'busy'
      const icon = variant === 'icon'
      const classes = classList(
        'ds-button',
        variant && variant !== 'primary' && 'ds-button--' + variant,
        size && 'ds-button--' + size,
        state === 'hover' && 'is-hover',
        focus !== 'none' && 'is-focus'
      )
      const label = busy ? 'Guardando…' : buttonLabels[variant] || 'Guardar'
      const spinner = busy
        ? '<svg class="ds-spinner" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="30 20"></circle></svg> '
        : ''
      const content = icon ? (busy ? spinner : closeIcon) : spinner + label
      const name = icon ? ' aria-label="Cerrar"' : ''
      return `<button type="button" class="${classes}"${name}${focusInset(focus)}${attr('disabled', availability !== 'enabled')}${busy ? ' aria-busy="true"' : ''}>${content}</button>`
    },
    campo(variant, size, state, options) {
      const { focus, availability } = interaction(state, options)
      const style = focusClass(focus)
      const inset = focusInset(focus)
      const sized = kind => (size ? ' ds-' + kind + '--' + size : '')
      if (variant === 'textarea') {
        return `<label class="ds-field"><span>Nota</span><textarea class="ds-textarea${sized('textarea')}${style}"${inset}${attr('disabled', availability === 'disabled')}${state === 'error' ? ' aria-invalid="true"' : ''}>Una línea de contexto.</textarea></label>`
      }
      if (variant === 'select') {
        return `<label class="ds-field"><span>Origen</span><select class="ds-select${sized('select')}${style}"${inset}${attr('disabled', availability === 'disabled')}${state === 'error' ? ' aria-invalid="true"' : ''}><option>Archivo local</option></select></label>`
      }
      return `<label class="ds-field"><span>Origen</span><input class="ds-input${sized('input')}${style}"${inset} type="text"${attr('disabled', availability === 'disabled')}${state === 'error' ? ' aria-invalid="true"' : ''}></label>`
    },
    eleccion(variant, _size, state, options) {
      const { focus: focusMode, availability } = interaction(state, options)
      const disabled = attr('disabled', availability === 'disabled')
      const focus = focusClass(focusMode)
      const inset = focusInset(focusMode)
      if (variant === 'radio')
        return `<label class="ds-radio"><input class="${focus.trim()}"${inset} type="radio" name="pieza-radio" checked${disabled}> Lista</label>`
      if (variant === 'switch')
        return `<label class="ds-switch"><input class="${focus.trim()}"${inset} type="checkbox" role="switch"${disabled}> Seguir al sistema</label>`
      if (variant === 'slider')
        return `<div class="ds-slider"><label for="brillo-vivo">Brillo</label><input id="brillo-vivo" type="range"${focus ? ' class="is-focus"' : ''}${inset} min="0" max="100" value="60"${disabled}><output for="brillo-vivo" aria-hidden="true">60%</output></div>`
      if (state === 'partial')
        return `<label class="ds-checkbox"><input class="${focus.trim()}"${inset} type="checkbox" data-indeterminate${disabled}> Parcial</label>`
      return `<label class="ds-checkbox"><input class="${focus.trim()}"${inset} type="checkbox" checked${disabled}> Conservar el original</label>`
    },
    insignia(variant, _size, state, options) {
      const { tone, announcement } = interaction(state, options)
      const modifier = tone === 'neutral' ? '' : '--' + tone
      if (variant === 'alert') {
        return `<div class="ds-alert${modifier ? ' ds-alert' + modifier : ''}"${liveRole(announcement)}><strong>${toneLabels[tone]}.</strong><p>Ejemplo de aviso.</p></div>`
      }
      return `<span class="ds-badge${modifier ? ' ds-badge' + modifier : ''}">${toneLabels[tone]}</span>`
    },
    'aviso-corto'(_variant, _size, state, options) {
      return recipeToast(interaction(state, options).announcement)
    },
    ficha(variant) {
      if (variant === 'table')
        return `<table class="ds-table"><caption>Ejemplo</caption><thead><tr><th scope="col">Hora</th><th scope="col">Origen</th></tr></thead><tbody><tr><td class="ds-table__time">09:14:02</td><td>teclado</td></tr></tbody></table>`
      if (variant === 'tabs') return recipeTabs()
      return `<div class="ds-card"><h3>ingesta-2026-11-26</h3><p>Ejemplo de ficha.</p></div>`
    },
    confirmar(variant) {
      return recipeDialog(variant === 'sheet')
    },
    vacio(variant) {
      if (variant === 'skeleton') return `<span class="ds-skeleton" aria-hidden="true"></span>`
      return `<div class="ds-empty"><h3>No hay registros en este origen</h3><p>Cuando llegue el primero, aparecerá en la lista.</p></div>`
    },
    migas(_variant, _size, state) {
      if (state === 'short')
        return `<nav class="ds-breadcrumbs" aria-label="Migas"><a href="index.html">Empieza</a><span aria-hidden="true">/</span><span aria-current="page">Migas</span></nav>`
      return `<nav class="ds-breadcrumbs" aria-label="Migas"><a href="index.html">Empieza</a><span aria-hidden="true">/</span><a href="componentes.html">Componentes</a><span aria-hidden="true">/</span><span aria-current="page">Migas</span></nav>`
    },
    paginacion(_variant, _size, state) {
      if (state === 'current')
        return `<nav class="ds-pagination" aria-label="Páginas"><span aria-current="page">1</span></nav>`
      return `<nav class="ds-pagination" aria-label="Páginas"><a href="#paginacion">Anterior</a><span aria-current="page">1</span><a href="#paginacion">2</a><a href="#paginacion">Siguiente</a></nav>`
    },
    'glosario-pieza'() {
      return `<button type="button" class="ds-button ds-button--link" popovertarget="pop-live">Croma</button>`
    },
    menu() {
      return `<label class="ds-field"><span>Origen</span><select class="ds-select"><option>Archivo local</option></select></label>`
    },
    progreso() {
      return `<progress class="ds-progress" max="100" value="40">40%</progress>`
    },
    revelar() {
      return `<details class="ds-details"><summary>Detalle del origen</summary><p>Tres líneas.</p></details>`
    }
  }

  function pieceHtml(id, variant, size, state, options) {
    if (!Object.hasOwn(pieceMarkup, id)) return ''
    const factory = pieceMarkup[id]
    return factory(variant, size, state, options)
  }

  function sliderState(unit, raw, rootSize) {
    const value = Number(raw)
    if (unit === 'ch') return { output: value + ' caracteres', width: value + 'ch' }
    if (unit === 'scale') {
      const px = Math.round((rootSize || 16) * (value / 100))
      return { output: value + '% · ' + px + ' px', scale: value / 100 }
    }
    if (unit === 'grid') {
      const snaps = [360, 800, 960, 1100]
      const nearest = snaps.reduce(
        (best, snap) => (Math.abs(snap - value) < Math.abs(best - value) ? snap : best),
        snaps[0]
      )
      const use = Math.abs(nearest - value) <= 20 ? nearest : value
      return { output: use + ' px', width: use + 'px', value: use }
    }
    return { output: value + '%' }
  }

  function tokenCopyText(format, token) {
    const { name, type, value, hex, tailwind, rootSize } = token
    if (format === 'css') return name
    if (format === 'reference') return `var(${name})`
    if (/^var\(/.test(value)) return null
    if (format === 'tailwind') return tailwind || null
    if (format === 'literal') return value || null
    if (type === 'color') {
      if (format === 'oklch') return value.startsWith('oklch(') ? value : null
      if (format === 'hex') return hex || null
      if (format === 'rgb' && /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(hex)) {
        const channels = hex
          .slice(1, 7)
          .match(/../g)
          .map(channel => parseInt(channel, 16))
        const alpha = value.match(/\/\s*([\d.]+%?)\s*\)/)?.[1]
        return `rgb(${channels.join(' ')}${alpha ? ' / ' + alpha : ''})`
      }
    }
    if (type === 'dimension' && (format === 'px' || format === 'rem')) {
      const match = value.match(/^(-?[\d.]+)(px|rem)$/)
      if (!match || !rootSize) return null
      const [, raw, unit] = match
      if (format === unit) return value
      const converted = unit === 'rem' ? Number(raw) * rootSize : Number(raw) / rootSize
      return Number(converted.toFixed(7)) + format
    }
    if (format === 'number' && ['number', 'fontWeight'].includes(type)) return value
    return null
  }

  function normalizeSearch(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
  }

  function rowMatches({ hay, rowGroup, query, group, contrast, mark }) {
    const needle = normalizeSearch(query).trim()
    const groupOk = !group || rowGroup === group
    const queryOk = !needle || normalizeSearch(hay).includes(needle)
    const contrastOk = !contrast || mark === contrast
    return groupOk && queryOk && contrastOk
  }

  function searchResults(items, query, limit = 8) {
    const needle = normalizeSearch(query).trim()
    const found = items.filter(
      item =>
        !needle ||
        normalizeSearch(
          [item.title, item.kind, item.group, ...(item.terms || [])].join(' ')
        ).includes(needle)
    )
    const blocks = []
    const seen = new Set()
    const groups =
      needle && !needle.startsWith('--')
        ? ['Piezas', 'Patrones', 'Tokens', 'Secciones']
        : ['Tokens', 'Piezas', 'Patrones', 'Secciones']
    for (const group of groups) {
      const chunk = []
      for (const item of found.filter(entry => entry.group === group)) {
        const key = item.key || item.href
        if (seen.has(key)) continue
        seen.add(key)
        chunk.push(item)
        if (chunk.length >= limit) break
      }
      if (!chunk.length) continue
      blocks.push({ type: 'group', title: group })
      for (const item of chunk)
        blocks.push({
          type: 'item',
          title: item.title,
          href: item.href,
          group,
          kind: item.kind || ''
        })
    }
    return blocks
  }

  function highlight(text, query) {
    const source = String(text || '').normalize('NFC')
    const needle = normalizeSearch(query).trim()
    if (!needle) return [{ text: source, match: false }]
    const lower = normalizeSearch(source)
    const q = needle
    const parts = []
    let index = 0
    while (index < source.length) {
      const at = lower.indexOf(q, index)
      if (at < 0) {
        parts.push({ text: source.slice(index), match: false })
        break
      }
      if (at > index) parts.push({ text: source.slice(index, at), match: false })
      parts.push({ text: source.slice(at, at + needle.length), match: true })
      index = at + needle.length
    }
    return parts
  }

  function nextIndex(current, length, key) {
    if (!length) return -1
    if (key === 'Home') return 0
    if (key === 'End') return length - 1
    if (key === 'ArrowDown') return current < 0 ? 0 : (current + 1) % length
    if (key === 'ArrowUp') return current <= 0 ? length - 1 : current - 1
    return current
  }

  function activeSectionId(ids, tops, line) {
    const edge = Number(line)
    if (!Number.isFinite(edge)) return ''
    const names = Array.isArray(ids) ? ids : []
    const offsets = Array.isArray(tops) ? tops : []
    let current = ''
    for (let i = 0; i < names.length; i++) {
      const top = Number(offsets[i])
      if (Number.isFinite(top) && top <= edge) current = String(names[i])
    }
    return current
  }

  function pageName(pathname) {
    const file = String(pathname || '')
      .split('/')
      .filter(Boolean)
      .pop()
    if (!file || !file.endsWith('.html')) return 'index.html'
    return file
  }

  function linkTargets(href, pathname, id) {
    if (!id) return false
    const value = String(href || '').trim()
    if (value === '#' + id) return true
    return value === pageName(pathname) + '#' + id
  }

  function samePageId(href, pathname) {
    const value = String(href || '').trim()
    if (!value || value.includes('://')) return ''
    const hashAt = value.indexOf('#')
    if (hashAt < 0) return ''
    const id = value.slice(hashAt + 1)
    if (!id) return ''
    const path = value.slice(0, hashAt)
    if (path && pageName(path) !== pageName(pathname)) return ''
    return id
  }

  function copyFace(copied) {
    return copied ? 'Copiado' : 'Copiar'
  }

  function copyName(copied) {
    return copied ? 'Código copiado' : 'Copiar código'
  }

  function collapseRail(wide) {
    return wide !== true
  }

  function pieceSearch(state, defaults) {
    const id = String(state?.id || '').trim()
    if (!id) return ''
    const base = defaults || {}
    const pairs = []
    const add = (name, key) => {
      const value = String(state?.[key] ?? '')
      const fallback = String(base[key] ?? '')
      if (!value || value === fallback) return
      pairs.push(name + '=' + encodeURIComponent(value))
    }
    add('variante', 'variant')
    add('tamano', 'size')
    add('estado', 'state')
    if (!pairs.length) return ''
    return 'pieza=' + encodeURIComponent(id) + '&' + pairs.join('&')
  }

  function pieceFromSearch(search, catalog) {
    const raw = String(search || '')
      .trim()
      .replace(/^\?/, '')
    if (!raw) return null
    const params = new URLSearchParams(raw)
    const id = (params.get('pieza') || '').trim()
    const piece = catalog && catalog[id]
    if (!id || !piece) return null
    const pick = (name, key) => {
      if (!params.has(name)) return ''
      const value = params.get(name) || ''
      const options = Array.isArray(piece[key]) ? piece[key] : []
      return options.includes(value) ? value : ''
    }
    return {
      id,
      variant: pick('variante', 'variant'),
      size: pick('tamano', 'size'),
      state: pick('estado', 'state')
    }
  }

  function pieceSummary(labels, custom) {
    if (!custom) return ''
    const parts = (Array.isArray(labels) ? labels : [])
      .map(part => String(part || '').trim())
      .filter(Boolean)
    if (!parts.length) return ''
    return 'Muestra: ' + parts.join(', ') + '.'
  }

  function pieceIsCustom(values, defaults) {
    const current = values || {}
    const base = defaults || {}
    return ['variant', 'size', 'state'].some(
      key => String(current[key] ?? '') !== String(base[key] ?? '')
    )
  }

  function formatPieceHtml(html) {
    const source = String(html || '').trim()
    if (!source) return ''
    const tokens = source.split(/(?<=>)(?=<)/)
    if (tokens.length < 2) return source
    const voids = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i
    let depth = 0
    const lines = []
    for (const token of tokens) {
      if (/^<\//.test(token)) depth = Math.max(0, depth - 1)
      lines.push('  '.repeat(depth) + token)
      const open = token.match(/^<([A-Za-z][\w-]*)\b([^>]*)>/)
      if (!open || voids.test(open[1]) || /\/\s*$/.test(open[2])) continue
      const name = open[1]
      const opens = token.match(new RegExp('<' + name + '\\b', 'gi')) || []
      const closes = token.match(new RegExp('</' + name + '>', 'gi')) || []
      depth += Math.max(0, opens.length - closes.length)
    }
    return lines.join('\n')
  }

  // Cota del banco de pruebas: convierte una medida calculada en su rótulo.
  // Una medida que no se puede leer no inventa cifra: devuelve ''.
  function cotaLabel(kind, m) {
    const px = value => (Number.isFinite(value) ? Math.round(value) + ' px' : '')
    if (kind === 'alto') return px(m.height)
    if (kind === 'anillo') return px(m.outlineWidth)
    if (kind === 'desfase') return px(m.outlineOffset)
    if (kind === 'radio') {
      if (!Number.isFinite(m.radius)) return ''
      return m.radius >= m.height / 2 - 0.5 ? 'píldora' : 'r ' + Math.round(m.radius)
    }
    return ''
  }

  return {
    resolvedTheme,
    passLabel,
    cotaLabel,
    classList,
    attr,
    pieceHtml,
    recipeSource,
    setupRecipes,
    sliderState,
    tokenCopyText,
    rowMatches,
    searchResults,
    highlight,
    nextIndex,
    activeSectionId,
    pageName,
    linkTargets,
    samePageId,
    copyFace,
    copyName,
    collapseRail,
    pieceSearch,
    pieceFromSearch,
    pieceSummary,
    pieceIsCustom,
    formatPieceHtml
  }
})()

if (typeof window !== 'undefined') window.VisualManualCatalog = VisualManualCatalog
if (typeof module !== 'undefined') module.exports = VisualManualCatalog
