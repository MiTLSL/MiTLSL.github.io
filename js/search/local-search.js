window.addEventListener('load', () => {
  let loadFlag = false
  const openSearch = () => {
    const bodyStyle = document.body.style
    bodyStyle.width = '100%'
    bodyStyle.overflow = 'hidden'
    btf.animateIn(document.getElementById('search-mask'), 'to_show 0.5s')
    btf.animateIn(document.querySelector('#local-search .search-dialog'), 'titleScale 0.5s')
    setTimeout(() => { document.querySelector('#local-search-input input').focus() }, 100)
    if (!loadFlag) {
      search(GLOBAL_CONFIG.localSearch.path)
      loadFlag = true
    }
    // shortcut: ESC
    document.addEventListener('keydown', function f (event) {
      if (event.code === 'Escape') {
        closeSearch()
        document.removeEventListener('keydown', f)
      }
    })
  }

  const closeSearch = () => {
    const bodyStyle = document.body.style
    bodyStyle.width = ''
    bodyStyle.overflow = ''
    btf.animateOut(document.querySelector('#local-search .search-dialog'), 'search_close .5s')
    btf.animateOut(document.getElementById('search-mask'), 'to_hide 0.5s')
  }

  // click function
  const searchClickFn = () => {
    document.querySelector('#search-button > .search').addEventListener('click', openSearch)
    document.getElementById('search-mask').addEventListener('click', closeSearch)
    document.querySelector('#local-search .search-close-button').addEventListener('click', closeSearch)
  }

  searchClickFn()

  // pjax
  window.addEventListener('pjax:complete', function () {
    getComputedStyle(document.querySelector('#local-search .search-dialog')).display === 'block' && closeSearch()
    searchClickFn()
  })

  async function search (path) {
    const response = await fetch(GLOBAL_CONFIG.root + path)
    if (!response.ok) throw Error('Search index unavailable')
    const entries = await response.json()
    const loading = document.getElementById('loading-database')
    loading.nextElementSibling.style.display = 'block'
    loading.remove()
    const input = document.querySelector('#local-search-input input')
    const results = document.getElementById('local-search-results')
    input.addEventListener('input', () => {
      results.replaceChildren()
      const query = input.value.trim()
      if (!query) return
      const words = query.toLowerCase().split(/\s+/)
      const pattern = new RegExp(words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi')
      function highlight (el, text) {
        let start = 0
        for (const match of text.matchAll(pattern)) {
          const mark = document.createElement('span')
          mark.className = 'search-keyword'
          mark.textContent = match[0]
          el.append(text.slice(start, match.index), mark)
          start = match.index + match[0].length
        }
        el.append(text.slice(start))
      }
      const list = document.createElement('div')
      list.className = 'search-result-list'
      for (const {title, content, url} of entries) {
        const haystack = (title + ' ' + content).toLowerCase()
        if (!words.every(word => haystack.includes(word))) continue
        const hit = document.createElement('div')
        hit.className = 'local-search__hit-item'
        const link = document.createElement('a')
        link.className = 'search-result-title'
        link.href = url.startsWith('/') ? url : GLOBAL_CONFIG.root + url
        highlight(link, title)
        const snippet = document.createElement('p')
        snippet.className = 'search-result'
        const start = Math.max(0, content.search(pattern) - 30)
        highlight(snippet, content.slice(start, start + 130) + (content.length > start + 130 ? '…' : ''))
        hit.append(link, snippet)
        list.append(hit)
      }
      if (!list.childElementCount) {
        list.id = 'local-search__hits-empty'
        list.textContent = GLOBAL_CONFIG.localSearch.languages.hits_empty.replace('${query}', () => query)
      }
      results.append(list)
    })
    input.dispatchEvent(new Event('input'))
  }
})
