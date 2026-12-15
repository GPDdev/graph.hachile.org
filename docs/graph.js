import { topics, paths } from './icons.js';

const tau = Math.PI * 2;
const colors = Object.fromEntries(Object.entries(topics).map(([id, topic]) => [id, topic.color]));
const symbols = Object.fromEntries([...Object.keys(topics), 'network'].map(id => [id, new Path2D(paths[id])]));
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Keep the same landmarks on every visit. Full names are always used in details.
const landmarks = new Map([
  ['同济国豪联谊会', '同济国豪联谊会'], ['同济AI大模型交流群', '同济 AI 大模型'], ['数学建模竞赛交流与组队群', '数学建模'],
  ['The Bronymap Project', 'Bronymap'], ['Minecraft好望角城镇交流群', 'Minecraft'], ['Gunpowder Central', 'Gunpowder Central'],
  ['同济2060企划交流群', '同济2060'], ['Python交流群', 'Python'], ['XCPC集训营', 'XCPC 集训营'],
  ['上海小马聚会群', '上海小马聚会'], ['五月风电台投稿与交流群', '五月风电台'], ['主义主义哲学研究中心', '哲学研究中心'],
  ['香港理工大学研学交换互助群', '香港理工研学'], ['Hachile Bot交流群', 'Hachile Bot'], ['OIer集训交流群', 'OIer 集训'],
  ['The Ponylonia Project交流群', 'Ponylonia'], ['wplace交流群', 'wplace'], ['铜陵学生交流群', '铜陵学生群'],
  ['同济大学25级骑车群', '同济骑行'], ['小马画画群', '小马画画群'], ['同济大学未来技术2班交流群', '未来技术班']
]);

export function sharedTopics(groups) {
  const edges = [];
  groups.forEach((a, i) => {
    for (const b of groups.slice(i + 1)) {
      const tags = a.tags.filter(tag => b.tags.includes(tag));
      if (tags.length) edges.push({ a: a.id, b: b.id, tags });
    }
  });
  return edges;
}

function randomSource(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function arrange(groups, filter, width, height) {
  const mobile = width < 600;
  const tall = width < height * .87;
  const top = mobile ? 68 : height < 500 ? 52 : 56;
  const bottom = mobile ? 64 : 54;
  const h = Math.max(160, height - top - bottom);
  const w = Math.min(width, h * 2.1);
  const cx = width / 2, cy = top + h / 2;
  const scale = clamp(Math.min(w / 940, h / 640), .59, 1.24);
  const nodes = [];
  const lines = [];
  const rand = randomSource(781);
  const hub = { id: 'main', name: 'Hachile', x: cx, y: cy, r: 32 * scale, color: '#ad94ff', main: true, symbol: 'network' };
  if (!filter) nodes.push(hub);
  const upright = [[.314,.17],[.71,.25],[.785,.555],[.605,.823],[.22,.74],[.185,.432]];
  Object.entries(topics).forEach(([key, topic], index) => {
    if (filter && key !== filter) return;
    const [u, v] = tall ? upright[index] : [topic.x, topic.y];
    const x = filter ? cx : cx + (u - .5) * w;
    const y = filter ? cy : top + v * h;
    const root = { id: key, name: topic.name, color: topic.color, symbol: key, r: (filter ? 30 : 21) * scale, x, y };
    nodes.push(root);
    if (!filter) lines.push({ a: 'main', b: key });
    const batch = groups.filter(g => g.topic === key);
    if (key === 'pony' && !filter) root.name += batch.length ? ' −' : ' ＋';
    const size = Math.min(1, .65 + batch.length / 70);
    const spreadX = filter ? w * .395 : w * (tall ? .206 : .165) * size;
    const spreadY = filter ? h * .418 : h * (tall ? .19 : .23) * size;
    const rotation = index * 1.15 + .95;
    batch.forEach((group, i) => {
      const angle = rotation + i * 2.39996 + rand() * .39;
      const distance = (.29 + .73 * Math.sqrt((i + .3) / batch.length)) * (.8 + rand() * .29);
      const featured = landmarks.has(group.name);
      const radius = featured ? 8 + rand() * 2.6 : 3.3 + rand() ** 1.7 * 4;
      nodes.push({
        ...group, color: topic.color, r: radius * scale * (filter ? 1.35 : 1),
        x: x + Math.cos(angle) * spreadX * distance, y: y + Math.sin(angle) * spreadY * distance,
        label: landmarks.get(group.name), featured
      });
      lines.push({ a: key, b: group.id });
    });
  });
  // Relax only small nodes. Leave room for category captions below each hub.
  for (let pass = 0; pass < 20; pass++) {
    for (const a of nodes) {
      if (a.symbol) continue;
      for (const b of nodes) {
        if (a === b) continue;
        const dx = a.x - b.x, dy = a.y - b.y;
        const length = Math.hypot(dx, dy) || 1;
        const caption = b.symbol && dy > 0 && Math.abs(dx) < 42 * scale;
        const min = a.r + b.r + scale * (caption ? 33 : b.symbol ? 20 : 11);
        if (length < min) {
          const push = (min - length) / length * (b.symbol ? .95 : .46);
          a.x += dx * push;
          a.y += dy * push;
        }
      }
      a.x = clamp(a.x, 17, width - 17);
      a.y = clamp(a.y, top + 16, height - bottom - 9);
    }
  }
  return { nodes, lines };
}

export function createMap(canvas, activate) {
  const ctx = canvas.getContext('2d');
  const plot = canvas.parentElement;
  const tip = document.getElementById('tip');
  const scaleButton = document.getElementById('scale');
  let width = 0, height = 0, density = 1, frame = 0;
  let zoom = 1, left = 0, top = 0;
  let groups = [], filter = '', topicEdges = [], pairEdges = [];
  let nodes = [], byId = new Map(), lines = [], stars = [];
  let selected = '', hovered = '', showLabels = true;
  let labels = [];

  function redraw() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function layout() {
    const graph = arrange(groups, filter, width, height);
    nodes = graph.nodes;
    lines = graph.lines;
    byId = new Map(nodes.map(n => [n.id, n]));
    const rand = randomSource(118);
    stars = Array.from({ length: Math.round(width * height / 690) }, () => ({
      x: rand() * width, y: rand() * height, r: .32 + rand() ** 4 * 1.08, alpha: .1 + rand() * .47
    }));
    redraw();
  }

  function resize() {
    if (!plot.clientWidth || !plot.clientHeight) return;
    width = plot.clientWidth;
    height = plot.clientHeight;
    density = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    layout();
    fit();
  }
  new ResizeObserver(resize).observe(plot);

  function circle(x, y, r, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }
  function glow(x, y, r, color, opacity) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color + opacity);
    grad.addColorStop(1, color + '00');
    circle(x, y, r, grad);
  }

  function drawNode(n, active) {
    const { px: x, py: y, pr: r, color } = n;
    if (n.symbol) {
      glow(x,y,r * 2.6,color,n.main ? '6b' : '3b');
      circle(x,y,r + 5, color + '14',color + '60',1);
      if (n.main) circle(x,y,r + 11,null,color + '45');
      const grad = ctx.createLinearGradient(x-r,y-r,x+r,y+r);
      grad.addColorStop(0,n.main ? '#beafff' : color);
      grad.addColorStop(1,n.main ? '#693ae8' : color + '8c');
      circle(x,y,r,grad,active ? 'white' : '#ffffff77',1.3);
      ctx.save();
      const unit = r * 1.15 / 24;
      ctx.translate(x - 12 * unit, y - 12 * unit);
      ctx.scale(unit,unit);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = 'white';
      ctx.lineWidth = n.main ? 1.65 : 1.9;
      ctx.stroke(symbols[n.symbol]);
      ctx.restore();
    } else {
      glow(x,y,r * 3.1,color,n.featured ? '55' : '37');
      if (n.featured) circle(x,y,r + 3,null,color + '65');
      const light = ctx.createRadialGradient(x-r*.28,y-r*.4,0,x,y,r * 1.2);
      light.addColorStop(0, n.featured ? '#ffffffce' : color);
      light.addColorStop(.55,color);
      light.addColorStop(1,color + 'a0');
      circle(x,y,r,light,color + 'e0',.85);
    }
    if (active) circle(x,y,r + 5,null,'#fff',1.7);
  }

  function connect(edge, type, focus, neighbors) {
    const a = byId.get(edge.a), b = byId.get(edge.b);
    if (!a || !b) return;
    const selectedLine = focus && (a.id === focus || b.id === focus);
    if (selectedLine) {
      neighbors.add(a.id);
      neighbors.add(b.id);
    }
    const major = a.main;
    const pair = type === 'pair';
    const dashed = type === 'tag';
    const same = a.color === b.color;
    if (focus) ctx.globalAlpha = selectedLine ? 1 : .085;
    else ctx.globalAlpha = pair ? .95 : major ? .84 : dashed ? (same ? .33 : .23) : .49;
    ctx.lineWidth = pair ? Math.min(4, 1.8 + edge.count * .1) : selectedLine ? 1.7 : major ? 1.65 : dashed ? .85 : 1;
    if (pair) ctx.strokeStyle = '#69ffde';
    else if (same) ctx.strokeStyle = a.color;
    else {
      const grad = ctx.createLinearGradient(a.px,a.py,b.px,b.py);
      grad.addColorStop(0,a.color);
      grad.addColorStop(1,b.color);
      ctx.strokeStyle = grad;
    }
    const bend = major ? .12 : dashed ? .095 : .035;
    ctx.beginPath();
    ctx.moveTo(a.px,a.py);
    ctx.quadraticCurveTo((a.px+b.px)/2 + (b.py-a.py)*bend, (a.py+b.py)/2 - (b.px-a.px)*bend, b.px,b.py);
    ctx.stroke();
  }

  function drawLabels(focus, neighbors) {
    labels = [];
    const small = width < 600;
    const boxes = nodes.map(n => ({ x: n.px-n.pr-2, y: n.py-n.pr-2, w: n.pr*2+4, h: n.pr*2+4 }));
    const priority = n => n.id === focus ? 5 : n.symbol ? 4 : neighbors.has(n.id) ? 3 : n.featured ? 2 : 1;
    const ordered = [...nodes].sort((a,b) => priority(b)-priority(a));
    for (const n of ordered) {
      const near = n.id === focus || neighbors.has(n.id);
      if (!n.symbol && (!showLabels || (focus && !near))) continue;
      if (!n.symbol && !near && !filter && zoom < 1.48 && (!n.featured || (small && zoom < 1.1))) continue;
      const size = n.main ? (small ? 14 : 18) : n.symbol ? (small ? 12 : 15) : small ? 11 : 12;
      const text = n.symbol || zoom > 1.9 || filter ? n.name : n.label || n.name;
      ctx.font = `${n.symbol ? 650 : 500} ${size}px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif`;
      const w = ctx.measureText(text).width + 9, h = size + 7;
      const x = n.px - w/2, y = n.py - h/2, gap = n.pr + (n.symbol ? 8 : 5);
      const options = [[x,n.py + gap],[x,n.py-gap-h],[n.px+gap,y],[n.px-gap-w,y]];
      for (const [bx,by] of options) {
        if (!n.symbol) {
          if (bx < 6 || bx+w > width-6 || by < 4 || by+h > height-6) continue;
          if ((by < 88 && bx < 242) || (by < 72 && bx+w > width-170) || by+h > height-62) continue;
          if (boxes.some(b => bx < b.x+b.w && bx+w > b.x && by < b.y+b.h && by+h > b.y)) continue;
        }
        const box = {x:bx,y:by,w,h,id:n.id};
        boxes.push(box);
        labels.push(box);
        ctx.globalAlpha = focus && !near ? .38 : 1;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#0a0d19dc';
        ctx.strokeText(text,bx+w/2,by+h/2);
        ctx.fillStyle = n.symbol || near ? '#f6f7ff' : '#c9d0e3';
        ctx.fillText(text,bx+w/2,by+h/2);
        break;
      }
    }
  }

  function paint() {
    frame = 0;
    ctx.setTransform(density,0,0,density,0,0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0,0,width,height);
    for (const star of stars) {
      ctx.globalAlpha = star.alpha;
      circle(star.x,star.y,star.r,'#96a3d3');
    }
    ctx.globalAlpha = 1;
    for (const n of nodes) {
      n.px = n.x * zoom + left;
      n.py = n.y * zoom + top;
      n.pr = n.r * clamp(Math.sqrt(zoom), .65, 1.58);
      if (n.symbol) glow(n.px,n.py,n.pr * 8.8,n.color,'19');
    }
    const focus = hovered || selected;
    const neighbors = new Set();
    ctx.setLineDash([3, 4]);
    for (const edge of topicEdges) connect(edge,'tag',focus,neighbors);
    ctx.setLineDash([]);
    for (const edge of lines) connect(edge,'hub',focus,neighbors);
    for (const edge of pairEdges) connect(edge,'pair',focus,neighbors);
    for (const n of nodes) {
      ctx.globalAlpha = focus && n.id !== focus && !neighbors.has(n.id) ? .27 : 1;
      drawNode(n,n.id === selected || n.id === hovered);
    }
    drawLabels(focus,neighbors);
    scaleButton.textContent = Math.round(zoom * 100) + '%';
  }

  function locate(x, y) {
    let nearest = null, distance = Infinity;
    for (const n of nodes) {
      const d = Math.hypot(n.px-x,n.py-y);
      if (d < Math.max(12, n.pr+4) && d < distance) { nearest = n; distance = d; }
    }
    if (nearest) return nearest;
    const label = labels.find(b => x >= b.x && x <= b.x+b.w && y >= b.y && y <= b.y+b.h);
    return label && byId.get(label.id);
  }
  function hover(n) {
    const id = n?.id || '';
    if (hovered === id) return;
    hovered = id;
    canvas.style.cursor = n ? 'pointer' : 'grab';
    tip.hidden = !n || n.symbol;
    if (!tip.hidden) {
      tip.textContent = n.name;
      tip.style.left = clamp(n.px - tip.offsetWidth/2, 8, width-tip.offsetWidth-8) + 'px';
      tip.style.top = Math.max(8,n.py-tip.offsetHeight-n.pr-10) + 'px';
    }
    redraw();
  }
  function fit() {
    hover(null);
    zoom = 1;
    left = top = 0;
    redraw();
  }
  function scaleBy(factor,x = width/2,y = height/2) {
    hover(null);
    const next = clamp(zoom * factor,.48,4.5);
    left = x - (x-left)*next/zoom;
    top = y - (y-top)*next/zoom;
    zoom = next;
    redraw();
  }
  const pointers = new Map();
  let moved = false;
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {x:event.clientX-rect.left,y:event.clientY-rect.top};
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, point(event));
    moved = pointers.size > 1;
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', event => {
    const {x,y} = point(event);
    const prev = pointers.get(event.pointerId);
    if (!prev) {
      if (event.pointerType === 'mouse') hover(locate(x,y));
      return;
    }
    const dx = x-prev.x, dy = y-prev.y;
    if (!moved && Math.hypot(dx,dy) < 4) return;
    moved = true;
    hover(null);
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(p => p !== prev);
      const ratio = Math.hypot(x-other.x,y-other.y) / Math.max(1,Math.hypot(prev.x-other.x,prev.y-other.y));
      scaleBy(ratio,other.x,other.y);
    } else {
      left += dx;
      top += dy;
    }
    pointers.set(event.pointerId,{x,y});
    redraw();
  });
  canvas.addEventListener('pointerleave', () => hover(null));
  canvas.addEventListener('pointercancel', e => { moved = true; pointers.delete(e.pointerId); });
  canvas.addEventListener('pointerup', event => {
    if (!pointers.delete(event.pointerId)) return;
    canvas.style.cursor = 'grab';
    if (!moved) {
      const {x,y} = point(event);
      hover(null);
      activate(locate(x,y));
    }
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const {x,y} = point(e);
    scaleBy(Math.exp(-clamp(e.deltaY,-240,240) * .0017),x,y);
  },{passive:false});
  canvas.addEventListener('keydown', event => {
    const steps = { ArrowUp:[0,40], ArrowDown:[0,-40], ArrowLeft:[40,0], ArrowRight:[-40,0] };
    if (steps[event.key]) {
      event.preventDefault();
      const [dx,dy] = steps[event.key];
      left += dx;
      top += dy;
      redraw();
    }
    if (event.key === '+' || event.key === '=') scaleBy(1.25);
    if (event.key === '-') scaleBy(.8);
    if (event.key === '0') fit();
  });
  document.getElementById('smaller').onclick = () => scaleBy(.8);
  document.getElementById('bigger').onclick = () => scaleBy(1.25);
  scaleButton.onclick = document.getElementById('fit').onclick = fit;

  return {
    fit,
    setData(nextGroups, topic) {
      groups = nextGroups;
      filter = topic;
      selected = '';
      layout();
      fit();
    },
    update(tags, pairs, labelsVisible) {
      topicEdges = tags;
      pairEdges = pairs;
      showLabels = labelsVisible;
      redraw();
      return lines.length + tags.length + pairs.length;
    },
    select(id) {
      selected = id;
      const n = byId.get(id);
      if (n) {
        const narrow = width <= 800;
        const targetX = narrow ? width/2 : (width-350)/2;
        const targetY = narrow ? Math.max(80, height*.23) : height/2;
        left = targetX - n.x*zoom;
        top = targetY - n.y*zoom;
      }
      redraw();
    }
  };
}
