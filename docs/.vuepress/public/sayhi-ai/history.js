import { sessions } from './sessions.js'
import { ticketCount } from './catalog.js'

const state = {filter:'全部', query:''}
const filters = ['全部','开发作业','运行完成','运行失败','运行中断']
const colors = {'运行完成':'mint','运行失败':'pink','运行中断':'orange'}

export function catalogs(selected) {
  return `<nav class="catalogs" aria-label="档案来源">
    <a href="#tickets" ${selected==='orders'?'aria-current="page"':''}>外部工单 <b>${ticketCount}</b></a>
    <a href="#tickets/runs" ${selected==='runs'?'aria-current="page"':''}>早期 Hub 运行 <b>71</b></a>
  </nav>`
}

const usage = item => item.work == null ? '用量待核对' :
  item.work.toLocaleString('zh-CN') + ' Token' + (item.partial ? ' · 部分待核对' : '')

function phase(item) {
  const index = Number(item.id.slice(2))
  if (index<=4) return ['笔记示例','chat','在自带示例里确认单个角色可以接收需求，工作台能返回角色答复。']
  if (index<=13) return ['项目自评','roles','用 SayHi AI 的角色和源码评审项目自身，逐步加入自主协作、任务查询与用量核对。']
  if (index<=20) return ['自动开发','handoff','把讨论、隔离副本、代码复核和 PR 串联起来，利用回执核对每个环节的交付。']
  if (index<=24) return ['项目工作台','development','从群聊和 Web 查看同一项开发需求，区分讨论记录、补丁复核与人工决定。']
  if (index<=30) return ['混合执行','models','验证角色交给不同客户端工作时，如何保留同一个话题以及对应用量。']
  if (index<=49) return ['并行与重试','recovery','验证并行任务、客户端异常退出和单个角色重试。故障演练可能有意让进程退出，运行状态保留当时的结果。']
  if (index<=63) return ['故障恢复','recovery','核对服务、延迟回执与原会话，检查在失败或求助之后能否继续同一轮工作。']
  if (index<=65) return ['长任务','handoff','比较受限的短回复通道与客户端原生长会话，检查后端输出上限以及交接是否完整。']
  return ['候选版本验收','approval','对执行环境和路径范围做分轮验收。每张记录对应一次角色协作，补丁是否发布需要另外核对。']
}

function sessionDetail(view,item) {
  const [name,guide,desc]=phase(item)
  document.title=item.id+' · '+item.text+' · SayHi AI'
  view.innerHTML=`
    <div class="breadcrumb"><a class="inline" href="#tickets/runs">← 早期 Hub 运行</a><span>${name} / ${item.id}</span></div>
    <div class="detail-layout">
      <div class="story">
        <span class="issue-id violet">${item.id}</span>
        <h1>${item.text}</h1>
        <p class="lead">${desc}</p>
        <h2>怎么读这条记录</h2>
        <p>${item.job?'这次运行关联了一份本机开发作业。':'这条记录来自 Hub 的内部协作。'}状态和 Token 只覆盖这次运行。独立的外部开发、复核与 Git 发布有各自的记录。</p>
        <div class="actions">
          <a class="button primary" href="#guide/${guide}">相关教程 →</a>
          ${item.related?`<a class="button" href="https://github.com/lwh6a/sayhi-ai/commit/${item.related}" target="_blank" rel="noopener">相关公开提交 · ${item.related.slice(0,7)} ↗</a>`:''}
        </div>
      </div>
      <aside class="stats paper">
        <h2>Hub 运行报告</h2>
        <div class="meter"><span>本轮</span><strong>${usage(item)}</strong></div>
        <div class="stats-detail">
          <dl><dt>日期</dt><dd>${item.date}</dd>
            <dt>原状态</dt><dd><span class="badge ${colors[item.state]}">${item.state}</span></dd>
            <dt>协作</dt><dd>${item.mode} · ${item.steps} 步</dd>
            <dt>执行器</dt><dd>${item.clients.join(' / ')||'未单列'}</dd>
          </dl>
        </div>
      </aside>
      <div class="history"><h2>同阶段的其他记录</h2>
        <div class="flat">${sessions.filter(s=>phase(s)[0]===name&&s!==item).map(sessionRow).join('')}</div>
      </div>
    </div>`
}

function sessionRow(item) {
  return `<a class="item-row" href="#tickets/${item.id}">
    <span class="mono">${item.id}</span>
    <span class="row-desc"><strong>${item.text}</strong>
    <small>${item.date} · ${item.job?'开发作业 · ':''}${item.mode} · ${item.steps} 步 · ${usage(item)}</small></span>
    <span class="badge ${colors[item.state]}">${item.state}</span>
  </a>`
}

function matches(item,f) {
  if (f==='开发作业') return item.job
  return f==='全部'||item.state===f
}

export function renderSessions(view,id) {
  const item=sessions.find(s=>s.id===id.toUpperCase())
  if (item) return sessionDetail(view,item)
  document.title='早期 Hub 运行 · SayHi AI'
  view.innerHTML=`
    <div class="page-head">
      <div class="eyebrow"><span class="dot"></span>公开快照 <i></i> 2026.12.16 — 12.24</div>
      <div class="section-heading"><h1>工单档案</h1><a href="sessions.csv" download class="inline">下载 CSV ↓</a></div>
      ${catalogs('runs')}
      <p>71 次内部运行包含 18 份开发作业，按运行去重。运行完成只表示该轮协作结束，不代表已审批或已合入。</p>
    </div>
    <div class="filter-bar">
      <div class="search"><span aria-hidden="true"></span><input aria-label="搜索早期记录" type="search" placeholder="搜索主题、角色、执行器或 R 编号"></div>
    </div>
    <div class="filter-options">
      <div class="states">${filters.map(s=>`<button type="button" data-category="${s}">${s} <small>${sessions.filter(t=>matches(t,s)).length}</small></button>`).join('')}</div>
      <span id="resultCount" role="status"></span>
    </div>
    <div class="results flat"></div>`
  const field=view.querySelector('input')
  field.value=state.query
  function refresh() {
    const q=state.query.trim().toLowerCase()
    const selected=sessions.filter(s=>matches(s,state.filter) &&
      [s.id,s.text,phase(s)[0],s.mode,s.state,s.date,...s.clients].join(' ').toLowerCase().includes(q))
    view.querySelector('#resultCount').textContent=selected.length+' 次运行'
    view.querySelector('.results').innerHTML=selected.map(sessionRow).join('')||'<div class="blank">没有匹配的运行。请修改关键词或重新选择条件。</div>'
    view.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===state.filter)))
  }
  field.oninput=()=>{state.query=field.value;refresh()}
  view.querySelectorAll('[data-category]').forEach(b=>{b.onclick=()=>{state.filter=b.dataset.category;refresh()}})
  refresh()
}
