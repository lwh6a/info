import { archive } from './archive.js'
import { date, releaseGuide, sum as total } from './catalog.js'
import { catalogs, renderSessions } from './history.js'

const all = archive.flatMap(group => group.items)
const n = value => value == null ? '未上报' : value.toLocaleString('zh-CN')
const github = 'https://github.com/lwh6a/sayhi-ai'
const filter = {query:'', state:'全部', flat:false}
const count = state => all.filter(i=>state === '已归档' ? i.archived : i.state === state).length
const states = ['全部','已同意','等待记录','讨论完成','已归档']
const categories = {'已同意':'mint','讨论完成':'violet','执行失败':'pink','复核退回':'orange','等待记录':'muted'}

function badge(item) {
  return `<span class="badge ${categories[item.state]}">${item.archived?'已归档 · ':''}${item.state}</span>`
}
function itemRow(item, selected) {
  return `<a class="item-row" href="#tickets/${item.id}" ${selected?'aria-current="page"':''}>
    <span class="mono">${item.id}</span>
    <span class="row-desc"><strong>${item.text}</strong>
      <small>${item.date} · 执行 ${item.unmeasured?'未上报':n(item.work)+' Token'}${item.dispatch!=null?' · 调度 '+n(item.dispatch)+' Token':''}${item.unknown?' · '+item.unknown+' 条未上报':''}</small></span>
    ${badge(item)}
  </a>`
}

function groupRow(group, matches) {
  const item=group.items[0]
  const matchedChild = !matches.includes(item) && matches[0]
  return `<a class="record" href="#tickets/${matchedChild ? matchedChild.id : group.id}">
    <span class="record-top"><span class="mono">${group.id} <b>/</b> ${group.tag}</span>
      ${group.id==='H-12'?'<span class="badge orange">含 3 条归档</span>':badge(item)}</span>
    <h3>${group.title}</h3>
    <p>${matchedChild ? '匹配 ' + matchedChild.id + ' · ' + matchedChild.text : group.impact}</p>
    <span class="record-foot"><span>${group.release ? group.release+' 合入' : item.date} · ${group.items.length} 张工单</span><span>查看详情 ↗</span></span>
  </a>`
}

function list(view) {
  document.title = '工单档案 · SayHi AI'
  view.innerHTML = `
    <div class="page-head">
      <div class="eyebrow"><span class="dot"></span>公开档案 <i></i> ${date}</div>
      <div class="section-heading"><h1>工单档案</h1><a href="tickets.csv" download class="inline">下载 CSV ↓</a></div>
      ${catalogs('orders')}
      <p>${all.length} 张工单，${archive.length} 组需求。${count('已同意')} 张已同意，${count('已归档')} 张归档保留原结果。“等待记录”包括历史修订，不需要再次审批。</p>
    </div>
    <div class="filter-bar">
      <div class="search"><span aria-hidden="true"></span><input type="search" aria-label="搜索工单" placeholder="搜索 SH-06、补丁短摘要、文件名或关键词" autocomplete="off"></div>
      <div class="switch">
        <button type="button" data-flat="false">按需求</button>
        <button type="button" data-flat="true">逐张看</button>
      </div>
    </div>
    <div class="filter-options">
      <div class="states">${states.map(s=>`<button type="button" data-state="${s}">${s} <small>${s==='全部'?all.length:count(s)}</small></button>`).join('')}</div>
      <span id="resultCount" role="status"></span>
    </div>
    <div class="results"></div>`
  const field=view.querySelector('input')
  field.value=filter.query
  const results=view.querySelector('.results')
  function refresh() {
    let length=0
    const items=[]
    const q=filter.query.trim().toLowerCase()
    for (const group of archive) {
      const common=[group.title,group.tag,group.impact,group.change,group.commit,group.guide,...(group.files||[]).map(f=>f[0])].join(' ').toLowerCase()
      const matches=group.items.filter(item=>{
        if (filter.state==='已归档' && !item.archived) return false
        if (!['全部','已归档'].includes(filter.state) && filter.state!==item.state) return false
        return common.includes(q) || [item.id,item.date,item.state,item.text,item.patch,item.archived?'已归档':''].join(' ').toLowerCase().includes(q)
      })
      length+=matches.length
      if (!matches.length) continue
      items.push(filter.flat ? matches.map(item=>itemRow(item,false)).join('') : groupRow(group,matches))
    }
    results.className='results '+(filter.flat?'flat':'cards')
    results.innerHTML=items.join('')||'<div class="blank"><h3>没有匹配的工单</h3><p>试试“预算”“断线”或补丁短摘要。</p><button type="button" class="button">清空筛选</button></div>'
    if (!items.length) results.querySelector('button').onclick=()=>{
      field.value=filter.query=''
      filter.state='全部'
      refresh()
      field.focus()
    }
    view.querySelector('#resultCount').textContent=items.length+' 组 · '+length+' 张'
    view.querySelectorAll('[data-state]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.state===filter.state)))
    view.querySelectorAll('[data-flat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.flat===String(filter.flat))))
  }
  field.oninput=()=>{filter.query=field.value;refresh()}
  view.querySelectorAll('[data-state]').forEach(b=>{b.onclick=()=>{filter.state=b.dataset.state;refresh()}})
  view.querySelectorAll('[data-flat]').forEach(b=>{b.onclick=()=>{filter.flat=b.dataset.flat==='true';refresh()}})
  refresh()
}

function files(group) {
  if (!group.commit) return ''
  return `<details class="files">
    <summary>公开提交涉及的文件 <span>${group.files.length} 个</span></summary>
    ${group.files.map(([path, add, remove, summary])=>`
      <a href="${github}/${summary || !add ? 'commit/'+group.commit : 'blob/'+group.commit+'/'+path}" target="_blank" rel="noopener">
        <span><small>${summary?'已隐藏文件名':path.split('/')[0]}</small>${path.split('/').pop()} ↗</span>
        <span>${add==null?'二进制文件':`<ins>+${n(add)}</ins> <del>−${n(remove)}</del>`}</span>
      </a>`).join('')}
    </details>`
}

function stats(group, item) {
  const sums = group.items.length>1
  const unknown = total(group,'unknown')
  const hasDispatch = group.items.some(i=>i.dispatch!=null)
  const diffs = item.diff
  return `<aside class="stats paper">
    <h2>${sums?'整组':'本单'}用量 <small>Token</small></h2>
    <div class="meter"><span>模型执行</span><strong>${group.items.every(it=>it.unmeasured)?'未上报':n(total(group,'work'))}</strong></div>
    <div class="meter"><span>Codex 调度</span><strong>${hasDispatch?n(total(group,'dispatch')):'无调度记录'}</strong></div>
    <p>${sums?'含组内 '+group.items.length+' 张工单。':''}${unknown?'另有 '+unknown+' 条用量未上报。':''}按已记录回执统计，缓存不重复相加。实际计费以供应商账单为准。</p>
    <a class="inline" href="#guide/budget">如何看用量 →</a>
    <div class="stats-detail">
      <h3>${item.id} · 当前选中</h3>
      <p>${item.text}</p>
      <dl>
        <dt>记录状态</dt><dd>${badge(item)}</dd>
        <dt>创建日期</dt><dd>${item.date}</dd>
        ${sums?`<dt>本单执行</dt><dd>${item.unmeasured?'未上报':n(item.work)}</dd><dt>本单调度</dt><dd>${item.dispatch!=null?n(item.dispatch):'无调度记录'}</dd>`:''}
        ${item.patch?`<dt>补丁摘要</dt><dd><code>${item.patch}</code></dd>`:''}
        ${diffs?`<dt>补丁范围</dt><dd>${diffs[0]} 个文件</dd><dt>变更行</dt><dd><ins>+${n(diffs[1])}</ins> <del>−${n(diffs[2])}</del></dd>`:''}
      </dl>
    </div>
  </aside>`
}

function detail(view,group,item) {
  document.title=item.id+' · '+group.title+' · SayHi AI'
  view.innerHTML=`
    <div class="breadcrumb"><a class="inline" href="#tickets">← 所有工单</a><span>${group.tag} / ${item.id}</span></div>
    <div class="detail-layout">
      <div class="story">
        <span class="issue-id yellow">${group.id}</span>
        ${group.release ? `<span class="release-proof">已同意 · ${group.release} 合入 main</span>` : ''}
        <h1>${group.title}</h1>
        <p class="lead">${group.impact}</p>
        <h2>${group.commit?'改了什么':'记录要点'}</h2><p>${group.change}</p>
        <div class="actions">
          ${group.commit?`<a class="button primary" href="${github}/commit/${group.commit}" target="_blank" rel="noopener">查看代码 · ${group.commit.slice(0,7)} ↗</a>`:''}
          <a class="button" href="#guide/${group.release?releaseGuide(group):group.guide}">${group.release?'本版配置与核对':'相关教程'} →</a>
          ${group.release && group.guide!=='site' ? `<a class="inline" href="#guide/${group.guide}">基础教程 →</a>` : ''}
          ${group.id==='SH-06'?'<a class="inline" href="#home">回放 SH-06 ↗</a>':''}
        </div>
      </div>
      ${stats(group,item)}
      <div class="history">
        ${files(group)}
        <div class="section-heading"><h2>工单记录</h2><span>${group.items.length} 张</span></div>
        ${group.items.length>1?'<p>点选记录查看本单用量。子单保留原状态，审批以对应的补丁为准。</p>':''}
        <div class="flat">${group.items.map(i=>itemRow(i,i===item)).join('')}</div>
        <a class="inline bottom-link" href="#tickets">← 回到工单档案</a>
      </div>
    </div>`
}

export function renderTickets(view,id) {
  if (!id) return list(view)
  if (id==='runs'||/^R-\d{2}$/i.test(id)) return renderSessions(view,id)
  const group=archive.find(g=>g.items.some(i=>i.id===id.toUpperCase()))
  if (!group) {
    view.innerHTML='<div class="blank"><h2>没有找到这张工单</h2><a class="inline" href="#tickets">返回工单档案 →</a></div>'
    return
  }
  detail(view,group,group.items.find(i=>i.id===id.toUpperCase()))
}
