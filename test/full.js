describe('Eruda Full distribution', function () {
  const core = [
    'console', 'elements', 'network', 'resources',
    'sources', 'info', 'snippets', 'settings',
  ]
  const plugins = [
    'monitor', 'features', 'timing', 'code', 'benchmark',
    'geolocation', 'orientation', 'touches', 'vue',
  ]

  afterEach(function () {
    eruda.destroy()
  })

  it('registers every tab once, with no map or Vue initialization', function () {
    eruda.init()
    eruda.init()
    const root = document.getElementById('eruda').shadowRoot
    expect(root.querySelectorAll('.eruda-tool').length).toBe(17)
    core.concat(plugins).forEach(function (name) {
      expect(eruda.get(name).name).toBe(name)
    })
    expect(eruda.get('console').active).toBe(true)
    expect(root.querySelector('#eruda-map, .eruda-vue-devtools')).toBeNull()
    expect(document.querySelector('script[src*="unpkg.com"]')).toBeNull()
  })

  it('resizes the panel without changing the Elements zoom', function () {
    eruda.init()
    const cfg = eruda.get().config
    const initial = cfg.get('displaySize')
    const elements = eruda.get('elements').config
    const zoom = elements.get('developmentZoom')
    const root = document.getElementById('eruda').shadowRoot
    const bar = root.querySelector('.eruda-resizer')
    try {
      eruda.show('elements')
      cfg.set('displaySize', 60)
      bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
      expect(cfg.get('displaySize')).toBe(65)
      expect(root.querySelector('.eruda-dev-tools').style.height).toBe('65%')
      bar.dispatchEvent(new MouseEvent('dblclick'))
      expect(cfg.get('displaySize')).toBe(80)
      expect(elements.get('developmentZoom')).toBe(zoom)
    } finally {
      cfg.set('displaySize', initial)
    }
  })

  it('finds DOM nodes, zooms and reverts live CSS in Development View', function () {
    eruda.init()
    const tool = eruda.get('elements')
    const root = document.getElementById('eruda').shadowRoot
    const target = document.createElement('p')
    target.id = 'dev-view-test-target'
    target.textContent = 'Development view test content'
    document.body.appendChild(target)
    const prev = tool.config.get('developmentView')
    const zoom = tool.config.get('developmentZoom')
    try {
      tool.config.set('developmentView', true)
      eruda.show('elements')
      const bar = root.querySelector('.eruda-dev-toolbar')
      const editor = root.querySelector('.eruda-dev-editor')
      bar.querySelector('input').value = '#' + target.id
      bar.querySelectorAll('button')[1].click()
      expect(tool._curNode).toBe(target)
      expect(root.querySelector('.eruda-element-name').textContent).toContain(target.id)
      bar.querySelectorAll('button')[3].click()
      bar.querySelectorAll('button')[4].click()
      expect(tool.config.get('developmentZoom')).toBe(110)
      editor.querySelector('input').value = 'color: red'
      editor.querySelector('button[type=submit]').click()
      expect(target.style.color).toBe('red')
      editor.querySelector('button[type=button]').click()
      expect(target.hasAttribute('style')).toBe(false)
      tool.config.set('developmentView', false)
      expect(getComputedStyle(bar).display).toBe('none')
    } finally {
      tool.config.set('developmentZoom', zoom)
      tool.config.set('developmentView', prev)
      tool.select(document.body)
      target.remove()
    }
  })

  it('opens each bundled tool without loading plugins from a CDN', function (done) {
    eruda.init({ useShadowDom: false })
    // Exercise the geolocation UI without contacting map services or a device.
    const createElement = document.createElement.bind(document)
    spyOn(document, 'createElement').and.callFake(function (tag, options) {
      if (tag === 'script' || tag === 'link') return createElement('span')
      return createElement(tag, options)
    })
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake(function (_, error) {
      error({ message: 'Location denied' })
    })

    plugins.forEach(function (name) {
      eruda.show(name)
      const panel = document.getElementById('eruda-' + name)
      expect(eruda.get(name).active).toBe(true)
      expect(getComputedStyle(panel).display).not.toBe('none')
      if (name !== 'features') {
        expect(panel.firstElementChild).not.toBeNull(name)
      }
    })
    expect(typeof eruda.get('benchmark').add).toBe('function')
    expect(typeof eruda.get('code').beautify).toBe('function')
    expect(document.querySelector('#eruda-geolocation').textContent).toContain('Location denied')
    eruda.show('console')
    // Modernizr runs asynchronous feature tests.
    const deadline = Date.now() + 3000
    function checkFeatures() {
      if (document.querySelector('#eruda-features li')) return done()
      if (Date.now() >= deadline) return done.fail('Features did not render')
      setTimeout(checkFeatures, 25)
    }
    checkFeatures()
  })

  it('honors an explicit tool list and reopens removed plugins locally', function () {
    eruda.init({ tool: ['snippets', 'touches'] })
    expect(eruda.get('console')).toBeUndefined()
    expect(eruda.get('vue')).toBeUndefined()
    const snippets = eruda.get('snippets')
    snippets.run('Open Touches Plugin')
    expect(eruda.get('touches').active).toBe(true)
    eruda.remove('touches')
    snippets.run('Open Touches Plugin')
    expect(eruda.get('touches').active).toBe(true)
    snippets.run('Open Timing Plugin')
    expect(eruda.get('timing').active).toBe(true)
    expect(document.querySelector('script[src*="cdn.jsdelivr.net/npm/eruda-"]')).toBeNull()
  })

  it('supports a bundled plugin as the initial tab', function () {
    eruda.init({ tool: ['timing'] })
    expect(eruda.get('timing').active).toBe(true)
    expect(eruda.get('settings')).toBeDefined()
  })
})
