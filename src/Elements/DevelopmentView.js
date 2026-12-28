import {classPrefix as c, isErudaEl, isChobitsuEl} from '../lib/util'

export default class DevelopmentView {
  constructor(root, config, select) {
    this.root = root
    this.config = config
    this.selectNode = select
    this.panel = root.querySelector(c('.element'))
    this.tree = root.querySelector(c('.dom-viewer'))
    this.zoom = config.get('developmentZoom') || 100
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
    this.root.style.setProperty('--dev-zoom', String(this.zoom/100))
    this.percent.textContent = this.zoom + '%'
  }
  resize(percent) {
    this.zoom = Math.min(200,Math.max(50,percent))
    this.config.set('developmentZoom',this.zoom)
    this.toggle(true)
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
    if(this.enabled) this.panel.scrollTop=0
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
