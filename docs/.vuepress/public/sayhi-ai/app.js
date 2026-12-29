import { archive } from './archive.js'
import { date, latest, releases, ticketCount } from './catalog.js'
import { renderOverview, stopReplay } from './overview.js'
import { renderGuide } from './guide.js'
import { renderTickets } from './tickets.js'

const view = document.querySelector('#view')
document.querySelector('#ticketCount').textContent = `浏览 ${ticketCount} 张工单`
document.querySelector('#releaseDate').textContent = latest
  ? `最近合入 ${date} · ${latest.commit.slice(0,7)} · 仅展示脱敏摘要`
  : `公开档案 · ${date}`
const next = [
  ['SH-07','把退回、修订和复核绑定到准确版本','一次退回对应哪一版、修改了哪些文件、哪条回执允许继续，都能在原需求里核对。','修改补丁后，旧版本的通过记录不能放行新代码。'],
  ['SH-08','审批后检查合入条件','提交前核对受审补丁、仓库、基线和工作区现状，发现冲突时保留双方代码。','基线移动或有无关修改时，显示差异和中止原因。'],
  ['SH-09','在原工单跟踪发布与 PR','发布获准后，以真实的远端提交和 PR 状态更新进度。','能区分已同意、已合入、已推送和 PR 已合并。'],
  ['SH-10','从飞书直达正确的工单','让获准成员从消息打开对应项目、工单和补丁的审批入口。','旧消息遇到新版本时明确提示，不能误批其他补丁。'],
  ['SH-11','备份并核对恢复结果','备份项目与工单数据，在隔离目录恢复并比对会话、决定和用量。','恢复后能打开原工单，读取历史不会自动重发调用。'],
  ['SH-12','评估第二个项目的托管需求','用另一个项目验证权限隔离、访问路径和运维成本，再决定是否启用统一托管。','不同项目看不到对方未授权的内容，独立模式仍可使用。']
]

function roadmap() {
  const shipped = latest ? releases : archive.filter(g => g.id.startsWith('SH-') && g.commit)
  const planned = next.filter(([id]) => !shipped.some(g => g.id === id))
  view.innerHTML = `
    <div class="page-head">
      <div class="eyebrow"><span class="dot"></span>开发进度 <i></i> ${date}</div>
      <h1>开发计划</h1>
      <p>自 SH-01 起，已公开交付 ${shipped.length} 项。按最近合入排序，点开可核对改动、用量和配置步骤。尚无公开交付记录的计划单独列出。</p>
    </div>
    <div class="road">
      <div class="road-column">
        <div class="road-head mint"><strong>已交付</strong><span>${shipped.length} 项</span></div>
        ${shipped.map(g=>`<a href="#tickets/${g.id}">
          <div class="road-status"><span>${g.id}</span><span>${g.release || ''} · ${g.commit.slice(0,7)} ↗</span></div>
          <h3>${g.title}</h3><p>${g.impact}</p>
        </a>`).join('')}
      </div>
      <div class="road-column">
        <div class="road-head yellow"><strong>接下来</strong><span>${planned.length} 项</span></div>
        ${planned.length ? '' : '<p class="road-done">这批计划已全部交付。</p>'}
        ${planned.map(([id,title,desc,accept])=>`<details>
          <summary><span class="road-status"><span>${id}</span><span>计划中</span></span>
          <strong>${title}</strong><span class="summary-desc">${desc}</span></summary>
          <p><b>验收目标</b>　${accept}</p></details>`).join('')}
      </div>
    </div>
    <a class="button" href="#tickets">查看工单档案 →</a>`
}

function route() {
  if (location.hash === '#main') {
    document.querySelector('main').focus()
    return
  }
  const [section, id] = location.hash.slice(1).split('/')
  const page = ['tickets','guide','roadmap'].includes(section) ? section : 'home'
  stopReplay()
  const home = page === 'home'
  document.querySelector('#overview').hidden = !home
  document.querySelector('#more').hidden = !home
  view.hidden = home
  view.replaceChildren()
  for (const a of document.querySelectorAll('.bar nav a')) {
    if (a.hash === '#' + page) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  if (home) {
    document.title = 'SayHi AI · 多智能体开发工作台'
    renderOverview(archive)
  }
  if (page === 'guide') renderGuide(view,id)
  if (page === 'tickets') renderTickets(view,id)
  if (page === 'roadmap') {
    document.title = '开发计划 · SayHi AI'
    roadmap()
  }
  window.scrollTo(0, 0)
}
document.querySelector('.skip').onclick = e => {
  e.preventDefault()
  document.querySelector('main').focus()
}
window.addEventListener('hashchange', () => {
  route()
  document.querySelector('main').focus({preventScroll:true})
})
window.addEventListener('pagehide', stopReplay)
route()
