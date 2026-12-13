/* =========================================================
   TableTopia v3 — Chain Reaction (Plasma Cores, AI Bots & Shake)
   ========================================================= */
(function () {
  const NEON_COLORS = [
    { name: 'Phoenix', hex: '#ff3b5c', glow: 'rgba(255, 59, 92, 0.48)' },
    { name: 'Hydra',   hex: '#00e676', glow: 'rgba(0, 230, 118, 0.48)' },
    { name: 'Kraken',  hex: '#00d4ff', glow: 'rgba(0, 212, 255, 0.48)' },
    { name: 'Griffin', hex: '#ffb300', glow: 'rgba(255, 179, 0, 0.48)' }
  ];

  let state = null, rootEl = null, timerId = null, botTimer = null;

  function criticalMass(r, c, rows, cols) {
    let m = 4;
    if (r === 0 || r === rows - 1) m--;
    if (c === 0 || c === cols - 1) m--;
    return m;
  }

  function mount(container, config) {
    rootEl = container;
    const sizeStr = config.gridSize || '8x6';
    const [rows, cols] = sizeStr.split('x').map(Number);
    const players = (config.players || []).map((p, i) => ({
      id: i, name: p.name, color: NEON_COLORS[i].hex, glow: NEON_COLORS[i].glow,
      isBot: !!p.isBot, alive: true, hasMoved: false
    }));
    const grid = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({ owner: -1, count: 0 }))
    );

    state = { rows, cols, players, grid, turn: 0, animating: false, winner: null, history: [], combo: 0, moves: 0 };
    render();
    scheduleBot();
  }

  function unmount() {
    if (timerId) clearTimeout(timerId);
    if (botTimer) clearTimeout(botTimer);
    timerId = null; botTimer = null; state = null; rootEl = null;
  }

  function scheduleBot() {
    if (botTimer) clearTimeout(botTimer);
    if (!state || state.animating || state.winner) return;
    const p = state.players[state.turn];
    if (!p || !p.isBot) return;

    botTimer = setTimeout(() => {
      if (!state || state.animating || state.winner) return;
      const legal = [];
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const cell = state.grid[r][c];
          if (cell.owner === -1 || cell.owner === state.turn) {
            const cm = criticalMass(r, c, state.rows, state.cols);
            let score = Math.random() * 4;
            if (cell.count === cm - 1) score += 20; // ready to explode!
            if (cm === 2) score += 8; // corners are strong
            // Bonus if adjacent to enemy critical cell
            [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr, dc]) => {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
                const nb = state.grid[nr][nc];
                if (nb.owner !== -1 && nb.owner !== state.turn && nb.count === criticalMass(nr, nc, state.rows, state.cols) - 1) {
                  score += cell.count === cm - 1 ? 35 : -10;
                }
              }
            });
            legal.push({ r, c, score });
          }
        }
      }
      if (legal.length) {
        legal.sort((a, b) => b.score - a.score);
        handleCellTap(legal[0].r, legal[0].c, true);
      }
    }, 520);
  }

  function cloneStateForUndo() {
    return {
      grid: state.grid.map(row => row.map(cell => ({ ...cell }))),
      turn: state.turn,
      players: state.players.map(p => ({ ...p })),
      moves: state.moves
    };
  }

  function undoMove() {
    if (!state || state.animating || state.history.length === 0) return;
    const prev = state.history.pop();
    state.grid = prev.grid; state.turn = prev.turn; state.players = prev.players;
    state.moves = prev.moves; state.winner = null; state.combo = 0;
    TableTopia.Sound.play('click');
    render();
  }

  function handleCellTap(r, c, fromBot = false) {
    if (!state || state.animating || state.winner) return;
    if (!fromBot && state.players[state.turn].isBot) return;
    const cell = state.grid[r][c];
    if (cell.owner !== -1 && cell.owner !== state.turn) { TableTopia.Sound.play('error'); return; }

    state.history.push(cloneStateForUndo());
    if (state.history.length > 15) state.history.shift();

    cell.owner = state.turn;
    cell.count++;
    state.moves++;
    state.combo = 0;
    state.players[state.turn].hasMoved = true;
    TableTopia.Sound.play('pop');

    state.animating = true;
    render();
    processCascades();
  }

  function checkWinnerAndEliminations() {
    const counts = new Array(state.players.length).fill(0);
    for (let r = 0; r < state.rows; r++)
      for (let c = 0; c < state.cols; c++)
        if (state.grid[r][c].owner !== -1) counts[state.grid[r][c].owner] += state.grid[r][c].count;

    state.players.forEach((p, i) => { if (p.hasMoved && counts[i] === 0) p.alive = false; });
    const allMoved = state.players.every(p => p.hasMoved);
    const aliveList = state.players.filter(p => p.alive);
    if (allMoved && aliveList.length === 1) { state.winner = aliveList[0]; return true; }
    return false;
  }

  function processCascades() {
    if (!state) return;
    const toExplode = [];
    for (let r = 0; r < state.rows; r++)
      for (let c = 0; c < state.cols; c++)
        if (state.grid[r][c].count >= criticalMass(r, c, state.rows, state.cols)) toExplode.push([r, c]);

    if (toExplode.length === 0) {
      state.animating = false;
      if (state.combo >= 4) {
        TableTopia.toast(`🔥 ${state.combo}× Chain Reaction Combo!`);
        TableTopia.shake(rootEl && rootEl.querySelector('.cr-board-wrap'));
      }
      if (checkWinnerAndEliminations()) {
        TableTopia.Sound.play('win');
        TableTopia.toast(`🏆 ${state.winner.name} dominates the board!`);
      } else {
        advanceTurn();
      }
      render();
      scheduleBot();
      return;
    }

    state.combo += toExplode.length;
    TableTopia.Sound.play('explosion');
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    toExplode.forEach(([r, c]) => {
      const cell = state.grid[r][c];
      const cm = criticalMass(r, c, state.rows, state.cols);
      const owner = cell.owner;
      cell.count -= cm;
      if (cell.count <= 0) { cell.count = 0; cell.owner = -1; }
      dirs.forEach(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
          state.grid[nr][nc].owner = owner;
          state.grid[nr][nc].count++;
        }
      });
    });

    render(toExplode);
    if (checkWinnerAndEliminations()) {
      state.animating = false;
      TableTopia.Sound.play('win');
      TableTopia.toast(`🏆 ${state.winner.name} wins via total takeover!`);
      render();
      return;
    }
    timerId = setTimeout(processCascades, 160);
  }

  function advanceTurn() {
    let guard = 0;
    do { state.turn = (state.turn + 1) % state.players.length; guard++; }
    while (!state.players[state.turn].alive && guard < 10);
  }

  function renderOrbs(count, color, isCritical) {
    if (count <= 0) return '';
    const positions = { 1: [[27, 27]], 2: [[12, 27], [42, 27]], 3: [[27, 10], [12, 42], [42, 42]] };
    const pts = positions[Math.min(count, 3)] || positions[3];
    const cls = isCritical ? 'critical' : count > 1 ? 'spin' : '';
    return `
      <div class="cr-orb-cluster ${cls}" style="color:${color};">
        ${isCritical ? '<div class="cr-orb-ring"></div>' : ''}
        ${pts.map(([x, y]) => `<div class="cr-orb" style="left:${x}%;top:${y}%;background:radial-gradient(circle at 32% 32%, #fff 0%, ${color} 55%, #000 120%);color:${color};"></div>`).join('')}
      </div>
    `;
  }

  function render(burstCoords = []) {
    if (!rootEl || !state) return;
    const activeP = state.winner || state.players[state.turn];
    const burstSet = new Set(burstCoords.map(([r, c]) => `${r}_${c}`));

    const counts = new Array(state.players.length).fill(0);
    let cellsHtml = '';
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.grid[r][c];
        if (cell.owner !== -1) counts[cell.owner] += cell.count;
        const cm = criticalMass(r, c, state.rows, state.cols);
        const isCrit = cell.count === cm - 1;
        const col = cell.owner !== -1 ? state.players[cell.owner].color : '#fff';
        cellsHtml += `<div class="cr-cell ${burstSet.has(`${r}_${c}`) ? 'burst' : ''}" data-r="${r}" data-c="${c}">${renderOrbs(cell.count, col, isCrit)}</div>`;
      }
    }

    rootEl.innerHTML = `
      <div class="tablet-split">
        <div class="cr-board-wrap" style="--cr-active-color:${activeP.color};--cr-active-glow:${activeP.glow};">
          <div class="cr-grid" style="grid-template-columns:repeat(${state.cols}, 1fr);">${cellsHtml}</div>
        </div>
        <aside class="side-panel">
          <div style="text-align:center;">
            <span class="badge-pill" style="background:${activeP.color}22;color:${activeP.color};border-color:${activeP.color};">
              ${state.winner ? '🏆 Winner!' : `${activeP.isBot ? '🤖 ' : ''}${activeP.name}'s Turn`}
            </span>
            <div style="margin-top:8px;font-family:var(--font-mono);font-size:0.82rem;color:var(--text-muted);">
              Move #${state.moves} ${state.combo > 1 ? `• 🔥 ${state.combo}× Chain` : ''}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.players.map((p, i) => `
              <div class="mono-player-card ${i === state.turn && !state.winner ? 'active' : ''} ${!p.alive ? 'bankrupt' : ''}">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="player-swatch" style="background:${p.color};box-shadow:0 0 10px ${p.color};"></span>
                  <span style="font-weight:700;">${p.name} ${p.isBot ? '🤖' : ''}</span>
                </div>
                <span style="font-family:var(--font-mono);font-weight:700;">${counts[i]} orbs</span>
              </div>
            `).join('')}
          </div>
          <button id="cr-undo" class="btn-secondary" ${state.history.length === 0 || state.animating ? 'disabled' : ''}>
            <i class="fa-solid fa-rotate-left"></i> Undo Last Move
          </button>
        </aside>
      </div>
    `;

    rootEl.querySelectorAll('.cr-cell').forEach(el => {
      el.addEventListener('click', () => handleCellTap(Number(el.dataset.r), Number(el.dataset.c), false));
    });
    const undoBtn = rootEl.querySelector('#cr-undo');
    if (undoBtn) undoBtn.addEventListener('click', undoMove);
  }

  TableTopia.registerGame('chain-reaction', {
    title: 'Chain Reaction',
    category: 'multiplayer',
    tag: '2–4P • Bots',
    meta: '5–10 min',
    icon: 'fa-solid fa-atom',
    bannerBg: 'linear-gradient(135deg, #0f172a, #be123c)',
    description: 'Pulsing plasma cores with energy rings, optional AI Bots, burst shockwaves, and screen-shake mega combos.',
    playerCounts: [2, 3, 4],
    defaultPlayers: 2,
    playerColors: NEON_COLORS,
    allowBots: true,
    defaultConfig: { gridSize: '8x6' },
    options: [
      {
        key: 'gridSize', type: 'select', label: 'Grid Size',
        choices: [
          { label: 'Compact (8×6)', value: '8x6' },
          { label: 'Classic (10×7)', value: '10x7' },
          { label: 'Large (11×8)', value: '11x8' }
        ]
      }
    ],
    rulesHtml: `
      <ul>
        <li>Tap an <strong>empty cell</strong> or a cell with <strong>your own orbs</strong> to add an orb.</li>
        <li>Critical mass: <strong>2</strong> for corners, <strong>3</strong> for edges, <strong>4</strong> for interior cells.</li>
        <li>Reaching critical mass explodes into neighbors, converting enemy orbs and chaining across the board!</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
