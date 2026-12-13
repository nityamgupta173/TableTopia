/* =========================================================
   TableTopia v2 — Zip (True Randomized Hamiltonian Paths + Tap-Backtrack + Hint)
   ========================================================= */
(function () {
  let state = null, rootEl = null, timerId = null;

  function generateHamiltonianPath(N) {
    // Backtracking with Warnsdorff-style neighbor ordering for genuine winding paths
    const total = N * N;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let attempt = 0; attempt < 25; attempt++) {
      const vis = Array.from({ length: N }, () => Array(N).fill(false));
      const sr = Math.floor(Math.random() * N), sc = Math.floor(Math.random() * N);
      const path = [[sr, sc]];
      vis[sr][sc] = true;
      let steps = 0;

      function dfs(r, c) {
        if (path.length === total) return true;
        if (++steps > 4000) return false;
        const nbrs = [];
        for (const [dr, dc] of dirs) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < N && nc >= 0 && nc < N && !vis[nr][nc]) {
            let deg = 0;
            for (const [d2r, d2c] of dirs) {
              const ar = nr + d2r, ac = nc + d2c;
              if (ar >= 0 && ar < N && ac >= 0 && ac < N && !vis[ar][ac]) deg++;
            }
            nbrs.push({ nr, nc, deg: deg + Math.random() * 1.4 });
          }
        }
        nbrs.sort((a, b) => a.deg - b.deg);
        for (const nb of nbrs) {
          vis[nb.nr][nb.nc] = true;
          path.push([nb.nr, nb.nc]);
          if (dfs(nb.nr, nb.nc)) return true;
          path.pop();
          vis[nb.nr][nb.nc] = false;
        }
        return false;
      }
      if (dfs(sr, sc)) return path;
    }
    // Fallback snake
    const fb = [];
    for (let r = 0; r < N; r++) {
      if (r % 2 === 0) for (let c = 0; c < N; c++) fb.push([r, c]);
      else for (let c = N - 1; c >= 0; c--) fb.push([r, c]);
    }
    return fb;
  }

  function startNew(N = 6) {
    if (timerId) clearInterval(timerId);
    const fullPath = generateHamiltonianPath(N);
    const total = N * N;
    const numCheckpoints = N === 5 ? 6 : N === 6 ? 8 : 10;
    const checkpoints = {};
    const step = (total - 1) / (numCheckpoints - 1);
    for (let i = 0; i < numCheckpoints; i++) {
      const [r, c] = fullPath[Math.round(i * step)];
      checkpoints[`${r}_${c}`] = i + 1;
    }

    state = {
      N, fullPath, checkpoints, maxCp: numCheckpoints,
      path: [fullPath[0]], dragging: false, seconds: 0, won: false
    };

    timerId = setInterval(() => {
      if (state && !state.won) {
        state.seconds++;
        const el = rootEl && rootEl.querySelector('#zip-timer');
        if (el) el.textContent = TableTopia.formatTime(state.seconds);
      }
    }, 1000);
    render();
  }

  function mount(container) { rootEl = container; startNew(6); }
  function unmount() { if (timerId) clearInterval(timerId); timerId = null; state = null; rootEl = null; }

  function isAdj(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1; }

  function nextRequiredCheckpoint() {
    let highest = 1;
    for (const [r, c] of state.path) {
      const cp = state.checkpoints[`${r}_${c}`];
      if (cp && cp > highest) highest = cp;
    }
    return highest + 1;
  }

  function tryStepTo(r, c, allowJumpBack = false) {
    if (!state || state.won) return;
    const idx = state.path.findIndex(p => p[0] === r && p[1] === c);

    // Tap or drag back onto an earlier cell in the path to truncate/backtrack cleanly
    if (idx !== -1 && idx < state.path.length - 1) {
      if (allowJumpBack || idx === state.path.length - 2) {
        state.path = state.path.slice(0, idx + 1);
        TableTopia.Sound.play('click');
        render();
      }
      return;
    }
    if (idx !== -1) return;

    const head = state.path[state.path.length - 1];
    if (!isAdj(head, [r, c])) return;

    const cp = state.checkpoints[`${r}_${c}`];
    if (cp && cp !== nextRequiredCheckpoint()) { TableTopia.Sound.play('error'); return; }

    state.path.push([r, c]);
    TableTopia.Sound.play('pop');

    if (state.path.length === state.N * state.N && cp === state.maxCp) {
      state.won = true; state.dragging = false;
      TableTopia.Sound.play('win');
      const prev = TableTopia.Storage.get('zip_best_' + state.N, Infinity);
      if (state.seconds < prev) TableTopia.Storage.set('zip_best_' + state.N, state.seconds);
      TableTopia.toast(`⚡ Zip (${state.N}×${state.N}) completed in ${TableTopia.formatTime(state.seconds)}!`);
    }
    render();
  }

  function giveHint() {
    if (!state || state.won) return;
    // Align prefix with fullPath and advance 1 step
    let matchLen = 0;
    while (matchLen < state.path.length && matchLen < state.fullPath.length &&
      state.path[matchLen][0] === state.fullPath[matchLen][0] &&
      state.path[matchLen][1] === state.fullPath[matchLen][1]) {
      matchLen++;
    }
    state.path = state.fullPath.slice(0, Math.min(state.fullPath.length, matchLen + 1));
    TableTopia.Sound.play('move');
    if (state.path.length === state.fullPath.length) {
      state.won = true;
      TableTopia.Sound.play('win');
    }
    render();
  }

  function render() {
    if (!rootEl || !state) return;
    const N = state.N;
    const inPathSet = new Set(state.path.map(([r, c]) => `${r}_${c}`));
    const head = state.path[state.path.length - 1];
    const headKey = `${head[0]}_${head[1]}`;

    const pts = state.path.map(([r, c]) => `${((c + 0.5) / N) * 100},${((r + 0.5) / N) * 100}`).join(' ');

    let cellsHtml = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const key = `${r}_${c}`;
        const cp = state.checkpoints[key];
        cellsHtml += `
          <div class="zip-cell ${inPathSet.has(key) ? 'in-path' : ''} ${key === headKey ? 'head' : ''}" data-r="${r}" data-c="${c}">
            ${cp ? `<div class="zip-node">${cp}</div>` : ''}
          </div>
        `;
      }
    }

    rootEl.innerHTML = `
      <div class="sp-container">
        <div class="sp-toolbar">
          <div class="pill-group" style="gap:6px;">
            ${[5, 6, 7].map(s => `<button class="pill-option ${N === s ? 'active' : ''} zip-sz" data-s="${s}" style="min-width:54px;padding:6px 10px;">${s}×${s}</button>`).join('')}
          </div>
          <div class="sp-stat"><span class="sp-stat-label">Cells</span><span class="sp-stat-val">${state.path.length}/${N * N}</span></div>
          <div class="sp-stat"><span class="sp-stat-label">Time</span><span class="sp-stat-val" id="zip-timer">${TableTopia.formatTime(state.seconds)}</span></div>
        </div>

        <div class="zip-board-wrap" id="zip-wrap">
          <svg class="zip-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline points="${pts}" fill="none" stroke="#818cf8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.9" />
          </svg>
          <div class="zip-grid" style="grid-template-columns:repeat(${N}, 1fr);grid-template-rows:repeat(${N}, 1fr);">${cellsHtml}</div>
        </div>

        <div style="display:flex;gap:8px;width:100%;max-width:460px;">
          <button id="zip-hint" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-lightbulb"></i> Hint</button>
          <button id="zip-reset" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-rotate-left"></i> Reset</button>
          <button id="zip-new" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-shuffle"></i> New</button>
        </div>
      </div>
    `;

    const wrap = rootEl.querySelector('#zip-wrap');
    function cellAtPointer(e) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const cell = el && el.closest ? el.closest('.zip-cell') : null;
      return cell ? [Number(cell.dataset.r), Number(cell.dataset.c)] : null;
    }

    wrap.addEventListener('pointerdown', e => {
      const pt = cellAtPointer(e);
      if (!pt) return;
      state.dragging = true;
      tryStepTo(pt[0], pt[1], true);
    });
    wrap.addEventListener('pointermove', e => {
      if (!state || !state.dragging) return;
      e.preventDefault();
      const pt = cellAtPointer(e);
      if (pt) tryStepTo(pt[0], pt[1], false);
    });
    window.addEventListener('pointerup', () => { if (state) state.dragging = false; }, { once: true });

    rootEl.querySelectorAll('.zip-sz').forEach(btn => btn.onclick = () => { TableTopia.Sound.play('click'); startNew(Number(btn.dataset.s)); });
    rootEl.querySelector('#zip-hint').onclick = giveHint;
    rootEl.querySelector('#zip-reset').onclick = () => { state.path = [state.fullPath[0]]; state.won = false; TableTopia.Sound.play('click'); render(); };
    rootEl.querySelector('#zip-new').onclick = () => { TableTopia.Sound.play('click'); startNew(N); };
  }

  TableTopia.registerGame('zip', {
    title: 'Zip',
    category: 'singleplayer',
    tag: 'LinkedIn-Style',
    getMeta: () => {
      const b = TableTopia.Storage.get('zip_best_6', null);
      return b ? `Best 6×6: ${TableTopia.formatTime(b)}` : '5×5 / 6×6 / 7×7';
    },
    icon: 'fa-solid fa-route',
    bannerBg: 'linear-gradient(135deg, #4338ca, #312e81)',
    description: 'True randomized winding Hamiltonian paths with tap-to-backtrack, Hint, and ordered checkpoints.',
    rulesHtml: `
      <ul>
        <li>Start at <strong>1</strong> and drag continuously across adjacent squares to visit every checkpoint in order.</li>
        <li>Fill <strong>every square</strong> and finish on the final number to win.</li>
        <li>Tap any earlier square in your path to backtrack instantly.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
