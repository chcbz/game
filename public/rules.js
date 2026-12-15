export const vectors = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};

export function freeIndex(cells, isFree, rng = Math.random) {
  const free = cells.flatMap((cell, index) => isFree(cell) ? [index] : []);
  return free.length ? free[Math.floor(rng() * free.length)] : -1;
}

export function snakeStep(body, direction, food, size) {
  const [dx,dy] = vectors[direction];
  const x = body[0] % size + dx, y = Math.floor(body[0] / size) + dy;
  const next = x + y * size;
  const ate = next === food;
  const tail = ate ? body : body.slice(0,-1);
  if (x < 0 || x >= size || y < 0 || y >= size || tail.includes(next)) return null;
  return {body:[next,...tail], ate};
}

export function moveTiles(board, direction) {
  const result = board.slice();
  let points = 0;
  for (let line = 0; line < 4; line++) {
    const positions = Array.from({length:4}, (_, i) => {
      if (direction === 'left') return line*4+i;
      if (direction === 'right') return line*4+3-i;
      if (direction === 'up') return i*4+line;
      return (3-i)*4+line;
    });
    const values = positions.map(i => board[i]).filter(Boolean);
    const merged = [];
    for (let i = 0; i < values.length; i++) {
      if (values[i] === values[i+1]) {
        const value = values[i]*2;
        points += value;
        merged.push(value);
        i++;
      } else merged.push(values[i]);
    }
    positions.forEach((p,i) => { result[p] = merged[i] || 0; });
  }
  return {board:result, points, changed:result.some((v,i) => v !== board[i])};
}

export function toggleLights(board, index, size = 5) {
  const result = board.slice();
  const x = index % size, y = Math.floor(index / size);
  for (const [dx,dy] of [[0,0], ...Object.values(vectors)]) {
    const nx = x+dx, ny = y+dy;
    if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
      const i = nx+ny*size;
      result[i] = !result[i];
    }
  }
  return result;
}
