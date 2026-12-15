import {freeIndex, moveTiles, snakeStep, toggleLights, vectors} from './rules.js';

const $ = id => document.getElementById(id);
const player = $('player'), board = $('board'), status = $('status'), score = $('score');
const directions = $('directions');
let active, game, trigger;

function setScore(id, value, label = '得分') {
  let best = value;
  try {
    const key = `chcbz-game-best-${id}`;
    best = Math.max(Number(localStorage.getItem(key)) || 0, value);
    if (best === value) localStorage.setItem(key, best);
  } catch { /* Storage is optional. */ }
  score.textContent = `${label} ${value} · 最高 ${best}`;
}

function snake() {
  const size = 16, unit = 20;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * unit;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','贪吃蛇棋盘');
  board.append(canvas);
  const ctx = canvas.getContext('2d');
  let body = [131,130,129], food, dir = 'right', next = '', timer, ended = false, points = 0;
  function placeFood() {
    return freeIndex(Array.from({length:size*size}, (_,i) => i), i => !body.includes(i));
  }
  function draw() {
    ctx.fillStyle = '#101613';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#29372b';
    for (let y=0;y<size;y++) for (let x=0;x<size;x++) ctx.fillRect(x*unit+9,y*unit+9,2,2);
    const square = (i, color, inset) => {
      ctx.fillStyle = color;
      ctx.fillRect(i%size*unit+inset,Math.floor(i/size)*unit+inset,unit-inset*2,unit-inset*2);
    };
    if (food >= 0) square(food,'#ff9b72',3);
    body.forEach((i,n) => square(i,n ? '#a4d75e' : '#e3ffa8',1));
  }
  function stop() { clearInterval(timer); timer = undefined; }
  function end(message) { stop(); ended = true; status.textContent = message; }
  function tick() {
    dir = next || dir;
    next = '';
    const moved = snakeStep(body, dir, food, size);
    if (!moved) { end('撞到了！点「重新开始」再玩一局。'); return; }
    body = moved.body;
    if (moved.ate) {
      setScore('snake', ++points, '食物');
      food = placeFood();
      if (food === -1) end('填满全场，恭喜通关！');
    }
    draw();
  }
  food = placeFood();
  setScore('snake', 0, '食物');
  draw();
  status.textContent = '按方向键或下方按钮开始。';
  return {stop, turn(direction) {
    if (ended) return;
    const reverse = vectors[dir].every((value,i) => value === -vectors[direction][i]);
    if (!reverse && !next && dir !== direction) next = direction;
    if (timer === undefined) {
      status.textContent = '';
      timer = setInterval(tick, 135);
    }
  }};
}

function grid(cols) {
  const el = document.createElement('div');
  el.className = `grid grid-${cols}`;
  board.append(el);
  return el;
}

function tiles() {
  let data = Array(16).fill(0), points = 0, won = false;
  const el = grid(4);
  const cells = Array.from(data, () => {
    const cell = document.createElement('span');
    cell.className = 'tile';
    el.append(cell);
    return cell;
  });
  function spawn() {
    const index = freeIndex(data, value => !value);
    if (index !== -1) data[index] = Math.random() < .9 ? 2 : 4;
  }
  function draw() {
    cells.forEach((cell,i) => {
      cell.textContent = data[i] || '';
      cell.toggleAttribute('data-high', data[i] >= 128);
      cell.setAttribute('aria-label', data[i] ? String(data[i]) : '空格');
    });
    setScore('tiles',points);
  }
  spawn(); spawn(); draw();
  return {turn(direction) {
    const result = moveTiles(data,direction);
    if (!result.changed) return;
    data = result.board;
    points += result.points;
    spawn(); draw();
    if (!won && data.includes(2048)) {
      won = true;
      status.textContent = '达成 2048！还可以继续冲高分。';
    }
    if (!Object.keys(vectors).some(dir => moveTiles(data,dir).changed)) {
      status.textContent = '没有可用的移动了。点「重新开始」再玩一局。';
    }
  }};
}

function lights() {
  let data = Array(25).fill(false), moves = 0;
  for (let i=0;i<9;i++) data = toggleLights(data,Math.floor(Math.random()*25));
  if (!data.some(Boolean)) data = toggleLights(data,12);
  const el = grid(5);
  const cells = Array.from(data, (_,i) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'light';
    cell.setAttribute('aria-label', `第 ${Math.floor(i/5)+1} 行第 ${i%5+1} 列`);
    cell.addEventListener('click', () => {
      if (!data.some(Boolean)) return;
      data = toggleLights(data,i);
      moves++;
      draw();
      if (!data.some(Boolean)) status.textContent = `全部熄灭！你用了 ${moves} 步。`;
    });
    el.append(cell);
    return cell;
  });
  function draw() {
    score.textContent = `步数 ${moves} · 亮灯 ${data.filter(Boolean).length}`;
    cells.forEach((cell,i) => cell.setAttribute('aria-pressed', data[i]));
  }
  draw();
  return {};
}

const games = {
  snake:['贪吃蛇','用方向键、WASD 或下方按钮转向。吃到食物会变长。',snake],
  tiles:['2048','用方向键、WASD 或下方按钮移动。相同数字撞在一起会合并。',tiles],
  lights:['熄灯谜题','点一盏灯，会翻转它及上下左右的灯。目标是熄灭所有灯。',lights]
};

function reset() {
  game?.stop?.();
  board.replaceChildren();
  status.textContent = '';
  game = games[active][2]();
}

document.querySelectorAll('[data-game]').forEach(button => button.addEventListener('click', () => {
  trigger = button;
  active = button.dataset.game;
  [$('game-title').textContent, $('game-help').textContent] = games[active];
  directions.hidden = active === 'lights';
  reset();
  player.showModal();
}));
$('restart').addEventListener('click', reset);
directions.addEventListener('click', event => {
  const dir = event.target.closest('[data-dir]')?.dataset.dir;
  if (dir) game?.turn?.(dir);
});
player.addEventListener('close', () => { game?.stop?.(); game = undefined; trigger?.focus(); });
const keys = {arrowup:'up', arrowdown:'down', arrowleft:'left', arrowright:'right', w:'up',s:'down',a:'left',d:'right'};
player.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || !game?.turn) return;
  const dir = keys[event.key.toLowerCase()];
  if (!dir) return;
  event.preventDefault();
  game.turn(dir);
});
