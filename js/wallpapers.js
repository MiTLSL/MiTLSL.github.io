(() => {
  const {schedule, scenes} = JSON.parse(document.currentScript.dataset.wallpapers)
  const hero = document.querySelector('#page-header')
  const film = document.querySelector('#wall-film')
  const tools = hero.querySelector('.wall-tools')
  const link = tools.querySelector('a')
  const toggle = tools.querySelector('button')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const small = matchMedia('(max-width: 768px)')
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  })
  let current, timer, preference, visible = true
  try { preference = localStorage.getItem('wall-motion') } catch {}
  const automatic = () => !small.matches && !reduced.matches && !navigator.connection?.saveData
  let enabled = preference !== 'off' && automatic()
  function button(playing) {
    toggle.title = playing ? '暂停动态壁纸' : '播放动态壁纸'
    toggle.setAttribute('aria-label', toggle.title)
    toggle.firstElementChild.className = 'fas fa-' + (playing ? 'pause' : 'play')
  }
  function playback() {
    if (!enabled || !visible || document.hidden) {
      film.pause()
      button(false)
      return
    }
    if (!film.hasAttribute('src')) film.src = '/wallpapers/' + current + '.mp4'
    film.muted = true
    film.play().catch(error => {
      if (error.name === 'AbortError') return
      enabled = false
      button(false)
    })
  }
  function sync() {
    const now = new Date()
    const time = clock.format(now)
    const slot = schedule.filter(s => s.start <= time).pop() || schedule[schedule.length - 1]
    if (slot.scene !== current) {
      current = slot.scene
      const scene = scenes[current]
      film.classList.remove('ready')
      film.removeAttribute('src')
      film.load()
      hero.style.backgroundImage = 'url("/wallpapers/' + current + '.webp")'
      hero.style.backgroundPosition = film.style.objectPosition = scene.position
      link.textContent = scene.title
      link.href = 'https://steamcommunity.com/sharedfiles/filedetails/?id=' + scene.workshop
      link.title = '在 Steam 创意工坊查看壁纸'
      tools.hidden = false
    }
    playback()
    clearTimeout(timer)
    timer = setTimeout(sync, 60050 - now.getTime() % 60000)
  }
  film.addEventListener('playing', () => {
    film.classList.add('ready')
    button(true)
  })
  film.addEventListener('error', () => {
    film.classList.remove('ready')
    film.removeAttribute('src')
    button(false)
  })
  toggle.addEventListener('click', () => {
    enabled = film.paused
    preference = enabled ? 'on' : 'off'
    try { localStorage.setItem('wall-motion', preference) } catch {}
    playback()
  })
  for (const media of [small, reduced]) media.addEventListener('change', () => {
    enabled = preference !== 'off' && automatic()
    playback()
  })
  document.addEventListener('visibilitychange', sync)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    playback()
  }).observe(hero)
  sync()
})()
