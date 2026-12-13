/* =========================================================
   TableTopia v2 — Tango (Crisp SVG Sun/Moon, Undo, Hint & Rule Feedback)
   ========================================================= */
(function () {
  const SUN_SVG = `<svg class="tango-svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="14" fill="#f59e0b"/><g stroke="#f59e0b" stroke-width="5" stroke-linecap="round"><line x1="32" y1="6" x2="32" y2="13"/><line x1="32" y1="51" x2="32" y2="58"/><line x1="6" y1="32" x2="13" y2="32"/><line x1="51" y1="32" x2="58" y2="32"/><line x1="13.6" y1="13.6" x2="18.6" y2="18.6"/><line x1="45.4" y1="45.4" x2="50.4" y2="50.4"/><line x1="50.4" y1="13.6" x2="45.4" y2="18.6"/><line x1="18.6" y1="45.4" x2="13.6" y2="50.4"/></g></svg>`;
  const MOON_SVG = `<svg class="tango-svg" viewBox="0 0 64 64"><path d="M44 38.5A18 18 0 0 1 25.5 14a18 18 0 1 0 24.5 24.5c-2 .2-4 0-6 0z" fill="#3b82f6"/></svg>`;

  let state = null, rootEl = null, timerId = null;

  function generateValid6x6() {
    const grid = Array.from({ length: 6 }, () => Array(6).fill(0));
    function ok(r, c, v) {
      if (c >= 2 && grid[r][c - 1] === v && grid[r][c - 2] === v) return false;
      if (r >= 2 && grid[r - 1][c] === v && grid[r - 2][c] === v) return false;
      let rCount = 0, cCount = 0;
      for (let i = 0; i < c; i++) if (grid[r][i] === v) rCount++;
      for (let i = 0; i < r; i++) if (grid[i][c] === v) cCount++;
      return rCount < 3 && cCount < 3;
    }
    function solve(pos = 0) {
      if (pos === 36) return true;
      const r = Math.floor(pos / 6), c = pos % 6;
      const vals = Math.random() < 0.5 ? [1, 2] : [2, 1];
      for (const v of vals) {
        if (ok(r, c, v)) { grid[r][c] = v; if (solve(pos + 1)) return true; grid[r][c] = 0; }
      }
      return false;
    }
    solve();
    return grid;
  }

  function startNew() {
    if (timerId) clearInterval(timerId);
    const sol = generateValid6x6();
    const board = Array.from({ length: 6 }, () => Array(6).fill(0));
    const fixed = Array.from({ length: 6 }, () => Array(6).fill(false));

    const coords = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) coords.push([r, c]);
    coords.sort(() => Math.random() - 0.5);
    for (let i = 0; i < 10; i++) { board[coords[i][0]][coords[i][1]] = sol[coords[i][0]][coords[i][1]]; fixed[coords[i][0]][coords[i][1]] = true; }

    const edges = [];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (c < 5) edges.push({ r, c, dir: 'right', type: sol[r][c] === sol[r][c + 1] ? '=' : '×' });
        if (r < 5) edges.push({ r, c, dir: 'bottom', type: sol[r][c] === sol[r + 1][c] ? '=' : '×' });
      }
    }
    edges.sort(() => Math.random() - 0.5);
    state = { sol, board, fixed, clues: edges.slice(0, 10), history: [], seconds: 0, won: false };

    timerId = setInterval(() => {
      if (state && !state.won) {
        state.seconds++;
        const el = rootEl && rootEl.querySelector('#tango-timer');
        if (el) el.textContent = TableTopia.formatTime(state.seconds);
      }
    }, 1000);
    render();
  }

  function mount(container) { rootEl = container; startNew(); }
  function unmount() { if (timerId) clearInterval(timerId); timerId = null; state = null; rootEl = null; }

  function validateBoard() {
    const b = state.board, badCells = new Set(), badClues = new Set();
    let reason = '';

    for (let i = 0; i < 6; i++) {
      let r1 = 0, r2 = 0, c1 = 0, c2 = 0;
      for (let j = 0; j < 6; j++) {
        if (b[i][j] === 1) r1++; if (b[i][j] === 2) r2++;
        if (b[j][i] === 1) c1++; if (b[j][i] === 2) c2++;
        if (j <= 3 && b[i][j] !== 0 && b[i][j] === b[i][j + 1] && b[i][j] === b[i][j + 2]) {
          badCells.add(`${i}_${j}`); badCells.add(`${i}_${j+1}`); badCells.add(`${i}_${j+2}`);
          if (!reason) reason = 'No more than 2 identical symbols may sit side-by-side.';
        }
        if (j <= 3 && b[j][i] !== 0 && b[j][i] === b[j + 1][i] && b[j][i] === b[j + 2][i]) {
          badCells.add(`${j}_${i}`); badCells.add(`${j+1}_${i}`); badCells.add(`${j+2}_${i}`);
          if (!reason) reason = 'No more than 2 identical symbols may sit vertically adjacent.';
        }
      }
      if (r1 > 3 || r2 > 3) { for (let j = 0; j < 6; j++) badCells.add(`${i}_${j}`); if (!reason) reason = 'Each row must have exactly 3 Suns and 3 Moons.'; }
      if (c1 > 3 || c2 > 3) { for (let j = 0; j < 6; j++) badCells.add(`${j}_${i}`); if (!reason) reason = 'Each column must have exactly 3 Suns and 3 Moons.'; }
    }

    state.clues.forEach((cl, idx) => {
      const a = b[cl.r][cl.c], o = cl.dir === 'right' ? b[cl.r][cl.c + 1] : b[cl.r + 1][cl.c];
      if (a !== 0 && o !== 0) {
        if (cl.type === '=' && a !== o) { badClues.add(idx); if (!reason) reason = 'Cells separated by = must have the same symbol.'; }
        if (cl.type === '×' && a === o) { badClues.add(idx); if (!reason) reason = 'Cells separated by × must have opposite symbols.'; }
      }
    });

    const full = b.every(row => row.every(v => v !== 0));
    return { badCells, badClues, reason, solved: full && badCells.size === 0 && badClues.size === 0 };
  }

  function tapCell(r, c) {
    if (!state || state.won || state.fixed[r][c]) return;
    state.history.push(state.board.map(row => [...row]));
    if (state.history.length > 25) state.history.shift();
    state.board[r][c] = (state.board[r][c] + 1) % 3;
    TableTopia.Sound.play('click');

    const { badCells, badClues, solved } = validateBoard();
    if (badCells.size > 0 || badClues.size > 0) TableTopia.Sound.play('error');
    if (solved) {
      state.won = true;
      TableTopia.Sound.play('win');
      const prev = TableTopia.Storage.get('tango_best', Infinity);
      if (state.seconds < prev) TableTopia.Storage.set('tango_best', state.seconds);
      TableTopia.toast(`☀️ Tango solved in ${TableTopia.formatTime(state.seconds)}!`);
    }
    render();
  }

  function giveHint() {
    if (!state || state.won) return;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (!state.fixed[r][c] && state.board[r][c] !== state.sol[r][c]) {
          state.history.push(state.board.map(row => [...row]));
          state.board[r][c] = state.sol[r][c];
          TableTopia.Sound.play('move');
          render();
          return;
        }
      }
    }
  }

  function render() {
    if (!rootEl || !state) return;
    const { badCells, badClues, reason } = validateBoard();
    let cellsHtml = '';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const v = state.board[r][c];
        const sym = v === 1 ? SUN_SVG : v === 2 ? MOON_SVG : '';
        const cellClues = state.clues.map((cl, idx) => ({ ...cl, idx })).filter(cl => cl.r === r && cl.c === c)
          .map(cl => `<span class="tango-clue ${cl.dir} ${badClues.has(cl.idx) ? 'bad' : ''}">${cl.type}</span>`).join('');
        cellsHtml += `<div class="tango-cell ${state.fixed[r][c] ? 'fixed' : ''} ${badCells.has(`${r}_${c}`) ? 'error' : ''}" data-r="${r}" data-c="${c}">${sym}${cellClues}</div>`;
      }
    }

    rootEl.innerHTML = `
      <div class="sp-container">
        <div class="sp-toolbar">
          <div class="sp-stat"><span class="sp-stat-label">Grid</span><span class="sp-stat-val">6×6</span></div>
          <div class="sp-stat"><span class="sp-stat-label">Time</span><span class="sp-stat-val" id="tango-timer">${TableTopia.formatTime(state.seconds)}</span></div>
          <button id="tango-new" class="btn-secondary btn-sm"><i class="fa-solid fa-shuffle"></i> New</button>
        </div>

        ${reason ? `<div class="rule-banner">${reason}</div>` : state.won ? `<div class="rule-banner ok">☀️ Solved in ${TableTopia.formatTime(state.seconds)}!</div>` : ''}

        <div class="tango-board">${cellsHtml}</div>

        <div style="display:flex;gap:8px;width:100%;max-width:440px;">
          <button id="tango-undo" class="btn-secondary btn-sm" style="flex:1;" ${state.history.length ? '' : 'disabled'}><i class="fa-solid fa-rotate-left"></i> Undo</button>
          <button id="tango-hint" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-lightbulb"></i> Hint</button>
          <button id="tango-clear" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-eraser"></i> Clear</button>
        </div>
      </div>
    `;

    rootEl.querySelectorAll('.tango-cell').forEach(el => el.addEventListener('click', () => tapCell(Number(el.dataset.r), Number(el.dataset.c))));
    rootEl.querySelector('#tango-new').onclick = () => { TableTopia.Sound.play('click'); startNew(); };
    rootEl.querySelector('#tango-undo').onclick = () => { if (state.history.length) { state.board = state.history.pop(); state.won = false; render(); } };
    rootEl.querySelector('#tango-hint').onclick = giveHint;
    rootEl.querySelector('#tango-clear').onclick = () => {
      state.history.push(state.board.map(r => [...r]));
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (!state.fixed[r][c]) state.board[r][c] = 0;
      state.won = false; render();
    };
  }

  TableTopia.registerGame('tango', {
    title: 'Tango',
    category: 'singleplayer',
    tag: 'LinkedIn-Style',
    getMeta: () => {
      const b = TableTopia.Storage.get('tango_best', null);
      return b ? `Best: ${TableTopia.formatTime(b)}` : '6×6 Sun & Moon';
    },
    icon: 'fa-solid fa-sun',
    bannerBg: 'linear-gradient(135deg, #0284c7, #0369a1)',
    description: 'Nordic Sun & Moon logic with crisp SVG icons, Undo, Hint, and live rule-violation feedback.',
    rulesHtml: `
      <ul>
        <li>Every row and column must contain <strong>3 Suns</strong> and <strong>3 Moons</strong>.</li>
        <li>No more than <strong>2 identical symbols</strong> may sit adjacent horizontally or vertically.</li>
        <li>Cells separated by <strong>=</strong> must match; cells separated by <strong>×</strong> must be opposite.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
