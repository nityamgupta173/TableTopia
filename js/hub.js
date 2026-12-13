/* =========================================================
   TableTopia Core Hub, Audio Synth, Storage & Modal Manager
   ========================================================= */
window.TableTopia = (function () {
  const games = {};
  let activeGameId = null;
  let activeConfig = null;
  let setupGameId = null;

  // ---------- STORAGE ----------
  const Storage = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem('tabletopia_' + key);
        return raw !== null ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, val) {
      try {
        localStorage.setItem('tabletopia_' + key, JSON.stringify(val));
      } catch {}
    }
  };

  // ---------- WEB AUDIO SYNTHESIZER ----------
  const Sound = {
    ctx: null,
    muted: Storage.get('muted', false),
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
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
        case 'dice':
          for (let i = 0; i < 4; i++) this.tone(240 + Math.random() * 220, 0.04, 'square', 0.06, i * 0.045);
          break;
        case 'capture':
          this.tone(580, 0.08, 'sawtooth', 0.12);
          this.tone(320, 0.14, 'sawtooth', 0.12, 0.07);
          break;
        case 'clack':
          this.tone(900 + Math.random() * 250, 0.03, 'triangle', 0.11);
          break;
        case 'pocket':
          this.tone(190, 0.12, 'sine', 0.18);
          this.tone(120, 0.16, 'sine', 0.16, 0.06);
          break;
        case 'explosion':
          this.tone(150, 0.15, 'sawtooth', 0.14);
          this.tone(95, 0.18, 'triangle', 0.14, 0.04);
          break;
        case 'pop':
          this.tone(660, 0.06, 'sine', 0.12);
          break;
        case 'cash':
          this.tone(880, 0.07, 'triangle', 0.12);
          this.tone(1320, 0.12, 'triangle', 0.12, 0.07);
          break;
        case 'error':
          this.tone(200, 0.14, 'sawtooth', 0.12);
          break;
        case 'win':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, i * 0.1));
          break;
      }
    }
  };

  function updateSoundIcons() {
    document.querySelectorAll('.sound-toggle i').forEach(icon => {
      icon.className = Sound.muted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high';
    });
  }

  // ---------- TOAST ----------
  function toast(msg, duration = 2400) {
    const wrap = document.getElementById('toast-container');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  // ---------- FORMAT TIME ----------
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  // ---------- REGISTER GAME ----------
  function registerGame(id, def) {
    games[id] = { id, ...def };
  }

  // ---------- HUB RENDERING ----------
  function renderHub() {
    const mpGrid = document.getElementById('hub-grid-multiplayer');
    const spGrid = document.getElementById('hub-grid-singleplayer');
    mpGrid.innerHTML = '';
    spGrid.innerHTML = '';

    Object.values(games).forEach(g => {
      const card = document.createElement('article');
      card.className = 'game-card';
      const metaText = typeof g.getMeta === 'function' ? g.getMeta() : g.meta;
      card.innerHTML = `
        <div class="card-banner" style="background: ${g.bannerBg};">
          <div class="card-banner-icon"><i class="${g.icon}"></i></div>
          <span class="card-tag">${g.tag}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${g.title}</h3>
          <p class="card-desc">${g.description}</p>
          <div class="card-footer">
            <span class="card-meta"><i class="fa-solid ${g.category === 'multiplayer' ? 'fa-users' : 'fa-trophy'}"></i> ${metaText}</span>
            <button class="btn-primary btn-sm">${g.category === 'multiplayer' ? 'Setup' : 'Play'}</button>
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
    { name: 'Red', hex: '#ef4444' },
    { name: 'Green', hex: '#22c55e' },
    { name: 'Yellow', hex: '#eab308' },
    { name: 'Blue', hex: '#3b82f6' }
  ];

  function openSetupModal(gameId) {
    const g = games[gameId];
    if (!g) return;
    setupGameId = gameId;

    document.getElementById('setup-title').textContent = g.title;
    document.getElementById('setup-subtitle').textContent = g.setupSubtitle || 'Configure players & table rules';
    const iconBox = document.getElementById('setup-icon');
    iconBox.style.background = g.bannerBg;
    iconBox.innerHTML = `<i class="${g.icon}"></i>`;

    const body = document.getElementById('setup-body');
    const counts = g.playerCounts || [2, 3, 4];
    let selectedCount = g.defaultPlayers || counts[0];
    const currentSettings = { ...(g.defaultConfig || {}) };

    function renderSetupBody() {
      const palette = g.playerColors || DEFAULT_COLORS;
      let html = `
        <div>
          <span class="setup-section-label">Players / Mode</span>
          <div class="pill-group" id="setup-count-group">
            ${counts.map(c => {
              const label = g.playerCountLabels ? g.playerCountLabels[c] : `${c} Players`;
              return `<button type="button" class="pill-option ${selectedCount === c ? 'active' : ''}" data-count="${c}">${label}</button>`;
            }).join('')}
          </div>
        </div>
        <div>
          <span class="setup-section-label">Player Names</span>
          <div id="setup-players-list">
            ${Array.from({ length: selectedCount }, (_, i) => {
              const col = palette[i % palette.length];
              const savedName = currentSettings.names && currentSettings.names[i]
                ? currentSettings.names[i]
                : (g.defaultPlayerNames ? g.defaultPlayerNames[i] : `Player ${i + 1}`);
              return `
                <div class="player-input-row">
                  <span class="player-swatch" style="background:${col.hex}"></span>
                  <input type="text" class="player-name-input" data-pidx="${i}" value="${savedName}" maxlength="18" />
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
            html += `
              <label class="toggle-row">
                <span>${opt.label}</span>
                <input type="checkbox" data-opt="${opt.key}" ${currentSettings[opt.key] ? 'checked' : ''} />
              </label>
            `;
          } else if (opt.type === 'select') {
            html += `
              <div style="margin-bottom:10px;">
                <div style="font-size:0.85rem;font-weight:600;margin-bottom:6px;">${opt.label}</div>
                <div class="pill-group">
                  ${opt.choices.map(ch => `
                    <button type="button" class="pill-option ${String(currentSettings[opt.key]) === String(ch.value) ? 'active' : ''}"
                      data-sel-key="${opt.key}" data-sel-val="${ch.value}">${ch.label}</button>
                  `).join('')}
                </div>
              </div>
            `;
          }
        });
        html += `</div>`;
      }

      body.innerHTML = html;

      // Bind count pills
      body.querySelectorAll('[data-count]').forEach(btn => {
        btn.addEventListener('click', () => {
          captureInputs();
          selectedCount = Number(btn.dataset.count);
          Sound.play('click');
          renderSetupBody();
        });
      });

      // Bind select pills
      body.querySelectorAll('[data-sel-key]').forEach(btn => {
        btn.addEventListener('click', () => {
          captureInputs();
          const k = btn.dataset.selKey;
          const v = btn.dataset.selVal;
          currentSettings[k] = isNaN(Number(v)) ? v : Number(v);
          Sound.play('click');
          renderSetupBody();
        });
      });
    }

    function captureInputs() {
      const inputs = body.querySelectorAll('.player-name-input');
      if (inputs.length) {
        currentSettings.names = Array.from(inputs).map((inp, i) => inp.value.trim() || `Player ${i + 1}`);
      }
      body.querySelectorAll('[data-opt]').forEach(cb => {
        currentSettings[cb.dataset.opt] = cb.checked;
      });
    }

    renderSetupBody();

    const launchBtn = document.getElementById('btn-launch-game');
    launchBtn.onclick = () => {
      captureInputs();
      const palette = g.playerColors || DEFAULT_COLORS;
      const players = Array.from({ length: selectedCount }, (_, i) => ({
        id: i,
        name: (currentSettings.names && currentSettings.names[i]) || `Player ${i + 1}`,
        color: palette[i % palette.length].hex,
        colorName: palette[i % palette.length].name
      }));
      closeModal('setup-modal');
      launchGame(setupGameId, { ...currentSettings, playerCount: selectedCount, players });
    };

    openModal('setup-modal');
  }

  // ---------- LAUNCH / UNMOUNT GAME ----------
  function launchGame(gameId, config) {
    const g = games[gameId];
    if (!g) return;

    unmountActive();
    activeGameId = gameId;
    activeConfig = config;

    document.getElementById('hub-view').classList.add('hidden');
    document.getElementById('game-topbar').classList.remove('hidden');
    const stage = document.getElementById('game-stage');
    stage.classList.remove('hidden');
    stage.innerHTML = '';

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

  // ---------- MODALS ----------
  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  }
  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  function openRulesModal() {
    if (!activeGameId || !games[activeGameId]) return;
    const g = games[activeGameId];
    document.getElementById('rules-title').textContent = `${g.title} — How to Play`;
    document.getElementById('rules-body').innerHTML = g.rulesHtml || '<p>Enjoy the game!</p>';
    openModal('rules-modal');
  }

  // ---------- INIT ----------
  document.addEventListener('DOMContentLoaded', () => {
    updateSoundIcons();
    renderHub();

    // Tab switcher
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

    // Sound buttons
    document.querySelectorAll('.sound-toggle').forEach(btn => {
      btn.addEventListener('click', () => Sound.toggle());
    });

    // Topbar buttons
    document.getElementById('btn-back-hub').addEventListener('click', returnToHub);
    document.getElementById('btn-game-rules').addEventListener('click', () => {
      Sound.play('click');
      openRulesModal();
    });
    document.getElementById('btn-game-restart').addEventListener('click', () => {
      if (!activeGameId) return;
      Sound.play('click');
      const g = games[activeGameId];
      if (g.category === 'multiplayer') openSetupModal(activeGameId);
      else launchGame(activeGameId, activeConfig || {});
    });

    // Modal close buttons
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        Sound.play('click');
        closeModal(btn.dataset.close);
      });
    });
  });

  return {
    registerGame,
    Sound,
    Storage,
    toast,
    formatTime,
    returnToHub,
    openSetupModal
  };
})();
