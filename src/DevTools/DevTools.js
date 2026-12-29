import logger from '../lib/logger'
import Tool from './Tool'
import Settings from '../Settings/Settings'
import Emitter from 'licia/Emitter'
import defaults from 'licia/defaults'
import keys from 'licia/keys'
import last from 'licia/last'
import each from 'licia/each'
import isNum from 'licia/isNum'
import nextTick from 'licia/nextTick'
import extend from 'licia/extend'
import isStr from 'licia/isStr'
import theme from 'licia/theme'
import upperFirst from 'licia/upperFirst'
import startWith from 'licia/startWith'
import ready from 'licia/ready'
import evalCss from '../lib/evalCss'
import emitter from '../lib/emitter'
import { isDarkTheme } from '../lib/themes'
import LunaNotification from 'luna-notification'
import LunaModal from 'luna-modal'
import LunaTab from 'luna-tab'
import {
  classPrefix as c,
  hasSafeArea,
  safeStorage,
} from '../lib/util'

export default class DevTools extends Emitter {
  constructor($container, { defaults = {}, inline = false, fontStyle } = {}) {
    super()

    this._defCfg = extend(
      {
        transparency: 1,
        displaySize: 80,
        theme: 'System preference',
      },
      defaults
    )

    this._style = evalCss(require('./DevTools.scss'))

    this.$container = $container
    this._isShow = false
    this._opacity = 1
    this._tools = {}
    this._inline = inline
    this._fontStyle = fontStyle

    this._initTpl()
    this._initTab()
    this._initNotification()
    this._initModal()

    ready(() => this._checkSafeArea())
    this._bindEvent()
  }
  // Android supplies a second WebView for this same-origin blank window.
  // Move only the shadow host. Tool code keeps inspecting the original document.
  enableDock() {
    this._dockEnabled = true
  }
  isDocked() {
    if (!this._dock || this._dock.closed) return false
    try {
      return this._host.isConnected && this._host.ownerDocument === this._dock.document
    } catch {
      return false
    }
  }
  _attachDock() {
    if (!this._dockEnabled || this._inline || this.isDocked()) return
    if (this._dock) this.detachDock()
    const host = this.$container.get(0).getRootNode().host
    if (!host) return
    try {
      const dock = window.open('', '_blank')
      if (!dock || dock === window) return
      this._dock = dock
      this._host = host
      this._parent = host.parentNode
      const doc = dock.document
      const meta = doc.createElement('meta')
      meta.name = 'viewport'
      meta.content = 'width=device-width, initial-scale=1, user-scalable=no'
      doc.head.appendChild(meta)
      if (this._fontStyle) doc.head.appendChild(this._fontStyle.cloneNode(true))
      doc.body.style.margin = '0'
      doc.body.appendChild(host)
      this.$container.addClass(c('docked'))
      dock.addEventListener('resize', () => this._tab.updateSlider())
    } catch {
      // The embedder can deny the window or isolate it from the opener.
      this.detachDock()
    }
  }
  detachDock() {
    if (!this._dock) return
    const dock = this._dock
    this._dock = null
    this.$container.rmClass(c('docked'))
    const parent = this._parent.isConnected ? this._parent : document.documentElement
    parent.appendChild(this._host)
    this._parent = this._host = null
    if (!dock.closed) dock.close()
    this._syncViewport()
  }
  show() {
    this._isShow = true
    this._attachDock()

    this._syncViewport()
    this._$el.show()
    this._tab.updateSlider()

    // Need a delay after show to enable transition effect.
    setTimeout(() => {
      this._$el.css('opacity', this._opacity)
    }, 50)

    this.emit('show')

    return this
  }
  hide() {
    if (this._inline) {
      return
    }

    this._isShow = false
    this.emit('hide')

    this._$el.css({ opacity: 0 })
    if (this._dock) {
      this._$el.hide()
      this.detachDock()
    } else {
      setTimeout(() => {
        if (!this._isShow) this._$el.hide()
      }, 300)
    }

    return this
  }
  toggle() {
    return this._isShow ? this.hide() : this.show()
  }
  add(tool) {
    const tab = this._tab

    if (!(tool instanceof Tool)) {
      const { init, show, hide, destroy } = new Tool()
      defaults(tool, { init, show, hide, destroy })
    }

    const name = tool.name
    if (!name) {
      return logger.error('You must specify a name for a tool')
    }

    if (this._tools[name]) {
      return logger.warn(`Tool ${name} already exists`)
    }

    const id = name.replace(/\s+/g, '-')
    this._$tools.prepend(`<div id="${c(id)}" class="${c(id + ' tool')}"></div>`)
    tool.init(this._$tools.find(`.${c(id)}.${c('tool')}`), this)
    tool.active = false
    this._tools[name] = tool

    if (name === 'settings') {
      tab.append({
        id: name,
        title: name,
      })
    } else {
      tab.insert(tab.length - 1, {
        id: name,
        title: name,
      })
    }

    return this
  }
  remove(name) {
    const tools = this._tools

    if (!tools[name]) return logger.warn(`Tool ${name} doesn't exist`)

    this._tab.remove(name)

    const tool = tools[name]
    delete tools[name]
    if (tool.active) {
      const toolKeys = keys(tools)
      if (toolKeys.length > 0) this.showTool(tools[last(toolKeys)].name)
    }
    tool.destroy()

    return this
  }
  removeAll() {
    each(this._tools, (tool) => this.remove(tool.name))

    return this
  }
  get(name) {
    const tool = this._tools[name]

    if (tool) return tool
  }
  showTool(name) {
    if (this._curTool === name) {
      return this
    }
    this._curTool = name

    const tools = this._tools

    const tool = tools[name]
    if (!tool) return

    let lastTool = {}

    each(tools, (tool) => {
      if (tool.active) {
        lastTool = tool
        tool.active = false
        tool.hide()
      }
    })

    tool.active = true
    tool.show()

    this._tab.select(name)

    this.emit('showTool', name, lastTool)

    return this
  }
  initCfg(settings) {
    const cfg = (this.config = Settings.createCfg('dev-tools', this._defCfg))

    this._setTransparency(cfg.get('transparency'))
    this._setDisplaySize(cfg.get('displaySize'))
    this._setTheme(cfg.get('theme'))

    cfg.on('change', (key, val) => {
      switch (key) {
        case 'transparency':
          return this._setTransparency(val)
        case 'displaySize':
          return this._setDisplaySize(val)
        case 'theme':
          return this._setTheme(val)
      }
    })

    settings
      .separator()
      .select(cfg, 'theme', 'Theme', [
        'System preference',
        ...keys(evalCss.getThemes()),
      ])

    if (!this._inline) {
      settings
        .range(cfg, 'transparency', 'Transparency', {
          min: 0.2,
          max: 1,
          step: 0.01,
        })
        .range(cfg, 'displaySize', 'Display Size', {
          min: 25,
          max: 100,
          step: 1,
        })
    }

    settings
      .button('Restore defaults and reload', function () {
        const store = safeStorage('local')

        const data = JSON.parse(JSON.stringify(store))
        each(data, (val, key) => {
          if (!isStr(val)) {
            return
          }

          if (startWith(key, 'eruda')) {
            store.removeItem(key)
          }
        })

        window.location.reload()
      })
      .separator()
  }
  notify(content, options) {
    this._notification.notify(content, options)
  }
  destroy() {
    this.detachDock()
    evalCss.remove(this._style)
    this.removeAll()
    this._tab.destroy()
    this._$el.remove()
    window.removeEventListener('resize', this._checkSafeArea)
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', this._syncViewport)
      window.visualViewport.removeEventListener('scroll', this._syncViewport)
    }
    emitter.off(emitter.SCALE, this._updateTabHeight)
  }
  _checkSafeArea = () => {
    const { $container } = this

    if (hasSafeArea()) {
      $container.addClass(c('safe-area'))
    } else {
      $container.rmClass(c('safe-area'))
    }
  }
  _setTheme(t) {
    const { $container } = this

    if (t === 'System preference') {
      t = upperFirst(theme.get())
    }

    if (isDarkTheme(t)) {
      $container.addClass(c('dark'))
    } else {
      $container.rmClass(c('dark'))
    }
    evalCss.setTheme(t)
  }
  _setTransparency(opacity) {
    if (!isNum(opacity)) return

    this._opacity = opacity
    if (this._isShow) this._$el.css({ opacity })
  }
  _setDisplaySize(height) {
    if (this._inline) {
      height = 100
    }

    if (!isNum(height)) return

    this._$el.css({ height: height + '%' })
    this._handle.setAttribute('aria-valuenow', Math.round(height))
  }
  _initTpl() {
    const $container = this.$container

    $container.append(
      c(`
      <div class="dev-tools">
        <div class="resizer" role="separator" tabindex="0" aria-orientation="horizontal"
          aria-label="Chiều cao bảng công cụ" aria-valuemin="25" aria-valuemax="100"></div>
        <div class="tab"></div>
        <div class="tools"></div>
        <div class="notification"></div>
        <div class="modal"></div>
      </div>
      `)
    )

    this._$el = $container.find(c('.dev-tools'))
    this._$tools = this._$el.find(c('.tools'))
  }
  _initTab() {
    this._tab = new LunaTab(this._$el.find(c('.tab')).get(0), {
      height: 40,
    })
    this._tab.on('select', (id) => this.showTool(id))
  }
  _updateTabHeight = (scale) => {
    this._tab.setOption('height', 40 * scale)
    nextTick(() => {
      this._tab.updateSlider()
    })
  }
  _initNotification() {
    this._notification = new LunaNotification(
      this._$el.find(c('.notification')).get(0),
      {
        position: {
          x: 'center',
          y: 'top',
        },
      }
    )
  }
  _initModal() {
    LunaModal.setContainer(this._$el.find(c('.modal')).get(0))
  }
  // The simulated document can be much larger than the visible WebView.
  // Keep the inspector anchored to the visible area as the page zooms or pans.
  _syncViewport = () => {
    const viewport = window.visualViewport
    if (this._inline || !viewport) return
    const el = this.$container.get(0)
    if (this.isDocked() || !document.querySelector('meta[data-eruda-viewport]')) {
      if (this._trackingViewport) {
        Object.assign(el.style, {
          left: '', top: '', width: '', height: '', transform: '', transformOrigin: '',
        })
        this._trackingViewport = false
      }
      return
    }
    if (!viewport.width || !viewport.height) return
    this._trackingViewport = true
    const width = Math.max(320, viewport.width * viewport.scale)
    const factor = viewport.width / width
    Object.assign(el.style, {
      left: viewport.offsetLeft + 'px',
      top: viewport.offsetTop + 'px',
      width: width + 'px',
      height: viewport.height / factor + 'px',
      transformOrigin: '0 0',
      transform: 'scale(' + factor + ')',
    })
  }
  _bindResize() {
    const bar = (this._handle = this._$el.find(c('.resizer')).get(0))
    if (this._inline) {
      bar.style.display = 'none'
      return
    }
    this._$el.addClass(c('resizable'))
    const clamp = size => Math.max(25, Math.min(100, Math.round(size)))
    const save = size => this.config.set('displaySize', clamp(size))
    let drag
    bar.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return
      e.preventDefault()
      const bounds = this.$container.get(0).getBoundingClientRect()
      if (!bounds.height) return
      const size = this.config.get('displaySize')
      drag = { id: e.pointerId, y: e.clientY, height: bounds.height, size, next: size }
      bar.setPointerCapture(e.pointerId)
    }
    bar.onpointermove = e => {
      if (!drag || e.pointerId !== drag.id) return
      drag.next = clamp(drag.size + (drag.y - e.clientY) * 100 / drag.height)
      this._setDisplaySize(drag.next)
      bar.setAttribute('data-size', drag.next + '%')
    }
    bar.onlostpointercapture = e => {
      if (!drag || e.pointerId !== drag.id) return
      bar.removeAttribute('data-size')
      save(drag.next)
      drag = null
    }
    bar.ondblclick = () => save(80)
    bar.onkeydown = e => {
      if (!['ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) return
      e.preventDefault()
      const size = this.config.get('displaySize')
      save(e.key === 'Enter' ? 80 : size + (e.key === 'ArrowUp' ? 5 : -5))
    }
  }
  _bindEvent() {
    this._bindResize()
    if (window.visualViewport && !this._inline) {
      window.visualViewport.addEventListener('resize', this._syncViewport)
      window.visualViewport.addEventListener('scroll', this._syncViewport)
      this._syncViewport()
    }
    const $navBar = this._$el.find(c('.nav-bar'))
    $navBar.on('contextmenu', (e) => e.preventDefault())
    this.$container.on('click', (e) => e.stopPropagation())
    window.addEventListener('resize', this._checkSafeArea)

    emitter.on(emitter.SCALE, this._updateTabHeight)

    theme.on('change', () => {
      const t = this.config.get('theme')
      if (t === 'System preference') {
        this._setTheme(t)
      }
    })
  }
}
