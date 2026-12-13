/* =========================================================
   TableTopia v2 — Queens (Auto-X Helper, Undo, Hint & Conflict Reasons)
   ========================================================= */
(function () {
  const PASTELS = ['#fca5a5', '#fdba74', '#fde047', '#86efac', '#93c5fd', '#c4b5fd', '#f9a8d4', '#5eead4'];
  let state = null, rootEl = null, timerId = null;

  function generateQueensPuzzle(N) {
    const cols = Array(N).fill(-1);
    function backtrack(r) {
      if (r === N) return true;
      const order = Array.from({ length: N }, (_, i) => i).sort(() => Math.random() - 0.5);
      for (const c of order) {
        let ok = true;
        for (let pr = 0; pr < r; pr++) {
          const pc = cols[pr];
          if (pc === c || (Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1)) { ok = false; break; }
        }
        if (ok) { cols[r] = c; if (backtrack(r + 1)) return true; cols[r] = -1; }
      }
      return false;
    }
    backtrack(0);

    const regions = Array.from({ length: N }, () => Array(N).fill(-1));
    const frontiers = [];
    for (let r = 0; r < N; r++) { regions[r][cols[r]] = r; frontiers.push([[r, cols[r]]]); }

    let remaining = N * N - N;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    while (remaining > 0) {
      const regIdx = Math.floor(Math.random() * N);
      const fr = frontiers[regIdx];
      if (!fr.length) continue;
      const pick = Math.floor(Math.random() * fr.length);
      const [r, c] = fr[pick];
      const nbrs = dirs.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => nr >= 0 && nr < N && nc >= 0 && nc < N && regions[nr][nc] === -1);
      if (!nbrs.length) fr.splice(pick, 1);
      else {
        const [nr, nc] = nbrs[Math.floor(Math.random() * nbrs.length)];
        regions[nr][nc] = regIdx; fr.push([nr, nc]); remaining--;
      }
    }
    return { N, regions, solution: cols };
  }

  function startNew(N = 7) {
    if (timerId) clearInterval(timerId);
    const { regions, solution } = generateQueensPuzzle(N);
    state = {
      N, regions, solution,
      board: Array.from({ length: N }, () => Array(N).fill(0)),
      autoX: true, history: [], seconds: 0, won: false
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

  function mount(container) { rootEl = container; startNew(7); }
  function unmount() { if (timerId) clearInterval(timerId); timerId = null; state = null; rootEl = null; }

  function getConflicts() {
    const N = state.N;
    const queens = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (state.board[r][c] === 2) queens.push([r, c]);

    const bad = new Set();
    let reason = '';
    for (let i = 0; i < queens.length; i++) {
      for (let j = i + 1; j < queens.length; j++) {
        const [r1, c1] = queens[i], [r2, c2] = queens[j];
        const sameRow = r1 === r2, sameCol = c1 === c2;
        const sameReg = state.regions[r1][c1] === state.regions[r2][c2];
        const touch = Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1;
        if (sameRow || sameCol || sameReg || touch) {
          bad.add(`${r1}_${c1}`); bad.add(`${r2}_${c2}`);
          if (!reason) {
            if (sameRow) reason = 'Two crowns cannot share the same row.';
            else if (sameCol) reason = 'Two crowns cannot share the same column.';
            else if (sameReg) reason = 'Two crowns cannot share the same colored region.';
            else reason = 'Crowns cannot touch each other, even diagonally.';
          }
        }
      }
    }
    return { bad, count: queens.length, reason };
  }

  function applyAutoX(r, c) {
    if (!state.autoX) return;
    const N = state.N, reg = state.regions[r][c];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        if (i === r && j === c) continue;
        if (state.board[i][j] === 0 && (i === r || j === c || state.regions[i][j] === reg || (Math.abs(i - r) <= 1 && Math.abs(j - c) <= 1))) {
          state.board[i][j] = 1;
        }
      }
    }
  }

  function tapCell(r, c) {
    if (!state || state.won) return;
    state.history.push(state.board.map(row => [...row]));
    if (state.history.length > 25) state.history.shift();

    state.board[r][c] = (state.board[r][c] + 1) % 3;
    if (state.board[r][c] === 2) applyAutoX(r, c);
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

  function giveHint() {
    if (!state || state.won) return;
    for (let r = 0; r < state.N; r++) {
      const c = state.solution[r];
      if (state.board[r][c] !== 2) {
        state.history.push(state.board.map(row => [...row]));
        state.board[r][c] = 2;
        applyAutoX(r, c);
        TableTopia.Sound.play('move');
        render();
        return;
      }
    }
  }

  function undo() {
    if (!state || !state.history.length) return;
    state.board = state.history.pop();
    state.won = false;
    TableTopia.Sound.play('click');
    render();
  }

  function render() {
    if (!rootEl || !state) return;
    const N = state.N;
    const { bad, reason } = getConflicts();
    let cellsHtml = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const reg = state.regions[r][c], val = state.board[r][c];
        const bt = r === 0 || state.regions[r - 1][c] !== reg ? 'bt' : '';
        const br = c === N - 1 || state.regions[r][c + 1] !== reg ? 'br' : '';
        const bb = r === N - 1 || state.regions[r + 1][c] !== reg ? 'bb' : '';
        const bl = c === 0 || state.regions[r][c - 1] !== reg ? 'bl' : '';
        const sym = val === 1 ? '×' : val === 2 ? '👑' : '';
        cellsHtml += `<div class="q-cell ${bt} ${br} ${bb} ${bl} ${bad.has(`${r}_${c}`) ? 'conflict' : ''}" data-r="${r}" data-c="${c}" style="background:${PASTELS[reg % PASTELS.length]};">${sym}</div>`;
      }
    }

    rootEl.innerHTML = `
      <div class="sp-container">
        <div class="sp-toolbar">
          <div class="pill-group" style="gap:6px;">
            ${[6, 7, 8].map(s => `<button class="pill-option ${N === s ? 'active' : ''} q-sz" data-s="${s}" style="min-width:54px;padding:6px 10px;">${s}×${s}</button>`).join('')}
          </div>
          <div class="sp-stat"><span class="sp-stat-label">Time</span><span class="sp-stat-val" id="q-timer">${TableTopia.formatTime(state.seconds)}</span></div>
          <button id="q-autox" class="${state.autoX ? 'btn-primary' : 'btn-secondary'} btn-sm">Auto-×</button>
        </div>

        ${reason ? `<div class="rule-banner">${reason}</div>` : state.won ? `<div class="rule-banner ok">👑 Solved in ${TableTopia.formatTime(state.seconds)}!</div>` : ''}

        <div class="queens-board" style="grid-template-columns:repeat(${N}, 1fr);grid-template-rows:repeat(${N}, 1fr);">${cellsHtml}</div>

        <div style="display:flex;gap:8px;width:100%;max-width:460px;">
          <button id="q-undo" class="btn-secondary btn-sm" style="flex:1;" ${state.history.length ? '' : 'disabled'}><i class="fa-solid fa-rotate-left"></i> Undo</button>
          <button id="q-hint" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-lightbulb"></i> Hint</button>
          <button id="q-clear" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-eraser"></i> Clear</button>
        </div>
      </div>
    `;

    rootEl.querySelectorAll('.q-cell').forEach(el => el.addEventListener('click', () => tapCell(Number(el.dataset.r), Number(el.dataset.c))));
    rootEl.querySelectorAll('.q-sz').forEach(btn => btn.onclick = () => { TableTopia.Sound.play('click'); startNew(Number(btn.dataset.s)); });
    rootEl.querySelector('#q-autox').onclick = () => { state.autoX = !state.autoX; TableTopia.Sound.play('click'); render(); };
    rootEl.querySelector('#q-undo').onclick = undo;
    rootEl.querySelector('#q-hint').onclick = giveHint;
    rootEl.querySelector('#q-clear').onclick = () => { state.history.push(state.board.map(r => [...r])); state.board = Array.from({ length: N }, () => Array(N).fill(0)); state.won = false; render(); };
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
    description: 'Place one crown in every row, column, and pastel region—with Auto-× helper, Undo, Hint, and live rule feedback.',
    rulesHtml: `
      <ul>
        <li>Tap once for <strong>×</strong>, twice for <strong>👑</strong>, and a third time to clear.</li>
        <li>Every row, column, and colored region must contain <strong>exactly one crown</strong>.</li>
        <li>No two crowns may touch orthogonally or diagonally.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
