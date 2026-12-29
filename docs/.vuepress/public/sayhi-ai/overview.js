import { latest, releaseGuide, sum } from './catalog.js'

// 每一帧是脱敏后的阶段摘要。回放没有模型请求，也不模拟真实耗时。
const frames = [
  {
    icon: 'brief', name: '需求', color: 'yellow', heading: '先把长任务说清楚',
    text: 'SH-06 要让人打开工单，就知道谁在工作、刚做了什么，以及下一步在等谁。',
    note: '工单目标', link: '#tickets/SH-06'
  },
  {
    icon: 'planner', name: '设计', color: 'violet', heading: 'Neon 把进度放在首屏',
    text: '把当前进展、下一步和版本放在一起。工具调用先收起，想核查时再展开。',
    note: '31,723 Token', link: '#guide/dispatch'
  },
  {
    icon: 'builder', name: '开发', color: 'mint', heading: '在独立副本里实现',
    text: 'Hub 返回进度摘要和新增事件。工作台按顺序拼接主单和修订，翻看旧记录时保留阅读位置。',
    note: '3,791,244 Token', link: '#tickets/SH-06'
  },
  {
    icon: 'reviewer', name: '复核', color: 'pink', heading: '独立复核，六次修订',
    text: '先后修正跨工单刷新、回执匹配和事件排序。每次改动都重新核对对应版本。',
    note: '复核 846,890 · 修订 410,221 Token', link: '#tickets/SH-06.06'
  },
  {
    icon: 'approval', name: '审批', color: 'orange', heading: '人工确认当前补丁',
    text: '最后一版通过独立复核。本人对照变更和回执，确认了补丁 cd3df60c870c。',
    note: '6 个文件 · +3,906 / −162', link: '#guide/approval'
  },
  {
    icon: 'merge', name: '合入', color: 'blue', heading: '代码进入主分支',
    text: 'SH-06 合入 main。现在可以切换复核版本，查看长任务进展，刷新时只获取新增事件。',
    note: 'GitHub · e150305', link: '#tickets/SH-06'
  }
]

const modules = [
  ['接入', 'Web · Bot · SDK', 'yellow', '从工作台、飞书或业务系统提出需求', 'Web 展示过程，飞书 Bot 将获准群消息交给项目 Hub，Spring Boot Starter 把业务调用变成 HTTP 请求。三种入口可以使用同一个 Hub。', 'connect'],
  ['调度', 'Project Hub', 'mint', '一个项目常驻一个 Hub', 'Hub 负责话题、任务、角色分派和用量。业务服务有多个实例时，也可以共用同一套讨论记录。多项目托管时，Platform 负责发现、授权和审批策略。', 'platform'],
  ['角色', 'Agents', 'violet', '产品、后端、QA 各有分工', '产品澄清需求，后端从允许的源码中找依据，QA 给出验收场景。角色资料存放目标、规则与知识，Hub 决定下一轮由谁发言。', 'roles'],
  ['执行', 'Worker · Pi', 'orange', '轮到一个角色才启动执行进程', 'Worker 管理 Pi 调用和会话。Tools 提供受限的源码读取等工具。角色执行完成后释放进程，话题、结果和用量仍由 Hub 保留。', 'models'],
  ['交付', 'CLI · Git', 'pink', '在隔离副本中开发和复核', '外部 CLI 接入 Claude Code、MiniMax Code、Antigravity 等客户端。自主调度有独立的开关与路线，交付的补丁由人确认后再合入。', 'external']
]

let timer
export function stopReplay() {
  clearInterval(timer)
  timer = null
}

function latestRelease(group) {
  if (!group) return ''
  const [files, added, removed] = group.items[0].diff
  const tokens = key => group.items.some(item => item[key] != null && (key !== 'work' || !item.unmeasured))
    ? sum(group, key).toLocaleString('zh-CN') : '未上报'
  const missing = sum(group, 'unknown')
  return `
    <section class="delivery" aria-label="最新交付">
      <div class="delivery-info">
        <div class="eyebrow"><span class="dot"></span>最新交付 <i></i> ${group.release} · main</div>
        <h2><a href="#tickets/${group.id}">${group.id} · ${group.title} ↗</a></h2>
        <div class="delivery-links">
          <a href="#guide/${releaseGuide(group)}">本版配置与核对 →</a>
          <a href="#roadmap">开发进度 →</a>
          <a href="https://github.com/lwh6a/sayhi-ai/commit/${group.commit}" target="_blank" rel="noopener">${group.commit.slice(0,7)} ↗</a>
        </div>
      </div>
      <a class="delivery-data" href="#tickets/${group.id}" aria-label="查看 ${group.id} 的代码变更与用量">
        <div><small>代码 · ${files} 个文件</small><strong><ins>+${added.toLocaleString('zh-CN')}</ins> <del>−${removed.toLocaleString('zh-CN')}</del></strong></div>
        <div><small>执行 Token</small><strong>${tokens('work')}</strong></div>
        <div><small>调度 Token</small><strong>${tokens('dispatch')}</strong></div>
        ${missing ? `<small class="missing">另有 ${missing} 条用量未上报</small>` : ''}
      </a>
    </section>`
}

export function renderOverview(archive) {
  const player = document.querySelector('#player')
  player.innerHTML = `
    <div class="windowbar">
      <span class="lights" aria-hidden="true"><i></i><i></i><i></i></span>
      <a href="#tickets/SH-06">SH-06 <b>·</b> 长任务进展与交接</a>
      <span class="micro">历史回放</span>
    </div>
    <div class="scene">
      ${frames.map((f, i) => `
        <button type="button" class="frame f${i}" data-step="${i}" aria-label="第 ${i+1} 步，${f.name}">
          <svg aria-hidden="true" viewBox="0 0 144 112"><use href="team.svg#${f.icon}"/></svg>
          <span class="${f.color}"><em>0${i+1}</em>${f.name}</span>
        </button>
        ${i<5 ? '<i aria-hidden="true" class="wire w'+i+'"><b></b></i>' : ''}
      `).join('')}
      <span class="loop" aria-hidden="true">修订 ↺</span>
    </div>
    <div class="caption">
      <div class="caption-head"><strong id="frameTitle"></strong><span class="mono" id="frameNum"></span></div>
      <p id="frameText"></p>
      <div class="player-controls">
        <button type="button" id="play" class="play"></button>
        <button type="button" class="skip-btn" aria-label="上一步" id="prev">←</button>
        <button type="button" class="skip-btn" aria-label="下一步" id="next">→</button>
        <a href="#tickets/SH-06" id="frameLink"></a>
      </div>
    </div>`
  let current = 0
  const play = player.querySelector('#play')
  function show(index) {
    current = index
    const frame = frames[index]
    for (const node of player.querySelectorAll('.frame')) {
      node.setAttribute('aria-pressed', String(Number(node.dataset.step) === index))
    }
    player.querySelectorAll('.wire').forEach((wire, n) => {
      wire.classList.toggle('passed', n < index)
      wire.classList.toggle('moving', n === index && Boolean(timer))
    })
    player.querySelector('#frameTitle').textContent = frame.heading
    player.querySelector('#frameText').textContent = frame.text
    player.querySelector('#frameNum').textContent = '0' + (index + 1) + ' / 06'
    player.querySelector('#prev').disabled = index === 0
    player.querySelector('#next').disabled = index === frames.length-1
    player.querySelector('#frameLink').href = frame.link
    player.querySelector('#frameLink').textContent = frame.note + ' ↗'
    play.textContent = timer ? 'Ⅱ 暂停' : index === frames.length - 1 ? '↺ 重播' : index ? '▶ 继续' : '▶ 播放'
  }
  function pauseAt(index) {
    stopReplay()
    show(index)
  }
  play.onclick = () => {
    if (timer) return pauseAt(current)
    if (current === frames.length - 1) current = 0
    timer = setInterval(() => {
      if (current + 1 === frames.length - 1) stopReplay()
      show(current + 1)
    }, 4200)
    show(current)
  }
  player.querySelector('#prev').onclick = () => pauseAt(current - 1)
  player.querySelector('#next').onclick = () => pauseAt(current + 1)
  for (const button of player.querySelectorAll('[data-step]')) {
    button.onclick = () => pauseAt(Number(button.dataset.step))
  }
  show(0)

  const more = document.querySelector('#more')
  const tracks = [
    ['01', '先跑一次群聊', '用自带的笔记示例，看产品、后端和 QA 怎样互相提问。', 'start', 'planner', 'violet'],
    ['02', '接入我的项目', '指定源码、角色和模型。用同一个项目 Hub 接收多处请求。', 'roles', 'builder', 'mint'],
    ['03', '看自动开发过程', '绑定 Codex 窗口，跟踪外部 Agent、复核回执和代码补丁。', 'external', 'reviewer', 'pink']
  ]
  more.innerHTML = `
    ${latestRelease(latest)}
    <section class="block tracks">
      <div class="section-heading"><h2>你想从哪里开始？</h2><a class="inline" href="#guide">全部教程 →</a></div>
      <div class="track-grid">
        ${tracks.map(([n, title, text, slug, icon, color]) => `
          <a class="track ${color}" href="#guide/${slug}">
            <span class="mono">${n} / 教程</span><span class="go" aria-hidden="true">↗</span>
            <svg aria-hidden="true" viewBox="0 0 144 112"><use href="team.svg#${icon}"/></svg>
            <h3>${title}</h3><p>${text}</p>
          </a>`).join('')}
      </div>
    </section>
    <section class="block architecture">
      <div class="section-heading"><h2>项目架构</h2><a class="inline" href="https://github.com/lwh6a/sayhi-ai/blob/main/docs/modules.md" target="_blank" rel="noopener">模块文档 ↗</a></div>
      <div class="paper arch">
        <div class="chain">
          ${modules.map(([name, en, color], i) => `<button class="${color}" data-module="${i}"><span>${name}</span><small>${en}</small></button>`).join('')}
        </div>
        <div class="module-copy"></div>
      </div>
    </section>
    <section class="block latest">
      <div class="section-heading"><h2>最近的六次交付</h2><a class="inline" href="#tickets">全部工单 →</a></div>
      <div class="releases">
        ${archive.slice(0,6).map(g => `<a href="#tickets/${g.id}"><span class="mono">${g.id}</span><strong>${g.title}</strong><small>${g.items.length} 张工单</small><span aria-hidden="true">↗</span></a>`).join('')}
      </div>
      <div class="course-note">
        <a class="inline" href="#tickets/runs">更早的 71 次 Hub 运行 →</a>
        <a class="inline" href="/sayhi-code/#courses">SayHi Code · Agent 源码课程 →</a>
      </div>
    </section>`
  function selectModule(i) {
    const [, , , title, text, slug] = modules[i]
    more.querySelectorAll('[data-module]').forEach((b, n) => b.setAttribute('aria-pressed', String(i === n)))
    more.querySelector('.module-copy').innerHTML = `
      <div><h3>${title}</h3><p>${text}</p></div>
      <a class="inline" href="#guide/${slug}">查看配置 →</a>`
  }
  more.querySelectorAll('[data-module]').forEach((b, i) => { b.onclick = () => selectModule(i) })
  selectModule(1)
}
