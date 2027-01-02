'use strict';

const byId = id => document.getElementById(id);
const number = n => String(n).padStart(2,'0');
const sections = {
  setup: {title:'配置流程', description:'以下步骤适用于 SayHi Code 0.12.2 桌面客户端。浏览器练习可直接打开在线工作台。', items:setup},
  tickets: {title:'SayHi Code 研发工单', description:'根据研发讨论和版本记录整理。SC 编号用于检索，记录每项需求的设计取舍和验收条件。', items:codeTickets}
};
const links = {
  lesson:unit => 'atlas/#learn/' + number(unit.id) + (unit.id === 1 ? '/1' : ''),
  topic:(unit,i) => 'notes/map/#lesson-' + unit.id + '-' + (i+1),
  lab:lab => 'atlas/#run/' + number(lab.id),
  track:track => 'atlas/#pi/' + track.id + '/1'
};
const escapeHTML = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const page = byId('page');
const home = byId('home');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const frames = [
  ['发送问题','SayHi Code 前端通过预加载桥把问题交给主进程。','input','M111 108h78',2],
  ['启动 Pi 循环','创建 Agent 后调用 prompt。runLoop 进入内层 while，准备首次请求。','core','M220 97a24 15 0 1 1 48 0a24 15 0 1 1-48 0',2],
  ['请求模型','第一次走到 L251，模型看到问题、文件节选和工具声明。','model','M292 97 376 55h38',4],
  ['分派调用','Pi 从模型回复中读到 search_source 和关键词 setStatus。','core','M414 55h-38L292 97',5],
  ['执行搜索','SayHi Code 在授权范围内找到文件第 87 行。','tool','M292 116 376 158h38',6],
  ['回填再问','Pi 把结果写入消息，回到同一行 L251 再问模型。','model','M414 158h-38L292 116M292 97 376 55h38',7],
  ['停止与回复','这次没有新动作。界面显示赋值位置，是否落库还需核实。','input','M414 55h-38L292 97M189 108h-78',8]
];
let frame = 0;
let timer;
let autoPlay = !motion.matches;
const controls = frames.map(([label], index) => {
  const button = document.createElement('button');
  button.setAttribute('aria-label', '第 ' + (index+1) + ' 步，' + label);
  button.title = label;
  button.addEventListener('click', () => { pauseLoop(); showFrame(index); });
  byId('scrub').append(button);
  return button;
});
function showFrame(index) {
  frame = index % frames.length;
  const [title, detail, node, path, part] = frames[frame];
  byId('step-link').href = 'atlas/#learn/01/' + part;
  byId('stage').textContent = title;
  byId('detail').textContent = detail;
  byId('count').textContent = number(frame + 1) + ' / ' + number(frames.length);
  byId('active-edge').setAttribute('d',path);
  document.querySelectorAll('.node').forEach(el => el.classList.toggle('hot',el.dataset.node === node));
  controls.forEach((el,i) => {
    el.classList.toggle('seen',i < frame);
    el.setAttribute('aria-pressed',String(i === frame));
  });
}
function updateLoop() {
  clearInterval(timer);
  const running = autoPlay && !home.hidden && !document.hidden && !byId('finder').open;
  if (running) timer = setInterval(() => showFrame(frame+1),3600);
  byId('loop').classList.toggle('running',running);
  byId('play').textContent = autoPlay ? 'Ⅱ' : '▶';
  byId('play').setAttribute('aria-label',autoPlay ? '暂停动画' : '播放动画');
}
function pauseLoop() {
  autoPlay = false;
  updateLoop();
}
byId('step-link').addEventListener('pointerenter',pauseLoop);
byId('step-link').addEventListener('focus',pauseLoop);
byId('play').onclick = () => { autoPlay = !autoPlay; updateLoop(); };
byId('next').onclick = () => { pauseLoop(); showFrame(frame+1); };
document.addEventListener('visibilitychange',updateLoop);
motion.addEventListener('change',pauseLoop);

function resumeLesson() {
  let route;
  try { route = localStorage.getItem('sayhi-code.lesson'); } catch { return; }
  if (!route || !/^(?:\d\d(?:\/\d+)?|01\/2\/(?:input|bridge|main|create|prompt|args|while))$/.test(route)) return;
  const lesson = catalog.units[Number(route.slice(0,2)) - 1];
  if (!lesson) return;
  const resume = byId('resume');
  resume.href = 'atlas/#learn/' + route;
  const [,section,point] = route.split('/');
  const part = lesson.id === 1 && (catalog.callPoints[point] || catalog.firstParts[Number(section) - 1]);
  resume.textContent = '继续阅读 · ' + route.slice(0,2) + ' ' + lesson.title + (part ? ' / ' + part : '') + ' →';
  resume.hidden = false;
}

function heading(title, description, action) {
  return '<div class="page-top"><div><h1>' + title + '</h1><p>' + description + '</p></div>' + action + '</div>';
}
function courseRow(id, title, hint, badge, href) {
  return '<a class="line" href="' + href + '"><span class="num">' + number(id) +
    '</span><strong>' + escapeHTML(title) + '</strong><span class="hint">' + escapeHTML(hint) +
    '</span><span class="tag">' + badge + '</span><span class="arrow">↗</span></a>';
}
function lessonRow(unit) {
  const row = '<div class="lab-row">' +
    courseRow(unit.id,unit.title,unit.need,'P'+unit.priority,links.lesson(unit)) +
    '<a class="tag" href="#courses/case-' + number(unit.id) + '" aria-label="第 ' + number(unit.id) + ' 课工程案例与验收">案例与验收 →</a></div>';
  if (!unit.topics) return row;
  const items = unit.topics.map((title,i) =>
    '<a href="' + links.topic(unit,i) + '">' + unit.id + '.' + (i+1) + ' ' + escapeHTML(title) + ' ↗</a>');
  return row + '<nav class="pill-row course-topics" aria-label="第 ' + unit.id + ' 课专题规划">' + items.join('') + '</nav>';
}
function labRow(lab) {
  const id = number(lab.id);
  return '<div class="lab-row">' + courseRow(lab.id,lab.name,lab.need,'动图',links.lab(lab)) +
    '<a class="tag" href="https://code.lwh6a.com/#lab/' + id + '" target="_blank" rel="noopener noreferrer" ' +
    'aria-label="在线练习 · 实战 ' + id + ' ' + escapeHTML(lab.name) + '">在线练习 ↗</a></div>';
}
function courses(filter) {
  const item = engineeringCases.find(c=>filter==='case-'+number(c.id));
  if (item) return casePage(item);
  const options = {all:'全部 24 课', core:'核心 P0', cases:'工程案例与验收', labs:'13 个项目实战', pi:'10 个 Pi 专题'};
  if (!Object.hasOwn(options,filter)) filter = 'all';
  const pills = Object.entries(options).map(([key,title]) =>
    '<a href="#courses/' + key + '"' + (filter === key ? ' aria-current="page"' : '') + '>' + title + '</a>');
  let html = filter==='cases'
    ? heading('24 课工程案例','从产品中遇到的问题出发，比较两条路径，核对 72 个验收点。第 01–04 课还能在工作台动手实验。','<a class="primary" href="#courses/case-01">从第 01 课开始 →</a>')
    : heading('课程地图','从单体内核开始。每课都能看源码、对照工程案例和检查结论。第 01–04 课有工作台回放和动手演练。13 个项目实战单独编号。','<a class="secondary" href="atlas/#guide/base">交互式大纲 ↗</a>');
  html += '<nav class="pill-row" aria-label="课程分类">' + pills.join('') + '<a href="notes/map/">文字大纲 ↗</a></nav>';
  if (filter==='cases') {
    for (const group of catalog.groups) {
      const rows = catalog.units.filter(u=>u.group===group.id).map(u=>{
        const c = engineeringCases[u.id-1];
        return courseRow(c.id,c.name,c.headline,c.id<=4?'动手演练':'案例推演','#courses/case-'+number(c.id));
      });
      html += '<div class="group"><h2>' + group.id + '　' + group.name + '<small>' + group.scope + '</small></h2>' + rows.join('') + '</div>';
    }
    return html;
  }
  if (filter === 'labs') {
    return html + '<div class="group"><h2>项目实战 <small>点课名看动图，点「在线练习」在工作台中选择模型并对话。</small></h2>' +
      catalog.labs.map(labRow).join('') + '</div>';
  }
  if (filter === 'pi') {
    return html + '<div class="group"><h2>Pi 运行机制 <small>接口、消息与生命周期</small></h2>' +
      catalog.tracks.map((t,i) => courseRow(i+1,t.label,t.name,'专题',links.track(t))).join('') + '</div>';
  }
  for (const group of catalog.groups) {
    const units = catalog.units.filter(u => u.group === group.id && (filter !== 'core' || u.priority === 0));
    if (!units.length) continue;
    html += '<div class="group"><h2>' + group.id + '　' + group.name + '<small>' + group.scope + '</small></h2>' +
      units.map(lessonRow).join('') + '</div>';
  }
  return html;
}
function handbook(section, id) {
  const {title,description,items} = sections[section];
  const index = Math.max(0,items.findIndex(item => item.id === id));
  const current = items[index];
  const address = item => '#' + section + '/' + item.id;
  const label = (item,i) => section === 'setup' ? number(i+1) : item.id.toUpperCase();
  const menu = items.map((item,i) =>
    '<a href="' + address(item) + '"' + (i === index ? ' aria-current="page"' : '') +
    '><span class="label">' + label(item,i) + '</span>' + item.title + '</a>').join('');
  const options = items.map((item,i) =>
    '<option value="' + address(item) + '"' + (i === index ? ' selected' : '') + '>' +
    label(item,i) + '　' + item.title + '</option>').join('');
  const action = section === 'setup' ? '<a class="secondary" href="atlas/#grow/all">查看完整架构 ↗</a>' :
    '<a class="secondary" href="#courses/labs">查看项目实战 →</a>';
  const previous = items[index - 1], next = items[index + 1];
  const body = current.steps || current.choices;
  return heading(title,description,action) +
    '<div class="book"><nav class="contents" aria-label="' + title + '">' + menu +
    '<select id="selector" aria-label="切换条目">' + options + '</select></nav>' +
    '<article class="article"><span class="label">' + label(current,index) + '　/　' + items.length + '</span>' +
    '<h2>' + current.title + '</h2><p class="lede">' + escapeHTML(current.intro) + '</p>' +
    '<h3>' + (current.steps ? '操作步骤' : '处理方案') + '</h3><ol>' +
    body.map(step => '<li>' + escapeHTML(step) + '</li>').join('') + '</ol>' +
    (current.command ? '<pre><code>' + escapeHTML(current.command) + '</code></pre>' : '') +
    '<div class="check"><b>' + (current.steps ? '如何确认' : '验收条件') + '</b>' + escapeHTML(current.check) + '</div>' +
    '<div class="article-links">' + current.links.map(([name,url]) => '<a href="' + url + '">' + name + '</a>').join('') +
    '</div><nav class="pager" aria-label="前后条目"><span>' +
    (previous ? '<a href="' + address(previous) + '">← ' + previous.title + '</a>' : '') + '</span>' +
    (next ? '<a href="' + address(next) + '">' + next.title + ' →</a>' : '<a href="#home">回到总览 ↑</a>') +
    '</nav></article></div>';
}
function route() {
  clearInterval(caseTimer);
  caseTimer=undefined;
  const [key, sub] = location.hash.slice(1).toLowerCase().split('/');
  const section = Object.hasOwn(sections,key) || key === 'courses' ? key : 'home';
  const oldScroll = page.querySelector('.contents')?.scrollTop || 0;
  home.hidden = section !== 'home';
  page.hidden = !home.hidden;
  document.querySelectorAll('#tabs a').forEach(link => {
    if (link.hash === '#' + section) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  if (section === 'home') {
    page.replaceChildren();
    resumeLesson();
  } else {
    page.innerHTML = section === 'courses' ? courses(sub) : handbook(section,sub);
    if (byId('case-board')) bindCase();
    const selector = byId('selector');
    if (selector) {
      selector.onchange = () => { location.hash = selector.value; };
      const nav = selector.parentElement;
      const active = nav.querySelector('[aria-current]');
      nav.scrollTop = oldScroll;
      if (active.offsetTop < nav.scrollTop || active.offsetTop+active.offsetHeight > nav.scrollTop+nav.clientHeight) {
        nav.scrollTop = active.offsetTop - nav.clientHeight / 3;
      }
    }
  }
  document.title = section === 'home' ? 'SayHi Code · 研发 Agent 实战指南' :
    (page.querySelector('.case-page h1, article h2') || page.querySelector('h1')).textContent + ' · SayHi Code';
  if (key !== 'content') window.scrollTo(0,0);
  updateLoop();
}

const searchIndex = [
  ['动态图','完整项目架构','模块关系 项目搭建图','atlas/#grow/all'],
  ['动态图','Pro 与 Air 双机接管时间线','分布式 租约 共享队列','cluster/#take/map/5'],
  ['课程','第一课文字讲义','Agent Loop 最小闭环 search_source','notes/loop/'],
  ['课程','三个框架对照','Pi Deep Agents DeepSeek Harness','atlas/#compare/loop'],
  ['项目实战','13 个在线练习','浏览器 工作台 选择模型 对话','#courses/labs'],
  ['案例','24 课工程案例与验收','WorkBuddy 问题复盘 动手演练','#courses/cases'],
  ...engineeringCases.map(c => ['案例 '+number(c.id), c.headline,
    [c.name,'WorkBuddy',c.version,c.signal,c.scene,c.prompt,c.keep].join(' '),'#courses/case-'+number(c.id)]),
  ...catalog.units.map(u => ['第 '+number(u.id)+' 课',u.title,[u.need,u.keywords,catalog.groups.find(g=>g.id===u.group).scope].join(' '),links.lesson(u)]),
  ...catalog.units.flatMap(u => (u.topics || []).map((title,i) =>
    ['专题 '+u.id+'.'+(i+1),title,u.title,links.topic(u,i)])),
  ...catalog.labs.map(l => ['实战 '+number(l.id),l.name,l.need,links.lab(l)]),
  ...catalog.tracks.map(t => ['Pi 运行专题',t.label,t.name,links.track(t)]),
  ...Object.entries(sections).flatMap(([key,s]) => s.items.map(item => [
    s.title+' '+(key === 'setup' ? '' : item.id.toUpperCase()),item.title,
    [item.intro,...(item.steps||item.choices),item.check].join(' '),'#'+key+'/'+item.id
  ]))
];
const finder = byId('finder');
const query = byId('query');
const normalize = s => s.toLowerCase().replace(/[\s_-]/g,'');
function search() {
  const words = query.value.trim().split(/\s+/).map(normalize);
  const matches = searchIndex.filter(([type,name,summary]) => {
    const haystack = normalize(type + name + summary);
    return words.every(word=>haystack.includes(word));
  });
  if (words[0]) matches.sort((a,b) => score(b) - score(a));
  function score(item){return words.filter(w => normalize(item[0]+item[1]).includes(w)).length;}
  byId('results').innerHTML = matches.length ? matches.map(([type,name,,href]) =>
    '<a href="' + href + '"><small>' + escapeHTML(type) + '</small>' + escapeHTML(name) + '</a>').join('') :
    '<p>没有找到相关条目。试试「审批」「Runtime」或「SC-03」。</p>';
  byId('results').scrollTop = 0;
}
function openSearch() {
  if (finder.open) return;
  query.value = '';
  search();
  finder.showModal();
  query.focus();
  updateLoop();
}
byId('find').onclick = openSearch;
byId('close').onclick = () => finder.close();
finder.addEventListener('close',updateLoop);
finder.addEventListener('click',e => {
  if (e.target.closest('a') || e.target === finder) finder.close();
});
query.addEventListener('input',search);
query.addEventListener('keydown',e => {
  if (e.isComposing) return;
  const top = byId('results').querySelector('a');
  if (e.key === 'Enter') {
    e.preventDefault();
    top?.click();
  }
  if (e.key === 'ArrowDown') { e.preventDefault(); top?.focus(); }
});
document.addEventListener('keydown',e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openSearch();
  }
});
let caseTimer;
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',resumeLesson);
showFrame(0);
route();

// 工程案例只用公开样例。主线课、工作台实录和原来的项目实战各自保留原入口。
function casePage(c) {
  const id = number(c.id);
  const unit = catalog.units[c.id-1];
  const back = c.id>1 ? `<a href="#courses/case-${number(c.id-1)}">← 上一课</a>` : '';
  const next = c.id<engineeringCases.length ? `<a href="#courses/case-${number(c.id+1)}">下一课 · ${escapeHTML(catalog.units[c.id].title)} →</a>` : '';
  const steps = c.normal.map((label,i)=>`
    <button type="button" class="case-step" aria-pressed="false">
      <small>${number(i+1)}</small><span>${escapeHTML(label)}</span><span>${escapeHTML(c.changed[i])}</span>
    </button>`).join('');
  const checks = c.checks.map(text=>`<label><input type="checkbox"><span>${escapeHTML(text)}</span></label>`).join('');
  const replay = c.id===1 ? 'trace/01' : 'learn/'+id;
  return `<article class="case-page">
    <nav class="case-nav" aria-label="工程案例导航"><a href="#courses/cases">← 全部工程案例</a>
      <a href="${links.lesson(unit)}">第 ${id} 课 · ${escapeHTML(c.name)} ↗</a></nav>
    <div class="page-top">
      <div><h1>${escapeHTML(c.headline)}</h1><p>${escapeHTML(c.scene)}</p></div>
      <a class="primary" href="https://code.lwh6a.com/#case/${id}" target="_blank" rel="noreferrer">${c.id<=4?'去工作台动手演练':'在工作台看推演'} ↗</a>
    </div>
    <section class="case-board" id="case-board">
      <div class="case-nav"><h2>两条路径，逐步对照</h2>
        <button type="button" id="case-play">播放对照</button></div>
      <div class="case-track"><div class="case-label"><small>步骤</small><span>原路径</span><span>改变条件</span></div>${steps}</div>
      <p class="case-question"><b>先想一想</b>${escapeHTML(c.prompt)}</p>
    </section>
    <div class="case-columns">
      <section>
        <h2>从哪里开始不同？</h2><p>${escapeHTML(c.why)}</p>
        <h3>在 SayHi Code 中怎样处理</h3><p>${escapeHTML(c.action)}</p>
        <div class="article-links">
          <a href="atlas/#learn/${id}/${c.part}">看源码 · ${escapeHTML(c.ref)}</a>
          ${c.id<=4?`<a href="https://code.lwh6a.com/#${replay}" target="_blank" rel="noreferrer">在工作台回放</a>`:''}
          ${c.id===19?'<a href="notes/map/#lesson-19">第 19 课四个专题</a>':''}
        </div>
      </section>
      <section class="case-checks">
        <div class="case-nav"><h2>逐项验收</h2><output id="case-count" aria-live="polite">0 / 3</output></div>
        ${checks}
        <p><b>带回项目</b>　${escapeHTML(c.keep)}</p>
      </section>
    </div>
    <p class="case-source">产品线索来自 <a href="https://www.codebuddy.cn/docs/workbuddy/Changelog" target="_blank" rel="noreferrer">WorkBuddy ${escapeHTML(c.version)} ↗</a> · ${escapeHTML(c.signal)}。情景、对照图和处理建议由 SayHi Code 课程设计。此页为教学推演，不执行真实任务，勾选仅在当前页有效。</p>
    <nav class="case-nav case-bottom" aria-label="翻课">${back}<a href="#courses/cases">24 课目录</a>${next}</nav>
  </article>`;
}

function bindCase() {
  const columns = [...page.querySelectorAll('.case-step')];
  const play = byId('case-play');
  let active = 0;
  function show(index) {
    active = index;
    columns.forEach((column,i)=>column.setAttribute('aria-pressed',String(i===index)));
  }
  function stop() {
    clearInterval(caseTimer);
    caseTimer=undefined;
    play.textContent = active===columns.length-1 ? '重新播放' : '播放对照';
  }
  show(0);
  columns.forEach((column,i)=>column.onclick=()=>{show(i);stop();});
  play.onclick=()=>{
    if (caseTimer) return stop();
    if (active===columns.length-1) show(0);
    play.textContent='暂停';
    caseTimer=setInterval(()=>{
      show(active+1);
      if (active===columns.length-1) stop();
    },1800);
  };
  const checks=page.querySelector('.case-checks');
  checks.onchange=()=>{
    byId('case-count').textContent=checks.querySelectorAll('input:checked').length+' / 3';
  };
}
