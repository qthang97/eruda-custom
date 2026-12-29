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

  it('separates the inspector surface and returns it on close or denial', function () {
    eruda.init()
    const frame = document.createElement('iframe')
    frame.width = '360'
    frame.height = '320'
    document.body.appendChild(frame)
    const popup = {
      document: frame.contentDocument,
      addEventListener: function () {},
      close: jasmine.createSpy('close'),
    }
    spyOn(window, 'open').and.returnValues(popup, null)
    const tools = eruda.get()
    const host = document.getElementById('eruda')
    const panel = host.shadowRoot.querySelector('.eruda-dev-tools')
    try {
      tools.enableDock()
      eruda.show()
      eruda.show('elements')
      expect(tools.isDocked()).toBe(true)
      expect(host.ownerDocument).toBe(frame.contentDocument)
      expect(panel.offsetHeight).toBe(frame.contentWindow.innerHeight)
      expect(eruda.get('elements')._curNode).toBe(document.body)
      eruda.hide()
      expect(popup.close).toHaveBeenCalled()
      expect(host.ownerDocument).toBe(document)
      eruda.show()
      expect(tools.isDocked()).toBe(false)
      expect(panel.offsetHeight).toBeGreaterThan(0)
    } finally {
      eruda.hide()
      frame.remove()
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
      eruda.show()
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
      expect(getComputedStyle(bar.querySelector('input')).display).toBe('none')
      expect(getComputedStyle(editor).display).toBe('none')
      expect(getComputedStyle(bar).display).toBe('flex')
      const divider = root.querySelector('.eruda-dev-divider')
      expect(divider.offsetWidth).toBeGreaterThan(0)
      expect(root.querySelector('.eruda-dev-canvas .eruda-detail').offsetWidth).toBeGreaterThan(0)
      expect(root.querySelector('.eruda-dev-canvas .eruda-elements').offsetWidth).toBeGreaterThan(0)
      bar.querySelectorAll('button')[3].click()
      expect(tool.config.get('developmentZoom')).toBe(100)
    } finally {
      tool.config.set('developmentZoom', zoom)
      tool.config.set('developmentView', prev)
      tool.select(document.body)
      target.remove()
    }
  })

  it('shows active nested rules, variables and priorities on the selected node', function () {
    eruda.init()
    const sheet = document.createElement('style')
    const target = document.createElement('div')
    target.className = 'mask-ticket'
    sheet.textContent = `
      @layer coupons {
        @media screen and (min-width: 1px) {
          @supports (display: grid) {
            .mask-ticket { height: 72px !important; --coupon-gap: 8px; border-radius: 7px; padding: var(--coupon-gap); --literal: "<b>text</b>"; }
          }
        }
        @media print { .mask-ticket { z-index: 9087 } }
      }
      @supports (display: eruda-unknown) { .mask-ticket { z-index: 1023 } }
    `
    document.head.appendChild(sheet)
    document.body.appendChild(target)
    const tool = eruda.get('elements')
    try {
      eruda.show()
      eruda.show('elements')
      tool.select(target)
      const styles = document.getElementById('eruda').shadowRoot.querySelector('.eruda-styles')
      expect(styles.textContent).toContain('.mask-ticket')
      expect(styles.textContent).toContain('height: 72px !important')
      expect(styles.textContent).toContain('--coupon-gap: 8px')
      expect(styles.textContent).toContain('padding: var(--coupon-gap)')
      expect(styles.textContent).toContain('border-radius: 7px')
      expect(styles.textContent).toContain('<b>text</b>')
      expect(styles.querySelector('b')).toBeNull()
      expect(styles.textContent).not.toContain('9087')
      expect(styles.textContent).not.toContain('1023')
      expect(styles.textContent).not.toContain('element.style')
      target.style.setProperty('color', 'red', 'important')
      tool.select(document.body)
      tool.select(target)
      expect(styles.textContent).toContain('color: red !important')
    } finally {
      tool.select(document.body)
      sheet.remove()
      target.remove()
    }
  })

  it('shows actual CSS for unreadable rules and refreshes only the current selection', async function () {
    eruda.init()
    const sheet = document.createElement('style')
    sheet.textContent = '.ticket-locked { color: rgb(10, 70, 120); height: 48px; }'
    document.head.appendChild(sheet)
    const first = document.createElement('div')
    const second = document.createElement('div')
    first.className = 'ticket-locked'
    second.className = 'next-ticket'
    document.body.append(first, second)
    const tool = eruda.get('elements')
    const styles = document.getElementById('eruda').shadowRoot.querySelector('.eruda-styles')
    let resolve
    const result = new Promise(done => { resolve = done })
    const remote = spyOn(window, 'fetch').and.returnValue(result)
    Object.defineProperties(sheet.sheet, {
      cssRules: { get() { throw new DOMException('Restricted', 'SecurityError') } },
      href: { value: 'https://cdn.invalid/ticket.css' },
    })
    try {
      eruda.show()
      eruda.show('elements')
      tool.select(first)
      expect(styles.textContent).toContain('rgb(10, 70, 120)')
      expect(styles.textContent).toContain('height: 48px')
      expect(styles.textContent).not.toContain('element.style')
      tool.select(second)
      resolve(new Response('.ticket-locked { height: 48px } .next-ticket { padding-left: 7px }',
        {headers: {'Content-Type': 'text/css'}}))
      await Promise.all(Array.from(tool._detail._pendingSheets))
      await new Promise(done => requestAnimationFrame(done))
      expect(styles.textContent).toContain('.next-ticket')
      expect(styles.textContent).toContain('padding-left: 7px')
      expect(styles.textContent).not.toContain('.ticket-locked')
      expect(remote.calls.count()).toBe(1)
      expect(remote.calls.first().args[1].credentials).toBe('omit')
    } finally {
      sheet.remove()
      tool.select(document.body)
      first.remove()
      second.remove()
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
