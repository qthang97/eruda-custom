import each from 'licia/each'
import loadJs from 'licia/loadJs'
import upperFirst from 'licia/upperFirst'
import emitter from '../lib/emitter'
import logger from '../lib/logger'

// Only the Full entry point registers local plugin constructors.
export const bundledPlugins = Object.create(null)

const descriptions = {
  vue: 'Vue devtools',
  monitor: 'Display page fps, memory and dom nodes',
  features: 'Browser feature detections',
  timing: 'Show performance and resource timing',
  code: 'Edit and run JavaScript',
  benchmark: 'Run JavaScript benchmarks',
  geolocation: 'Test geolocation',
  orientation: 'Test orientation api',
  touches: 'Visualize screen touches',
}

export function addPluginSnippets(snippets, container) {
  each(descriptions, (desc, name) => {
    const Plugin = bundledPlugins[name]
    const title = (Plugin ? 'Open ' : 'Load ') + upperFirst(name) + ' Plugin'
    snippets.add(title, () => {
      if (container.get(name)) return container.showTool(name)
      if (Plugin) {
        container.add(new Plugin())
        return container.showTool(name)
      }
      loadPlugin(name)
    }, desc)
  })
}

function loadPlugin(name) {
  const globalName = 'eruda' + upperFirst(name)
  function add() {
    if (!window[globalName]) return logger.error('Fail to load plugin ' + name)
    emitter.emit(emitter.ADD, window[globalName])
    emitter.emit(emitter.SHOW, name)
  }

  if (window[globalName]) return add()
  loadJs(`https://cdn.jsdelivr.net/npm/eruda-${name}@${PLUGIN_VERSIONS[name]}`, add)
}
