/* =========================================================
   TableTopia v2 — Full-Scale Monopoly (Title Deeds, Even Build, Pipped Dice)
   ========================================================= */
(function () {
  const GROUP_COLORS = {
    brown: '#92400e', lightblue: '#38bdf8', pink: '#ec4899', orange: '#f97316',
    red: '#ef4444', yellow: '#eab308', green: '#16a34a', darkblue: '#1d4ed8'
  };

  const PIP_MAP = {
    1: [4], 2: [0, 8], 3: [0, 4, 8],
    4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
  };

  const TILES = [
    { id: 0,  name: 'GO', type: 'go' },
    { id: 1,  name: 'Mediterranean', type: 'prop', group: 'brown', price: 60, houseCost: 50, rent: [2,10,30,90,160,250] },
    { id: 2,  name: 'Comm. Chest', type: 'chest' },
    { id: 3,  name: 'Baltic Ave', type: 'prop', group: 'brown', price: 60, houseCost: 50, rent: [4,20,60,180,320,450] },
    { id: 4,  name: 'Income Tax', type: 'tax', amount: 200 },
    { id: 5,  name: 'Reading RR', type: 'rr', price: 200 },
    { id: 6,  name: 'Oriental Ave', type: 'prop', group: 'lightblue', price: 100, houseCost: 50, rent: [6,30,90,270,400,550] },
    { id: 7,  name: 'Chance', type: 'chance' },
    { id: 8,  name: 'Vermont Ave', type: 'prop', group: 'lightblue', price: 100, houseCost: 50, rent: [6,30,90,270,400,550] },
    { id: 9,  name: 'Connecticut', type: 'prop', group: 'lightblue', price: 120, houseCost: 50, rent: [8,40,100,300,450,600] },
    { id: 10, name: 'JAIL', type: 'jail' },
    { id: 11, name: 'St. Charles', type: 'prop', group: 'pink', price: 140, houseCost: 100, rent: [10,50,150,450,625,750] },
    { id: 12, name: 'Electric Co.', type: 'util', price: 150 },
    { id: 13, name: 'States Ave', type: 'prop', group: 'pink', price: 140, houseCost: 100, rent: [10,50,150,450,625,750] },
    { id: 14, name: 'Virginia Ave', type: 'prop', group: 'pink', price: 160, houseCost: 100, rent: [12,60,180,500,700,900] },
    { id: 15, name: 'Penn. RR', type: 'rr', price: 200 },
    { id: 16, name: 'St. James', type: 'prop', group: 'orange', price: 180, houseCost: 100, rent: [14,70,200,550,750,950] },
    { id: 17, name: 'Comm. Chest', type: 'chest' },
    { id: 18, name: 'Tennessee', type: 'prop', group: 'orange', price: 180, houseCost: 100, rent: [14,70,200,550,750,950] },
    { id: 19, name: 'New York', type: 'prop', group: 'orange', price: 200, houseCost: 100, rent: [16,80,220,600,800,1000] },
    { id: 20, name: 'FREE PARK', type: 'parking' },
    { id: 21, name: 'Kentucky Ave', type: 'prop', group: 'red', price: 220, houseCost: 150, rent: [18,90,250,700,875,1050] },
    { id: 22, name: 'Chance', type: 'chance' },
    { id: 23, name: 'Indiana Ave', type: 'prop', group: 'red', price: 220, houseCost: 150, rent: [18,90,250,700,875,1050] },
    { id: 24, name: 'Illinois Ave', type: 'prop', group: 'red', price: 240, houseCost: 150, rent: [20,100,300,750,925,1100] },
    { id: 25, name: 'B&O RR', type: 'rr', price: 200 },
    { id: 26, name: 'Atlantic Ave', type: 'prop', group: 'yellow', price: 260, houseCost: 150, rent: [22,110,330,800,975,1150] },
    { id: 27, name: 'Ventnor Ave', type: 'prop', group: 'yellow', price: 260, houseCost: 150, rent: [22,110,330,800,975,1150] },
    { id: 28, name: 'Water Works', type: 'util', price: 150 },
    { id: 29, name: 'Marvin Gdns', type: 'prop', group: 'yellow', price: 280, houseCost: 150, rent: [24,120,360,850,1025,1200] },
    { id: 30, name: 'GO TO JAIL', type: 'gotojail' },
    { id: 31, name: 'Pacific Ave', type: 'prop', group: 'green', price: 300, houseCost: 200, rent: [26,130,390,900,1100,1275] },
    { id: 32, name: 'N. Carolina', type: 'prop', group: 'green', price: 300, houseCost: 200, rent: [26,130,390,900,1100,1275] },
    { id: 33, name: 'Comm. Chest', type: 'chest' },
    { id: 34, name: 'Pennsylvania', type: 'prop', group: 'green', price: 320, houseCost: 200, rent: [28,150,450,1000,1200,1400] },
    { id: 35, name: 'Short Line', type: 'rr', price: 200 },
    { id: 36, name: 'Chance', type: 'chance' },
    { id: 37, name: 'Park Place', type: 'prop', group: 'darkblue', price: 350, houseCost: 200, rent: [35,175,500,1100,1300,1500] },
    { id: 38, name: 'Luxury Tax', type: 'tax', amount: 100 },
    { id: 39, name: 'Boardwalk', type: 'prop', group: 'darkblue', price: 400, houseCost: 200, rent: [50,200,600,1400,1700,2000] }
  ];

  const CHANCE_CARDS = [
    { text: 'Advance to GO! Collect $200.', action: 'move', target: 0 },
    { text: 'Advance to Boardwalk!', action: 'move', target: 39 },
    { text: 'Advance to Illinois Ave. Pass GO = $200.', action: 'move', target: 24 },
    { text: 'Bank pays you dividend of $50.', action: 'cash', amount: 50 },
    { text: 'Speeding fine! Pay $15.', action: 'cash', amount: -15 },
    { text: 'Your building loan matures. Collect $150.', action: 'cash', amount: 150 },
    { text: 'Go directly to Jail! Do not pass GO.', action: 'jail' },
    { text: 'Get Out of Jail Free Card!', action: 'jailcard' },
    { text: 'Go back 3 spaces.', action: 'back', steps: 3 },
    { text: 'Elected Chairman of the Board. Pay each player $50.', action: 'payall', amount: 50 },
    { text: 'General repairs: Pay $25 per house, $100 per hotel.', action: 'repairs', h: 25, H: 100 },
    { text: 'Take a trip to Reading Railroad.', action: 'move', target: 5 },
    { text: 'Advance to St. Charles Place.', action: 'move', target: 11 },
    { text: 'Poor tax of $20.', action: 'cash', amount: -20 }
  ];

  const CHEST_CARDS = [
    { text: 'Bank error in your favor! Collect $200.', action: 'cash', amount: 200 },
    { text: 'Doctor\'s fee. Pay $50.', action: 'cash', amount: -50 },
    { text: 'From sale of stock you get $50.', action: 'cash', amount: 50 },
    { text: 'Holiday fund matures. Receive $100.', action: 'cash', amount: 100 },
    { text: 'Income tax refund. Collect $20.', action: 'cash', amount: 20 },
    { text: 'Life insurance matures. Collect $100.', action: 'cash', amount: 100 },
    { text: 'Hospital fees. Pay $100.', action: 'cash', amount: -100 },
    { text: 'School fees. Pay $50.', action: 'cash', amount: -50 },
    { text: 'Receive $25 consultancy fee.', action: 'cash', amount: 25 },
    { text: 'You inherit $100.', action: 'cash', amount: 100 },
    { text: 'Get Out of Jail Free Card!', action: 'jailcard' },
    { text: 'Go directly to Jail!', action: 'jail' },
    { text: 'It is your birthday! Collect $10 from every player.', action: 'collectall', amount: 10 },
    { text: 'Advance to GO! Collect $200.', action: 'move', target: 0 }
  ];

  let state = null;
  let rootEl = null;

  function gridPosForTile(id) {
    if (id === 0) return { r: 11, c: 11 };
    if (id < 10) return { r: 11, c: 11 - id };
    if (id === 10) return { r: 11, c: 1 };
    if (id < 20) return { r: 11 - (id - 10), c: 1 };
    if (id === 20) return { r: 1, c: 1 };
    if (id < 30) return { r: 1, c: 1 + (id - 20) };
    if (id === 30) return { r: 1, c: 11 };
    return { r: 1 + (id - 30), c: 11 };
  }

  function persist() {
    if (!state) return;
    if (state.winner) TableTopia.Save.clearMatch('monopoly');
    else TableTopia.Save.saveMatch('monopoly', {
      players: state.players, props: state.props, turn: state.turn,
      dice: state.dice, freeParkingPot: state.freeParkingPot,
      freeParkingRule: state.freeParkingRule, log: state.log.slice(0, 20)
    });
  }

  function mount(container, config) {
    rootEl = container;
    if (config && config.resumeData) {
      const d = config.resumeData;
      state = {
        players: d.players, props: d.props, turn: d.turn, dice: d.dice || [1, 1],
        hasRolled: false, doublesCount: 0,
        freeParkingPot: d.freeParkingPot || 0, freeParkingRule: !!d.freeParkingRule,
        log: d.log || ['Resumed saved Monopoly match!'], modal: null, winner: null
      };
    } else {
      const startCash = Number(config.startCash || 1500);
      const defCreatures = ['dragon', 'phoenix', 'griffin', 'kraken'];
      const players = (config.players || []).map((p, i) => ({
        id: i, name: p.name, color: p.color, creature: p.creature || defCreatures[i % 4],
        cash: startCash, pos: 0, inJail: false, jailTurns: 0, jailCards: 0, bankrupt: false
      }));

      const props = {};
      TILES.forEach(t => {
        if (t.type === 'prop' || t.type === 'rr' || t.type === 'util') {
          props[t.id] = { owner: null, houses: 0, mortgaged: false };
        }
      });

      if (config.quickStart) {
        const pool = TILES.filter(t => t.type === 'prop' && t.price <= 240).map(t => t.id);
        pool.sort(() => Math.random() - 0.5);
        players.forEach(p => {
          for (let k = 0; k < 2 && pool.length; k++) {
            const tid = pool.pop();
            props[tid].owner = p.id;
            p.cash -= Math.floor(TILES[tid].price * 0.5);
          }
        });
      }

      state = {
        players, props, turn: 0, dice: [1, 1], hasRolled: false, doublesCount: 0,
        freeParkingPot: 0, freeParkingRule: !!config.freeParkingRule,
        log: ['Welcome to Mythic Monopoly! Tap any tile to inspect its Title Deed.'],
        modal: null, winner: null
      };
    }
    persist();
    render();
  }

  function unmount() { state = null; rootEl = null; }
  function addLog(msg) { state.log.unshift(msg); if (state.log.length > 40) state.log.pop(); }
  function activePlayer() { return state.players[state.turn]; }

  function ownsFullGroup(pId, group) {
    return TILES.filter(t => t.group === group).every(t => state.props[t.id].owner === pId && !state.props[t.id].mortgaged);
  }

  function canBuildEvenly(tileId) {
    const t = TILES[tileId];
    if (t.type !== 'prop') return false;
    const ps = state.props[tileId];
    const groupTiles = TILES.filter(x => x.group === t.group);
    const minH = Math.min(...groupTiles.map(x => state.props[x.id].houses));
    return ps.houses === minH && ps.houses < 5;
  }

  function canSellEvenly(tileId) {
    const t = TILES[tileId];
    if (t.type !== 'prop') return false;
    const ps = state.props[tileId];
    const groupTiles = TILES.filter(x => x.group === t.group);
    const maxH = Math.max(...groupTiles.map(x => state.props[x.id].houses));
    return ps.houses > 0 && ps.houses === maxH;
  }

  function calcRent(tile, rollSum) {
    const ps = state.props[tile.id];
    if (ps.owner === null || ps.mortgaged) return 0;
    if (tile.type === 'rr') {
      const count = TILES.filter(t => t.type === 'rr' && state.props[t.id].owner === ps.owner && !state.props[t.id].mortgaged).length;
      return 25 * Math.pow(2, count - 1);
    }
    if (tile.type === 'util') {
      const count = TILES.filter(t => t.type === 'util' && state.props[t.id].owner === ps.owner && !state.props[t.id].mortgaged).length;
      return rollSum * (count >= 2 ? 10 : 4);
    }
    if (ps.houses > 0) return tile.rent[ps.houses];
    return ownsFullGroup(ps.owner, tile.group) ? tile.rent[0] * 2 : tile.rent[0];
  }

  function chargePlayer(p, amount, creditorId = null) {
    p.cash -= amount;
    if (creditorId !== null) state.players[creditorId].cash += amount;
    else if (state.freeParkingRule) state.freeParkingPot += amount;
    if (p.cash < 0) handleBankruptcy(p, creditorId);
  }

  function handleBankruptcy(p, creditorId) {
    const owned = Object.keys(state.props).map(Number).filter(id => state.props[id].owner === p.id);
    for (const id of owned) {
      if (p.cash >= 0) break;
      const ps = state.props[id];
      const t = TILES[id];
      while (ps.houses > 0 && p.cash < 0) { ps.houses--; p.cash += Math.floor(t.houseCost / 2); }
      if (!ps.mortgaged && p.cash < 0) { ps.mortgaged = true; p.cash += Math.floor(t.price / 2); }
    }
    if (p.cash >= 0) { addLog(`${p.name} liquidated assets to stay solvent ($${p.cash}).`); return; }
    p.bankrupt = true; p.cash = 0;
    owned.forEach(id => {
      state.props[id].owner = creditorId !== null ? creditorId : null;
      state.props[id].houses = 0;
      if (creditorId === null) state.props[id].mortgaged = false;
    });
    TableTopia.Sound.play('error');
    addLog(`💀 ${p.name} went BANKRUPT!`);
    const alive = state.players.filter(pl => !pl.bankrupt);
    if (alive.length === 1) {
      state.winner = alive[0];
      TableTopia.Sound.play('win');
      addLog(`🏆 ${state.winner.name} wins Monopoly!`);
    }
  }

  function rollDice() {
    if (!state || state.winner || state.hasRolled) return;
    const p = activePlayer();
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    state.dice = [d1, d2];
    const sum = d1 + d2;
    const isDouble = d1 === d2;
    TableTopia.Sound.play('dice');

    if (p.inJail) {
      if (isDouble) {
        p.inJail = false; p.jailTurns = 0;
        addLog(`${p.name} rolled doubles (${d1}+${d2}) and escaped Jail!`);
        state.hasRolled = true;
        movePlayerBy(p, sum, sum);
      } else {
        p.jailTurns++;
        if (p.jailTurns >= 3) {
          p.inJail = false; p.jailTurns = 0;
          addLog(`${p.name} served 3 turns, paid $50 bail, and moved ${sum}.`);
          chargePlayer(p, 50);
          state.hasRolled = true;
          if (!p.bankrupt) movePlayerBy(p, sum, sum);
        } else {
          addLog(`${p.name} rolled ${d1}+${d2} — still in Jail (${p.jailTurns}/3).`);
          state.hasRolled = true;
        }
      }
      render();
      return;
    }

    if (isDouble) {
      state.doublesCount++;
      if (state.doublesCount >= 3) {
        addLog(`${p.name} rolled 3 doubles in a row — straight to Jail!`);
        sendToJail(p);
        state.hasRolled = true;
        render();
        return;
      }
      addLog(`${p.name} rolled DOUBLES (${d1}+${d2} = ${sum})! Roll again after resolving.`);
      state.hasRolled = false;
    } else {
      state.doublesCount = 0;
      addLog(`${p.name} rolled ${d1}+${d2} = ${sum}.`);
      state.hasRolled = true;
    }
    movePlayerBy(p, sum, sum);
    render();
  }

  function sendToJail(p) {
    p.pos = 10; p.inJail = true; p.jailTurns = 0;
    state.doublesCount = 0; state.hasRolled = true;
    TableTopia.Sound.play('capture');
  }

  function movePlayerBy(p, steps, rollSum) {
    const oldPos = p.pos;
    let newPos = (oldPos + steps + 40) % 40;
    if (steps > 0 && oldPos + steps >= 40) {
      p.cash += 200;
      TableTopia.Sound.play('cash');
      addLog(`${p.name} passed GO and collected $200!`);
    }
    p.pos = newPos;
    resolveLanding(p, rollSum);
  }

  function resolveLanding(p, rollSum) {
    const tile = TILES[p.pos];
    if (tile.type === 'go' || tile.type === 'jail') return;
    if (tile.type === 'gotojail') { addLog(`${p.name} landed on Go To Jail!`); sendToJail(p); return; }
    if (tile.type === 'parking') {
      if (state.freeParkingRule && state.freeParkingPot > 0) {
        p.cash += state.freeParkingPot; TableTopia.Sound.play('cash');
        addLog(`${p.name} collected $${state.freeParkingPot} from Free Parking!`);
        state.freeParkingPot = 0;
      }
      return;
    }
    if (tile.type === 'tax') { addLog(`${p.name} paid $${tile.amount} for ${tile.name}.`); chargePlayer(p, tile.amount); return; }
    if (tile.type === 'chance' || tile.type === 'chest') {
      const deck = tile.type === 'chance' ? CHANCE_CARDS : CHEST_CARDS;
      const card = deck[Math.floor(Math.random() * deck.length)];
      addLog(`[${tile.name}] ${card.text}`);
      TableTopia.toast(card.text, 3000);
      applyCard(p, card, rollSum);
      return;
    }
    const ps = state.props[tile.id];
    if (ps.owner === null) state.modal = { type: 'buy', tileId: tile.id };
    else if (ps.owner !== p.id && !ps.mortgaged) {
      const rent = calcRent(tile, rollSum);
      const owner = state.players[ps.owner];
      TableTopia.Sound.play('cash');
      addLog(`${p.name} paid $${rent} rent to ${owner.name} for ${tile.name}.`);
      chargePlayer(p, rent, ps.owner);
    }
  }

  function applyCard(p, card, rollSum) {
    if (card.action === 'cash') {
      if (card.amount >= 0) { p.cash += card.amount; TableTopia.Sound.play('cash'); }
      else chargePlayer(p, -card.amount);
    } else if (card.action === 'jail') sendToJail(p);
    else if (card.action === 'jailcard') p.jailCards++;
    else if (card.action === 'move') movePlayerBy(p, (card.target - p.pos + 40) % 40, rollSum);
    else if (card.action === 'back') { p.pos = (p.pos - card.steps + 40) % 40; resolveLanding(p, rollSum); }
    else if (card.action === 'payall') state.players.forEach(o => { if (o.id !== p.id && !o.bankrupt && !p.bankrupt) chargePlayer(p, card.amount, o.id); });
    else if (card.action === 'collectall') state.players.forEach(o => { if (o.id !== p.id && !o.bankrupt) chargePlayer(o, card.amount, p.id); });
    else if (card.action === 'repairs') {
      let total = 0;
      Object.keys(state.props).forEach(id => {
        const ps = state.props[id];
        if (ps.owner === p.id) total += ps.houses === 5 ? card.H : ps.houses * card.h;
      });
      if (total > 0) chargePlayer(p, total);
    }
  }

  function startAuction(tileId) {
    const activeIds = state.players.filter(p => !p.bankrupt).map(p => p.id);
    state.modal = { type: 'auction', tileId, highBid: 10, highBidder: null, activeIds: [...activeIds], bidderIdx: 0 };
    render();
  }

  function endTurn() {
    if (!state || state.winner || !state.hasRolled) return;
    state.hasRolled = false; state.doublesCount = 0;
    let guard = 0;
    do { state.turn = (state.turn + 1) % state.players.length; guard++; }
    while (state.players[state.turn].bankrupt && guard < 8);
    TableTopia.Sound.play('click');
    persist();
    render();
  }

  function renderSmallDie(val) {
    const pips = PIP_MAP[val] || [];
    return `<div class="dice-box sm">${Array.from({ length: 9 }, (_, i) => `<div class="dice-pip ${pips.includes(i) ? 'on' : ''}"></div>`).join('')}</div>`;
  }

  function renderDeedRows(t) {
    if (t.type === 'prop') {
      return `
        <table class="mono-deed-table">
          <tr><td>Base Rent</td><td>$${t.rent[0]}</td></tr>
          <tr><td>Full Color Set</td><td>$${t.rent[0] * 2}</td></tr>
          <tr><td>With 1 House</td><td>$${t.rent[1]}</td></tr>
          <tr><td>With 2 Houses</td><td>$${t.rent[2]}</td></tr>
          <tr><td>With 3 Houses</td><td>$${t.rent[3]}</td></tr>
          <tr><td>With 4 Houses</td><td>$${t.rent[4]}</td></tr>
          <tr><td>With Hotel</td><td>$${t.rent[5]}</td></tr>
          <tr><td>House / Hotel Cost</td><td>$${t.houseCost}</td></tr>
          <tr><td>Mortgage Value</td><td>$${Math.floor(t.price / 2)}</td></tr>
        </table>
      `;
    }
    if (t.type === 'rr') {
      return `
        <table class="mono-deed-table">
          <tr><td>1 Railroad Owned</td><td>$25</td></tr>
          <tr><td>2 Railroads Owned</td><td>$50</td></tr>
          <tr><td>3 Railroads Owned</td><td>$100</td></tr>
          <tr><td>4 Railroads Owned</td><td>$200</td></tr>
          <tr><td>Mortgage Value</td><td>$100</td></tr>
        </table>
      `;
    }
    if (t.type === 'util') {
      return `
        <table class="mono-deed-table">
          <tr><td>1 Utility Owned</td><td>4 × Dice</td></tr>
          <tr><td>2 Utilities Owned</td><td>10 × Dice</td></tr>
          <tr><td>Mortgage Value</td><td>$75</td></tr>
        </table>
      `;
    }
    return '';
  }

  function renderModal() {
    if (!state.modal) return '';
    const m = state.modal;

    if (m.type === 'inspect') {
      const t = TILES[m.tileId];
      const ps = state.props[t.id];
      const bandColor = t.group ? GROUP_COLORS[t.group] : '#334155';
      const ownerText = ps && ps.owner !== null ? `${state.players[ps.owner].name}${ps.mortgaged ? ' (Mortgaged)' : ''}` : 'Unowned (Bank)';
      return `
        <div class="modal-backdrop">
          <div class="modal-card" style="max-width:400px;">
            <div style="background:${bandColor};padding:16px;text-align:center;color:#fff;position:relative;">
              <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;opacity:0.9;">Title Deed</div>
              <h3 style="margin:4px 0 0;font-size:1.3rem;">${t.name}</h3>
            </div>
            <div class="modal-body">
              <div style="display:flex;justify-content:space-between;font-weight:700;font-size:0.9rem;">
                <span>Price: $${t.price}</span>
                <span style="color:var(--accent-gold);">Owner: ${ownerText}</span>
              </div>
              ${renderDeedRows(t)}
            </div>
            <div class="modal-footer">
              <button class="btn-primary" id="mono-close-modal">Close</button>
            </div>
          </div>
        </div>
      `;
    }

    if (m.type === 'buy') {
      const t = TILES[m.tileId];
      const p = activePlayer();
      const canAfford = p.cash >= t.price;
      const bandColor = t.group ? GROUP_COLORS[t.group] : '#334155';
      return `
        <div class="modal-backdrop">
          <div class="modal-card" style="max-width:420px;">
            <div style="background:${bandColor};padding:16px;text-align:center;color:#fff;">
              <div style="font-size:0.74rem;text-transform:uppercase;letter-spacing:0.08em;opacity:0.9;">Unowned Property</div>
              <h3 style="margin:4px 0 0;font-size:1.35rem;">${t.name} — $${t.price}</h3>
            </div>
            <div class="modal-body">
              <div style="text-align:center;" class="muted-text">${p.name}'s Balance: <strong>$${p.cash}</strong></div>
              ${renderDeedRows(t)}
            </div>
            <div class="modal-footer" style="justify-content:space-between;">
              <button id="mono-auction-btn" class="btn-secondary">Auction</button>
              <button id="mono-buy-btn" class="btn-primary" ${canAfford ? '' : 'disabled'}>Buy for $${t.price}</button>
            </div>
          </div>
        </div>
      `;
    }

    if (m.type === 'auction') {
      const t = TILES[m.tileId];
      const curId = m.activeIds[m.bidderIdx % m.activeIds.length];
      const curP = state.players[curId];
      const nextMin = m.highBidder === null ? 10 : m.highBid + 10;
      return `
        <div class="modal-backdrop">
          <div class="modal-card" style="max-width:440px;">
            <div class="modal-header"><h3>🔨 Live Auction — ${t.name}</h3></div>
            <div class="modal-body" style="text-align:center;">
              <div class="muted-text">Current Highest Bid</div>
              <div style="font-size:2rem;font-weight:800;color:var(--accent-gold);">$${m.highBid}</div>
              <div class="muted-text">Leader: <strong>${m.highBidder !== null ? state.players[m.highBidder].name : 'No bids yet'}</strong></div>
              <div style="padding:12px;background:var(--bg-elevated);border-radius:12px;">
                <div style="font-weight:800;color:${curP.color};">${curP.name}'s Turn to Bid (Cash: $${curP.cash})</div>
              </div>
              <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                <button class="btn-primary btn-sm mono-bid" data-amt="${nextMin}" ${curP.cash < nextMin ? 'disabled' : ''}>Bid $${nextMin}</button>
                <button class="btn-primary btn-sm mono-bid" data-amt="${nextMin + 40}" ${curP.cash < nextMin + 40 ? 'disabled' : ''}>Bid $${nextMin + 40}</button>
                <button id="mono-pass-bid" class="btn-danger btn-sm">Pass</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (m.type === 'manage') {
      const p = activePlayer();
      const owned = Object.keys(state.props).map(Number).filter(id => state.props[id].owner === p.id);
      return `
        <div class="modal-backdrop">
          <div class="modal-card" style="max-width:560px;">
            <div class="modal-header">
              <h3>🏠 Properties (${p.name} — $${p.cash})</h3>
              <button class="modal-close" id="mono-close-modal"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="modal-body">
              <div class="muted-text">Even Building Rule: Build &amp; sell houses evenly across a complete color set.</div>
              ${owned.length === 0 ? '<p class="muted-text">You do not own any properties yet.</p>' : owned.map(id => {
                const t = TILES[id];
                const ps = state.props[id];
                const fullSet = t.group && ownsFullGroup(p.id, t.group);
                const canBuild = fullSet && !ps.mortgaged && canBuildEvenly(id) && p.cash >= t.houseCost;
                const canSell = canSellEvenly(id);
                const mortVal = Math.floor(t.price / 2);
                const unmortCost = Math.ceil(mortVal * 1.1);
                return `
                  <div class="mono-player-card" style="flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="player-swatch" style="background:${t.group ? GROUP_COLORS[t.group] : '#64748b'};"></span>
                      <div>
                        <div style="font-weight:700;font-size:0.9rem;">${t.name} ${ps.mortgaged ? '(MORTGAGED)' : ''}</div>
                        <div style="font-size:0.75rem;color:var(--text-muted);">
                          ${ps.houses === 5 ? '🏨 Hotel' : ps.houses > 0 ? `🏠 ${ps.houses} House(s)` : 'Unimproved'}
                        </div>
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;">
                      ${t.type === 'prop' ? `<button class="btn-success btn-sm mono-build" data-id="${id}" ${canBuild ? '' : 'disabled'}>+$${t.houseCost}</button>` : ''}
                      ${canSell ? `<button class="btn-secondary btn-sm mono-sell" data-id="${id}">Sell H</button>` : ''}
                      ${ps.houses === 0 ? `<button class="btn-secondary btn-sm mono-mort" data-id="${id}">${ps.mortgaged ? `Unmort $${unmortCost}` : `Mort +$${mortVal}`}</button>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (m.type === 'trade') {
      const p = activePlayer();
      const others = state.players.filter(o => o.id !== p.id && !o.bankrupt);
      const targetId = m.targetId !== undefined ? m.targetId : (others[0] ? others[0].id : null);
      const myProps = Object.keys(state.props).map(Number).filter(id => state.props[id].owner === p.id && state.props[id].houses === 0);
      const theirProps = targetId !== null ? Object.keys(state.props).map(Number).filter(id => state.props[id].owner === targetId && state.props[id].houses === 0) : [];
      return `
        <div class="modal-backdrop">
          <div class="modal-card" style="max-width:540px;">
            <div class="modal-header">
              <h3>🤝 Trade Offer (${p.name})</h3>
              <button class="modal-close" id="mono-close-modal"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="modal-body">
              <div>
                <span class="setup-section-label">Trade Partner</span>
                <div class="pill-group">
                  ${others.map(o => `<button class="pill-option ${o.id === targetId ? 'active' : ''} mono-trade-partner" data-oid="${o.id}">${o.name}</button>`).join('')}
                </div>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                  <span class="setup-section-label">You Offer</span>
                  <input id="trade-give-cash" type="number" min="0" max="${p.cash}" value="0" class="player-name-input" style="width:100%;margin-bottom:8px;" />
                  <select id="trade-give-prop" class="player-name-input" style="width:100%;">
                    <option value="">No property</option>
                    ${myProps.map(id => `<option value="${id}">${TILES[id].name}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <span class="setup-section-label">You Request</span>
                  <input id="trade-get-cash" type="number" min="0" max="${targetId !== null ? state.players[targetId].cash : 0}" value="0" class="player-name-input" style="width:100%;margin-bottom:8px;" />
                  <select id="trade-get-prop" class="player-name-input" style="width:100%;">
                    <option value="">No property</option>
                    ${theirProps.map(id => `<option value="${id}">${TILES[id].name}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" id="mono-close-modal-2">Cancel</button>
              <button class="btn-primary" id="mono-exec-trade" data-oid="${targetId}">Execute Trade</button>
            </div>
          </div>
        </div>
      `;
    }
    return '';
  }

  function render() {
    if (!rootEl || !state) return;
    const p = activePlayer();

    let tilesHtml = '';
    TILES.forEach(t => {
      const pos = gridPosForTile(t.id);
      const isCorner = t.id % 10 === 0;
      const ps = state.props[t.id];
      const bandColor = t.group ? GROUP_COLORS[t.group] : null;
      const ownerColor = ps && ps.owner !== null ? state.players[ps.owner].color : null;
      const tokensHere = state.players.filter(pl => !pl.bankrupt && pl.pos === t.id);

      let housesHtml = '';
      if (ps && ps.houses > 0) {
        housesHtml = ps.houses === 5
          ? TableTopia.Mythic.buildingSvg('hotel')
          : Array.from({ length: ps.houses }, () => TableTopia.Mythic.buildingSvg('house')).join('');
      }

      tilesHtml += `
        <div class="mono-tile ${isCorner ? 'corner' : ''}" data-tid="${t.id}" style="grid-row:${pos.r};grid-column:${pos.c};${ps && ps.mortgaged ? 'opacity:0.55;' : ''}">
          ${bandColor ? `<div class="mono-band" style="background:${bandColor};">${housesHtml}</div>` : ''}
          <div style="padding:1px;line-height:1.1;">${t.name}</div>
          ${t.price ? `<div style="font-size:0.85em;color:#475569;">$${t.price}</div>` : ''}
          ${ownerColor ? `<div class="mono-owner-bar" style="background:${ownerColor};"></div>` : ''}
          ${tokensHere.length ? `<div class="mono-tokens">${tokensHere.map(tk => `<div class="mono-token-svg">${TableTopia.Mythic.tokenSvg(tk.creature || 'dragon', tk.color, 'medallion')}</div>`).join('')}</div>` : ''}
        </div>
      `;
    });

    rootEl.innerHTML = `
      <div class="tablet-split">
        <div class="mono-board">
          ${tilesHtml}
          <div class="mono-center">
            <div class="mono-logo">MONOPOLY</div>
            <div class="mono-dice-tray">
              ${renderSmallDie(state.dice[0])}
              ${renderSmallDie(state.dice[1])}
            </div>
            ${state.freeParkingRule ? `<div style="font-weight:800;font-size:0.82rem;color:#1e293b;">Free Parking Pot: $${state.freeParkingPot}</div>` : ''}
            <div class="mono-log">${state.log.map(line => `<div>• ${line}</div>`).join('')}</div>
          </div>
        </div>

        <aside class="side-panel">
          <div style="text-align:center;">
            <span class="badge-pill" style="background:${p.color}25;color:${p.color};border-color:${p.color};">
              ${state.winner ? `🏆 ${state.winner.name} Wins!` : `${p.name}'s Turn`}
            </span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button id="mono-roll" class="btn-primary" ${state.hasRolled || state.winner ? 'disabled' : ''}><i class="fa-solid fa-dice"></i> Roll</button>
            <button id="mono-end" class="btn-secondary" ${!state.hasRolled || state.winner ? 'disabled' : ''}>End Turn</button>
            <button id="mono-manage" class="btn-secondary btn-sm" ${state.winner ? 'disabled' : ''}><i class="fa-solid fa-house"></i> Properties</button>
            <button id="mono-trade" class="btn-secondary btn-sm" ${state.winner ? 'disabled' : ''}><i class="fa-solid fa-handshake"></i> Trade</button>
          </div>
          ${p.inJail && !state.hasRolled ? `
            <div style="display:flex;gap:8px;">
              <button id="mono-bail" class="btn-danger btn-sm" style="flex:1;" ${p.cash < 50 ? 'disabled' : ''}>Pay $50 Bail</button>
              ${p.jailCards > 0 ? `<button id="mono-jailcard" class="btn-success btn-sm" style="flex:1;">Use Jail Card</button>` : ''}
            </div>
          ` : ''}
          <div style="display:flex;flex-direction:column;gap:8px;">
            <span class="setup-section-label">Players &amp; Balances</span>
            ${state.players.map((pl, idx) => {
              const ownedIds = Object.keys(state.props).map(Number).filter(id => state.props[id].owner === pl.id);
              const chips = ownedIds.slice(0, 8).map(id => `<span style="width:9px;height:9px;border-radius:2px;background:${TILES[id].group ? GROUP_COLORS[TILES[id].group] : '#94a3b8'};display:inline-block;"></span>`).join('');
              return `
                <div class="mono-player-card ${idx === state.turn && !state.winner ? 'active' : ''} ${pl.bankrupt ? 'bankrupt' : ''}">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <div style="width:28px;height:28px;flex-shrink:0;">${TableTopia.Mythic.tokenSvg(pl.creature || 'dragon', pl.color, 'medallion')}</div>
                    <div>
                      <div style="font-weight:700;font-size:0.9rem;">${pl.name} ${pl.inJail ? '🔒' : ''}</div>
                      <div style="display:flex;gap:3px;align-items:center;margin-top:3px;">${chips || '<span style="font-size:0.72rem;color:var(--text-muted);">No deeds</span>'}</div>
                    </div>
                  </div>
                  <span style="font-family:var(--font-mono);font-weight:800;color:#4ade80;">$${pl.cash}</span>
                </div>
              `;
            }).join('')}
          </div>
        </aside>
      </div>
      ${renderModal()}
    `;

    bindEvents();
  }

  function bindEvents() {
    const q = sel => rootEl.querySelector(sel);
    if (q('#mono-roll')) q('#mono-roll').onclick = rollDice;
    if (q('#mono-end')) q('#mono-end').onclick = endTurn;
    if (q('#mono-manage')) q('#mono-manage').onclick = () => { state.modal = { type: 'manage' }; render(); };
    if (q('#mono-trade')) q('#mono-trade').onclick = () => { state.modal = { type: 'trade' }; render(); };

    // Click any buyable tile to inspect Title Deed
    rootEl.querySelectorAll('.mono-tile').forEach(el => {
      el.addEventListener('click', () => {
        const id = Number(el.dataset.tid);
        if (state.props[id]) {
          TableTopia.Sound.play('click');
          state.modal = { type: 'inspect', tileId: id };
          render();
        }
      });
    });

    if (q('#mono-bail')) q('#mono-bail').onclick = () => {
      const p = activePlayer(); p.inJail = false; p.jailTurns = 0;
      chargePlayer(p, 50); addLog(`${p.name} paid $50 bail.`); render();
    };
    if (q('#mono-jailcard')) q('#mono-jailcard').onclick = () => {
      const p = activePlayer(); p.inJail = false; p.jailTurns = 0; p.jailCards--;
      addLog(`${p.name} used a Get Out of Jail Free card!`); render();
    };
    if (q('#mono-buy-btn')) q('#mono-buy-btn').onclick = () => {
      const t = TILES[state.modal.tileId]; const p = activePlayer();
      p.cash -= t.price; state.props[t.id].owner = p.id;
      TableTopia.Sound.play('cash'); addLog(`${p.name} bought ${t.name} for $${t.price}.`);
      state.modal = null; render();
    };
    if (q('#mono-auction-btn')) q('#mono-auction-btn').onclick = () => startAuction(state.modal.tileId);

    rootEl.querySelectorAll('.mono-bid').forEach(btn => {
      btn.onclick = () => {
        const m = state.modal;
        m.highBid = Number(btn.dataset.amt);
        m.highBidder = m.activeIds[m.bidderIdx % m.activeIds.length];
        m.bidderIdx = (m.bidderIdx + 1) % m.activeIds.length;
        TableTopia.Sound.play('click'); render();
      };
    });
    if (q('#mono-pass-bid')) q('#mono-pass-bid').onclick = () => {
      const m = state.modal;
      m.activeIds.splice(m.bidderIdx % m.activeIds.length, 1);
      if (m.activeIds.length === 1 && m.highBidder !== null) {
        const winP = state.players[m.highBidder];
        winP.cash -= m.highBid; state.props[m.tileId].owner = winP.id;
        TableTopia.Sound.play('cash'); addLog(`🔨 ${winP.name} won ${TILES[m.tileId].name} for $${m.highBid}!`);
        state.modal = null;
      } else if (m.activeIds.length === 0) {
        addLog(`Auction ended with no bids for ${TILES[m.tileId].name}.`); state.modal = null;
      }
      render();
    };

    if (q('#mono-close-modal')) q('#mono-close-modal').onclick = () => { state.modal = null; render(); };
    if (q('#mono-close-modal-2')) q('#mono-close-modal-2').onclick = () => { state.modal = null; render(); };

    rootEl.querySelectorAll('.mono-build').forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.dataset.id); const t = TILES[id]; const p = activePlayer();
        p.cash -= t.houseCost; state.props[id].houses++;
        TableTopia.Sound.play('cash'); addLog(`${p.name} upgraded ${t.name}.`); render();
      };
    });
    rootEl.querySelectorAll('.mono-sell').forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.dataset.id); const t = TILES[id]; const p = activePlayer();
        state.props[id].houses--; p.cash += Math.floor(t.houseCost / 2);
        TableTopia.Sound.play('cash'); render();
      };
    });
    rootEl.querySelectorAll('.mono-mort').forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.dataset.id); const t = TILES[id]; const ps = state.props[id]; const p = activePlayer();
        const mortVal = Math.floor(t.price / 2); const unmortCost = Math.ceil(mortVal * 1.1);
        if (!ps.mortgaged) { ps.mortgaged = true; p.cash += mortVal; }
        else if (p.cash >= unmortCost) { ps.mortgaged = false; p.cash -= unmortCost; }
        TableTopia.Sound.play('cash'); render();
      };
    });

    rootEl.querySelectorAll('.mono-trade-partner').forEach(btn => {
      btn.onclick = () => { state.modal.targetId = Number(btn.dataset.oid); render(); };
    });
    if (q('#mono-exec-trade')) q('#mono-exec-trade').onclick = () => {
      const oid = Number(q('#mono-exec-trade').dataset.oid);
      const p = activePlayer(); const o = state.players[oid];
      const giveCash = Math.max(0, Number(q('#trade-give-cash').value) || 0);
      const getCash = Math.max(0, Number(q('#trade-get-cash').value) || 0);
      const giveProp = q('#trade-give-prop').value;
      const getProp = q('#trade-get-prop').value;
      if (giveCash > p.cash || getCash > o.cash) { TableTopia.toast('Insufficient cash!'); return; }
      p.cash = p.cash - giveCash + getCash; o.cash = o.cash - getCash + giveCash;
      if (giveProp) state.props[Number(giveProp)].owner = o.id;
      if (getProp) state.props[Number(getProp)].owner = p.id;
      TableTopia.Sound.play('cash'); addLog(`🤝 ${p.name} traded with ${o.name}!`);
      state.modal = null; render();
    };
  }

  TableTopia.registerGame('monopoly', {
    title: 'Full-Scale Monopoly',
    category: 'multiplayer',
    tag: '2–4 Players',
    meta: '30–60 min',
    icon: 'fa-solid fa-city',
    bannerBg: 'linear-gradient(135deg, #065f46, #064e3b)',
    description: 'All 40 tiles with clickable Title Deeds, Even-Building rule, Live Auctions, Houses/Hotels, Mortgaging, Trading, and Jail.',
    playerCounts: [2, 3, 4],
    defaultPlayers: 3,
    allowCreatures: true,
    supportsSave: true,
    defaultConfig: { startCash: 1500, freeParkingRule: true, quickStart: false },
    options: [
      { key: 'startCash', type: 'select', label: 'Starting Cash', choices: [{ label: '$1,500 (Classic)', value: 1500 }, { label: '$2,000 (Fast)', value: 2000 }] },
      { key: 'freeParkingRule', type: 'toggle', label: 'Free Parking Jackpot (Collect taxes & fines)' },
      { key: 'quickStart', type: 'toggle', label: 'Quick Start (Deal 2 random properties each)' }
    ],
    rulesHtml: `
      <ul>
        <li>Tap any property on the board to inspect its full <strong>Title Deed</strong> &amp; rent table.</li>
        <li>Roll dice to move; collect <strong>$200</strong> passing GO. Rolling doubles grants an extra roll (3 doubles = Jail).</li>
        <li>Own a complete color set to build Houses &amp; Hotels evenly in the <strong>Properties</strong> menu.</li>
        <li>Trade cash and unimproved properties anytime on your turn. Last solvent tycoon wins!</li>
      </ul>
    `,
    mount,
    unmount
  });
})();
