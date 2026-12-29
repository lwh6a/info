import { releases, releaseGuide } from './catalog.js'

// 页面和下载使用同一份 Markdown 手册。只识别本手册的标题、段落、代码和来源链接。
const chapters = [
  ['start', '第一次使用'], ['idea'], ['roles'], ['models'], ['chat'], ['connect'],
  ['feishu', '接入与协作'], ['memory'], ['platform'], ['development'],
  ['external', '外部开发'], ['hooks'], ['handoff'], ['dispatch'], ['atlas'],
  ['budget', '运行与交付'], ['queue'], ['recovery'], ['approval'], ['backup'], ['site']
]

let book

function escapeText(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function inline(text) {
  return escapeText(text).replace(/`([^`]+)`/g, '<code>$1</code>')
}

function article(md) {
  let code = false
  let list = false
  let html = ''
  for (const line of md.trim().split('\n')) {
    if (code) {
      if (line === '```') {
        html += '</code></pre></div>'
        code = false
      } else html += escapeText(line) + '\n'
      continue
    }
    if (line.startsWith('- ')) {
      if (!list) html += '<ul>'
      list = true
      html += `<li>${inline(line.slice(2))}</li>`
      continue
    }
    if (list) {
      html += '</ul>'
      list = false
    }
    if (!line) continue
    if (line.startsWith('```')) {
      code = true
      html += `<div class="snippet"><div><span>${escapeText(line.slice(3))}</span><button class="copy" type="button">复制</button></div><pre tabindex="0"><code>`
    } else if (line.startsWith('### ')) {
      html += `<h3>${inline(line.slice(4))}</h3>`
    } else if (line.startsWith('> ')) {
      html += `<aside>${inline(line.slice(2))}</aside>`
    } else {
      const link = line.match(/^\[([^\]]+)\]\((https:\/\/github\.com\/lwh6a\/[a-zA-Z0-9./_-]+)\)$/)
      html += link ? `<a class="doc-link" href="${link[2]}" target="_blank" rel="noopener">${escapeText(link[1])} ↗</a>` : `<p>${inline(line)}</p>`
    }
  }
  return html
}

async function readBook() {
  if (book) return book
  const response = await fetch('guide.md', {cache:'no-cache'})
  if (!response.ok) throw new Error('Guide unavailable')
  const parts = (await response.text()).replaceAll('\r\n', '\n').split(/^## /m).slice(1)
  book = parts.map((part, i) => {
    const [heading, ...body] = part.split('\n')
    const [, number, title] = heading.match(/^(\d+) (.+)$/)
    if (chapters[i]) {
      const [id, group] = chapters[i]
      return {id, group, number, title, md:body.join('\n').trim()}
    }
    const release = releases.find(item => title.startsWith(item.id + ' · '))
    const id = release ? releaseGuide(release) : 'chapter-' + number
    const group = i === chapters.length ? '版本配置与核对' : ''
    return {id, group, number, title, release, md:body.join('\n').trim()}
  })
  return book
}

const pageTitle = '配置教程'

export async function renderGuide(view, id) {
  const fragment = location.hash
  view.innerHTML = '<div class="blank">正在读取配置手册…</div>'
  let entries
  try {
    entries = await readBook()
  } catch {
    if (fragment === location.hash) view.innerHTML = '<div class="blank">暂时无法加载配置教程。<a href="guide.md">直接打开手册 ↗</a></div>'
    return
  }
  if (fragment !== location.hash) return
  const index = Math.max(0, entries.findIndex(ch => ch.id === id))
  const current = entries[index]
  const previous = entries[index-1]
  const next = entries[index+1]
  document.title = current.title + ' · SayHi AI 配置教程'
  const mobile = matchMedia('(max-width: 830px)').matches
  const links = entries.map(c => `${c.group ? '<h3>'+c.group+'</h3>' : ''}<a href="#guide/${c.id}" ${current.id===c.id?'aria-current="page"':''} data-chapter="${c.id}"><span>${c.number}</span>${escapeText(c.title)}</a>`).join('')
  view.innerHTML = `
    <div class="book-page">
      <details class="toc" ${mobile ? '' : 'open'}>
        <summary>${pageTitle}<span>${entries.length} 章</span></summary>
        <div class="toc-scroll">
          <input type="search" id="chapterSearch" aria-label="搜索教程全文" placeholder="查找章节、命令或关键词">
          <nav aria-label="配置目录">${links}</nav>
          <p hidden class="not-found">手册中没有找到该内容。</p>
          <a class="toc-dl inline" href="guide.md" download>下载完整手册 ↓</a>
        </div>
      </details>
      <article class="prose">
        <div class="eyebrow"><span class="dot"></span> 操作手册 <i></i> ${current.number} / ${entries.length}</div>
        <h1>${escapeText(current.title)}</h1>
        ${current.release ? `<a class="inline" href="#tickets/${current.release.id}">查看工单、文件与 Token →</a>` : ''}
        ${article(current.md)}
        <nav class="chapter-end" aria-label="章节切换">
          ${previous ? `<a href="#guide/${previous.id}"><small>← 上一章</small>${escapeText(previous.title)}</a>` : '<a href="#home"><small>← 返回</small>项目概览</a>'}
          ${next ? `<a href="#guide/${next.id}"><small>下一章 →</small>${escapeText(next.title)}</a>` : '<a href="#tickets"><small>继续查看 →</small>项目工单</a>'}
        </nav>
      </article>
    </div>`

  const scroll = view.querySelector('.toc-scroll')
  const nav = scroll.querySelector('nav')
  const chapter = nav.querySelector('[aria-current]')
  if (!mobile && chapter.offsetTop > scroll.clientHeight * .75) {
    scroll.scrollTop = chapter.offsetTop - scroll.clientHeight / 2
  }
  view.querySelector('#chapterSearch').oninput = event => {
    const q = event.target.value.trim().toLowerCase()
    let matches = 0
    nav.querySelectorAll('a').forEach((link, n) => {
      const entry = entries[n]
      link.hidden = ![entry.title,entry.md,entry.number,entry.id].join(' ').toLowerCase().includes(q)
      if (!link.hidden) matches++
    })
    nav.querySelectorAll('h3').forEach(h => { h.hidden = Boolean(q) })
    scroll.querySelector('.not-found').hidden = matches > 0
  }
  for (const button of view.querySelectorAll('.copy')) {
    button.onclick = async () => {
      const code = button.closest('.snippet').querySelector('code')
      try {
        await navigator.clipboard.writeText(code.textContent.trimEnd())
        button.textContent = '已复制'
      } catch {
        const range = new Range()
        range.selectNodeContents(code)
        window.getSelection().removeAllRanges()
        window.getSelection().addRange(range)
        button.textContent = '已选中，请复制'
      }
      setTimeout(() => { button.textContent='复制' }, 2000)
    }
  }
}
