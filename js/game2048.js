/* =========================================================
   TableTopia v2 — 2048 (Overlays, Dynamic Sizing, Undo & Swipe)
   ========================================================= */
(function () {
  const TILE_STYLES = {
    0:    { bg: 'rgba(238,228,218,0.35)', color: 'transparent' },
    2:    { bg: '#eee4da', color: '#776e65' },
    4:    { bg: '#ede0c8', color: '#776e65' },
    8:    { bg: '#f2b179', color: '#f9f6f2' },
    16:   { bg: '#f59563', color: '#f9f6f2' },
    32:   { bg: '#f67c5f', color: '#f9f6f2' },
    64:   { bg: '#f65e3b', color: '#f9f6f2' },
    128:  { bg: '#edcf72', color: '#f9f6f2' },
    256:  { bg: '#edcc61', color: '#f9f6f2' },
    512:  { bg: '#edc850', color: '#f9f6f2' },
    1024: { bg: '#edc53f', color: '#f9f6f2' },
    2048: { bg: '#edc22e', color: '#f9f6f2' }
  };

  let state = null, rootEl = null, touchStart = null;

  function startNew(size = 4) {
    const grid = Array.from({ length: size }, () => Array(size).fill(0));
    state = {
      size, grid, score: 0, best: TableTopia.Storage.get('2048_best_' + size, 0),
      history: [], over: false, won: false, winDismissed: false, lastGain: 0
    };
    spawnTile(); spawnTile();
    render();
  }

  function spawnTile() {
    const empty = [];
    for (let r = 0; r < state.size; r++)
      for (let c = 0; c < state.size; c++)
        if (state.grid[r][c] === 0) empty.push([r, c]);
    if (!empty.length) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    state.grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  function slideRowLeft(row) {
    const filtered = row.filter(v => v !== 0);
    let gained = 0;
    for (let i = 0; i < filtered.length - 1; i++) {
      if (filtered[i] === filtered[i + 1]) {
        filtered[i] *= 2; gained += filtered[i]; filtered.splice(i + 1, 1);
      }
    }
    while (filtered.length < state.size) filtered.push(0);
    return { row: filtered, gained };
  }

  function move(dir) {
    if (!state || state.over || (state.won && !state.winDismissed)) return;
    const prevGrid = state.grid.map(r => [...r]);
    const prevScore = state.score;
    let moved = false, totalGain = 0;
    const N = state.size;

    const getLine = i => {
      if (dir === 'left') return state.grid[i].slice();
      if (dir === 'right') return state.grid[i].slice().reverse();
      if (dir === 'up') return Array.from({ length: N }, (_, r) => state.grid[r][i]);
      return Array.from({ length: N }, (_, r) => state.grid[N - 1 - r][i]);
    };
    const setLine = (i, line) => {
      for (let k = 0; k < N; k++) {
        let r = i, c = k;
        if (dir === 'right') c = N - 1 - k;
        else if (dir === 'up') { r = k; c = i; }
        else if (dir === 'down') { r = N - 1 - k; c = i; }
        if (state.grid[r][c] !== line[k]) moved = true;
        state.grid[r][c] = line[k];
      }
    };

    for (let i = 0; i < N; i++) {
      const { row, gained } = slideRowLeft(getLine(i));
      totalGain += gained;
      setLine(i, row);
    }

    if (!moved) return;
    state.history.push({ grid: prevGrid, score: prevScore });
    if (state.history.length > 25) state.history.shift();
    state.score += totalGain;
    state.lastGain = totalGain;
    if (state.score > state.best) {
      state.best = state.score;
      TableTopia.Storage.set('2048_best_' + N, state.best);
    }
    TableTopia.Sound.play(totalGain > 0 ? 'pop' : 'move');
    spawnTile();

    if (!state.won && state.grid.some(r => r.includes(2048))) {
      state.won = true;
      TableTopia.Sound.play('win');
    }
    if (!canMove()) {
      state.over = true;
      TableTopia.Sound.play('error');
    }
    render();
  }

  function canMove() {
    const N = state.size;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v = state.grid[r][c];
        if (v === 0) return true;
        if (r + 1 < N && state.grid[r + 1][c] === v) return true;
        if (c + 1 < N && state.grid[r][c + 1] === v) return true;
      }
    }
    return false;
  }

  function undo() {
    if (!state || !state.history.length) return;
    const prev = state.history.pop();
    state.grid = prev.grid; state.score = prev.score; state.over = false; state.lastGain = 0;
    TableTopia.Sound.play('click'); render();
  }

  function onKey(e) {
    if (!state) return;
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
  }

  function mount(container) { rootEl = container; window.addEventListener('keydown', onKey); startNew(4); }
  function unmount() { window.removeEventListener('keydown', onKey); state = null; rootEl = null; }

  function render() {
    if (!rootEl || !state) return;
    const N = state.size;
    let tilesHtml = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v = state.grid[r][c];
        const st = TILE_STYLES[v] || { bg: '#3c3a32', color: '#f9f6f2' };
        tilesHtml += `<div class="g2048-tile ${v ? 'pop' : ''} ${v >= 1024 ? 'big-num' : ''}" style="background:${st.bg};color:${st.color};">${v || ''}</div>`;
      }
    }

    let overlayHtml = '';
    if (state.won && !state.winDismissed) {
      overlayHtml = `
        <div class="g2048-overlay">
          <h2 style="margin:0;color:var(--accent-gold);">🎉 2048 Reached!</h2>
          <p class="muted-text">Score: ${state.score}</p>
          <div style="display:flex;gap:10px;">
            <button id="g2048-keep" class="btn-primary">Keep Playing</button>
            <button id="g2048-again" class="btn-secondary">New Game</button>
          </div>
        </div>
      `;
    } else if (state.over) {
      overlayHtml = `
        <div class="g2048-overlay">
          <h2 style="margin:0;color:#f87171;">Game Over</h2>
          <p class="muted-text">Final Score: ${state.score}</p>
          <div style="display:flex;gap:10px;">
            <button id="g2048-undo-ov" class="btn-secondary" ${state.history.length ? '' : 'disabled'}>Undo</button>
            <button id="g2048-again" class="btn-primary">Try Again</button>
          </div>
        </div>
      `;
    }

    rootEl.innerHTML = `
      <div class="sp-container">
        <div class="sp-toolbar">
          <div class="pill-group" style="gap:6px;">
            <button class="pill-option ${N === 4 ? 'active' : ''} g2048-sz" data-s="4" style="min-width:58px;padding:6px 10px;">4×4</button>
            <button class="pill-option ${N === 5 ? 'active' : ''} g2048-sz" data-s="5" style="min-width:58px;padding:6px 10px;">5×5</button>
          </div>
          <div style="display:flex;gap:14px;">
            <div class="sp-stat"><span class="sp-stat-label">Score</span><span class="sp-stat-val">${state.score}${state.lastGain ? ` <small style="color:#4ade80;">+${state.lastGain}</small>` : ''}</span></div>
            <div class="sp-stat"><span class="sp-stat-label">Best</span><span class="sp-stat-val" style="color:var(--accent-gold);">${state.best}</span></div>
          </div>
          <button id="g2048-undo" class="btn-secondary btn-sm" ${state.history.length ? '' : 'disabled'}><i class="fa-solid fa-rotate-left"></i> Undo</button>
        </div>

        <div class="g2048-wrap">
          <div id="g2048-board" class="g2048-board" style="grid-template-columns:repeat(${N}, 1fr);grid-template-rows:repeat(${N}, 1fr);">${tilesHtml}</div>
          ${overlayHtml}
        </div>
        <p class="muted-text">Swipe anywhere on the board (or use Arrow keys) to merge tiles.</p>
      </div>
    `;

    const board = rootEl.querySelector('#g2048-board');
    board.addEventListener('pointerdown', e => { touchStart = { x: e.clientX, y: e.clientY }; });
    board.addEventListener('pointerup', e => {
      if (!touchStart) return;
      const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
      touchStart = null;
      if (Math.hypot(dx, dy) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
      else move(dy > 0 ? 'down' : 'up');
    });

    rootEl.querySelector('#g2048-undo').onclick = undo;
    if (rootEl.querySelector('#g2048-undo-ov')) rootEl.querySelector('#g2048-undo-ov').onclick = undo;
    if (rootEl.querySelector('#g2048-keep')) rootEl.querySelector('#g2048-keep').onclick = () => { state.winDismissed = true; render(); };
    if (rootEl.querySelector('#g2048-again')) rootEl.querySelector('#g2048-again').onclick = () => startNew(N);
    rootEl.querySelectorAll('.g2048-sz').forEach(btn => btn.onclick = () => { TableTopia.Sound.play('click'); startNew(Number(btn.dataset.s)); });
  }

  TableTopia.registerGame('game2048', {
    title: '2048',
    category: 'singleplayer',
    tag: 'Number Puzzle',
    getMeta: () => `Best: ${TableTopia.Storage.get('2048_best_4', 0)}`,
    icon: 'fa-solid fa-cubes-stacked',
    bannerBg: 'linear-gradient(135deg, #c2410c, #9a3412)',
    description: 'Warm tactile terracotta 2048 with victory/game-over overlays, score deltas, 4×4 & 5×5 boards, and undo history.',
    rulesHtml: `
      <ul>
        <li>Swipe in any direction to slide all tiles. Matching numbers merge into their sum!</li>
        <li>Reach the <strong>2048</strong> tile to win, or keep going to beat your high score.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
