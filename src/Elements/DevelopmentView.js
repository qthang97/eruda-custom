import {classPrefix as c, isErudaEl, isChobitsuEl} from '../lib/util'

export default class DevelopmentView {
  constructor(root, config, select) {
    this.root = root
    this.config = config
    this.selectNode = select
    this.panel = root.querySelector(c('.element'))
    this.tree = root.querySelector(c('.dom-viewer'))
    this.zoom = config.get('developmentZoom') || 100
    this.scroll = root.querySelector(c('.dev-scroll'))
    this.canvas = root.querySelector(c('.dev-canvas'))
    this.divider = root.querySelector(c('.dev-divider'))
    this.setSplit(config.get('developmentSplit') || 50)
    this.bindGestures()
    this.history = []
    const toolbar = document.createElement('div')
    toolbar.className = c('dev-toolbar')
    toolbar.innerHTML = `<input type="search" aria-label="Tìm phần tử" placeholder="CSS / văn bản">
      <span aria-live="polite"></span>
      <button type="button" aria-label="Kết quả trước">↑</button>
      <button type="button" aria-label="Kết quả sau">↓</button>
      <button type="button" aria-label="Thu nhỏ">−</button>
      <button type="button" aria-label="Đặt lại thu phóng"></button>
      <button type="button" aria-label="Phóng to">+</button>`
    root.appendChild(toolbar)
    this.query = toolbar.querySelector('input')
    this.count = toolbar.querySelector('span')
    const buttons = toolbar.querySelectorAll('button')
    this.percent = buttons[3]
    buttons[0].onclick = () => this.find(-1)
    buttons[1].onclick = () => this.find(1)
    buttons[2].onclick = () => this.resize(this.zoom - 10)
    buttons[3].onclick = () => this.resize(100)
    buttons[4].onclick = () => this.resize(this.zoom + 10)
    this.query.oninput = () => {
      this.count.textContent = ''
      this.lastQuery = ''
    }
    this.query.onkeydown = e => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault()
        this.find(e.shiftKey ? -1 : 1)
      }
    }
    const editor = document.createElement('form')
    editor.className = c('dev-editor')
    editor.innerHTML = `<input aria-label="Khai báo CSS" placeholder="color: red" autocomplete="off" spellcheck="false">
      <button type="submit">Áp dụng</button><button type="button">Hoàn tác</button>
      <span role="status"></span>`
    this.panel.insertBefore(editor,this.panel.firstChild)
    this.input = editor.querySelector('input')
    this.status = editor.querySelector('span')
    this.undo = editor.querySelector('button[type=button]')
    this.undo.disabled = true
    this.undo.onclick = () => this.revert()
    editor.onsubmit = e => {
      e.preventDefault()
      this.apply()
    }
    this.panel.addEventListener('click',e=>{
      if (!this.enabled || e.target.closest('a')) return
      const rule=e.target.closest(c('.rule'))
      if (!rule) return
      this.input.value = rule.textContent.trim()
      this.input.focus()
      this.input.select()
    })
  }
  toggle(enabled) {
    this.enabled = !!enabled
    this.root.classList.toggle(c('development'),this.enabled)
    this.renderZoom(this.zoom)
  }
  renderZoom(percent) {
    this.zoom = Math.min(300, Math.max(50, Math.round(percent)))
    this.root.style.setProperty('--dev-zoom', String(this.zoom / 100))
    this.root.style.setProperty('--dev-width', Math.max(100, this.zoom) + '%')
    this.percent.textContent = this.zoom + '%'
  }
  // Each column scrolls vertically on its own. Convert the touch position
  // into that column's unscaled CSS units before changing the canvas zoom.
  anchorRows(y) {
    const columns = [this.tree.parentElement, this.panel]
    const offset = (column, point) => {
      const rect = column.getBoundingClientRect()
      if (!rect.height) return 0
      const ratio = Math.min(1, Math.max(0, (point - rect.top) / rect.height))
      return column.clientHeight * ratio
    }
    const rows = columns.map(column => column.scrollTop + offset(column, y))
    return point => {
      columns.forEach((column, i) => {
        column.scrollTop = rows[i] - offset(column, point)
      })
    }
  }
  resize(percent) {
    const middle = this.scroll.clientWidth / 2
    const fraction = (this.scroll.scrollLeft + middle) / Math.max(1, this.scroll.scrollWidth)
    const rect = this.scroll.getBoundingClientRect()
    const y = rect.top + rect.height / 2
    const restoreRows = this.anchorRows(y)
    this.renderZoom(percent)
    this.scroll.scrollLeft = fraction * this.scroll.scrollWidth - middle
    restoreRows(y)
    this.config.set('developmentZoom', this.zoom)
  }
  setSplit(percent) {
    this.split = Math.max(15, Math.min(85, Math.round(percent)))
    this.root.style.setProperty('--dev-split', this.split + '%')
    this.divider.setAttribute('aria-valuenow', this.split)
  }
  bindGestures() {
    const divider = this.divider
    const scroll = this.scroll
    let dragging = null
    let pinch = null
    let pan = null
    divider.setAttribute('aria-valuemin', 15)
    divider.setAttribute('aria-valuemax', 85)
    divider.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return
      dragging = e.pointerId
      divider.setPointerCapture(dragging)
    }
    divider.onpointermove = e => {
      if (dragging !== e.pointerId || pinch) return
      const rect = this.canvas.getBoundingClientRect()
      this.setSplit(100 * (e.clientX - rect.left) / rect.width)
    }
    divider.onlostpointercapture = () => {
      dragging = null
      this.config.set('developmentSplit', this.split)
    }
    divider.onkeydown = e => {
      if (!['ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) return
      e.preventDefault()
      this.setSplit(e.key === 'Enter' ? 50 : this.split + (e.key === 'ArrowLeft' ? -5 : 5))
      this.config.set('developmentSplit', this.split)
    }
    divider.ondblclick = () => {
      this.setSplit(50)
      this.config.set('developmentSplit', this.split)
    }

    const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    scroll.addEventListener('touchstart', e => {
      const [a, b] = e.touches
      if (b) {
        e.preventDefault()
        pan = null
        const rect = this.canvas.getBoundingClientRect()
        pinch = {
          zoom: this.zoom,
          restoreRows: this.anchorRows((a.clientY + b.clientY) / 2),
          distance: Math.max(1, distance(a,b)),
          fraction: ((a.clientX + b.clientX) / 2 - rect.left) / rect.width,
          units: scroll.clientWidth / scroll.getBoundingClientRect().width,
        }
      } else if (e.target !== divider && !e.target.closest('input,textarea')) {
        pan = { x: a.clientX, y: a.clientY, left: scroll.scrollLeft, units: scroll.clientWidth / scroll.getBoundingClientRect().width }
      }
    }, { passive: false })
    scroll.addEventListener('touchmove', e => {
      const [a, b] = e.touches
      if (pinch && b) {
        if (e.cancelable) e.preventDefault()
        this.renderZoom(pinch.zoom * distance(a,b) / pinch.distance)
        const center = (a.clientX + b.clientX) / 2 - scroll.getBoundingClientRect().left
        scroll.scrollLeft = pinch.fraction * scroll.scrollWidth - center * pinch.units
        pinch.restoreRows((a.clientY + b.clientY) / 2)
      } else if (pan && scroll.scrollWidth > scroll.clientWidth) {
        const dx = pan.x - a.clientX
        if (!pan.horizontal && Math.abs(dx) < Math.abs(pan.y - a.clientY)) {
          pan = null
          return
        }
        pan.horizontal = true
        const next = pan.left + dx * pan.units
        // At the outer edges let long DOM lines and CSS tables scroll normally.
        if ((pan.left === 0 && dx < 0) ||
            (pan.left >= scroll.scrollWidth - scroll.clientWidth - 1 && dx > 0)) return
        if (e.cancelable) e.preventDefault()
        scroll.scrollLeft = next
      }
    }, { passive: false })
    const end = e => {
      pan = null
      if (pinch && e.touches.length < 2) {
        this.config.set('developmentZoom', this.zoom)
        pinch = null
      }
    }
    scroll.addEventListener('touchend', end)
    scroll.addEventListener('touchcancel', end)
  }
  find(step) {
    const query = this.query.value.trim()
    if (!query) return this.query.focus()
    const visible = node => !isErudaEl(node) && !isChobitsuEl(node)
    let matches = []
    try {
      matches = Array.from(document.querySelectorAll(query)).filter(visible)
    } catch {
      // Text queries need not be valid selectors.
    }
    if (!matches.length) {
      const text = query.toLowerCase()
      const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
      const seen = new Set()
      while (walker.nextNode()) {
        const {parentElement, nodeValue} = walker.currentNode
        if (parentElement && !parentElement.matches('script,style,noscript') &&
            nodeValue.toLowerCase().includes(text) && visible(parentElement)) seen.add(parentElement)
      }
      matches = Array.from(seen)
    }
    const n=matches.length
    const current = query === this.lastQuery ? matches.indexOf(this.node) : -1
    this.lastQuery=query
    const index=current < 0 ? (step > 0 ? 0 : n-1) : (current+step+n)%n
    this.count.textContent=n ? (index+1)+'/'+n : '0/0'
    if(!n) return
    this.selectNode(matches[index])
    const selected=this.tree.querySelector('.luna-dom-viewer-selected')
    if(selected) selected.scrollIntoView({block:'nearest', inline:'nearest'})
  }
  select(node) {
    if(this.node === node) return
    this.node=node
    this.input.value=''
    this.status.textContent=''
    this.history=[]
    this.undo.disabled=true
    this.panel.scrollTop=0
  }
  apply() {
    const node=this.node
    if(!node || !node.style) return
    const declaration = this.input.value.trim()
    const colon=declaration.indexOf(':')
    const name=declaration.slice(0,colon).trim()
    let value=declaration.slice(colon+1).replace(/;\s*$/, '').trim()
    const important=/!important\s*$/i
    const priority=important.test(value)?'important':''
    value=value.replace(important,'').trim()
    const probe=document.createElement('div').style
    if(colon>0 && value) probe.setProperty(name,value,priority)
    if(!probe.length) {
      this.status.textContent='Kiểm tra lại CSS'
      return
    }
    const before=node.getAttribute('style')
    node.style.setProperty(name,value,priority)
    this.history.push({before,after:node.getAttribute('style')})
    if(this.history.length>30) this.history.shift()
    this.undo.disabled=false
    this.status.textContent='Đã áp dụng'
  }
  revert() {
    const last=this.history[this.history.length-1]
    if(!last) return
    if(this.node.getAttribute('style')!==last.after) {
      this.status.textContent='Trang đã đổi CSS'
      return
    }
    if(last.before===null) this.node.removeAttribute('style')
    else this.node.setAttribute('style',last.before)
    this.history.pop()
    this.undo.disabled=!this.history.length
    this.status.textContent='Đã hoàn tác'
  }
}
