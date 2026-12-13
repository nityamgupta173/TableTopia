/* =========================================================
   TableTopia v3 — Core Hub, Mythical SVG Library, Auto-Save,
   Bots Setup, Confetti, Haptics & Web Audio Synth
   ========================================================= */
window.TableTopia = (function () {
  const games = {};
  let activeGameId = null;
  let activeConfig = null;
  let setupGameId = null;

  // ---------- STORAGE & AUTO-SAVE ----------
  const Storage = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem('tabletopia_' + key);
        return raw !== null ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem('tabletopia_' + key, JSON.stringify(val)); } catch {}
    },
    remove(key) {
      try { localStorage.removeItem('tabletopia_' + key); } catch {}
    }
  };

  const Save = {
    saveMatch(gameId, data) {
      Storage.set('save_' + gameId, { ts: Date.now(), data });
    },
    loadMatch(gameId) {
      return Storage.get('save_' + gameId, null);
    },
    clearMatch(gameId) {
      Storage.remove('save_' + gameId);
    }
  };

  // ---------- MYTHICAL CREATURES SVG LIBRARY ----------
  const CREATURES = [
    { id: 'dragon',  label: 'Dragon',  emoji: '🐉' },
    { id: 'phoenix', label: 'Phoenix', emoji: '🔥' },
    { id: 'griffin', label: 'Griffin', emoji: '🦅' },
    { id: 'kraken',  label: 'Kraken',  emoji: '🐙' },
    { id: 'unicorn', label: 'Unicorn', emoji: '🦄' },
    { id: 'kitsune', label: 'Kitsune', emoji: '🦊' }
  ];

  // Crisp silhouette paths inside 64x64 viewBox
  const CREATURE_PATHS = {
    dragon:  'M18 46 C16 36 22 28 28 24 L22 16 L31 19 L36 12 L39 20 C45 21 49 26 48 33 C47 38 43 40 39 40 L44 46 Z M35 26 A2.5 2.5 0 1 0 35 31 A2.5 2.5 0 1 0 35 26',
    phoenix: 'M32 13 C36 18 37 22 35 26 C42 21 49 22 51 28 C46 29 43 32 41 36 C45 36 48 39 47 44 C41 43 36 41 32 47 C28 41 23 43 17 44 C16 39 19 36 23 36 C21 32 18 29 13 28 C15 22 22 21 29 26 C27 22 28 18 32 13 Z',
    griffin: 'M17 45 C18 36 23 31 28 28 L20 20 C27 19 32 21 36 24 L42 16 C46 19 48 25 46 31 L50 34 L43 37 C41 42 36 45 30 45 Z',
    kraken:  'M32 14 C23 14 19 22 21 30 C16 33 14 39 17 45 C20 43 22 39 24 36 C24 41 25 45 28 47 C30 44 30 39 32 36 C34 39 34 44 36 47 C39 45 40 41 40 36 C42 39 44 43 47 45 C50 39 48 33 43 30 C45 22 41 14 32 14 Z',
    unicorn: 'M20 46 L23 32 L18 25 L26 23 L35 12 L34 22 C41 23 47 28 46 36 C45 42 40 46 33 46 Z',
    kitsune: 'M18 45 C16 38 19 33 23 30 L21 15 L30 22 L34 22 L43 15 L41 30 C45 33 48 38 46 45 C40 46 36 44 32 47 C28 44 24 46 18 45 Z'
  };

  const Mythic = {
    CREATURES,
    // Sculpted 3D medallion / pawn SVG in the player's color with brass rim & highlight
    tokenSvg(creatureId, colorHex, style = 'medallion') {
      const path = CREATURE_PATHS[creatureId] || CREATURE_PATHS.dragon;
      if (style === 'pawn') {
        return `
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <ellipse cx="32" cy="56" rx="20" ry="6" fill="rgba(0,0,0,0.42)"/>
            <path d="M14 53 C14 44 22 40 32 40 C42 40 50 44 50 53 Z" fill="#d97706" stroke="#fef3c7" stroke-width="2"/>
            <circle cx="32" cy="28" r="21" fill="${colorHex}" stroke="#ffffff" stroke-width="3"/>
            <circle cx="32" cy="28" r="17" fill="none" stroke="rgba(255,255,255,0.38)" stroke-width="1.5"/>
            <ellipse cx="25" cy="18" rx="7" ry="4" fill="rgba(255,255,255,0.32)" transform="rotate(-25 25 18)"/>
            <g transform="translate(8, 4) scale(0.75)">
              <path d="${path}" fill="#ffffff" stroke="rgba(0,0,0,0.35)" stroke-width="1.8" stroke-linejoin="round"/>
            </g>
          </svg>
        `;
      }
      return `
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="${colorHex}" stroke="#fef3c7" stroke-width="4"/>
          <circle cx="32" cy="32" r="24" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.6"/>
          <ellipse cx="24" cy="18" rx="9" ry="5" fill="rgba(255,255,255,0.28)" transform="rotate(-25 24 18)"/>
          <path d="${path}" fill="#ffffff" stroke="rgba(0,0,0,0.38)" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>
      `;
    },
    buildingSvg(type) {
      if (type === 'hotel') {
        return `<svg class="mono-building-svg castle" viewBox="0 0 32 28"><path d="M3 26 V10 H7 V6 H11 V10 H15 V4 H17 V10 H21 V6 H25 V10 H29 V26 Z" fill="#dc2626" stroke="#fef2f2" stroke-width="2"/><rect x="13" y="18" width="6" height="8" rx="2" fill="#fef08a"/></svg>`;
      }
      return `<svg class="mono-building-svg" viewBox="0 0 24 24"><path d="M3 12 L12 4 L21 12 V21 H3 Z" fill="#16a34a" stroke="#f0fdf4" stroke-width="2"/><rect x="10" y="14" width="4" height="7" fill="#fef08a"/></svg>`;
    }
  };

  // ---------- HAPTICS, SHAKE & CONFETTI ----------
  function haptic(pattern = 18) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch {}
  }

  function shake(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    haptic([25, 30, 25]);
  }

  function confetti() {
    const c = document.getElementById('confetti-canvas');
    if (!c) return;
    c.classList.remove('hidden');
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    const ctx = c.getContext('2d');
    const colors = ['#f59e0b', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
    const parts = Array.from({ length: 110 }, () => ({
      x: Math.random() * c.width,
      y: -20 - Math.random() * 140,
      vx: (Math.random() - 0.5) * 6,
      vy: 3 + Math.random() * 5,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, c.width, c.height);
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.rot += p.vrot;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      if (++frames < 130) requestAnimationFrame(tick);
      else { ctx.clearRect(0, 0, c.width, c.height); c.classList.add('hidden'); }
    }
    haptic([40, 40, 80]);
    tick();
  }

  // ---------- WEB AUDIO SYNTHESIZER ----------
  const Sound = {
    ctx: null,
    muted: Storage.get('muted', false),
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },
    toggle() {
      this.muted = !this.muted;
      Storage.set('muted', this.muted);
      updateSoundIcons();
      if (!this.muted) this.play('click');
    },
    tone(freq, dur = 0.08, type = 'sine', vol = 0.14, delay = 0) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    },
    play(name) {
      if (this.muted) return;
      switch (name) {
        case 'click': this.tone(520, 0.045, 'triangle', 0.12); break;
        case 'move': this.tone(420, 0.07, 'sine', 0.12); this.tone(560, 0.07, 'sine', 0.1, 0.05); break;
        case 'dice': for (let i = 0; i < 4; i++) this.tone(240 + Math.random() * 220, 0.04, 'square', 0.06, i * 0.045); break;
        case 'capture': this.tone(580, 0.08, 'sawtooth', 0.12); this.tone(320, 0.14, 'sawtooth', 0.12, 0.07); haptic(35); break;
        case 'clack': this.tone(900 + Math.random() * 250, 0.03, 'triangle', 0.11); break;
        case 'pocket': this.tone(190, 0.12, 'sine', 0.18); this.tone(120, 0.16, 'sine', 0.16, 0.06); haptic(22); break;
        case 'explosion': this.tone(150, 0.15, 'sawtooth', 0.14); this.tone(95, 0.18, 'triangle', 0.14, 0.04); haptic(18); break;
        case 'pop': this.tone(660, 0.06, 'sine', 0.12); break;
        case 'cash': this.tone(880, 0.07, 'triangle', 0.12); this.tone(1320, 0.12, 'triangle', 0.12, 0.07); break;
        case 'error': this.tone(200, 0.14, 'sawtooth', 0.12); haptic([20, 20, 20]); break;
        case 'win':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, i * 0.1));
          confetti();
          break;
      }
    }
  };

  function updateSoundIcons() {
    document.querySelectorAll('.sound-toggle i').forEach(icon => {
      icon.className = Sound.muted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high';
    });
  }

  function toast(msg, duration = 2400) {
    const wrap = document.getElementById('toast-container');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0'; el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function registerGame(id, def) { games[id] = { id, ...def }; }

  // ---------- HUB RENDERING ----------
  function renderHub() {
    const mpGrid = document.getElementById('hub-grid-multiplayer');
    const spGrid = document.getElementById('hub-grid-singleplayer');
    mpGrid.innerHTML = ''; spGrid.innerHTML = '';

    Object.values(games).forEach(g => {
      const card = document.createElement('article');
      card.className = 'game-card';
      const metaText = typeof g.getMeta === 'function' ? g.getMeta() : g.meta;
      const hasSave = g.supportsSave && Save.loadMatch(g.id);
      card.innerHTML = `
        <div class="card-banner" style="background: ${g.bannerBg};">
          <div class="card-banner-icon"><i class="${g.icon}"></i></div>
          <span class="card-tag">${hasSave ? '● Saved Match' : g.tag}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${g.title}</h3>
          <p class="card-desc">${g.description}</p>
          <div class="card-footer">
            <span class="card-meta"><i class="fa-solid ${g.category === 'multiplayer' ? 'fa-users' : 'fa-trophy'}"></i> ${metaText}</span>
            <button class="btn-primary btn-sm">${g.category === 'multiplayer' ? (hasSave ? 'Resume / Setup' : 'Setup') : 'Play'}</button>
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        Sound.play('click');
        if (g.category === 'multiplayer') openSetupModal(g.id);
        else launchGame(g.id, g.defaultConfig ? { ...g.defaultConfig } : {});
      });
      if (g.category === 'multiplayer') mpGrid.appendChild(card);
      else spGrid.appendChild(card);
    });
  }

  // ---------- SETUP MODAL ----------
  const DEFAULT_COLORS = [
    { name: 'Crimson', hex: '#ef4444' },
    { name: 'Emerald', hex: '#22c55e' },
    { name: 'Amber', hex: '#eab308' },
    { name: 'Sapphire', hex: '#3b82f6' }
  ];

  function openSetupModal(gameId) {
    const g = games[gameId];
    if (!g) return;
    setupGameId = gameId;

    document.getElementById('setup-title').textContent = g.title;
    document.getElementById('setup-subtitle').textContent = g.setupSubtitle || 'Configure players, mythical creatures & rules';
    const iconBox = document.getElementById('setup-icon');
    iconBox.style.background = g.bannerBg;
    iconBox.innerHTML = `<i class="${g.icon}"></i>`;

    const body = document.getElementById('setup-body');
    const counts = g.playerCounts || [2, 3, 4];
    let selectedCount = g.defaultPlayers || counts[0];
    const currentSettings = { ...(g.defaultConfig || {}) };
    const botFlags = [false, false, false, false];
    const creatureChoices = ['dragon', 'phoenix', 'griffin', 'kraken'];

    const saved = g.supportsSave ? Save.loadMatch(gameId) : null;

    function renderSetupBody() {
      const palette = g.playerColors || DEFAULT_COLORS;
      let html = '';

      if (saved) {
        html += `
          <div class="resume-banner">
            <div>
              <strong><i class="fa-solid fa-clock-rotate-left"></i> Saved Match Available</strong>
              <small>Continue right where you left off</small>
            </div>
            <button type="button" id="btn-resume-saved" class="btn-success btn-sm">Resume</button>
          </div>
        `;
      }

      html += `
        <div>
          <span class="setup-section-label">Players / Mode</span>
          <div class="pill-group">
            ${counts.map(c => {
              const label = g.playerCountLabels ? g.playerCountLabels[c] : `${c} Players`;
              return `<button type="button" class="pill-option ${selectedCount === c ? 'active' : ''}" data-count="${c}">${label}</button>`;
            }).join('')}
          </div>
        </div>
        <div>
          <span class="setup-section-label">Players${g.allowCreatures ? ' &amp; Mythical Tokens' : ''}${g.allowBots ? ' (Human / AI Bot)' : ''}</span>
          <div>
            ${Array.from({ length: selectedCount }, (_, i) => {
              const col = palette[i % palette.length];
              const savedName = currentSettings.names && currentSettings.names[i]
                ? currentSettings.names[i]
                : (g.defaultPlayerNames ? g.defaultPlayerNames[i] : `Player ${i + 1}`);
              return `
                <div class="player-input-row">
                  <span class="player-swatch" style="background:${col.hex}"></span>
                  <input type="text" class="player-name-input" data-pidx="${i}" value="${savedName}" maxlength="16" />
                  ${g.allowCreatures ? `
                    <select class="creature-select" data-cidx="${i}">
                      ${CREATURES.map(cr => `<option value="${cr.id}" ${creatureChoices[i] === cr.id ? 'selected' : ''}>${cr.emoji} ${cr.label}</option>`).join('')}
                    </select>
                  ` : ''}
                  ${g.allowBots && i > 0 ? `
                    <button type="button" class="bot-toggle-btn ${botFlags[i] ? 'is-bot' : ''}" data-bidx="${i}">
                      <i class="fa-solid ${botFlags[i] ? 'fa-robot' : 'fa-user'}"></i> ${botFlags[i] ? 'Bot' : 'Human'}
                    </button>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      if (g.options && g.options.length) {
        html += `<div><span class="setup-section-label">Table Rules &amp; Options</span>`;
        g.options.forEach(opt => {
          if (opt.type === 'toggle') {
            html += `<label class="toggle-row"><span>${opt.label}</span><input type="checkbox" data-opt="${opt.key}" ${currentSettings[opt.key] ? 'checked' : ''} /></label>`;
          } else if (opt.type === 'select') {
            html += `
              <div style="margin-bottom:10px;">
                <div style="font-size:0.85rem;font-weight:600;margin-bottom:6px;">${opt.label}</div>
                <div class="pill-group">
                  ${opt.choices.map(ch => `<button type="button" class="pill-option ${String(currentSettings[opt.key]) === String(ch.value) ? 'active' : ''}" data-sel-key="${opt.key}" data-sel-val="${ch.value}">${ch.label}</button>`).join('')}
                </div>
              </div>
            `;
          }
        });
        html += `</div>`;
      }

      body.innerHTML = html;

      if (body.querySelector('#btn-resume-saved')) {
        body.querySelector('#btn-resume-saved').onclick = () => {
          closeModal('setup-modal');
          launchGame(setupGameId, { resumeData: saved.data });
        };
      }
      body.querySelectorAll('[data-count]').forEach(btn => {
        btn.addEventListener('click', () => { captureInputs(); selectedCount = Number(btn.dataset.count); Sound.play('click'); renderSetupBody(); });
      });
      body.querySelectorAll('[data-sel-key]').forEach(btn => {
        btn.addEventListener('click', () => {
          captureInputs();
          const k = btn.dataset.selKey, v = btn.dataset.selVal;
          currentSettings[k] = isNaN(Number(v)) ? v : Number(v);
          Sound.play('click'); renderSetupBody();
        });
      });
      body.querySelectorAll('[data-bidx]').forEach(btn => {
        btn.addEventListener('click', () => {
          captureInputs();
          const idx = Number(btn.dataset.bidx);
          botFlags[idx] = !botFlags[idx];
          Sound.play('click'); renderSetupBody();
        });
      });
    }

    function captureInputs() {
      const inputs = body.querySelectorAll('.player-name-input');
      if (inputs.length) currentSettings.names = Array.from(inputs).map((inp, i) => inp.value.trim() || `Player ${i + 1}`);
      body.querySelectorAll('.creature-select').forEach(sel => { creatureChoices[Number(sel.dataset.cidx)] = sel.value; });
      body.querySelectorAll('[data-opt]').forEach(cb => { currentSettings[cb.dataset.opt] = cb.checked; });
    }

    renderSetupBody();

    document.getElementById('btn-launch-game').onclick = () => {
      captureInputs();
      if (g.supportsSave) Save.clearMatch(setupGameId);
      const palette = g.playerColors || DEFAULT_COLORS;
      const players = Array.from({ length: selectedCount }, (_, i) => ({
        id: i,
        name: (currentSettings.names && currentSettings.names[i]) || `Player ${i + 1}`,
        color: palette[i % palette.length].hex,
        colorName: palette[i % palette.length].name,
        creature: creatureChoices[i % creatureChoices.length],
        isBot: g.allowBots ? !!botFlags[i] : false
      }));
      closeModal('setup-modal');
      launchGame(setupGameId, { ...currentSettings, playerCount: selectedCount, players });
    };

    openModal('setup-modal');
  }

  function launchGame(gameId, config) {
    const g = games[gameId];
    if (!g) return;
    unmountActive();
    activeGameId = gameId; activeConfig = config;

    document.getElementById('hub-view').classList.add('hidden');
    document.getElementById('game-topbar').classList.remove('hidden');
    const stage = document.getElementById('game-stage');
    stage.classList.remove('hidden'); stage.innerHTML = '';

    const badge = document.getElementById('topbar-game-badge');
    badge.textContent = g.category === 'multiplayer' ? 'Pass & Play' : 'Single-Player';
    badge.className = 'badge-pill' + (g.category === 'singleplayer' ? ' single' : '');
    document.getElementById('topbar-game-title').textContent = g.title;

    Sound.play('click');
    g.mount(stage, config);
  }

  function unmountActive() {
    if (activeGameId && games[activeGameId] && typeof games[activeGameId].unmount === 'function') {
      try { games[activeGameId].unmount(); } catch (e) { console.error(e); }
    }
    activeGameId = null;
  }

  function returnToHub() {
    Sound.play('click');
    unmountActive();
    document.getElementById('game-stage').classList.add('hidden');
    document.getElementById('game-stage').innerHTML = '';
    document.getElementById('game-topbar').classList.add('hidden');
    document.getElementById('hub-view').classList.remove('hidden');
    renderHub();
  }

  function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
  function openRulesModal() {
    if (!activeGameId || !games[activeGameId]) return;
    const g = games[activeGameId];
    document.getElementById('rules-title').textContent = `${g.title} — How to Play`;
    document.getElementById('rules-body').innerHTML = g.rulesHtml || '<p>Enjoy the game!</p>';
    openModal('rules-modal');
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateSoundIcons();
    renderHub();

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        Sound.play('click');
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.getElementById('hub-grid-multiplayer').classList.toggle('active', tab === 'multiplayer');
        document.getElementById('hub-grid-singleplayer').classList.toggle('active', tab === 'singleplayer');
      });
    });

    document.querySelectorAll('.sound-toggle').forEach(btn => btn.addEventListener('click', () => Sound.toggle()));
    document.getElementById('btn-back-hub').addEventListener('click', returnToHub);
    document.getElementById('btn-game-rules').addEventListener('click', () => { Sound.play('click'); openRulesModal(); });
    document.getElementById('btn-game-restart').addEventListener('click', () => {
      if (!activeGameId) return;
      Sound.play('click');
      const g = games[activeGameId];
      if (g.category === 'multiplayer') openSetupModal(activeGameId);
      else launchGame(activeGameId, activeConfig || {});
    });
    document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', () => { Sound.play('click'); closeModal(btn.dataset.close); }));
  });

  return { registerGame, Sound, Storage, Save, Mythic, toast, formatTime, haptic, shake, confetti, returnToHub, openSetupModal };
})();
