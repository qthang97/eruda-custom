import each from 'licia/each'
import sortKeys from 'licia/sortKeys'

export function formatStyle(style, computed = false) {
  const ret = {}
  if (computed) {
    each(style, name => {
      const value = style.getPropertyValue(name)
      if (value !== 'initial') ret[name] = value
    })
    return sortStyleKeys(ret)
  }

  // CSSOM indexes expand shorthands, sometimes into empty values for var().
  // Take the serialized property names but let CSSOM read values and priorities.
  const properties = /(?:^|;)\s*([-\w]+)\s*:/g
  const text = style.cssText
  let match
  while ((match = properties.exec(text))) {
    const name = match[1]
    if (name.startsWith('--')) continue
    const value = style.getPropertyValue(name)
    if (value) ret[name] = value + (style.getPropertyPriority(name) ? ' !important' : '')
  }
  // Custom property names can contain escaped and non-ASCII characters.
  each(style, name => {
    if (name.startsWith('--')) {
      ret[name] = style.getPropertyValue(name) + (style.getPropertyPriority(name) ? ' !important' : '')
    }
  })
  return ret
}

// A cross-origin <link> loaded without crossorigin can be opaque even when
// the CDN permits CORS. Only parse an anonymous, CORS-readable CSS response.
// Never attach the copy to the inspected page or change its original link.
const copies = new WeakMap()

function publicCopy(sheet) {
  if (copies.has(sheet)) return copies.get(sheet)
  const entry = {}
  copies.set(sheet, entry)
  if (!/^https:\/\//i.test(sheet.href) || !window.fetch ||
      !window.CSSStyleSheet || !CSSStyleSheet.prototype.replace) return entry

  entry.pending = Promise.resolve().then(() => fetch(sheet.href, {
    mode: 'cors',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'force-cache',
    redirect: 'error',
    integrity: (sheet.ownerNode && sheet.ownerNode.integrity) || '',
  })).then(response => {
    if (!response.ok || !/^text\/css(?:;|$)/i.test(response.headers.get('content-type'))) return
    return response.text().then(text => new CSSStyleSheet().replace(text))
  }).then(copy => {
    entry.copy = copy
    entry.pending = null
  }, () => {
    entry.pending = null
  })
  return entry
}

function mediaApplies(media, win) {
  return !media || !media.mediaText || win.matchMedia(media.mediaText).matches
}

export default class CssStore {
  constructor(el) {
    this._el = el
    this._win = el.ownerDocument.defaultView || window
    this.computed = this._win.getComputedStyle(el)
  }
  getComputedStyle() {
    return formatStyle(this.computed, true)
  }
  getMatchedCSSRules() {
    const rules = []
    const pending = []
    let restricted = false
    const el = this._el
    const win = this._win
    const root = el.getRootNode ? el.getRootNode() : el.ownerDocument
    const visited = new Set()

    const readSheet = sheet => {
      if (!sheet || visited.has(sheet) || sheet.disabled || !mediaApplies(sheet.media, win)) return
      visited.add(sheet)
      let list
      try {
        list = sheet.cssRules
      } catch {
        const entry = publicCopy(sheet)
        if (entry.pending) pending.push(entry.pending)
        else if (!entry.copy) restricted = true
        if (!entry.copy) return
        list = entry.copy.cssRules
      }
      visit(list)
    }

    const visit = (list, parent = '') => {
      each(list, rule => {
        if (!mediaApplies(rule.media, win)) return
        if (rule.type === CSSRule.IMPORT_RULE) {
          if (!rule.supportsText || win.CSS.supports(rule.supportsText)) readSheet(rule.styleSheet)
          return
        }
        if (rule.type === CSSRule.SUPPORTS_RULE && !win.CSS.supports(rule.conditionText)) return
        if (rule.type === CSSRule.STYLE_RULE) {
          let selector = rule.selectorText
          if (parent) {
            const scope = ':is(' + parent + ')'
            selector = selector.includes('&') ? selector.replace(/&/g, () => scope) : scope + ' ' + selector
          }
          try {
            const matches = el.matches || el.webkitMatchesSelector
            if (rule.style.length && matches.call(el, selector)) {
              rules.push({selectorText: selector, style: formatStyle(rule.style)})
            }
          } catch {
            // A selector unsupported by matches() should not hide later rules.
          }
          if (rule.cssRules) visit(rule.cssRules, selector)
        } else if (rule.type === CSSRule.MEDIA_RULE || rule.type === CSSRule.SUPPORTS_RULE ||
                   (win.CSSLayerBlockRule && rule instanceof win.CSSLayerBlockRule)) {
          visit(rule.cssRules, parent)
        }
      })
    }

    each(root.styleSheets || [], readSheet)
    each(root.adoptedStyleSheets || [], readSheet)
    // Present later declarations first. Computed values remain authoritative.
    return {rules: rules.reverse(), pending, restricted}
  }
}

function sortStyleKeys(style) {
  return sortKeys(style, {
    comparator: (a, b) => {
      const lenA = a.length
      const lenB = b.length
      const len = lenA > lenB ? lenB : lenA

      for (let i = 0; i < len; i++) {
        const codeA = a.charCodeAt(i)
        const codeB = b.charCodeAt(i)
        const cmpResult = cmpCode(codeA, codeB)

        if (cmpResult !== 0) return cmpResult
      }

      if (lenA > lenB) return 1
      if (lenA < lenB) return -1

      return 0
    },
  })
}

function cmpCode(a, b) {
  a = transCode(a)
  b = transCode(b)

  if (a > b) return 1
  if (a < b) return -1
  return 0
}

function transCode(code) {
  // - should be placed after lowercase chars.
  if (code === 45) return 123
  return code
}
