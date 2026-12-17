(() => {
  const root = document.querySelector('#atlas')
  const one = s => root.querySelector(s)
  const all = s => [...root.querySelectorAll(s)]
  const stage = one('.k-stage'), world = one('.k-world'), list = one('.k-list')
  const search = one('input'), panel = one('.k-panel')
  const lines = all('.k-edges path'), nodes = all('.k-node'), rows = all('.k-row')
  const papers = new Map(all('[data-paper]').map(el => [el.dataset.paper, el]))
  const terms = new Map(nodes.map(({dataset:{id}}) => {
    const paper = papers.get(id)
    return [id, [id, paper.dataset.authors, paper.dataset.subtopic, ...[...paper.querySelectorAll('.k-meta,h2,.k-title,p')].map(el => el.innerText || el.textContent)].join(' ').toLowerCase()]
  }))
  let selected = location.hash.split('/').pop().replace('#',''), group = 'all'
  let view = 'graph'
  let scale = 1, dx = 0, dy = 0, drag
  const press = (button, value) => button.setAttribute('aria-pressed', String(value))
  const mobile = matchMedia('(max-width:1060px)')
  const narrow = matchMedia('(max-width:720px)')
  function transform() {
    const limit = (value, size) => Math.sign(value) * Math.min(Math.abs(value), size * (scale-1)/2)
    dx = limit(dx,stage.clientWidth)
    dy = limit(dy,stage.clientHeight)
    world.style.transform = 'translate('+dx+'px,'+dy+'px) scale('+scale+')'
    stage.style.touchAction = scale > 1 ? 'none' : 'pan-y'
    stage.style.cursor = scale > 1 ? 'grab' : ''
    one('[data-action=minus]').disabled = scale === 1
    one('[data-action=plus]').disabled = scale === 2
  }
  function reset() {
    scale = 1
    transform()
  }
  // A seeded pattern keeps the star field stable across redraws.
  const sky = one('.k-sky')
  function drawSky() {
    const w = stage.clientWidth, h = stage.clientHeight
    const ratio = Math.min(devicePixelRatio,2)
    if (!w || !h || (sky.width === Math.round(w*ratio) && sky.height === Math.round(h*ratio))) return
    sky.width = Math.round(w*ratio)
    sky.height = Math.round(h*ratio)
    const c = sky.getContext('2d')
    c.scale(ratio,ratio)
    let seed = 731
    const random = () => (seed = Math.imul(1664525,seed)+1013904223 >>> 0)/4294967296
    c.fillStyle = '#070f21'
    c.fillRect(0,0,w,h)
    c.globalCompositeOperation = 'lighter'
    for(let i=0;i<w*h/2000;i++){
      const r = .35+random()**6*1.25
      c.fillStyle = 'rgba(190,218,255,'+(.12+random()*.65)+')'
      c.fillRect(random()*w,random()*h,r,r)
    }
    c.translate(w*.5,h*(narrow.matches ? .45 : .48))
    c.scale(w/1000,h/640)
    c.rotate(-.32)
    c.strokeStyle='rgba(160,202,255,.18)'
    for(const r of [238,430]){
      c.beginPath()
      c.ellipse(0,0,r,r*.61,0,0,Math.PI*2)
      c.stroke()
    }
  }
  // Try the two sides of the chord so a link does not appear to stop at a third star.
  function route([x,y], [u,v], points) {
    const dx = u-x, dy = v-y, length = Math.hypot(dx,dy)
    const obstacles = []
    for (const [px,py] of points.values()) {
      const t = ((px-x)*dx + (py-y)*dy) / (length*length)
      if (t > 0 && t < 1) obstacles.push([2*t*(1-t), ((px-x)*dy-(py-y)*dx)/length])
    }
    let best = 0, clearance = -1
    for (const bend of [.12,-.12,.24,-.24,0,.36,-.36]) {
      const offset = length * bend
      const gap = Math.min(...obstacles.map(([weight,distance]) => Math.abs(distance-weight*offset)))
      if (gap > clearance) { best = bend; clearance = gap }
      if (gap >= 16) break
    }
    return 'M'+x+','+y+'Q'+((x+u)/2+dy*best)+','+((y+v)/2-dx*best)+' '+u+','+v
  }
  function connect() {
    if (stage.hidden) return
    drawSky()
    const points = new Map(nodes.filter(n => !n.hidden).map(n => [n.dataset.id,[n.offsetLeft,n.offsetTop]]))
    for (const line of lines) {
      const {a,b} = line.dataset
      if (!line.classList.contains('active') || !points.has(a) || !points.has(b)) continue
      line.setAttribute('d',route(points.get(a),points.get(b),points))
    }
    transform()
  }
  function render() {
    const words = search.value.trim().toLowerCase().split(/\s+/)
    const ids = new Set(nodes.filter(n => (group === 'all' || group === n.dataset.color)
      && words.every(w => terms.get(n.dataset.id).includes(w))).map(n => n.dataset.id))
    if (!ids.has(selected)) selected = [...ids][0]
    // Spread small result sets around the orbit instead of leaving a cluster in one corner.
    world.classList.toggle('compact',ids.size <= 8)
    if (ids.size <= 8) {
      let index = 0
      for (const node of nodes) {
        if (!ids.has(node.dataset.id)) continue
        const angle = index++ * 2 * Math.PI / ids.size
        node.style.setProperty('--orbit-x', (50 + 32 * Math.sin(angle)) + '%')
        node.style.setProperty('--orbit-y', (ids.size === 1 ? 45 : 45 - 37 * Math.cos(angle)) + '%')
      }
    }
    const hash = selected ? '#'+selected : ''
    if (location.hash !== hash) history.replaceState(null,'',location.pathname+location.search+hash)
    for (const el of [...nodes,...rows]) {
      el.hidden = !ids.has(el.dataset.id)
      press(el,el.dataset.id === selected)
    }
    for (const [id,el] of papers) el.hidden = id !== selected
    let count = 0
    for (const line of lines) {
      const {a,b} = line.dataset
      const visible = ids.has(a) && ids.has(b)
      line.style.display = visible ? '' : 'none'
      line.classList.toggle('active',a === selected || b === selected)
      if (visible) count++
    }
    for (const node of nodes) node.classList.toggle('linked',lines.some(l => l.classList.contains('active') && [l.dataset.a,l.dataset.b].includes(node.dataset.id)))
    all('[data-filter]').forEach(el => press(el,el.dataset.filter === group))
    all('[data-view]').forEach(el => press(el,el.dataset.view === view))
    stage.hidden = view !== 'graph' || !ids.size
    list.hidden = view !== 'list' || !ids.size
    one('.k-empty').hidden = one('.k-none').hidden = !!ids.size
    one('[role=status]').textContent = ids.size+' 篇文献  ·  '+count+' 条关联'
    panel.scrollTop = 0
    connect()
  }
  function clear() {
    search.value = ''
    group = 'all'
    reset()
  }
  function choose(id, follow) {
    if (follow) clear()
    selected = id
    render()
    if (view === 'list' && follow) {
      const row = rows.find(el => el.dataset.id === id)
      list.scrollTop += row.getBoundingClientRect().top-list.getBoundingClientRect().top
    }
    if (mobile.matches) {
      panel.focus({preventScroll:true})
      panel.scrollIntoView({block:'start'})
    }
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    const {id,filter,view:mode,action} = button.dataset
    if (id) return choose(id,button.classList.contains('k-related'))
    if (button.matches('.k-back')) return one('.k-main').scrollIntoView({block:'start'})
    if (action) {
      if (action === 'maximize') return reset()
      scale = Math.max(1, Math.min(2,scale+(action==='plus' ? .25 : -.25)))
      return transform()
    }
    if (button.closest('.k-empty')) clear()
    if (filter) group = filter
    if (mode) view = mode
    reset()
    render()
    list.scrollTop = 0
  })
  search.addEventListener('input', () => { reset(); render(); list.scrollTop = 0 })
  window.addEventListener('hashchange', () => {
    const id = location.hash.split('/').pop().replace('#','')
    view = 'graph'
    clear()
    selected = id
    render()
  })
  stage.addEventListener('pointerdown', e => {
    if (scale === 1 || e.target.closest('.k-zoom')) return
    drag = {x:e.clientX,y:e.clientY,dx,dy,id:e.pointerId}
  })
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return
    const x = e.clientX-drag.x, y = e.clientY-drag.y
    if (Math.abs(x)+Math.abs(y) < 5) return
    stage.setPointerCapture(e.pointerId)
    dx = drag.dx+x
    dy = drag.dy+y
    transform()
  })
  for (const type of ['pointerup','pointercancel']) stage.addEventListener(type, () => { drag = null })
  new ResizeObserver(connect).observe(stage)
  render()
})()
