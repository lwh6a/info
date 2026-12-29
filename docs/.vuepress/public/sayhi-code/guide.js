'use strict';

const byId = id => document.getElementById(id);
const number = n => String(n).padStart(2,'0');
const sections = {
  setup: {title:'配置流程', description:'按使用顺序整理。实际操作在本地客户端完成，下面的步骤以 SayHi Code 0.12.2 为准。', items:setup},
  tickets: {title:'SayHi Code 研发工单', description:'根据研发讨论和版本记录整理。SC 编号用于检索，记录每项需求的设计取舍和验收条件。', items:codeTickets},
  'sayhi-ai': {title:'SayHi AI 工单摘要', description:'独立的 Agent 管理平台。以下沿用 SH 原编号，展示脱敏后的方案与验收方法，不展示实时状态。', items:platformTickets}
};
const links = {
  lesson:unit => 'atlas/#learn/' + number(unit.id) + (unit.id === 1 ? '/1' : ''),
  lab:lab => 'atlas/#run/' + number(lab.id),
  track:track => 'atlas/#pi/' + track.id + '/1'
};
const escapeHTML = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const page = byId('page');
const home = byId('home');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const frames = [
  ['发送问题','客户端把本次需求和授权范围交给 Agent。','input','M111 108h78'],
  ['第一次请求','模型收到问题、代码节选和可调用的工具。','model','M292 97 376 55h38'],
  ['请求搜索','模型返回要执行的工具名和参数 setStatus。','core','M414 55h-38L292 97'],
  ['本机执行','search_source 只在授权范围内查找。','tool','M292 116 376 158h38'],
  ['带着证据再问','第 87 行回填到消息里，模型据此组织答案。','model','M414 158h-38L292 116M292 97 376 55h38'],
  ['回复会话','找到 setStatus(PAID)，是否落库还需核实。','input','M414 55h-38L292 97M189 108h-78']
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
  const [title, detail, node, path] = frames[frame];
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
byId('play').onclick = () => { autoPlay = !autoPlay; updateLoop(); };
byId('next').onclick = () => { pauseLoop(); showFrame(frame+1); };
document.addEventListener('visibilitychange',updateLoop);
motion.addEventListener('change',pauseLoop);

function resumeLesson() {
  let route;
  try { route = localStorage.getItem('sayhi-code.lesson'); } catch { return; }
  if (!route || !/^\d\d(?:\/\d+)?$/.test(route)) return;
  const lesson = catalog.units[Number(route.slice(0,2)) - 1];
  if (!lesson) return;
  const resume = byId('resume');
  resume.href = 'atlas/#learn/' + route;
  resume.textContent = '继续阅读 · ' + route.slice(0,2) + ' ' + lesson.title + ' →';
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
function courses(filter) {
  const options = {all:'全部 24 课', core:'核心 P0', labs:'13 个项目实战', pi:'10 个 Pi 专题'};
  if (!Object.hasOwn(options,filter)) filter = 'all';
  const pills = Object.entries(options).map(([key,title]) =>
    '<a href="#courses/' + key + '"' + (filter === key ? ' aria-current="page"' : '') + '>' + title + '</a>');
  let html = heading('课程地图','先学单体内核，再看项目如何扩展。第 01 课是完整精讲，02–24 是分模块导读。项目实战单独编号。','<a class="secondary" href="atlas/#guide/base">交互式大纲 ↗</a>');
  html += '<nav class="pill-row" aria-label="课程分类">' + pills.join('') + '<a href="notes/map/">文字大纲 ↗</a></nav>';
  if (filter === 'labs') {
    return html + '<div class="group"><h2>项目实战 <small>沿用历史案例编号</small></h2>' +
      catalog.labs.map(l => courseRow(l.id,l.name,l.need,'实战',links.lab(l))).join('') + '</div>';
  }
  if (filter === 'pi') {
    return html + '<div class="group"><h2>Pi 运行机制 <small>接口、消息与生命周期</small></h2>' +
      catalog.tracks.map((t,i) => courseRow(i+1,t.label,t.name,'专题',links.track(t))).join('') + '</div>';
  }
  for (const group of catalog.groups) {
    const units = catalog.units.filter(u => u.group === group.id && (filter !== 'core' || u.priority === 0));
    if (!units.length) continue;
    html += '<div class="group"><h2>' + group.id + '　' + group.name + '<small>' + group.scope + '</small></h2>' +
      units.map(u => courseRow(u.id,u.title,u.need,u.id === 1 ? '精讲' : 'P'+u.priority,links.lesson(u))).join('') + '</div>';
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
    section === 'tickets' ? '<a class="secondary" href="#sayhi-ai">SayHi AI 工单 →</a>' :
    '<a class="secondary" href="#tickets">SayHi Code 工单 →</a>';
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
    (page.querySelector('article h2') || page.querySelector('h1')).textContent + ' · SayHi Code';
  if (key !== 'content') window.scrollTo(0,0);
  updateLoop();
}

const searchIndex = [
  ['动态图','完整项目架构','模块关系 项目搭建图','atlas/#grow/all'],
  ['动态图','Pro 与 Air 双机接管时间线','分布式 租约 共享队列','cluster/#take/map/5'],
  ['课程','第一课文字讲义','Agent Loop 最小闭环 search_source','notes/loop/'],
  ['课程','三个框架对照','Pi Deep Agents DeepSeek Harness','atlas/#compare/loop'],
  ...catalog.units.map(u => ['第 '+number(u.id)+' 课',u.title,u.need+' '+catalog.groups.find(g=>g.id===u.group).scope,links.lesson(u)]),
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
    '<p>没有找到相关条目。试试「审批」「Runtime」或「SH-03」。</p>';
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
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',resumeLesson);
showFrame(0);
route();
