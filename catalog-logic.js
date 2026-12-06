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
    destructive: 'Eliminar'
  }

  const pieceMarkup = {
    boton(variant, size, state) {
      const classes = classList(
        'ds-button',
        variant && variant !== 'primary' && 'ds-button--' + variant,
        size && 'ds-button--' + size,
        state === 'hover' && 'is-hover',
        state === 'focus' && 'is-focus'
      )
      const label = state === 'busy' ? 'Guardando…' : buttonLabels[variant] || 'Guardar'
      return `<button type="button" class="${classes}"${attr('disabled', state === 'disabled')}${state === 'busy' ? ' aria-disabled="true" aria-busy="true"' : ''}>${label}</button>`
    },
    campo(variant, _size, state) {
      if (variant === 'textarea') {
        return `<label class="ds-field"><span>Nota</span><textarea class="ds-textarea${state === 'focus' ? ' is-focus' : ''}"${attr('disabled', state === 'disabled')}${state === 'error' ? ' aria-invalid="true"' : ''}>Una línea de contexto.</textarea></label>`
      }
      if (variant === 'select') {
        return `<label class="ds-field"><span>Origen</span><select class="ds-select"${attr('disabled', state === 'disabled')}${state === 'error' ? ' aria-invalid="true"' : ''}><option>Archivo local</option></select></label>`
      }
      return `<label class="ds-field"><span>Origen</span><input class="ds-input${state === 'focus' ? ' is-focus' : ''}" type="text"${attr('disabled', state === 'disabled')}${state === 'error' ? ' aria-invalid="true"' : ''}></label>`
    },
    eleccion(variant, _size, state) {
      const disabled = attr('disabled', state === 'disabled')
      const focus = state === 'focus' ? ' is-focus' : ''
      if (variant === 'radio')
        return `<label class="ds-radio"><input class="${focus.trim()}" type="radio" name="pieza-radio" checked${disabled}> Lista</label>`
      if (variant === 'switch')
        return `<label class="ds-switch"><input type="checkbox" role="switch"${disabled}> Seguir al sistema</label>`
      if (variant === 'slider')
        return `<div class="ds-slider"><label for="brillo-vivo">Brillo</label><input id="brillo-vivo" type="range"${focus ? ' class="is-focus"' : ''} min="0" max="100" value="60"${disabled}><output for="brillo-vivo" aria-hidden="true">60%</output></div>`
      return `<label class="ds-checkbox"><input class="${focus.trim()}" type="checkbox" checked${disabled}> Conservar el original</label>`
    },
    insignia(variant, _size, state) {
      const tone = state || 'neutral'
      if (variant === 'alert') {
        const role =
          tone === 'danger' ? ' role="alert"' : tone === 'success' ? ' role="status"' : ''
        return `<div class="ds-alert ds-alert--${tone === 'neutral' ? 'info' : tone}"${role}><strong>${tone}.</strong><p>Ejemplo de aviso.</p></div>`
      }
      const klass = tone === 'neutral' ? 'ds-badge' : `ds-badge ds-badge--${tone}`
      return `<span class="${klass}">${tone === 'neutral' ? 'neutro' : tone}</span>`
    },
    ficha(variant) {
      if (variant === 'table')
        return `<table class="ds-table"><caption>Ejemplo</caption><thead><tr><th scope="col">Origen</th></tr></thead><tbody><tr><td>teclado</td></tr></tbody></table>`
      if (variant === 'tabs')
        return `<div class="ds-tabs"><div role="tablist" aria-label="Vista"><button type="button" role="tab" aria-selected="true">Lista</button></div></div>`
      return `<div class="ds-card"><h3>ingesta-2026-11-26</h3><p>Ejemplo de ficha.</p></div>`
    },
    confirmar(variant) {
      if (variant === 'sheet')
        return `<button type="button" class="ds-button ds-button--outline" data-open-dialog="cajon">Abrir cajón</button>`
      return `<button type="button" class="ds-button ds-button--outline" data-open-dialog="dialogo">Abrir diálogo</button>`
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

  function pieceHtml(id, variant, size, state) {
    if (!Object.hasOwn(pieceMarkup, id)) return ''
    const factory = pieceMarkup[id]
    return factory(variant, size, state)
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

  function tokenCopyText(format, name, value, hex) {
    const short = name.slice(5)
    const text = {
      css: name,
      oklch: value,
      hex: hex || name,
      tailwind: short,
      json: JSON.stringify({ [short]: value }, null, 2)
    }[format]
    return text || name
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
        ? ['Piezas', 'Tokens', 'Secciones']
        : ['Tokens', 'Piezas', 'Secciones']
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

  return {
    resolvedTheme,
    passLabel,
    classList,
    attr,
    pieceHtml,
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
