/* =========================================================
   TableTopia — Ludo (2–4 Players Pass & Play)
   ========================================================= */
(function () {
  const TRACK = [
    [6,1],[6,2],[6,3],[6,4],[6,5],
    [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
    [0,7],[0,8],
    [1,8],[2,8],[3,8],[4,8],[5,8],
    [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
    [7,14],[8,14],
    [8,13],[8,12],[8,11],[8,10],[8,9],
    [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
    [14,7],[14,6],
    [13,6],[12,6],[11,6],[10,6],[9,6],
    [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
    [7,0],[6,0]
  ];

  const HOME_COLS = [
    [[7,1],[7,2],[7,3],[7,4],[7,5]],       // Red (0)
    [[1,7],[2,7],[3,7],[4,7],[5,7]],       // Green (1)
    [[7,13],[7,12],[7,11],[7,10],[7,9]],   // Yellow (2)
    [[13,7],[12,7],[11,7],[10,7],[9,7]]    // Blue (3)
  ];

  const START_IDX = [0, 13, 26, 39];
  const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const COLORS = [
    { name: 'Red', hex: '#ef4444', soft: '#fecaca' },
    { name: 'Green', hex: '#22c55e', soft: '#bbf7d0' },
    { name: 'Yellow', hex: '#eab308', soft: '#fef08a' },
    { name: 'Blue', hex: '#3b82f6', soft: '#bfdbfe' }
  ];

  const PIP_MAP = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };

  let state = null;
  let rootEl = null;

  function mount(container, config) {
    rootEl = container;
    const count = config.playerCount || 4;
    // For 2 players, seat opposite corners: Red (0) & Yellow (2)
    const seatIndices = count === 2 ? [0, 2] : count === 3 ? [0, 1, 2] : [0, 1, 2, 3];

    const players = seatIndices.map((seat, i) => ({
      seat,
      name: (config.players && config.players[i] && config.players[i].name) || COLORS[seat].name,
      color: COLORS[seat].hex,
      soft: COLORS[seat].soft,
      tokens: config.fastStart ? [0, -1, -1, -1] : [-1, -1, -1, -1],
      finished: false
    }));

    state = {
      players,
      turn: 0,
      dice: 1,
      rolled: false,
      rolling: false,
      sixStreak: 0,
      safeZones: config.safeZones !== false,
      bonusOnSix: config.bonusOnSix !== false,
      winners: [],
      status: `${players[0].name}'s turn — tap the dice to roll!`
    };

    render();
  }

  function unmount() {
    state = null;
    rootEl = null;
  }

  function getMovableTokens(pIdx, roll) {
    const p = state.players[pIdx];
    const movable = [];
    p.tokens.forEach((step, tIdx) => {
      if (step === -1 && roll === 6) movable.push(tIdx);
      else if (step >= 0 && step + roll <= 56) movable.push(tIdx);
    });
    return movable;
  }

  function rollDice() {
    if (!state || state.rolling || state.rolled || state.winners.length >= state.players.length - 1) return;
    state.rolling = true;
    TableTopia.Sound.play('dice');
    render();

    setTimeout(() => {
      if (!state) return;
      state.rolling = false;
      const roll = Math.floor(Math.random() * 6) + 1;
      state.dice = roll;
      state.rolled = true;
      const p = state.players[state.turn];

      if (roll === 6) state.sixStreak++;
      else state.sixStreak = 0;

      if (state.sixStreak >= 3) {
        TableTopia.Sound.play('error');
        state.status = `${p.name} rolled three 6s in a row! Turn forfeited.`;
        state.sixStreak = 0;
        render();
        setTimeout(() => nextTurn(), 1000);
        return;
      }

      const movable = getMovableTokens(state.turn, roll);
      if (movable.length === 0) {
        state.status = `${p.name} rolled ${roll} — no legal moves.`;
        render();
        setTimeout(() => nextTurn(), 850);
      } else if (movable.length === 1) {
        state.status = `${p.name} rolled ${roll}.`;
        render();
        setTimeout(() => moveToken(state.turn, movable[0]), 300);
      } else {
        state.status = `${p.name} rolled ${roll} — tap a highlighted token!`;
        render();
      }
    }, 360);
  }

  function moveToken(pIdx, tIdx) {
    if (!state || pIdx !== state.turn || !state.rolled) return;
    const p = state.players[pIdx];
    const roll = state.dice;
    const movable = getMovableTokens(pIdx, roll);
    if (!movable.includes(tIdx)) return;

    let extraTurn = (roll === 6 && state.bonusOnSix);
    const oldStep = p.tokens[tIdx];
    let newStep = oldStep === -1 ? 0 : oldStep + roll;
    p.tokens[tIdx] = newStep;

    let eventMsg = `${p.name} moved a token.`;
    if (oldStep === -1) {
      TableTopia.Sound.play('move');
      eventMsg = `${p.name} brought a token out!`;
    } else if (newStep === 56) {
      TableTopia.Sound.play('win');
      extraTurn = true;
      eventMsg = `${p.name} reached HOME! Bonus roll!`;
    } else {
      TableTopia.Sound.play('move');
    }

    // Check capture on main track (steps 0..50)
    if (newStep >= 0 && newStep <= 50) {
      const globalIdx = (START_IDX[p.seat] + newStep) % 52;
      const isSafe = state.safeZones && SAFE_INDICES.has(globalIdx);
      if (!isSafe) {
        state.players.forEach((opp, oIdx) => {
          if (oIdx === pIdx) return;
          opp.tokens.forEach((oStep, otIdx) => {
            if (oStep >= 0 && oStep <= 50) {
              const oGlobal = (START_IDX[opp.seat] + oStep) % 52;
              if (oGlobal === globalIdx) {
                opp.tokens[otIdx] = -1;
                extraTurn = true;
                TableTopia.Sound.play('capture');
                eventMsg = `${p.name} captured ${opp.name}'s token! Bonus roll!`;
              }
            }
          });
        });
      }
    }

    // Check if player finished all 4 tokens
    if (p.tokens.every(s => s === 56) && !p.finished) {
      p.finished = true;
      state.winners.push(p);
      TableTopia.Sound.play('win');
      TableTopia.toast(`${p.name} finished #${state.winners.length}!`);
      extraTurn = false;
    }

    if (state.winners.length >= state.players.length - 1) {
      const last = state.players.find(pl => !pl.finished);
      if (last) state.winners.push(last);
      state.status = `🏆 ${state.winners[0].name} wins Ludo!`;
      state.rolled = false;
      render();
      return;
    }

    if (extraTurn) {
      state.rolled = false;
      state.status = `${eventMsg} Roll again, ${p.name}!`;
      render();
    } else {
      state.status = eventMsg;
      render();
      setTimeout(() => nextTurn(), 420);
    }
  }

  function nextTurn() {
    if (!state) return;
    state.rolled = false;
    state.sixStreak = 0;
    let tries = 0;
    do {
      state.turn = (state.turn + 1) % state.players.length;
      tries++;
    } while (state.players[state.turn].finished && tries < 6);
    state.status = `${state.players[state.turn].name}'s turn — roll the dice!`;
    render();
  }

  function getCellCoord(seat, step) {
    if (step < 0 || step >= 56) return null;
    if (step <= 50) {
      const idx = (START_IDX[seat] + step) % 52;
      return TRACK[idx];
    }
    return HOME_COLS[seat][step - 51];
  }

  function render() {
    if (!rootEl || !state) return;
    const activeP = state.players[state.turn];
    const movable = state.rolled ? getMovableTokens(state.turn, state.dice) : [];

    // Map tokens currently on board cells
    const cellTokens = {};
    state.players.forEach((p, pIdx) => {
      p.tokens.forEach((step, tIdx) => {
        const coord = getCellCoord(p.seat, step);
        if (coord) {
          const key = `${coord[0]}_${coord[1]}`;
          if (!cellTokens[key]) cellTokens[key] = [];
          cellTokens[key].push({ p, pIdx, tIdx, canMove: pIdx === state.turn && movable.includes(tIdx) });
        }
      });
    });

    // Build 15x15 cells
    let gridHtml = '';
    const yardSeats = { '0_0': 0, '0_9': 1, '9_9': 2, '9_0': 3 };

    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        // Skip cells covered by 6x6 yards or 3x3 center
        const inTop = r < 6, inBot = r >= 9, inLeft = c < 6, inRight = c >= 9;
        if ((inTop || inBot) && (inLeft || inRight)) {
          const yKey = `${r}_${c}`;
          if (yardSeats[yKey] !== undefined) {
            const seat = yardSeats[yKey];
            const pl = state.players.find(x => x.seat === seat);
            const pIdx = state.players.indexOf(pl);
            const col = COLORS[seat];
            const slotsHtml = [0, 1, 2, 3].map(tIdx => {
              const inYard = pl && pl.tokens[tIdx] === -1;
              const canMove = inYard && pIdx === state.turn && movable.includes(tIdx);
              return `
                <div class="ludo-slot" style="background:${col.soft}55;">
                  ${inYard ? `<div class="ludo-token ${canMove ? 'playable' : ''}" data-p="${pIdx}" data-t="${tIdx}" style="background:${col.hex};"></div>` : ''}
                </div>
              `;
            }).join('');
            gridHtml += `
              <div class="ludo-yard" style="grid-column:${c+1}/${c+7};grid-row:${r+1}/${r+7};background:${col.hex};">
                <div class="ludo-yard-inner">${slotsHtml}</div>
              </div>
            `;
          }
          continue;
        }
        if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
          if (r === 6 && c === 6) {
            gridHtml += `<div class="ludo-center"><i class="fa-solid fa-crown"></i></div>`;
          }
          continue;
        }

        // Regular track / home column cell
        let bg = '#faf6eb';
        let isSafe = false;
        const tIndex = TRACK.findIndex(pt => pt[0] === r && pt[1] === c);
        if (tIndex !== -1) {
          if (tIndex === 0) bg = COLORS[0].hex;
          else if (tIndex === 13) bg = COLORS[1].hex;
          else if (tIndex === 26) bg = COLORS[2].hex;
          else if (tIndex === 39) bg = COLORS[3].hex;
          if (state.safeZones && SAFE_INDICES.has(tIndex)) isSafe = true;
        } else {
          HOME_COLS.forEach((colPath, sIdx) => {
            if (colPath.some(pt => pt[0] === r && pt[1] === c)) bg = COLORS[sIdx].soft;
          });
        }

        const key = `${r}_${c}`;
        const toks = cellTokens[key] || [];
        const stackHtml = toks.length ? `
          <div class="ludo-stack ${toks.length > 1 ? 'multi' : ''}">
            ${toks.map(tk => `<div class="ludo-token ${tk.canMove ? 'playable' : ''}" data-p="${tk.pIdx}" data-t="${tk.tIdx}" style="background:${tk.p.color};"></div>`).join('')}
          </div>
        ` : '';

        gridHtml += `<div class="ludo-cell ${isSafe ? 'safe' : ''}" style="grid-column:${c+1};grid-row:${r+1};background:${bg};">${stackHtml}</div>`;
      }
    }

    const pips = PIP_MAP[state.dice] || [];
    const diceHtml = Array.from({ length: 9 }, (_, i) => `<div class="dice-pip ${pips.includes(i) ? 'on' : ''}"></div>`).join('');

    rootEl.innerHTML = `
      <div class="tablet-split">
        <div class="ludo-board-frame">
          <div class="ludo-grid">${gridHtml}</div>
        </div>
        <aside class="side-panel">
          <div style="text-align:center;">
            <span class="badge-pill" style="background:${activeP.color}26;color:${activeP.color};border-color:${activeP.color};">
              ${activeP.name}'s Turn
            </span>
            <p style="margin:10px 0 14px;font-weight:700;font-size:0.95rem;min-height:42px;">${state.status}</p>
            <div id="ludo-dice" class="dice-box ${state.rolling ? 'rolling' : ''}" style="border:3px solid ${activeP.color};">
              ${diceHtml}
            </div>
            <button id="ludo-roll-btn" class="btn-primary" style="width:100%;margin-top:14px;" ${state.rolled || state.rolling ? 'disabled' : ''}>
              <i class="fa-solid fa-dice"></i> Roll Dice
            </button>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;">
            <span class="setup-section-label">Standings</span>
            ${state.players.map((p, i) => {
              const homeCount = p.tokens.filter(s => s === 56).length;
              const rank = state.winners.indexOf(p);
              return `
                <div class="mono-player-card ${i === state.turn ? 'active' : ''}">
                  <div style="display:flex;align-items:center;gap:10px;">
                    <span class="player-swatch" style="background:${p.color};"></span>
                    <div>
                      <div style="font-weight:700;font-size:0.92rem;">${p.name}</div>
                      <div style="font-size:0.78rem;color:var(--text-muted);">${homeCount}/4 Home</div>
                    </div>
                  </div>
                  ${rank !== -1 ? `<span class="badge-pill">#${rank + 1}</span>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </aside>
      </div>
    `;

    rootEl.querySelector('#ludo-dice').addEventListener('click', rollDice);
    rootEl.querySelector('#ludo-roll-btn').addEventListener('click', rollDice);
    rootEl.querySelectorAll('.ludo-token.playable').forEach(el => {
      el.addEventListener('click', () => moveToken(Number(el.dataset.p), Number(el.dataset.t)));
    });
  }

  TableTopia.registerGame('ludo', {
    title: 'Ludo Classic',
    category: 'multiplayer',
    tag: '2–4 Players',
    meta: '15–25 min',
    icon: 'fa-solid fa-dice',
    bannerBg: 'linear-gradient(135deg, #b91c1c, #7f1d1d)',
    description: 'Mahogany & parchment classic Ludo with 8 safe stars, captures, bonus rolls, and customizable house rules.',
    playerCounts: [2, 3, 4],
    defaultPlayers: 4,
    playerColors: COLORS,
    defaultConfig: { safeZones: true, bonusOnSix: true, fastStart: false },
    options: [
      { key: 'safeZones', type: 'toggle', label: 'Safe Star Squares (★ cannot be captured)' },
      { key: 'bonusOnSix', type: 'toggle', label: 'Bonus Roll on 6' },
      { key: 'fastStart', type: 'toggle', label: 'Fast Start (Begin with 1 token already out)' }
    ],
    rulesHtml: `
      <ul>
        <li>Roll a <strong>6</strong> to bring a token out of your yard onto your colored start square.</li>
        <li>Landing on an opponent's token on a non-safe square sends it back to their yard and grants you a <strong>bonus roll</strong>.</li>
        <li>Rolling three 6s in a row forfeits your turn.</li>
        <li>You need an exact roll to enter the center Home triangle. First player to get all 4 tokens home wins!</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
