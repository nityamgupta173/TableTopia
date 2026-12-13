/* =========================================================
   TableTopia — Carrom (2P 1v1 & 4P 2v2 Physics Canvas)
   ========================================================= */
(function () {
  const BOARD = 600;
  const FRAME = 36;
  const PLAY_MIN = FRAME;
  const PLAY_MAX = BOARD - FRAME;
  const POCKET_R = 23;
  const COIN_R = 13.5;
  const STRIKER_R = 18;
  const FRICTION = 0.986;
  const STOP_SPEED = 0.14;
  const RESTITUTION = 0.88;

  const POCKETS = [
    { x: PLAY_MIN + 14, y: PLAY_MIN + 14 },
    { x: PLAY_MAX - 14, y: PLAY_MIN + 14 },
    { x: PLAY_MAX - 14, y: PLAY_MAX - 14 },
    { x: PLAY_MIN + 14, y: PLAY_MAX - 14 }
  ];

  // Baselines for seats: 0=Bottom, 1=Top (in 2P) or 0=Bottom, 1=Right, 2=Top, 3=Left (in 4P)
  const BASELINES = {
    bottom: { x1: 125, y1: 492, x2: 475, y2: 492, horiz: true },
    top:    { x1: 125, y1: 108, x2: 475, y2: 108, horiz: true },
    right:  { x1: 492, y1: 125, x2: 492, y2: 475, horiz: false },
    left:   { x1: 108, y1: 125, x2: 108, y2: 475, horiz: false }
  };

  let state = null;
  let rootEl = null;
  let canvas = null;
  let ctx = null;
  let rafId = null;

  function createInitialCoins() {
    const cx = BOARD / 2, cy = BOARD / 2;
    const coins = [];
    // Queen in center
    coins.push({ id: 'Q', type: 'queen', x: cx, y: cy, vx: 0, vy: 0, r: COIN_R, mass: 1, pocketed: false });

    // Inner ring of 6 (alternating white & black)
    const r1 = COIN_R * 2.08;
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      coins.push({
        id: 'c1_' + i,
        type: i % 2 === 0 ? 'white' : 'black',
        x: cx + Math.cos(ang) * r1,
        y: cy + Math.sin(ang) * r1,
        vx: 0, vy: 0, r: COIN_R, mass: 1, pocketed: false
      });
    }

    // Outer ring of 12 (6 white, 6 black)
    const r2 = COIN_R * 4.12;
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6;
      coins.push({
        id: 'c2_' + i,
        type: i % 2 === 0 ? 'white' : 'black',
        x: cx + Math.cos(ang) * r2,
        y: cy + Math.sin(ang) * r2,
        vx: 0, vy: 0, r: COIN_R, mass: 1, pocketed: false
      });
    }
    return coins;
  }

  function mount(container, config) {
    rootEl = container;
    const isFour = config.playerCount === 4;
    const seats = isFour ? ['bottom', 'right', 'top', 'left'] : ['bottom', 'top'];
    const players = (config.players || []).map((p, i) => ({
      name: p.name,
      team: i % 2 === 0 ? 'white' : 'black',
      seat: seats[i]
    }));

    state = {
      players,
      isFour,
      turn: 0,
      coins: createInitialCoins(),
      striker: { x: BOARD / 2, y: 492, vx: 0, vy: 0, r: STRIKER_R, mass: 2.3, pocketed: false },
      sliderPos: 0.5,
      phase: 'aim', // 'aim' | 'moving' | 'over'
      dragging: false,
      dragX: 0,
      dragY: 0,
      shotPocketed: [],
      queenOwner: null,      // null | 'white' | 'black'
      queenPendingBy: null,  // 'white' | 'black' (waiting for cover)
      winner: null,
      status: `${players[0].name} (White) — Slide striker & drag back to shoot!`
    };

    buildLayout();
    placeStrikerFromSlider();
    loop();
  }

  function unmount() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    state = null;
    rootEl = null;
    canvas = null;
    ctx = null;
  }

  function getActiveBaseline() {
    return BASELINES[state.players[state.turn].seat];
  }

  function placeStrikerFromSlider() {
    const b = getActiveBaseline();
    const t = state.sliderPos;
    state.striker.x = b.x1 + (b.x2 - b.x1) * t;
    state.striker.y = b.y1 + (b.y2 - b.y1) * t;
    state.striker.vx = 0;
    state.striker.vy = 0;
    state.striker.pocketed = false;
  }

  function isStrikerOverlapping() {
    return state.coins.some(c => {
      if (c.pocketed) return false;
      const dx = c.x - state.striker.x;
      const dy = c.y - state.striker.y;
      return Math.hypot(dx, dy) < c.r + state.striker.r - 1;
    });
  }

  function returnCoinToCenter(type) {
    const coin = state.coins.find(c => c.type === type && c.pocketed);
    if (!coin) return;
    coin.pocketed = false;
    coin.vx = 0;
    coin.vy = 0;
    // Find a free spot near center
    let ang = 0, dist = 0;
    while (dist < 140) {
      const tx = BOARD / 2 + Math.cos(ang) * dist;
      const ty = BOARD / 2 + Math.sin(ang) * dist;
      const overlap = state.coins.some(o => !o.pocketed && o !== coin && Math.hypot(o.x - tx, o.y - ty) < o.r + coin.r + 2);
      if (!overlap) {
        coin.x = tx;
        coin.y = ty;
        return;
      }
      ang += 0.9;
      dist += 4;
    }
    coin.x = BOARD / 2;
    coin.y = BOARD / 2;
  }

  function buildLayout() {
    rootEl.innerHTML = `
      <div class="tablet-split">
        <div class="carrom-wrap">
          <canvas id="carrom-canvas" class="carrom-canvas" width="${BOARD}" height="${BOARD}"></canvas>
          <div class="carrom-slider-bar">
            <span style="font-size:0.85rem;font-weight:700;color:var(--text-muted);white-space:nowrap;">
              <i class="fa-solid fa-arrows-left-right"></i> Striker
            </span>
            <input id="carrom-slider" type="range" min="0" max="1" step="0.005" value="0.5" />
          </div>
        </div>
        <aside class="side-panel" id="carrom-sidebar"></aside>
      </div>
    `;

    canvas = rootEl.querySelector('#carrom-canvas');
    ctx = canvas.getContext('2d');
    const slider = rootEl.querySelector('#carrom-slider');

    slider.addEventListener('input', () => {
      if (!state || state.phase !== 'aim') return;
      state.sliderPos = Number(slider.value);
      placeStrikerFromSlider();
    });

    function getCanvasPt(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * BOARD,
        y: ((clientY - rect.top) / rect.height) * BOARD
      };
    }

    function onDown(e) {
      if (!state || state.phase !== 'aim') return;
      const pt = getCanvasPt(e);
      if (Math.hypot(pt.x - state.striker.x, pt.y - state.striker.y) < 62) {
        if (isStrikerOverlapping()) {
          TableTopia.Sound.play('error');
          TableTopia.toast('Move striker clear of overlapping coins!');
          return;
        }
        e.preventDefault();
        state.dragging = true;
        state.dragX = pt.x;
        state.dragY = pt.y;
      }
    }

    function onMove(e) {
      if (!state || !state.dragging) return;
      e.preventDefault();
      const pt = getCanvasPt(e);
      state.dragX = pt.x;
      state.dragY = pt.y;
    }

    function onUp() {
      if (!state || !state.dragging) return;
      state.dragging = false;
      const dx = state.striker.x - state.dragX;
      const dy = state.striker.y - state.dragY;
      const dist = Math.hypot(dx, dy);
      if (dist < 10) return;

      const maxPull = 135;
      const power = Math.min(dist, maxPull) / maxPull;
      const speed = 4.5 + power * 23.5;
      state.striker.vx = (dx / dist) * speed;
      state.striker.vy = (dy / dist) * speed;
      state.phase = 'moving';
      state.shotPocketed = [];
      TableTopia.Sound.play('clack');
      updateSidebar();
    }

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    updateSidebar();
  }

  function updateSidebar() {
    if (!rootEl || !state) return;
    const sb = rootEl.querySelector('#carrom-sidebar');
    if (!sb) return;
    const whiteLeft = state.coins.filter(c => c.type === 'white' && !c.pocketed).length;
    const blackLeft = state.coins.filter(c => c.type === 'black' && !c.pocketed).length;
    const queenCoin = state.coins.find(c => c.type === 'queen');
    const activeP = state.players[state.turn];

    sb.innerHTML = `
      <div style="text-align:center;">
        <span class="badge-pill" style="background:${activeP.team === 'white' ? '#f8fafc22' : '#64748b33'};color:#fff;border-color:#cbd5e1;">
          ${state.winner ? `🏆 ${state.winner} Wins!` : `${activeP.name} (${activeP.team.toUpperCase()})`}
        </span>
        <p style="margin:10px 0 0;font-size:0.88rem;font-weight:600;color:#e2e8f0;min-height:40px;">${state.status}</p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div class="mono-player-card" style="flex-direction:column;align-items:center;gap:4px;">
          <span style="width:20px;height:20px;border-radius:50%;background:#f8fafc;border:2px solid #94a3b8;"></span>
          <span style="font-size:0.78rem;color:var(--text-muted);">White Pocketed</span>
          <strong style="font-family:var(--font-mono);font-size:1.15rem;">${9 - whiteLeft}/9</strong>
        </div>
        <div class="mono-player-card" style="flex-direction:column;align-items:center;gap:4px;">
          <span style="width:20px;height:20px;border-radius:50%;background:#1e293b;border:2px solid #94a3b8;"></span>
          <span style="font-size:0.78rem;color:var(--text-muted);">Black Pocketed</span>
          <strong style="font-family:var(--font-mono);font-size:1.15rem;">${9 - blackLeft}/9</strong>
        </div>
      </div>

      <div class="mono-player-card" style="justify-content:center;gap:10px;">
        <span style="width:16px;height:16px;border-radius:50%;background:#e11d48;border:2px solid #fda4af;"></span>
        <span style="font-size:0.85rem;font-weight:700;">
          Queen: ${
            state.queenOwner ? `Covered by ${state.queenOwner.toUpperCase()}`
            : state.queenPendingBy ? `Needs cover by ${state.queenPendingBy.toUpperCase()}!`
            : queenCoin.pocketed ? 'Pocketed' : 'On Board'
          }
        </span>
      </div>

      <div style="display:flex;flex-direction:column;gap:6px;">
        <span class="setup-section-label">Turn Order (${state.isFour ? '2v2 Teams' : '1v1'})</span>
        ${state.players.map((p, i) => `
          <div class="mono-player-card ${i === state.turn && !state.winner ? 'active' : ''}" style="padding:8px 10px;">
            <span style="font-weight:700;font-size:0.86rem;">${p.name}</span>
            <span style="font-size:0.76rem;color:var(--text-muted);text-transform:uppercase;">${p.team} • ${p.seat}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function resolveShot() {
    const p = state.players[state.turn];
    const team = p.team;
    const pocketed = state.shotPocketed;
    const ownPocketed = pocketed.filter(t => t === team).length;
    const queenPocketed = pocketed.includes('queen');
    const strikerFoul = state.striker.pocketed;

    let keepTurn = false;
    let msg = '';

    if (strikerFoul) {
      TableTopia.Sound.play('error');
      returnCoinToCenter(team);
      if (queenPocketed || state.queenPendingBy === team) {
        returnCoinToCenter('queen');
        state.queenPendingBy = null;
      }
      msg = `Foul! ${p.name} pocketed the striker — penalty coin returned.`;
      keepTurn = false;
    } else {
      // Handle pending Queen cover from previous shot
      if (state.queenPendingBy === team) {
        if (ownPocketed > 0) {
          state.queenOwner = team;
          state.queenPendingBy = null;
          msg = `${p.name} covered the Queen! Keep shooting!`;
          keepTurn = true;
        } else {
          returnCoinToCenter('queen');
          state.queenPendingBy = null;
          msg = `${p.name} failed to cover the Queen — Queen returned to center.`;
          keepTurn = false;
        }
      } else if (queenPocketed) {
        if (ownPocketed > 0) {
          state.queenOwner = team;
          msg = `${p.name} pocketed & immediately covered the Queen!`;
          keepTurn = true;
        } else {
          state.queenPendingBy = team;
          msg = `${p.name} pocketed the Queen! Pocket a ${team} coin next to cover it.`;
          keepTurn = true;
        }
      } else if (ownPocketed > 0) {
        msg = `${p.name} pocketed ${ownPocketed} ${team} coin${ownPocketed > 1 ? 's' : ''}! Shoot again.`;
        keepTurn = true;
      } else {
        msg = `No ${team} coins pocketed.`;
        keepTurn = false;
      }
    }

    // Check Win Condition (all 9 of a team's coins pocketed & Queen resolved)
    const whiteLeft = state.coins.filter(c => c.type === 'white' && !c.pocketed).length;
    const blackLeft = state.coins.filter(c => c.type === 'black' && !c.pocketed).length;
    if (whiteLeft === 0 && !state.queenPendingBy) {
      state.winner = 'WHITE';
      state.phase = 'over';
      state.status = '🏆 White Team cleared the board and won!';
      TableTopia.Sound.play('win');
      updateSidebar();
      return;
    }
    if (blackLeft === 0 && !state.queenPendingBy) {
      state.winner = 'BLACK';
      state.phase = 'over';
      state.status = '🏆 Black Team cleared the board and won!';
      TableTopia.Sound.play('win');
      updateSidebar();
      return;
    }

    if (!keepTurn) {
      state.turn = (state.turn + 1) % state.players.length;
    }
    const nextP = state.players[state.turn];
    state.status = `${msg} ${nextP.name}'s turn (${nextP.team.toUpperCase()}).`;
    state.phase = 'aim';
    state.sliderPos = 0.5;
    const slider = rootEl.querySelector('#carrom-slider');
    if (slider) slider.value = '0.5';
    placeStrikerFromSlider();
    updateSidebar();
  }

  function stepPhysics() {
    const bodies = [...state.coins.filter(c => !c.pocketed)];
    if (!state.striker.pocketed) bodies.push(state.striker);

    let moving = false;
    // Substeps for crisp high-speed collisions
    const SUB = 2;
    for (let s = 0; s < SUB; s++) {
      for (const b of bodies) {
        b.x += b.vx / SUB;
        b.y += b.vy / SUB;

        // Wall collisions
        if (b.x - b.r < PLAY_MIN) { b.x = PLAY_MIN + b.r; b.vx = Math.abs(b.vx) * RESTITUTION; }
        if (b.x + b.r > PLAY_MAX) { b.x = PLAY_MAX - b.r; b.vx = -Math.abs(b.vx) * RESTITUTION; }
        if (b.y - b.r < PLAY_MIN) { b.y = PLAY_MIN + b.r; b.vy = Math.abs(b.vy) * RESTITUTION; }
        if (b.y + b.r > PLAY_MAX) { b.y = PLAY_MAX - b.r; b.vy = -Math.abs(b.vy) * RESTITUTION; }
      }

      // Pairwise elastic collisions
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], b = bodies[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist, ny = dy / dist;
            const overlap = minDist - dist;
            const totalMass = a.mass + b.mass;
            a.x -= nx * overlap * (b.mass / totalMass);
            a.y -= ny * overlap * (b.mass / totalMass);
            b.x += nx * overlap * (a.mass / totalMass);
            b.y += ny * overlap * (a.mass / totalMass);

            const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const imp = -(1 + RESTITUTION) * velAlongNormal / (1 / a.mass + 1 / b.mass);
              a.vx -= (imp / a.mass) * nx;
              a.vy -= (imp / a.mass) * ny;
              b.vx += (imp / b.mass) * nx;
              b.vy += (imp / b.mass) * ny;
              if (Math.abs(velAlongNormal) > 1.8) TableTopia.Sound.play('clack');
            }
          }
        }
      }
    }

    // Friction & pocket checks
    for (const b of bodies) {
      b.vx *= FRICTION;
      b.vy *= FRICTION;
      if (Math.hypot(b.vx, b.vy) < STOP_SPEED) {
        b.vx = 0;
        b.vy = 0;
      } else {
        moving = true;
      }

      for (const p of POCKETS) {
        if (Math.hypot(b.x - p.x, b.y - p.y) < POCKET_R - 1) {
          b.pocketed = true;
          b.vx = 0;
          b.vy = 0;
          TableTopia.Sound.play('pocket');
          if (b !== state.striker) state.shotPocketed.push(b.type);
          break;
        }
      }
    }

    if (!moving && state.phase === 'moving') {
      resolveShot();
    }
  }

  function drawBoard() {
    ctx.clearRect(0, 0, BOARD, BOARD);

    // Outer Rosewood Frame
    ctx.fillStyle = '#3e1f11';
    ctx.fillRect(0, 0, BOARD, BOARD);
    ctx.strokeStyle = '#6b3a22';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, BOARD - 8, BOARD - 8);

    // Birch Playing Surface
    const grad = ctx.createRadialGradient(BOARD / 2, BOARD / 2, 40, BOARD / 2, BOARD / 2, 340);
    grad.addColorStop(0, '#f5e1be');
    grad.addColorStop(1, '#e4c28d');
    ctx.fillStyle = grad;
    ctx.fillRect(PLAY_MIN, PLAY_MIN, PLAY_MAX - PLAY_MIN, PLAY_MAX - PLAY_MIN);

    // Decorative center circles & rose
    const cx = BOARD / 2, cy = BOARD / 2;
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(185, 28, 28, 0.22)';
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();

    // Diagonal foul arrows
    ctx.strokeStyle = 'rgba(124, 45, 18, 0.55)';
    ctx.lineWidth = 1.5;
    [[115, 115, 210, 210], [485, 115, 390, 210], [485, 485, 390, 390], [115, 485, 210, 390]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });

    // 4 Baselines
    Object.values(BASELINES).forEach(b => {
      ctx.strokeStyle = '#29150b';
      ctx.lineWidth = 2;
      if (b.horiz) {
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1 - 12); ctx.lineTo(b.x2, b.y2 - 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1 + 12); ctx.lineTo(b.x2, b.y2 + 12); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(b.x1 - 12, b.y1); ctx.lineTo(b.x2 - 12, b.y2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b.x1 + 12, b.y1); ctx.lineTo(b.x2 + 12, b.y2); ctx.stroke();
      }
      // Red end circles
      [[b.x1, b.y1], [b.x2, b.y2]].forEach(([rx, ry]) => {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(rx, ry, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#29150b'; ctx.stroke();
      });
    });

    // Corner Pockets
    POCKETS.forEach(p => {
      ctx.fillStyle = '#0f0b09';
      ctx.beginPath(); ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5c341d';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });

    // Draw Coins
    state.coins.forEach(c => {
      if (c.pocketed) return;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fillStyle = c.type === 'white' ? '#faf5e8' : c.type === 'black' ? '#1e242b' : '#e11d48';
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = c.type === 'white' ? '#b49b72' : c.type === 'black' ? '#475569' : '#fda4af';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r - 3.5, 0, Math.PI * 2); ctx.stroke();
    });

    // Draw Striker
    if (!state.striker.pocketed) {
      const s = state.striker;
      const overlap = state.phase === 'aim' && isStrikerOverlapping();
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = overlap ? '#ef4444' : '#fef3c7';
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = overlap ? '#991b1b' : '#d97706';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r - 3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.stroke();

      // Aiming Slingshot Vector
      if (state.dragging) {
        const dx = s.x - state.dragX;
        const dy = s.y - state.dragY;
        const dist = Math.min(Math.hypot(dx, dy), 135);
        if (dist > 8) {
          const ang = Math.atan2(dy, dx);
          // Power ring
          ctx.strokeStyle = `rgba(245, 158, 11, ${0.35 + (dist / 135) * 0.6})`;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 8 + (dist / 135) * 16, 0, Math.PI * 2); ctx.stroke();

          // Dotted aim guide forward
          ctx.save();
          ctx.setLineDash([7, 7]);
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x + Math.cos(ang) * (dist * 2.1), s.y + Math.sin(ang) * (dist * 2.1));
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  function loop() {
    if (!state) return;
    if (state.phase === 'moving') stepPhysics();
    drawBoard();
    rafId = requestAnimationFrame(loop);
  }

  TableTopia.registerGame('carrom', {
    title: 'Carrom Board',
    category: 'multiplayer',
    tag: '2P / 4P Physics',
    meta: '10–15 min',
    icon: 'fa-solid fa-bullseye',
    bannerBg: 'linear-gradient(135deg, #92400e, #451a03)',
    description: '60fps 2D pocket physics on birch & rosewood. Slide the striker, pull back to aim, and sink the Queen + Cover.',
    playerCounts: [2, 4],
    defaultPlayers: 2,
    playerCountLabels: { 2: '2 Players (1v1)', 4: '4 Players (2v2 Teams)' },
    defaultPlayerNames: ['White 1', 'Black 1', 'White 2', 'Black 2'],
    playerColors: [
      { name: 'White', hex: '#f8fafc' },
      { name: 'Black', hex: '#334155' },
      { name: 'White', hex: '#e2e8f0' },
      { name: 'Black', hex: '#475569' }
    ],
    rulesHtml: `
      <ul>
        <li>Use the <strong>Striker slider</strong> to position your striker on your baseline.</li>
        <li><strong>Touch and pull back</strong> on the striker (like a slingshot) and release to shoot.</li>
        <li>Pocket your team's color (White or Black) to keep shooting.</li>
        <li>Pocketing the red <strong>Queen</strong> requires a <strong>Cover</strong> (pocketing one of your own coins on the same or immediate next shot), otherwise it returns to center.</li>
        <li>Pocketing the striker is a foul and returns one of your pocketed coins to the board.</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
