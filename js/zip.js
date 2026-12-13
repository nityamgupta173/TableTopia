/* =========================================================
   TableTopia — Zip (Continuous Hamiltonian Path Puzzle)
   ========================================================= */
(function () {
  let state = null;
  let rootEl = null;
  let timerId = null;

  function generateSnakePath(N) {
    // Build a randomized Hamiltonian path via snake + random row/col flips & transpose
    const path = [];
    for (let r = 0; r < N; r++) {
      if (r % 2 === 0) for (let c = 0; c < N; c++) path.push([r, c]);
      else for (let c = N - 1; c >= 0; c--) path.push([r, c]);
    }
    const flipR = Math.random() < 0.5;
    const flipC = Math.random() < 0.5;
    const trans = Math.random() < 0.5;
    const rev = Math.random() < 0.5;

    let out = path.map(([r, c]) => {
      let nr = flipR ? N - 1 - r : r;
      let nc = flipC ? N - 1 - c : c;
      return trans ? [nc, nr] : [nr, nc];
    });
    if (rev) out.reverse();
    return out;
  }

  function startNew(N = 6) {
    if (timerId) clearInterval(timerId);
    const fullPath = generateSnakePath(N);
    const total = N * N;
    const numCheckpoints = N === 5 ? 6 : N === 6 ? 8 : 10;
    const checkpoints = {};
    const step = (total - 1) / (numCheckpoints - 1);
    for (let i = 0; i < numCheckpoints; i++) {
      const idx = Math.round(i * step);
      const [r, c] = fullPath[idx];
      checkpoints[`${r}_${c}`] = i + 1;
    }

    state = {
      N,
      checkpoints,
      maxCp: numCheckpoints,
      path: [fullPath[0]], // Start at checkpoint 1
      dragging: false,
      seconds: 0,
      won: false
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

  function mount(container) {
    rootEl = container;
    startNew(6);
  }

  function unmount() {
    if (timerId) clearInterval(timerId);
    timerId = null;
    state = null;
    rootEl = null;
  }

  function isAdj(a, b) {
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
  }

  function nextRequiredCheckpoint() {
    let highest = 1;
    for (const [r, c] of state.path) {
      const cp = state.checkpoints[`${r}_${c}`];
      if (cp && cp > highest) highest = cp;
    }
    return highest + 1;
  }

  function tryStepTo(r, c) {
    if (!state || state.won) return;
    const idx = state.path.findIndex(p => p[0] === r && p[1] === c);

    // Backtrack if stepping onto the previous cell
    if (idx !== -1 && idx === state.path.length - 2) {
      state.path.pop();
      TableTopia.Sound.play('click');
      render();
      return;
    }
    if (idx !== -1) return;

    const head = state.path[state.path.length - 1];
    if (!isAdj(head, [r, c])) return;

    // Enforce checkpoint ordering
    const cp = state.checkpoints[`${r}_${c}`];
    if (cp && cp !== nextRequiredCheckpoint()) {
      TableTopia.Sound.play('error');
      return;
    }

    state.path.push([r, c]);
    TableTopia.Sound.play('pop');

    if (state.path.length === state.N * state.N && cp === state.maxCp) {
      state.won = true;
      state.dragging = false;
      TableTopia.Sound.play('win');
      const prev = TableTopia.Storage.get('zip_best_' + state.N, Infinity);
      if (state.seconds < prev) TableTopia.Storage.set('zip_best_' + state.N, state.seconds);
      TableTopia.toast(`⚡ Zip (${state.N}×${state.N}) completed in ${TableTopia.formatTime(state.seconds)}!`);
    }
    render();
  }

  function resetPath() {
    if (!state) return;
    state.path = [state.path[0]];
    state.won = false;
    TableTopia.Sound.play('click');
    render();
  }

  function render() {
    if (!rootEl || !state) return;
    const N = state.N;
    const inPathSet = new Set(state.path.map(([r, c]) => `${r}_${c}`));

    // SVG polyline points in 0..100 coordinate space
    const pts = state.path.map(([r, c]) => {
      const x = ((c + 0.5) / N) * 100;
      const y = ((r + 0.5) / N) * 100;
      return `${x},${y}`;
    }).join(' ');

    let cellsHtml = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const key = `${r}_${c}`;
        const cp = state.checkpoints[key];
        const inPath = inPathSet.has(key);
        cellsHtml += `
          <div class="zip-cell ${inPath ? 'in-path' : ''}" data-r="${r}" data-c="${c}">
            ${cp ? `<div class="zip-node">${cp}</div>` : ''}
          </div>
        `;
      }
    }

    rootEl.innerHTML = `
      <div class="sp-container">
        <div class="sp-toolbar">
          <div class="pill-group" style="gap:6px;">
            ${[5, 6, 7].map(s => `
              <button class="pill-option ${N === s ? 'active' : ''} zip-sz" data-s="${s}" style="min-width:56px;padding:6px 10px;">${s}×${s}</button>
            `).join('')}
          </div>
          <div class="sp-stat"><span class="sp-stat-label">Cells</span><span class="sp-stat-val">${state.path.length}/${N * N}</span></div>
          <div class="sp-stat"><span class="sp-stat-label">Time</span><span class="sp-stat-val" id="zip-timer">${TableTopia.formatTime(state.seconds)}</span></div>
          <button id="zip-reset" class="btn-secondary btn-sm"><i class="fa-solid fa-rotate-left"></i> Reset</button>
        </div>

        <div class="zip-board-wrap" id="zip-wrap">
          <svg class="zip-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline points="${pts}" fill="none" stroke="#6366f1" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" />
          </svg>
          <div class="zip-grid" style="grid-template-columns:repeat(${N}, 1fr);grid-template-rows:repeat(${N}, 1fr);">
            ${cellsHtml}
          </div>
        </div>
        <p class="muted-text">Drag continuously from <strong>1</strong> to <strong>${state.maxCp}</strong> in order, filling every square!</p>
      </div>
    `;

    const wrap = rootEl.querySelector('#zip-wrap');
    function cellAtPointer(e) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const cell = el && el.closest ? el.closest('.zip-cell') : null;
      if (!cell) return null;
      return [Number(cell.dataset.r), Number(cell.dataset.c)];
    }

    wrap.addEventListener('pointerdown', e => {
      const pt = cellAtPointer(e);
      if (!pt) return;
      state.dragging = true;
      tryStepTo(pt[0], pt[1]);
    });
    wrap.addEventListener('pointermove', e => {
      if (!state || !state.dragging) return;
      e.preventDefault();
      const pt = cellAtPointer(e);
      if (pt) tryStepTo(pt[0], pt[1]);
    });
    window.addEventListener('pointerup', () => { if (state) state.dragging = false; }, { once: true });

    rootEl.querySelectorAll('.zip-sz').forEach(btn => {
      btn.onclick = () => { TableTopia.Sound.play('click'); startNew(Number(btn.dataset.s)); };
    });
    rootEl.querySelector('#zip-reset').onclick = resetPath;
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
    description: 'Draw a single continuous path covering every square while visiting numbered checkpoints in exact order.',
    rulesHtml: `
      <ul>
        <li>Start at checkpoint <strong>1</strong> and drag your finger across adjacent squares.</li>
        <li>Visit every numbered checkpoint in ascending order (1 → 2 → 3...).</li>
        <li>Fill <strong>every square on the board</strong> and finish on the final number to win! Drag backward to undo steps.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
