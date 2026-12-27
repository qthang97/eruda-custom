const each = require('licia/each')
const { bundledPlugins } = require('./Snippets/plugins')
const eruda = require('./index')

// Keep all nine modules in this file, but defer their side effects until use.
const loaders = {
  monitor: () => require('eruda-monitor'),
  features: () => require('eruda-features'),
  timing: () => require('eruda-timing'),
  code: () => require('eruda-code'),
  benchmark: () => require('eruda-benchmark'),
  geolocation: () => require('eruda-geolocation'),
  orientation: () => require('eruda-orientation'),
  touches: () => require('eruda-touches'),
  vue: () => require('eruda-vue'),
}

each(loaders, (load, name) => {
  bundledPlugins[name] = class extends eruda.Tool {
    constructor() {
      super()
      this.name = name
    }
    show() {
      if (!this.plugin) {
        const plugin = load()(eruda)
        plugin.init(this._$el, eruda.get())
        this.plugin = plugin
      }
      this.plugin.active = true
      this.plugin.show()
      return this
    }
    hide() {
      if (this.plugin) {
        this.plugin.active = false
        this.plugin.hide()
      }
      return this
    }
    destroy() {
      if (!this.plugin) return super.destroy()
      if (this.active) this.hide()
      this.plugin.destroy()
    }
  }
})

module.exports = eruda
