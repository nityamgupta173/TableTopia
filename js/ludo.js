/* =========================================================
   TableTopia v3 — Ludo (Mythic SVG Pawns, AI Bots & Auto-Save)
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
    [[7,1],[7,2],[7,3],[7,4],[7,5]],
    [[1,7],[2,7],[3,7],[4,7],[5,7]],
    [[7,13],[7,12],[7,11],[7,10],[7,9]],
    [[13,7],[12,7],[11,7],[10,7],[9,7]]
  ];

  const START_IDX = [0, 13, 26, 39];
  const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const ENTRY_ARROWS = { '7_0': '→', '0_7': '↓', '7_14': '←', '14_7': '↑' };
  const COLORS = [
    { name: 'Crimson', hex: '#ef4444', soft: '#fecaca', creature: 'dragon' },
    { name: 'Emerald', hex: '#22c55e', soft: '#bbf7d0', creature: 'griffin' },
    { name: 'Amber',   hex: '#eab308', soft: '#fef08a', creature: 'phoenix' },
    { name: 'Sapphire',hex: '#3b82f6', soft: '#bfdbfe', creature: 'kraken' }
  ];

  const PIP_MAP = {
    1: [4], 2: [0, 8], 3: [0, 4, 8],
    4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
  };

  let state = null, rootEl = null, botTimer = null;

  function persist() {
    if (!state) return;
    if (state.winners.length >= state.players.length - 1) TableTopia.Save.clearMatch('ludo');
    else TableTopia.Save.saveMatch('ludo', {
      players: state.players, turn: state.turn, dice: state.dice,
      safeZones: state.safeZones, bonusOnSix: state.bonusOnSix,
      killToHome: state.killToHome, winners: state.winners.map(w => w.seat)
    });
  }

  function mount(container, config) {
    rootEl = container;
    if (config && config.resumeData) {
      const d = config.resumeData;
      state = {
        players: d.players,
        turn: d.turn,
        dice: d.dice || 1,
        rolled: false, rolling: false, animating: false, sixStreak: 0,
        safeZones: d.safeZones, bonusOnSix: d.bonusOnSix, killToHome: d.killToHome,
        winners: (d.winners || []).map(seat => d.players.find(p => p.seat === seat)).filter(Boolean),
        status: `Resumed! ${d.players[d.turn].name}'s turn.`
      };
    } else {
      const count = config.playerCount || 4;
      const seatIndices = count === 2 ? [0, 2] : count === 3 ? [0, 1, 2] : [0, 1, 2, 3];
      const players = seatIndices.map((seat, i) => {
        const cfgP = (config.players && config.players[i]) || {};
        return {
          seat,
          name: cfgP.name || COLORS[seat].name,
          color: COLORS[seat].hex,
          soft: COLORS[seat].soft,
          creature: cfgP.creature || COLORS[seat].creature,
          isBot: !!cfgP.isBot,
          tokens: config.fastStart ? [0, -1, -1, -1] : [-1, -1, -1, -1],
          hasCaptured: false,
          finished: false
        };
      });
      state = {
        players, turn: 0, dice: 1, rolled: false, rolling: false, animating: false, sixStreak: 0,
        safeZones: config.safeZones !== false, bonusOnSix: config.bonusOnSix !== false,
        killToHome: !!config.killToHome, winners: [],
        status: `${players[0].name}'s turn — tap the dice to roll!`
      };
    }
    persist();
    render();
    scheduleBotIfNeeded();
  }

  function unmount() {
    if (botTimer) clearTimeout(botTimer);
    botTimer = null; state = null; rootEl = null;
  }

  function scheduleBotIfNeeded() {
    if (botTimer) clearTimeout(botTimer);
    if (!state || state.rolling || state.animating || state.winners.length >= state.players.length - 1) return;
    const p = state.players[state.turn];
    if (!p || !p.isBot) return;

    if (!state.rolled) {
      botTimer = setTimeout(() => rollDice(), 650);
    } else {
      const movable = getMovableTokens(state.turn, state.dice);
      if (movable.length) {
        // Smart bot: prefer entering home, then capturing, then bringing out on 6, then advancing furthest
        let best = movable[0], bestScore = -1;
        movable.forEach(tIdx => {
          const step = p.tokens[tIdx];
          const nextStep = step === -1 ? 0 : step + state.dice;
          let score = nextStep;
          if (nextStep === 56) score += 200;
          if (step === -1) score += 90;
          if (nextStep >= 0 && nextStep <= 50) {
            const gIdx = (START_IDX[p.seat] + nextStep) % 52;
            if (!state.safeZones || !SAFE_INDICES.has(gIdx)) {
              const hitsOpp = state.players.some((o, oi) => oi !== state.turn && o.tokens.some(os => os >= 0 && os <= 50 && (START_IDX[o.seat] + os) % 52 === gIdx));
              if (hitsOpp) score += 150;
            }
          }
          if (score > bestScore) { bestScore = score; best = tIdx; }
        });
        botTimer = setTimeout(() => moveToken(state.turn, best), 520);
      }
    }
  }

  function getMovableTokens(pIdx, roll) {
    const p = state.players[pIdx];
    const movable = [];
    p.tokens.forEach((step, tIdx) => {
      if (step === -1 && roll === 6) movable.push(tIdx);
      else if (step >= 0 && step + roll <= 56) {
        if (state.killToHome && !p.hasCaptured && step + roll > 50) return;
        movable.push(tIdx);
      }
    });
    return movable;
  }

  function rollDice() {
    if (!state || state.rolling || state.rolled || state.animating || state.winners.length >= state.players.length - 1) return;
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
        state.status = `${p.name} rolled three 6s! Turn forfeited.`;
        state.sixStreak = 0;
        render();
        setTimeout(() => nextTurn(), 950);
        return;
      }

      const movable = getMovableTokens(state.turn, roll);
      if (movable.length === 0) {
        state.status = `${p.name} rolled ${roll} — no legal moves.`;
        render();
        setTimeout(() => nextTurn(), 750);
      } else if (movable.length === 1) {
        state.status = `${p.name} rolled ${roll}.`;
        render();
        setTimeout(() => moveToken(state.turn, movable[0]), 260);
      } else {
        state.status = `${p.name} rolled ${roll} — ${p.isBot ? 'thinking...' : 'tap a glowing creature!'}`;
        render();
        scheduleBotIfNeeded();
      }
    }, 340);
  }

  function moveToken(pIdx, tIdx) {
    if (!state || pIdx !== state.turn || !state.rolled || state.animating) return;
    const p = state.players[pIdx];
    const roll = state.dice;
    if (!getMovableTokens(pIdx, roll).includes(tIdx)) return;

    const oldStep = p.tokens[tIdx];
    if (oldStep === -1) {
      p.tokens[tIdx] = 0;
      TableTopia.Sound.play('move');
      finalizeMove(pIdx, tIdx, 0, `${p.name} summoned a ${p.creature}!`);
      return;
    }

    state.animating = true;
    let stepsLeft = roll;
    function hop() {
      if (!state) return;
      p.tokens[tIdx]++;
      stepsLeft--;
      TableTopia.Sound.play('click');
      render();
      if (stepsLeft > 0) setTimeout(hop, 105);
      else {
        state.animating = false;
        finalizeMove(pIdx, tIdx, p.tokens[tIdx], `${p.name} moved ${roll} spaces.`);
      }
    }
    hop();
  }

  function finalizeMove(pIdx, tIdx, newStep, eventMsg) {
    const p = state.players[pIdx];
    const roll = state.dice;
    let extraTurn = (roll === 6 && state.bonusOnSix);

    if (newStep === 56) {
      TableTopia.Sound.play('win');
      extraTurn = true;
      eventMsg = `${p.name} reached HOME! Bonus roll!`;
    }

    if (newStep >= 0 && newStep <= 50) {
      const globalIdx = (START_IDX[p.seat] + newStep) % 52;
      const isSafe = state.safeZones && SAFE_INDICES.has(globalIdx);
      if (!isSafe) {
        state.players.forEach((opp, oIdx) => {
          if (oIdx === pIdx) return;
          opp.tokens.forEach((oStep, otIdx) => {
            if (oStep >= 0 && oStep <= 50 && (START_IDX[opp.seat] + oStep) % 52 === globalIdx) {
              opp.tokens[otIdx] = -1;
              p.hasCaptured = true;
              extraTurn = true;
              TableTopia.Sound.play('capture');
              TableTopia.shake(rootEl && rootEl.querySelector('.ludo-board-frame'));
              eventMsg = `💥 ${p.name} vanquished ${opp.name}'s ${opp.creature}! Bonus roll!`;
            }
          });
        });
      }
    }

    if (p.tokens.every(s => s === 56) && !p.finished) {
      p.finished = true;
      state.winners.push(p);
      TableTopia.Sound.play('win');
      TableTopia.toast(`🏆 ${p.name} finished #${state.winners.length}!`);
      extraTurn = false;
    }

    if (state.winners.length >= state.players.length - 1) {
      const last = state.players.find(pl => !pl.finished);
      if (last) state.winners.push(last);
      state.status = `🏆 ${state.winners[0].name} wins Ludo!`;
      state.rolled = false;
      persist();
      render();
      return;
    }

    if (extraTurn) {
      state.rolled = false;
      state.status = `${eventMsg} Roll again, ${p.name}!`;
      persist();
      render();
      scheduleBotIfNeeded();
    } else {
      state.status = eventMsg;
      render();
      setTimeout(() => nextTurn(), 380);
    }
  }

  function nextTurn() {
    if (!state) return;
    state.rolled = false;
    state.sixStreak = 0;
    let tries = 0;
    do { state.turn = (state.turn + 1) % state.players.length; tries++; }
    while (state.players[state.turn].finished && tries < 6);
    state.status = `${state.players[state.turn].name}'s turn — roll the dice!`;
    persist();
    render();
    scheduleBotIfNeeded();
  }

  function getCellCoord(seat, step) {
    if (step < 0 || step >= 56) return null;
    if (step <= 50) return TRACK[(START_IDX[seat] + step) % 52];
    return HOME_COLS[seat][step - 51];
  }

  function render() {
    if (!rootEl || !state) return;
    const activeP = state.players[state.turn];
    const movable = state.rolled && !state.animating && !activeP.isBot ? getMovableTokens(state.turn, state.dice) : [];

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

    let gridHtml = '';
    const yardSeats = { '0_0': 0, '0_9': 1, '9_9': 2, '9_0': 3 };

    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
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
                  ${inYard ? `<div class="ludo-pawn ${canMove ? 'playable' : ''}" data-p="${pIdx}" data-t="${tIdx}">${TableTopia.Mythic.tokenSvg(pl.creature, col.hex, 'pawn')}</div>` : ''}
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
            const homeTotal = state.players.reduce((acc, pl) => acc + pl.tokens.filter(s => s === 56).length, 0);
            gridHtml += `<div class="ludo-center"><i class="fa-solid fa-crown"></i>${homeTotal ? `<span style="font-size:0.65rem;font-weight:800;">${homeTotal}</span>` : ''}</div>`;
          }
          continue;
        }

        let bg = '#faf6eb', isSafe = false;
        const tIndex = TRACK.findIndex(pt => pt[0] === r && pt[1] === c);
        if (tIndex !== -1) {
          if (tIndex === 0) bg = COLORS[0].hex;
          else if (tIndex === 13) bg = COLORS[1].hex;
          else if (tIndex === 26) bg = COLORS[2].hex;
          else if (tIndex === 39) bg = COLORS[3].hex;
          if (state.safeZones && SAFE_INDICES.has(tIndex)) isSafe = true;
        } else {
          HOME_COLS.forEach((colPath, sIdx) => { if (colPath.some(pt => pt[0] === r && pt[1] === c)) bg = COLORS[sIdx].soft; });
        }

        const key = `${r}_${c}`;
        const arrow = ENTRY_ARROWS[key];
        const toks = cellTokens[key] || [];
        const stackHtml = toks.length ? `
          <div class="ludo-stack ${toks.length > 1 ? 'multi' : ''}">
            ${toks.map(tk => `<div class="ludo-pawn ${tk.canMove ? 'playable' : ''}" data-p="${tk.pIdx}" data-t="${tk.tIdx}">${TableTopia.Mythic.tokenSvg(tk.p.creature, tk.p.color, 'pawn')}</div>`).join('')}
          </div>
        ` : '';

        gridHtml += `<div class="ludo-cell ${isSafe ? 'safe' : ''} ${arrow ? 'arrow' : ''}" ${arrow ? `data-arrow="${arrow}"` : ''} style="grid-column:${c+1};grid-row:${r+1};background:${bg};">${stackHtml}</div>`;
      }
    }

    const pips = PIP_MAP[state.dice] || [];
    const diceHtml = Array.from({ length: 9 }, (_, i) => `<div class="dice-pip ${pips.includes(i) ? 'on' : ''}"></div>`).join('');

    rootEl.innerHTML = `
      <div class="tablet-split">
        <div class="ludo-board-frame"><div class="ludo-grid">${gridHtml}</div></div>
        <aside class="side-panel">
          <div style="text-align:center;">
            <span class="badge-pill" style="background:${activeP.color}26;color:${activeP.color};border-color:${activeP.color};">
              ${activeP.isBot ? '🤖 ' : ''}${activeP.name}'s Turn
            </span>
            <p style="margin:10px 0 14px;font-weight:700;font-size:0.92rem;min-height:42px;">${state.status}</p>
            <div id="ludo-dice" class="dice-box ${state.rolling ? 'rolling' : ''}" style="border:3px solid ${activeP.color};">${diceHtml}</div>
            <button id="ludo-roll-btn" class="btn-primary" style="width:100%;margin-top:14px;" ${state.rolled || state.rolling || state.animating || activeP.isBot ? 'disabled' : ''}>
              <i class="fa-solid fa-dice"></i> ${activeP.isBot ? 'Bot Rolling...' : 'Roll Dice'}
            </button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px;">
            <span class="setup-section-label">Standings</span>
            ${state.players.map((p, i) => {
              const homeCount = p.tokens.filter(s => s === 56).length;
              const rank = state.winners.indexOf(p);
              return `
                <div class="mono-player-card ${i === state.turn ? 'active' : ''}">
                  <div style="display:flex;align-items:center;gap:10px;">
                    <div style="width:28px;height:28px;">${TableTopia.Mythic.tokenSvg(p.creature, p.color, 'medallion')}</div>
                    <div>
                      <div style="font-weight:700;font-size:0.9rem;">${p.name} ${p.isBot ? '🤖' : ''}</div>
                      <div style="font-size:0.76rem;color:var(--text-muted);">${homeCount}/4 Home ${state.killToHome ? (p.hasCaptured ? '• ⚔️ Unlocked' : '• 🔒 Need Capture') : ''}</div>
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

    if (!activeP.isBot) {
      rootEl.querySelector('#ludo-dice').addEventListener('click', rollDice);
      rootEl.querySelector('#ludo-roll-btn').addEventListener('click', rollDice);
      rootEl.querySelectorAll('.ludo-pawn.playable').forEach(el => {
        el.addEventListener('click', () => moveToken(Number(el.dataset.p), Number(el.dataset.t)));
      });
    }
  }

  TableTopia.registerGame('ludo', {
    title: 'Ludo Mythic',
    category: 'multiplayer',
    tag: '2–4P • Bots',
    meta: '15–25 min',
    icon: 'fa-solid fa-dragon',
    bannerBg: 'linear-gradient(135deg, #b91c1c, #7f1d1d)',
    description: 'Sculpted Mythical Creature pawns on mahogany & brass, optional AI Bots, auto-save, safe stars, and Indian house rules.',
    playerCounts: [2, 3, 4],
    defaultPlayers: 4,
    playerColors: COLORS,
    allowBots: true,
    allowCreatures: true,
    supportsSave: true,
    defaultConfig: { safeZones: true, bonusOnSix: true, fastStart: false, killToHome: false },
    options: [
      { key: 'safeZones', type: 'toggle', label: 'Safe Star Squares (★ cannot be captured)' },
      { key: 'bonusOnSix', type: 'toggle', label: 'Bonus Roll on 6' },
      { key: 'fastStart', type: 'toggle', label: 'Fast Start (Begin with 1 creature out)' },
      { key: 'killToHome', type: 'toggle', label: 'Capture Required to Enter Home Stretch' }
    ],
    rulesHtml: `
      <ul>
        <li>Roll a <strong>6</strong> to summon a mythical creature onto your start square.</li>
        <li>Capture opponent creatures on non-safe squares for a <strong>bonus roll</strong>.</li>
        <li>Your match <strong>auto-saves</strong> after every turn—safe to refresh anytime!</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
