/* =========================================================
   TableTopia v2 — Sudoku (Undo, Keyboard, 3-Mistake Limit & Counters)
   ========================================================= */
(function () {
  let state = null, rootEl = null, timerId = null;

  function generateSolvedBoard() {
    const board = Array.from({ length: 9 }, () => Array(9).fill(0));
    function isValid(r, c, n) {
      for (let i = 0; i < 9; i++) if (board[r][i] === n || board[i][c] === n) return false;
      const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          if (board[br + i][bc + j] === n) return false;
      return true;
    }
    function solve(pos = 0) {
      if (pos === 81) return true;
      const r = Math.floor(pos / 9), c = pos % 9;
      const nums = [1,2,3,4,5,6,7,8,9].sort(() => Math.random() - 0.5);
      for (const n of nums) {
        if (isValid(r, c, n)) {
          board[r][c] = n;
          if (solve(pos + 1)) return true;
          board[r][c] = 0;
        }
      }
      return false;
    }
    solve();
    return board;
  }

  function createPuzzle(diff) {
    const sol = generateSolvedBoard();
    const grid = sol.map(r => [...r]);
    const removals = diff === 'easy' ? 35 : diff === 'hard' ? 53 : 44;
    const coords = [];
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) coords.push([r, c]);
    coords.sort(() => Math.random() - 0.5);
    for (let i = 0; i < removals; i++) grid[coords[i][0]][coords[i][1]] = 0;
    return { sol, grid };
  }

  function startNew(diff) {
    if (timerId) clearInterval(timerId);
    const { sol, grid } = createPuzzle(diff);
    state = {
      diff, sol, grid,
      given: grid.map(r => r.map(v => v !== 0)),
      notes: Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set())),
      selected: [0, 0], noteMode: false, mistakes: 0, maxMistakes: 3,
      seconds: 0, won: false, lost: false, history: []
    };
    timerId = setInterval(() => {
      if (state && !state.won && !state.lost) {
        state.seconds++;
        const el = rootEl && rootEl.querySelector('#sud-timer');
        if (el) el.textContent = TableTopia.formatTime(state.seconds);
      }
    }, 1000);
    render();
  }

  function pushUndo() {
    state.history.push({
      grid: state.grid.map(r => [...r]),
      notes: state.notes.map(r => r.map(s => new Set(s)))
    });
    if (state.history.length > 30) state.history.shift();
  }

  function undo() {
    if (!state || !state.history.length || state.won || state.lost) return;
    const prev = state.history.pop();
    state.grid = prev.grid; state.notes = prev.notes;
    TableTopia.Sound.play('click');
    render();
  }

  function onKey(e) {
    if (!state || state.won || state.lost) return;
    if (e.key >= '1' && e.key <= '9') { e.preventDefault(); enterNumber(Number(e.key)); }
    else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); eraseCell(); }
    else if (e.key.toLowerCase() === 'n') { state.noteMode = !state.noteMode; render(); }
    else if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      let [r, c] = state.selected;
      if (e.key === 'ArrowUp') r = (r + 8) % 9;
      if (e.key === 'ArrowDown') r = (r + 1) % 9;
      if (e.key === 'ArrowLeft') c = (c + 8) % 9;
      if (e.key === 'ArrowRight') c = (c + 1) % 9;
      state.selected = [r, c]; render();
    }
  }

  function mount(container, config) {
    rootEl = container;
    window.addEventListener('keydown', onKey);
    startNew((config && config.diff) || 'medium');
  }

  function unmount() {
    window.removeEventListener('keydown', onKey);
    if (timerId) clearInterval(timerId);
    timerId = null; state = null; rootEl = null;
  }

  function enterNumber(n) {
    if (!state || state.won || state.lost) return;
    const [r, c] = state.selected;
    if (state.given[r][c]) return;
    pushUndo();

    if (state.noteMode) {
      if (state.grid[r][c] !== 0) return;
      if (state.notes[r][c].has(n)) state.notes[r][c].delete(n);
      else state.notes[r][c].add(n);
      TableTopia.Sound.play('click');
      render();
      return;
    }

    state.grid[r][c] = n;
    state.notes[r][c].clear();
    if (n !== state.sol[r][c]) {
      state.mistakes++;
      TableTopia.Sound.play('error');
      if (state.mistakes >= state.maxMistakes) {
        state.lost = true;
        TableTopia.toast('3 mistakes reached — Game Over! Tap New Puzzle to retry.');
      }
    } else {
      TableTopia.Sound.play('pop');
      for (let i = 0; i < 9; i++) { state.notes[r][i].delete(n); state.notes[i][c].delete(n); }
      const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) state.notes[br + i][bc + j].delete(n);

      let complete = true;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (state.grid[i][j] !== state.sol[i][j]) complete = false;
      if (complete) {
        state.won = true;
        TableTopia.Sound.play('win');
        const prevBest = TableTopia.Storage.get('sudoku_best_' + state.diff, Infinity);
        if (state.seconds < prevBest) TableTopia.Storage.set('sudoku_best_' + state.diff, state.seconds);
        TableTopia.toast(`🎉 Sudoku solved in ${TableTopia.formatTime(state.seconds)}!`);
      }
    }
    render();
  }

  function eraseCell() {
    if (!state || state.won || state.lost) return;
    const [r, c] = state.selected;
    if (state.given[r][c]) return;
    pushUndo();
    state.grid[r][c] = 0; state.notes[r][c].clear();
    TableTopia.Sound.play('click'); render();
  }

  function giveHint() {
    if (!state || state.won || state.lost) return;
    const [r, c] = state.selected;
    if (!state.given[r][c] && state.grid[r][c] !== state.sol[r][c]) {
      pushUndo();
      state.grid[r][c] = state.sol[r][c]; state.notes[r][c].clear();
      TableTopia.Sound.play('move'); render();
    }
  }

  function render() {
    if (!rootEl || !state) return;
    const [sr, sc] = state.selected;
    const selVal = state.grid[sr][sc];

    const counts = Array(10).fill(0);
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++)
        if (state.grid[r][c] === state.sol[r][c]) counts[state.grid[r][c]]++;

    let cellsHtml = '';
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = state.grid[r][c];
        const isGiven = state.given[r][c];
        const isSel = r === sr && c === sc;
        const isPeer = !isSel && (r === sr || c === sc || (Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3)));
        const isSame = !isSel && selVal !== 0 && val === selVal;
        const isErr = val !== 0 && val !== state.sol[r][c];
        let inner = val !== 0 ? val : '';
        if (val === 0 && state.notes[r][c].size > 0) {
          inner = `<div class="sud-notes">${[1,2,3,4,5,6,7,8,9].map(n => `<span>${state.notes[r][c].has(n) ? n : ''}</span>`).join('')}</div>`;
        }
        cellsHtml += `<div class="sud-cell r${r} c${c} ${isGiven ? 'given' : ''} ${isPeer ? 'peer' : ''} ${isSame ? 'same' : ''} ${isSel ? 'selected' : ''} ${isErr ? 'error' : ''}" data-r="${r}" data-c="${c}">${inner}</div>`;
      }
    }

    rootEl.innerHTML = `
      <div class="sp-container">
        <div class="sp-toolbar">
          <div class="pill-group" style="gap:6px;">
            ${['easy', 'medium', 'hard'].map(d => `<button class="pill-option ${state.diff === d ? 'active' : ''} sud-diff" data-d="${d}" style="min-width:62px;padding:6px 10px;font-size:0.8rem;text-transform:capitalize;">${d}</button>`).join('')}
          </div>
          <div style="display:flex;gap:14px;">
            <div class="sp-stat"><span class="sp-stat-label">Mistakes</span><span class="sp-stat-val" style="color:${state.mistakes >= 2 ? '#f87171' : 'inherit'};">${state.mistakes}/${state.maxMistakes}</span></div>
            <div class="sp-stat"><span class="sp-stat-label">Time</span><span class="sp-stat-val" id="sud-timer">${TableTopia.formatTime(state.seconds)}</span></div>
          </div>
        </div>

        ${state.lost ? `<div class="rule-banner">Game Over (3/3 mistakes). <button id="sud-retry" class="btn-primary btn-sm" style="margin-left:8px;">New Puzzle</button></div>` : ''}

        <div class="sudoku-board">${cellsHtml}</div>

        <div style="display:flex;gap:8px;width:100%;max-width:480px;">
          <button id="sud-undo-btn" class="btn-secondary btn-sm" style="flex:1;" ${state.history.length ? '' : 'disabled'}><i class="fa-solid fa-rotate-left"></i> Undo</button>
          <button id="sud-note-btn" class="${state.noteMode ? 'btn-primary' : 'btn-secondary'} btn-sm" style="flex:1;"><i class="fa-solid fa-pencil"></i> Notes</button>
          <button id="sud-erase-btn" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-eraser"></i> Erase</button>
          <button id="sud-hint-btn" class="btn-secondary btn-sm" style="flex:1;"><i class="fa-solid fa-lightbulb"></i> Hint</button>
        </div>

        <div class="sud-numpad">
          ${[1,2,3,4,5,6,7,8,9].map(n => `
            <button class="sud-key ${counts[n] >= 9 ? 'done' : ''}" data-n="${n}">
              <span>${n}</span>
              <small>${Math.max(0, 9 - counts[n])}</small>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    rootEl.querySelectorAll('.sud-cell').forEach(el => el.addEventListener('click', () => { state.selected = [Number(el.dataset.r), Number(el.dataset.c)]; render(); }));
    rootEl.querySelectorAll('.sud-key').forEach(btn => btn.addEventListener('click', () => enterNumber(Number(btn.dataset.n))));
    rootEl.querySelectorAll('.sud-diff').forEach(btn => btn.addEventListener('click', () => { TableTopia.Sound.play('click'); startNew(btn.dataset.d); }));
    rootEl.querySelector('#sud-undo-btn').onclick = undo;
    rootEl.querySelector('#sud-note-btn').onclick = () => { state.noteMode = !state.noteMode; TableTopia.Sound.play('click'); render(); };
    rootEl.querySelector('#sud-erase-btn').onclick = eraseCell;
    rootEl.querySelector('#sud-hint-btn').onclick = giveHint;
    if (rootEl.querySelector('#sud-retry')) rootEl.querySelector('#sud-retry').onclick = () => startNew(state.diff);
  }

  TableTopia.registerGame('sudoku', {
    title: 'Sudoku',
    category: 'singleplayer',
    tag: 'Logic Classic',
    getMeta: () => {
      const b = TableTopia.Storage.get('sudoku_best_medium', null);
      return b ? `Best: ${TableTopia.formatTime(b)}` : 'Easy / Med / Hard';
    },
    icon: 'fa-solid fa-table-cells',
    bannerBg: 'linear-gradient(135deg, #1e3a8a, #1e40af)',
    description: 'Editorial ink-and-paper Sudoku with Undo, keyboard support, 3-mistake mode, pencil notes, and remaining-digit counters.',
    rulesHtml: `
      <ul>
        <li>Fill every row, column, and 3×3 box with digits <strong>1 to 9</strong> without repeats.</li>
        <li>Toggle <strong>Notes</strong> (or press <code>N</code>) to jot down candidates.</li>
        <li>You have <strong>3 mistakes</strong> before Game Over.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
