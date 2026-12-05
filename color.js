const VisualManualColor = (() => {
  function parseOklch(value) {
    const match = value.match(
      /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/
    )
    if (!match) return null
    let alpha = 1
    if (match[4]) {
      alpha = match[4].endsWith('%') ? parseFloat(match[4]) / 100 : parseFloat(match[4])
    }
    return {
      l: parseFloat(match[1]),
      c: parseFloat(match[2]),
      h: parseFloat(match[3]),
      a: alpha
    }
  }

  function linearize(channel) {
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }

  function gammaEncode(channel) {
    const clipped = Math.min(1, Math.max(0, channel))
    return clipped <= 0.0031308 ? 12.92 * clipped : 1.055 * clipped ** (1 / 2.4) - 0.055
  }

  function oklchToSrgb(color) {
    const a = color.c * Math.cos((color.h * Math.PI) / 180)
    const b = color.c * Math.sin((color.h * Math.PI) / 180)
    const l_ = color.l + 0.3963377774 * a + 0.2158037573 * b
    const m_ = color.l - 0.1055613458 * a - 0.0638541728 * b
    const s_ = color.l - 0.0894841775 * a - 1.291485548 * b
    const l = l_ ** 3
    const m = m_ ** 3
    const s = s_ ** 3
    const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
    return { r: gammaEncode(r), g: gammaEncode(g), bl: gammaEncode(bl), a: color.a }
  }

  function composite(fg, bg) {
    const a = fg.a
    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      bl: fg.bl * a + bg.bl * (1 - a),
      a: 1
    }
  }

  function luminance(rgb) {
    const r = linearize(rgb.r)
    const g = linearize(rgb.g)
    const b = linearize(rgb.bl)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  function contrast(fgValue, bgValue) {
    const fg = parse(fgValue)
    const bg = parse(bgValue)
    const bgRgb = composite(bg, { r: 1, g: 1, bl: 1, a: 1 })
    const fgRgb = composite(fg, bgRgb)
    const l1 = luminance(fgRgb)
    const l2 = luminance(bgRgb)
    const hi = Math.max(l1, l2)
    const lo = Math.min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)
  }

  function hex(value) {
    const rgb = parse(value)
    const byte = channel => Math.round(Math.min(1, Math.max(0, channel)) * 255)
    return `#${[rgb.r, rgb.g, rgb.bl, ...(rgb.a < 1 ? [rgb.a] : [])]
      .map(byte)
      .map(n => n.toString(16).padStart(2, '0'))
      .join('')}`
  }

  function parse(value) {
    const lch = parseOklch(value)
    if (lch) return oklchToSrgb(lch)
    const match = value.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i)
    if (match) {
      const [r, g, bl, a] = (match[1] + (match[2] || 'ff'))
        .match(/../g)
        .map(byte => parseInt(byte, 16) / 255)
      return { r, g, bl, a }
    }
    throw new Error('Color sin reconocer: ' + value)
  }
  function passes(ratio, minimum) {
    return ratio + 1e-6 >= minimum
  }
  return { contrast, hex, passes }
})()

if (typeof window !== 'undefined') window.VisualManualColor = VisualManualColor
if (typeof module !== 'undefined') module.exports = VisualManualColor
