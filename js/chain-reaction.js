/* =========================================================
   TableTopia — Chain Reaction (2–4 Players Bioluminescent)
   ========================================================= */
(function () {
  const NEON_COLORS = [
    { name: 'Crimson', hex: '#ff3b5c', glow: 'rgba(255, 59, 92, 0.45)' },
    { name: 'Emerald', hex: '#00e676', glow: 'rgba(0, 230, 118, 0.45)' },
    { name: 'Cyan', hex: '#00d4ff', glow: 'rgba(0, 212, 255, 0.45)' },
    { name: 'Amber', hex: '#ffb300', glow: 'rgba(255, 179, 0, 0.45)' }
  ];

  let state = null;
  let rootEl = null;
  let timerId = null;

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
      id: i,
      name: p.name,
      color: NEON_COLORS[i].hex,
      glow: NEON_COLORS[i].glow,
      alive: true,
      hasMoved: false
    }));

    const grid = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({ owner: -1, count: 0 }))
    );

    state = {
      rows,
      cols,
      players,
      grid,
      turn: 0,
      animating: false,
      winner: null,
      history: []
    };

    render();
  }

  function unmount() {
    if (timerId) clearTimeout(timerId);
    timerId = null;
    state = null;
    rootEl = null;
  }

  function cloneStateForUndo() {
    return {
      grid: state.grid.map(row => row.map(cell => ({ ...cell }))),
      turn: state.turn,
      players: state.players.map(p => ({ ...p }))
    };
  }

  function undoMove() {
    if (!state || state.animating || state.history.length === 0) return;
    const prev = state.history.pop();
    state.grid = prev.grid;
    state.turn = prev.turn;
    state.players = prev.players;
    state.winner = null;
    TableTopia.Sound.play('click');
    render();
  }

  function handleCellTap(r, c) {
    if (!state || state.animating || state.winner) return;
    const cell = state.grid[r][c];
    if (cell.owner !== -1 && cell.owner !== state.turn) {
      TableTopia.Sound.play('error');
      return;
    }

    state.history.push(cloneStateForUndo());
    if (state.history.length > 12) state.history.shift();

    cell.owner = state.turn;
    cell.count++;
    state.players[state.turn].hasMoved = true;
    TableTopia.Sound.play('pop');

    state.animating = true;
    render();
    processCascades();
  }

  function checkWinnerAndEliminations() {
    const counts = new Array(state.players.length).fill(0);
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const o = state.grid[r][c].owner;
        if (o !== -1) counts[o] += state.grid[r][c].count;
      }
    }

    state.players.forEach((p, i) => {
      if (p.hasMoved && counts[i] === 0) p.alive = false;
    });

    const allMoved = state.players.every(p => p.hasMoved);
    const aliveList = state.players.filter(p => p.alive);
    if (allMoved && aliveList.length === 1) {
      state.winner = aliveList[0];
      return true;
    }
    return false;
  }

  function processCascades() {
    if (!state) return;
    const toExplode = [];
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (state.grid[r][c].count >= criticalMass(r, c, state.rows, state.cols)) {
          toExplode.push([r, c]);
        }
      }
    }

    if (toExplode.length === 0) {
      state.animating = false;
      if (checkWinnerAndEliminations()) {
        TableTopia.Sound.play('win');
        TableTopia.toast(`🏆 ${state.winner.name} dominates the board!`);
      } else {
        advanceTurn();
      }
      render();
      return;
    }

    TableTopia.Sound.play('explosion');
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    toExplode.forEach(([r, c]) => {
      const cell = state.grid[r][c];
      const cm = criticalMass(r, c, state.rows, state.cols);
      const owner = cell.owner;
      cell.count -= cm;
      if (cell.count <= 0) {
        cell.count = 0;
        cell.owner = -1;
      }
      dirs.forEach(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
          state.grid[nr][nc].owner = owner;
          state.grid[nr][nc].count++;
        }
      });
    });

    render(toExplode);

    // Stop mid-cascade if one player already owns the entire board!
    if (checkWinnerAndEliminations()) {
      state.animating = false;
      TableTopia.Sound.play('win');
      TableTopia.toast(`🏆 ${state.winner.name} wins via total takeover!`);
      render();
      return;
    }

    timerId = setTimeout(processCascades, 175);
  }

  function advanceTurn() {
    let guard = 0;
    do {
      state.turn = (state.turn + 1) % state.players.length;
      guard++;
    } while (!state.players[state.turn].alive && guard < 10);
  }

  function renderOrbs(count, color, isCritical) {
    if (count <= 0) return '';
    const positions = {
      1: [[27, 27]],
      2: [[12, 27], [42, 27]],
      3: [[27, 10], [12, 42], [42, 42]]
    };
    const pts = positions[Math.min(count, 3)] || positions[3];
    return `
      <div class="cr-orb-cluster ${isCritical ? 'critical' : ''}">
        ${pts.map(([x, y]) => `<div class="cr-orb" style="left:${x}%;top:${y}%;background:${color};color:${color};"></div>`).join('')}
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
        const isBurst = burstSet.has(`${r}_${c}`);
        cellsHtml += `
          <div class="cr-cell ${isBurst ? 'burst' : ''}" data-r="${r}" data-c="${c}">
            ${renderOrbs(cell.count, col, isCrit)}
          </div>
        `;
      }
    }

    rootEl.innerHTML = `
      <div class="tablet-split">
        <div class="cr-board-wrap" style="--cr-active-color:${activeP.color};--cr-active-glow:${activeP.glow};">
          <div class="cr-grid" style="grid-template-columns:repeat(${state.cols}, 1fr);">
            ${cellsHtml}
          </div>
        </div>
        <aside class="side-panel">
          <div style="text-align:center;">
            <span class="badge-pill" style="background:${activeP.color}22;color:${activeP.color};border-color:${activeP.color};">
              ${state.winner ? '🏆 Winner!' : `${activeP.name}'s Turn`}
            </span>
            <p class="muted-text" style="margin-top:8px;">
              ${state.winner ? `${state.winner.name} conquered every orb on the grid!` : 'Tap an empty cell or your own orbs to build toward critical mass.'}
            </p>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.players.map((p, i) => `
              <div class="mono-player-card ${i === state.turn && !state.winner ? 'active' : ''} ${!p.alive ? 'bankrupt' : ''}">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="player-swatch" style="background:${p.color};box-shadow:0 0 10px ${p.color};"></span>
                  <span style="font-weight:700;">${p.name}</span>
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
      el.addEventListener('click', () => handleCellTap(Number(el.dataset.r), Number(el.dataset.c)));
    });
    const undoBtn = rootEl.querySelector('#cr-undo');
    if (undoBtn) undoBtn.addEventListener('click', undoMove);
  }

  TableTopia.registerGame('chain-reaction', {
    title: 'Chain Reaction',
    category: 'multiplayer',
    tag: '2–4 Players',
    meta: '5–10 min',
    icon: 'fa-solid fa-atom',
    bannerBg: 'linear-gradient(135deg, #0f172a, #be123c)',
    description: 'Bioluminescent neon strategy. Stack orbs to critical mass, trigger cascading explosions, and convert enemy territory.',
    playerCounts: [2, 3, 4],
    defaultPlayers: 2,
    playerColors: NEON_COLORS,
    defaultConfig: { gridSize: '8x6' },
    options: [
      {
        key: 'gridSize',
        type: 'select',
        label: 'Grid Size',
        choices: [
          { label: 'Compact (8×6)', value: '8x6' },
          { label: 'Classic (10×7)', value: '10x7' },
          { label: 'Large (11×8)', value: '11x8' }
        ]
      }
    ],
    rulesHtml: `
      <ul>
        <li>Tap any <strong>empty cell</strong> or a cell containing <strong>your own orbs</strong> to add an orb.</li>
        <li>Each cell has a critical mass: <strong>2</strong> for corners, <strong>3</strong> for edges, and <strong>4</strong> for interior cells.</li>
        <li>When a cell reaches critical mass, it explodes into orthogonal neighbors—converting opponent orbs to your color and triggering chains!</li>
        <li>Eliminate all opponents from the board to win.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
