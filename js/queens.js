/* =========================================================
   TableTopia — Queens (Procedural Colored Regions Logic)
   ========================================================= */
(function () {
  const PASTELS = [
    '#fca5a5', '#fdba74', '#fde047', '#86efac',
    '#93c5fd', '#c4b5fd', '#f9a8d4', '#5eead4'
  ];

  let state = null;
  let rootEl = null;
  let timerId = null;

  function generateQueensPuzzle(N) {
    // 1. Place N non-touching queens (1 per row, 1 per col, no diagonal neighbors)
    const cols = Array(N).fill(-1);
    function backtrack(r) {
      if (r === N) return true;
      const order = Array.from({ length: N }, (_, i) => i).sort(() => Math.random() - 0.5);
      for (const c of order) {
        let ok = true;
        for (let pr = 0; pr < r; pr++) {
          const pc = cols[pr];
          if (pc === c) { ok = false; break; }
          if (Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1) { ok = false; break; }
        }
        if (ok) {
          cols[r] = c;
          if (backtrack(r + 1)) return true;
          cols[r] = -1;
        }
      }
      return false;
    }
    backtrack(0);

    // 2. Grow N contiguous colored regions from the N queen positions
    const regions = Array.from({ length: N }, () => Array(N).fill(-1));
    const frontiers = [];
    for (let r = 0; r < N; r++) {
      regions[r][cols[r]] = r;
      frontiers.push([[r, cols[r]]]);
    }

    let remaining = N * N - N;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    while (remaining > 0) {
      const regIdx = Math.floor(Math.random() * N);
      const fr = frontiers[regIdx];
      if (!fr.length) continue;
      const pick = Math.floor(Math.random() * fr.length);
      const [r, c] = fr[pick];
      const nbrs = dirs
        .map(([dr, dc]) => [r + dr, c + dc])
        .filter(([nr, nc]) => nr >= 0 && nr < N && nc >= 0 && nc < N && regions[nr][nc] === -1);
      if (!nbrs.length) {
        fr.splice(pick, 1);
      } else {
        const [nr, nc] = nbrs[Math.floor(Math.random() * nbrs.length)];
        regions[nr][nc] = regIdx;
        fr.push([nr, nc]);
        remaining--;
      }
    }
    return { N, regions, solution: cols };
  }

  function startNew(N = 7) {
    if (timerId) clearInterval(timerId);
    const { regions, solution } = generateQueensPuzzle(N);
    state = {
      N,
      regions,
      solution,
      // 0 = empty, 1 = X, 2 = Queen
      board: Array.from({ length: N }, () => Array(N).fill(0)),
      seconds: 0,
      won: false
    };
    timerId = setInterval(() => {
      if (state && !state.won) {
        state.seconds++;
        const el = rootEl && rootEl.querySelector('#q-timer');
        if (el) el.textContent = TableTopia.formatTime(state.seconds);
      }
    }, 1000);
    render();
  }

  function mount(container) {
    rootEl = container;
    startNew(7);
  }

  function unmount() {
    if (timerId) clearInterval(timerId);
    timerId = null;
    state = null;
    rootEl = null;
  }

  function getConflicts() {
    const N = state.N;
    const queens = [];
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++)
        if (state.board[r][c] === 2) queens.push([r, c]);

    const bad = new Set();
    for (let i = 0; i < queens.length; i++) {
      for (let j = i + 1; j < queens.length; j++) {
        const [r1, c1] = queens[i], [r2, c2] = queens[j];
        const sameRow = r1 === r2;
        const sameCol = c1 === c2;
        const sameReg = state.regions[r1][c1] === state.regions[r2][c2];
        const touch = Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1;
        if (sameRow || sameCol || sameReg || touch) {
          bad.add(`${r1}_${c1}`);
          bad.add(`${r2}_${c2}`);
        }
      }
    }
    return { bad, count: queens.length };
  }

  function tapCell(r, c) {
    if (!state || state.won) return;
    state.board[r][c] = (state.board[r][c] + 1) % 3;
    TableTopia.Sound.play(state.board[r][c] === 2 ? 'pop' : 'click');

    const { bad, count } = getConflicts();
    if (bad.size > 0) TableTopia.Sound.play('error');
    else if (count === state.N) {
      state.won = true;
      TableTopia.Sound.play('win');
      const prev = TableTopia.Storage.get('queens_best_' + state.N, Infinity);
      if (state.seconds < prev) TableTopia.Storage.set('queens_best_' + state.N, state.seconds);
      TableTopia.toast(`👑 Queens (${state.N}×${state.N}) solved in ${TableTopia.formatTime(state.seconds)}!`);
    }
    render();
  }

  function clearBoard() {
    if (!state) return;
    state.board = Array.from({ length: state.N }, () => Array(state.N).fill(0));
    state.won = false;
    TableTopia.Sound.play('click');
    render();
  }

  function render() {
    if (!rootEl || !state) return;
    const N = state.N;
    const { bad } = getConflicts();
    let cellsHtml = '';

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const reg = state.regions[r][c];
        const val = state.board[r][c];
        const bt = r === 0 || state.regions[r - 1][c] !== reg ? 'bt' : '';
        const br = c === N - 1 || state.regions[r][c + 1] !== reg ? 'br' : '';
        const bb = r === N - 1 || state.regions[r + 1][c] !== reg ? 'bb' : '';
        const bl = c === 0 || state.regions[r][c - 1] !== reg ? 'bl' : '';
        const isBad = bad.has(`${r}_${c}`) ? 'conflict' : '';
        const sym = val === 1 ? '×' : val === 2 ? '👑' : '';

        cellsHtml += `
          <div class="q-cell ${bt} ${br} ${bb} ${bl} ${isBad}" data-r="${r}" data-c="${c}" style="background:${PASTELS[reg % PASTELS.length]};">
            ${sym}
          </div>
        `;
      }
    }

    rootEl.innerHTML = `
      <div class="sp-container">
        <div class="sp-toolbar">
          <div class="pill-group" style="gap:6px;">
            ${[6, 7, 8].map(s => `
              <button class="pill-option ${N === s ? 'active' : ''} q-sz" data-s="${s}" style="min-width:56px;padding:6px 10px;">${s}×${s}</button>
            `).join('')}
          </div>
          <div class="sp-stat"><span class="sp-stat-label">Time</span><span class="sp-stat-val" id="q-timer">${TableTopia.formatTime(state.seconds)}</span></div>
          <button id="q-clear" class="btn-secondary btn-sm"><i class="fa-solid fa-eraser"></i> Clear</button>
        </div>

        <div class="queens-board" style="grid-template-columns:repeat(${N}, 1fr);grid-template-rows:repeat(${N}, 1fr);">
          ${cellsHtml}
        </div>
        <p class="muted-text">Tap once for <strong>×</strong>, twice for <strong>👑</strong>. One crown per row, column, and color—never touching!</p>
      </div>
    `;

    rootEl.querySelectorAll('.q-cell').forEach(el => {
      el.addEventListener('click', () => tapCell(Number(el.dataset.r), Number(el.dataset.c)));
    });
    rootEl.querySelectorAll('.q-sz').forEach(btn => {
      btn.onclick = () => { TableTopia.Sound.play('click'); startNew(Number(btn.dataset.s)); };
    });
    rootEl.querySelector('#q-clear').onclick = clearBoard;
  }

  TableTopia.registerGame('queens', {
    title: 'Queens',
    category: 'singleplayer',
    tag: 'LinkedIn-Style',
    getMeta: () => {
      const b = TableTopia.Storage.get('queens_best_7', null);
      return b ? `Best 7×7: ${TableTopia.formatTime(b)}` : '6×6 / 7×7 / 8×8';
    },
    icon: 'fa-solid fa-crown',
    bannerBg: 'linear-gradient(135deg, #7c3aed, #5b21b6)',
    description: 'Place one crown in every row, column, and pastel color region. No two crowns may touch, even diagonally.',
    rulesHtml: `
      <ul>
        <li>Tap a cell once to mark an <strong>×</strong> (ruled out), tap twice to place a <strong>👑</strong>, and a third time to clear.</li>
        <li>Every row, column, and colored region must contain <strong>exactly one crown</strong>.</li>
        <li>Two crowns cannot touch orthogonally or diagonally.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
