/* =========================================================
   TableTopia — Tango (6×6 Sun & Moon Constraint Logic)
   ========================================================= */
(function () {
  let state = null;
  let rootEl = null;
  let timerId = null;

  function generateValid6x6() {
    const grid = Array.from({ length: 6 }, () => Array(6).fill(0));
    function ok(r, c, v) {
      // No 3 in a row horizontally
      if (c >= 2 && grid[r][c - 1] === v && grid[r][c - 2] === v) return false;
      // No 3 in a row vertically
      if (r >= 2 && grid[r - 1][c] === v && grid[r - 2][c] === v) return false;
      // Max 3 of same symbol per row / col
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
        if (ok(r, c, v)) {
          grid[r][c] = v;
          if (solve(pos + 1)) return true;
          grid[r][c] = 0;
        }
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

    // Reveal 10 random starting cells
    const coords = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) coords.push([r, c]);
    coords.sort(() => Math.random() - 0.5);
    for (let i = 0; i < 10; i++) {
      const [r, c] = coords[i];
      board[r][c] = sol[r][c];
      fixed[r][c] = true;
    }

    // Add 10 random '=' or '×' clues between adjacent cells
    const edges = [];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (c < 5) edges.push({ r, c, dir: 'right', type: sol[r][c] === sol[r][c + 1] ? '=' : '×' });
        if (r < 5) edges.push({ r, c, dir: 'bottom', type: sol[r][c] === sol[r + 1][c] ? '=' : '×' });
      }
    }
    edges.sort(() => Math.random() - 0.5);
    const clues = edges.slice(0, 10);

    state = { sol, board, fixed, clues, seconds: 0, won: false };
    timerId = setInterval(() => {
      if (state && !state.won) {
        state.seconds++;
        const el = rootEl && rootEl.querySelector('#tango-timer');
        if (el) el.textContent = TableTopia.formatTime(state.seconds);
      }
    }, 1000);
    render();
  }

  function mount(container) {
    rootEl = container;
    startNew();
  }

  function unmount() {
    if (timerId) clearInterval(timerId);
    timerId = null;
    state = null;
    rootEl = null;
  }

  function validateBoard() {
    const b = state.board;
    const badCells = new Set();
    const badClues = new Set();

    // Check rows & cols
    for (let i = 0; i < 6; i++) {
      let r1 = 0, r2 = 0, c1 = 0, c2 = 0;
      for (let j = 0; j < 6; j++) {
        if (b[i][j] === 1) r1++;
        if (b[i][j] === 2) r2++;
        if (b[j][i] === 1) c1++;
        if (b[j][i] === 2) c2++;
        if (j <= 3 && b[i][j] !== 0 && b[i][j] === b[i][j + 1] && b[i][j] === b[i][j + 2]) {
          badCells.add(`${i}_${j}`); badCells.add(`${i}_${j+1}`); badCells.add(`${i}_${j+2}`);
        }
        if (j <= 3 && b[j][i] !== 0 && b[j][i] === b[j + 1][i] && b[j][i] === b[j + 2][i]) {
          badCells.add(`${j}_${i}`); badCells.add(`${j+1}_${i}`); badCells.add(`${j+2}_${i}`);
        }
      }
      if (r1 > 3 || r2 > 3) for (let j = 0; j < 6; j++) badCells.add(`${i}_${j}`);
      if (c1 > 3 || c2 > 3) for (let j = 0; j < 6; j++) badCells.add(`${j}_${i}`);
    }

    // Check clues
    state.clues.forEach((cl, idx) => {
      const a = b[cl.r][cl.c];
      const o = cl.dir === 'right' ? b[cl.r][cl.c + 1] : b[cl.r + 1][cl.c];
      if (a !== 0 && o !== 0) {
        if (cl.type === '=' && a !== o) badClues.add(idx);
        if (cl.type === '×' && a === o) badClues.add(idx);
      }
    });

    const full = b.every(row => row.every(v => v !== 0));
    return { badCells, badClues, solved: full && badCells.size === 0 && badClues.size === 0 };
  }

  function tapCell(r, c) {
    if (!state || state.won || state.fixed[r][c]) return;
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

  function render() {
    if (!rootEl || !state) return;
    const { badCells, badClues } = validateBoard();

    let cellsHtml = '';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const v = state.board[r][c];
        const sym = v === 1 ? '☀️' : v === 2 ? '🌙' : '';
        const isFixed = state.fixed[r][c];
        const isErr = badCells.has(`${r}_${c}`);

        const cellClues = state.clues
          .map((cl, idx) => ({ ...cl, idx }))
          .filter(cl => cl.r === r && cl.c === c)
          .map(cl => `<span class="tango-clue ${cl.dir} ${badClues.has(cl.idx) ? 'bad' : ''}">${cl.type}</span>`)
          .join('');

        cellsHtml += `
          <div class="tango-cell ${isFixed ? 'fixed' : ''} ${isErr ? 'error' : ''}" data-r="${r}" data-c="${c}">
            ${sym}
            ${cellClues}
          </div>
        `;
      }
    }

    rootEl.innerHTML = `
      <div class="sp-container">
        <div class="sp-toolbar">
          <div class="sp-stat"><span class="sp-stat-label">Grid</span><span class="sp-stat-val">6×6</span></div>
          <div class="sp-stat"><span class="sp-stat-label">Time</span><span class="sp-stat-val" id="tango-timer">${TableTopia.formatTime(state.seconds)}</span></div>
          <button id="tango-new" class="btn-secondary btn-sm"><i class="fa-solid fa-shuffle"></i> New Puzzle</button>
        </div>

        <div class="tango-board">${cellsHtml}</div>
        <p class="muted-text">Tap to cycle <strong>☀️</strong> / <strong>🌙</strong>. 3 of each per row/col, max 2 in a row, obey <strong>=</strong> and <strong>×</strong>.</p>
      </div>
    `;

    rootEl.querySelectorAll('.tango-cell').forEach(el => {
      el.addEventListener('click', () => tapCell(Number(el.dataset.r), Number(el.dataset.c)));
    });
    rootEl.querySelector('#tango-new').onclick = () => { TableTopia.Sound.play('click'); startNew(); };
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
    description: 'Nordic Sun & Moon logic. Balance 3 Suns and 3 Moons per row & column while honoring = and × constraints.',
    rulesHtml: `
      <ul>
        <li>Every row and column must contain <strong>3 Suns (☀️)</strong> and <strong>3 Moons (🌙)</strong>.</li>
        <li>No more than <strong>2 identical symbols</strong> may sit adjacent horizontally or vertically.</li>
        <li>Cells separated by <strong>=</strong> must be the same; cells separated by <strong>×</strong> must be opposite.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
