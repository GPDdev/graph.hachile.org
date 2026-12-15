import { icon, topics } from './icons.js';
import { createMap, sharedTopics } from './graph.js';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const api = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'http://127.0.0.1:8791' : 'https://graph-api.hachile.org';
const storageKey = 'hachile-graph-v1';
const map = createMap($('#map'), activate);
const graph = $('#graph');
const detail = $('#detail');
const join = $('#join');
const query = $('#query');
const results = $('#results');
let groups = [], tags = [], pairs = [];
let ponyExpanded = false;
let filter = '', view = 'graph', selected = null;
let toastTimer;
let lastRequest = 0;

for (const element of all('[data-icon]')) element.innerHTML = icon(element.dataset.icon);
const dot = group => `<i class="dot" style="--tint:${topics[group.topic].color}"></i>`;
const match = (group, term) => [group.name,group.qq,topics[group.topic].name,...group.tags]
  .some(text => text.toLowerCase().replaceAll(' ','').includes(term.trim().toLowerCase().replaceAll(' ','')));

function tell(message) {
  const toast = $('.toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

function closeSearch() {
  results.hidden = true;
  query.value = '';
}
function filters(open) {
  $('#filters').classList.toggle('open', open);
  $('#filters-toggle').setAttribute('aria-expanded', String(open));
}
function closeDetail() {
  if (!selected) return;
  selected = null;
  detail.hidden = true;
  map.select('');
  map.fit();
}
function displayed(g) {
  return ponyExpanded || g.topic !== 'pony';
}
function visibleGroups() {
  return groups.filter(g => displayed(g) && (!filter || g.topic === filter));
}
function foldButton(count) {
  const action = ponyExpanded ? '收起' : '展开';
  return `<button type="button" data-fold aria-expanded="${ponyExpanded}" aria-label="${action}小马同好（${count} 个社群）">
    ${icon(ponyExpanded ? 'minus' : 'plus')}<span>${action}小马同好（${count}）</span></button>`;
}
function togglePony() {
  ponyExpanded = !ponyExpanded;
  if (filter === 'pony' || ponyExpanded) filter = '';
  drawView();
}
function updateEdges() {
  const subset = visibleGroups();
  const ids = new Set(subset.map(g => g.id));
  const visible = edge => ids.has(edge.a) && ids.has(edge.b);
  const showPairs = $('#overlap').checked, showTags = $('#topics').checked;
  const count = map.update(showTags ? tags.filter(visible) : [], showPairs ? pairs.filter(visible) : [], $('#labels').checked);
  $('#topic-key').hidden = !showTags;
  $('#pair-key').hidden = !showPairs;
  $('#stats').innerHTML = `<span><b>${subset.length}</b> 个社群</span><span><b>${filter ? 1 : Object.keys(topics).length}</b> 个分类</span>` +
    (view === 'graph' ? `<span><b>${count}</b> 条连线</span>` : '');
}
function drawView() {
  closeDetail();
  closeSearch();
  filters(false);
  for (const button of all('[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  for (const button of all('[data-category]')) button.setAttribute('aria-pressed', String(button.dataset.category === filter));
  $('#filters-toggle').classList.toggle('active', !!filter);
  $('#heading').textContent = filter ? topics[filter].name : view === 'graph' ? '社群关系图谱' : '社群列表';
  const listView = view === 'list';
  $('#plot').hidden = $('#map-tools').hidden = $('#settings').hidden = listView;
  $('#list').hidden = !listView;
  const subset = visibleGroups();
  const ponyCount = groups.filter(g => g.topic === 'pony').length;
  $('#pony-control').innerHTML = foldButton(ponyCount);
  $('[data-category=""] small').textContent = groups.filter(displayed).length;
  map.setData(subset,filter);
  updateEdges();
  if (listView) {
    $('#list').innerHTML = (filter && filter !== 'pony' ? '' : foldButton(ponyCount)) + `<div class="cards">${subset.map(g => `
      <button class="card" data-group="${g.id}" style="--tint:${topics[g.topic].color}">
        <small>${dot(g)}${topics[g.topic].name}</small>
        <h3>${g.name}</h3><span>QQ群 ${g.qq}${icon('right')}</span>
      </button>`).join('')}</div>`;
    $('#list').scrollTop = 0;
  }
}
function selectCategory(topic) {
  if (topic === 'pony') ponyExpanded = true;
  filter = topic;
  drawView();
}
function activate(node) {
  if (!node) return closeDetail();
  if (!filter && node.id === 'pony') return togglePony();
  if (node.symbol) return selectCategory(node.main || filter === node.id ? '' : node.id);
  openGroup(node.id);
}
function openGroup(id) {
  const group = groups.find(g => g.id === id && displayed(g));
  if (!group) return;
  if (filter && filter !== group.topic) selectCategory('');
  selected = group;
  closeSearch();
  const topic = topics[group.topic];
  const others = groups.filter(g => g.id !== id && displayed(g)).map(g => {
    const edge = pairs.find(e => (e.a === id && e.b === g.id) || (e.b === id && e.a === g.id));
    return { ...g, count:edge?.count || 0, shared:group.tags.filter(t => g.tags.includes(t)) };
  }).filter(g => g.count || g.shared.length).sort((a,b) => b.count-a.count || b.shared.length-a.shared.length);
  detail.style.setProperty('--tint',topic.color);
  detail.innerHTML = `
    <div class="panel-heading"><span>${dot(group)}${topic.name}</span><button class="icon-btn" data-close-detail aria-label="关闭社群详情">${icon('close')}</button></div>
    <h2>${group.name}</h2>
    <div class="tags">${group.tags.map(tag => `<span>${tag}</span>`).join('')}</div>
    <div class="number">QQ 群 ${group.qq}<button id="copy">${icon('copy')}复制</button></div>
    <h3>关联社群（${others.length}）</h3>
    <div id="related">${others.map(g => `
      <button data-group="${g.id}">${dot(g)}<span>${g.name}<small>${g.shared.join('、')}</small></span>
        ${g.count ? `<em>共同提交 ${g.count} 份</em>` : icon('right')}
      </button>`).join('') || '<p>暂未发现关联社群</p>'}</div>
    <a class="source" href="${group.href}" target="_blank" rel="noopener">查看社群档案${icon('external')}</a>`;
  detail.hidden = false;
  detail.scrollTop = 0;
  detail.focus({ preventScroll:true });
  map.select(id);
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(group.qq);
      tell('已复制群号 ' + group.qq);
    } catch {
      window.prompt('请复制群号', group.qq);
    }
  };
}
function search() {
  filters(false);
  const term = query.value.trim();
  results.hidden = !term;
  if (!term) return;
  const found = groups.filter(g => match(g,term));
  const folded = found.filter(g => !displayed(g)).length;
  results.innerHTML = found.filter(displayed).map(g => `<button data-group="${g.id}">${dot(g)}${g.name}</button>`).join('') +
    (folded ? foldButton(folded) : '') ||
    '<p>没有找到社群，试试其他名称或话题。</p>';
}

query.oninput = search;
query.onfocus = search;
$('#find').onsubmit = e => {
  e.preventDefault();
  if (!results.hidden) results.querySelector('button')?.click();
};
$('.search-area').onkeydown = event => {
  if (!['ArrowUp','ArrowDown'].includes(event.key) || results.hidden) return;
  event.preventDefault();
  const choices = [query,...results.querySelectorAll('button')];
  const next = choices.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
  choices[(next + choices.length) % choices.length].focus();
};
$('#filters-toggle').onclick = () => {
  closeSearch();
  filters(!$('#filters').classList.contains('open'));
};
document.addEventListener('click', e => {
  const fold = e.target.closest('[data-fold]');
  if (fold) {
    const fromSearch = results.contains(fold);
    const term = query.value;
    const container = fold.parentElement;
    togglePony();
    if (fromSearch) {
      query.value = term;
      query.focus();
      search();
    } else {
      container.querySelector('[data-fold]')?.focus({ preventScroll:true });
    }
    return;
  }
  if (!e.target.closest('.sidebar')) { filters(false); closeSearch(); }
  const button = e.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if (data.group) openGroup(data.group);
  if (data.view) { view = data.view; drawView(); }
  if ('category' in data) selectCategory(data.category);
  if ('closeDetail' in data) closeDetail();
  if ('close' in data) button.closest('dialog').close();
});
document.addEventListener('keydown', e => {
  if ($('dialog[open]')) return;
  if (e.key === '/' && e.target.tagName !== 'INPUT' && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    query.focus();
  }
  if (e.key === 'Escape') { filters(false); closeSearch(); closeDetail(); }
});
$('#settings').onchange = updateEdges;
$('#random').onclick = () => {
  const pool = visibleGroups().filter(g => g.id !== selected?.id);
  if (pool.length) openGroup(pool[Math.floor(Math.random()*pool.length)].id);
};
$('#help').onclick = () => $('#guide').showModal();
const full = $('#full');
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await graph.requestFullscreen();
  } catch { tell('当前浏览器未允许全屏显示'); }
};
document.addEventListener('fullscreenchange', () => {
  full.innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand');
  full.title = document.fullscreenElement ? '退出全屏' : '全屏';
  full.setAttribute('aria-label',full.title);
});
for (const dialog of all('dialog')) {
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
}

async function refresh() {
  const request = ++lastRequest;
  try {
    const res = await fetch(api + '/api/graph', {signal:AbortSignal.timeout(12000)});
    if (!res.ok) throw new Error();
    const data = await res.json();
    if (request !== lastRequest) return;
    pairs = data.edges;
    $('#api-info').textContent = pairs.length ? `目前有 ${pairs.length} 对社群达到展示门槛。` : '目前还没有社群对达到展示门槛。';
  } catch {
    if (request !== lastRequest) return;
    pairs = [];
    $('#api-info').textContent = '共同参与统计暂时无法连接。分类和话题仍可浏览。';
  }
  updateEdges();
  if (selected && !join.open) openGroup(selected.id);
}

// Store the browser's key before sending a write so an interrupted response
// never leaves a record the author cannot replace or remove.
function readRecord() {
  try { return JSON.parse(localStorage.getItem(storageKey)); }
  catch { return null; }
}
function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('');
}
let picks, editingToken, saving = false;
function syncButton() {
  const saved = readRecord();
  $('#participate').innerHTML = saved ? icon('check') + '<span>我的参与</span>' : icon('plus') + '<span>加入图谱</span>';
}
function showFailure(message) {
  $('#form-error').textContent = message;
  $('#form-error').hidden = !message;
}
function showPicks() {
  $('#picks').innerHTML = groups.filter(g => picks.has(g.id)).map(g =>
    `<button type="button" data-remove="${g.id}" aria-label="移除${g.name}">${g.name}${icon('close')}</button>`).join('');
  $('#picked-count').textContent = `已选 ${picks.size} / 10`;
  for (const input of all('#choices input')) {
    input.checked = picks.has(input.value);
    input.disabled = !input.checked && picks.size >= 10;
  }
  $('#submit').disabled = picks.size < 2 || saving;
}
function showChoices() {
  const term = $('#join-query').value;
  const expanded = $('#choices details')?.open ?? ponyExpanded;
  const found = groups.filter(g => match(g,term));
  const pony = found.filter(g => g.topic === 'pony');
  const choice = g => `<label class="choice"><input type="checkbox" value="${g.id}">${dot(g)}${g.name}</label>`;
  $('#choices').innerHTML = found.filter(g => g.topic !== 'pony').map(choice).join('') +
    (pony.length ? `<details ${expanded ? 'open' : ''}><summary>小马同好（${pony.length}）</summary>${pony.map(choice).join('')}</details>` : '') ||
    '<p>未找到匹配的社群。</p>';
  $('#choices').scrollTop = 0;
  showPicks();
}
function openJoin() {
  if (saving || join.open || !groups.length) return;
  const saved = readRecord();
  editingToken = saved?.token;
  picks = new Set((saved?.groups || []).filter(id => groups.some(g => g.id === id)));
  $('#join-title').textContent = saved ? '我的参与' : '加入图谱';
  $('#withdraw').hidden = !saved;
  $('#submit').textContent = saved ? '保存修改' : '匿名提交';
  $('#consent').checked = false;
  $('#join-query').value = '';
  $('#choices').replaceChildren();
  showFailure(saved?.pending ? '上次操作的结果尚未确认。你可以重新提交或撤回。' : '');
  showChoices();
  join.showModal();
}
$('#join-query').oninput = showChoices;
$('#join-query').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
$('#picks').onclick = e => {
  const button = e.target.closest('[data-remove]');
  if (!button) return;
  picks.delete(button.dataset.remove);
  showPicks();
};
$('#choices').onchange = e => {
  const input = e.target;
  if (input.checked) picks.add(input.value);
  else picks.delete(input.value);
  showPicks();
};
async function save(withdraw) {
  if (saving || (!withdraw && (picks.size < 2 || picks.size > 10 || !$('#consent').checked))) return;
  if (readRecord()?.token !== editingToken) {
    showFailure('其他窗口已更改记录，请关闭面板后重新打开。');
    return;
  }
  if (withdraw && !editingToken) return;
  saving = true;
  $('#join-form').inert = true;
  $('#submit').textContent = withdraw ? '正在撤回…' : '正在保存…';
  showFailure('');
  try {
    editingToken ||= newToken();
    const record = { token:editingToken, groups:[...picks] };
    localStorage.setItem(storageKey,JSON.stringify({ ...record, pending:true }));
    const res = await fetch(api + '/api/participation', {
      method:withdraw ? 'DELETE' : 'PUT',
      headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify(withdraw ? {token:editingToken} : {...record,consent:true}),
      signal:AbortSignal.timeout(15000)
    });
    const data = await res.json();
    if (!res.ok || data.ok !== true) throw new Error(data.error || '保存失败，请重试。');
    if (withdraw) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey,JSON.stringify(record));
    join.close();
    closeDetail();
    tell(withdraw ? '已撤回并删除参与记录' : '已保存。可在「我的参与」修改或撤回');
    refresh();
  } catch (error) {
    const reason = error.name === 'SecurityError' || error.name === 'QuotaExceededError'
      ? '请允许浏览器保存本机凭据后再试。'
      : error.name === 'Error' ? error.message : '暂时无法确认保存结果，请检查网络后重试。';
    showFailure(reason);
    if (!join.open) tell(reason);
  } finally {
    saving = false;
    $('#join-form').inert = false;
    $('#withdraw').hidden = !readRecord();
    $('#submit').textContent = readRecord() ? '保存修改' : '匿名提交';
    syncButton();
  }
}
$('#join-form').onsubmit = e => { e.preventDefault(); save(false); };
$('#withdraw').onclick = () => $('#confirm').showModal();
$('#delete').onclick = () => { $('#confirm').close(); save(true); };
$('#participate').onclick = openJoin;
join.onclose = () => {
  if (location.hash === '#join') history.replaceState(null,'',location.pathname + location.search);
};
window.addEventListener('storage', syncButton);
window.addEventListener('hashchange', () => {
  if (location.hash === '#join') openJoin();
  if (location.hash === '#graph') { join.close(); view = 'graph'; selectCategory(''); }
});
window.addEventListener('online', refresh);

async function start() {
  const res = await fetch('./groups.json');
  if (!res.ok) throw new Error('Group catalogue could not be loaded');
  groups = await res.json();
  tags = sharedTopics(groups);
  $('#categories').innerHTML = `<button data-category="">${icon('grid')}全部社群<small>${groups.length}</small></button>` +
    Object.entries(topics).map(([id,t]) => {
      const category = `<button data-category="${id}"><i class="dot" style="--tint:${t.color}"></i>
        ${t.name}<small>${groups.filter(g => g.topic === id).length}</small></button>`;
      return id === 'pony' ? `<div class="fold-row">${category}<div id="pony-control"></div></div>` : category;
    }).join('');
  $('#load-state').hidden = true;
  syncButton();
  drawView();
  if (location.hash === '#join') openJoin();
  await refresh();
}
start().catch(error => {
  console.error(error);
  $('#load-state').hidden = false;
  $('#load-state').innerHTML = '社群目录加载失败，<button type="button">重新加载</button>';
  $('#load-state button').onclick = () => location.reload();
});
