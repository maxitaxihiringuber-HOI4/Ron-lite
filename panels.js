export function createPanels({ onAction, onSelectNation }) {
  const nationEl = document.getElementById('nation-panel');
  const econEl = document.getElementById('economy-panel');
  const milEl = document.getElementById('military-panel');
  const dipEl = document.getElementById('diplomacy-panel');
  const selEl = document.getElementById('selected-panel');
  const logEl = document.getElementById('log-panel');

  logEl.innerHTML = `<h3>Log</h3><div id="log-body" class="small mono"></div>`;
  const logBody = document.getElementById('log-body');

  function updateNation(snapshot, selectedId) {
    if (!snapshot || snapshot.nations.length === 0) {
      nationEl.innerHTML = `<h3>Nation</h3><div class="small">Waiting for simulation…</div>`;
      return;
    }
    const n = snapshot.nations.find(x => x.id === selectedId) || snapshot.nations[0];
    nationEl.innerHTML = `
      <h3>Nation</h3>
      <div class="row"><div><b>Name:</b></div><div>${n.name}</div></div>
      <div class="row"><div><b>Population:</b></div><div>${fmt(n.pop)}M</div></div>
      <div class="row"><div><b>GDP:</b></div><div>${fmt(n.gdp)} B</div></div>
      <div class="row"><div><b>Stability:</b></div><div>${(n.stability*100|0)}%</div></div>
      <div class="row"><div><b>Tech:</b></div><div>Tier ${n.tech}</div></div>
      <div style="margin-top:8px; display:grid; gap:6px;">
        <button id="btn-invest">Invest in economy (-$10)</button>
      </div>
    `;
    nationEl.querySelector('#btn-invest').onclick = () => onAction('INVEST', { amount: 10 });
  }

  function updateEconomy(snapshot, selectedId) {
    if (!snapshot || snapshot.nations.length === 0) {
      econEl.innerHTML = `<h3>Economy</h3><div class="small">Waiting for simulation…</div>`;
      return;
    }
    const n = snapshot.nations.find(x => x.id === selectedId) || snapshot.nations[0];
    econEl.innerHTML = `
      <h3>Economy</h3>
      <div class="row"><div><b>Treasury:</b></div><div>$${fmt(n.treasury)} B</div></div>
      <div class="row"><div><b>Income/tick:</b></div><div>$${fmt(n.income)} B</div></div>
      <div class="row"><div><b>Expenses/tick:</b></div><div>$${fmt(n.expenses)} B</div></div>
      <div class="row"><div><b>Tax rate:</b></div><div>${(n.taxRate*100|0)}%</div></div>
      <div style="margin-top:8px; display:flex; gap:6px;">
        <button id="tax-dec">Tax -</button>
        <button id="tax-inc">Tax +</button>
      </div>
    `;
    econEl.querySelector('#tax-dec').onclick = () => onAction('SET_TAX', { delta: -0.01 });
    econEl.querySelector('#tax-inc').onclick = () => onAction('SET_TAX', { delta: +0.01 });
  }

  function updateMilitary(snapshot, selectedId) {
    if (!snapshot || snapshot.nations.length === 0) {
      milEl.innerHTML = `<h3>Military</h3><div class="small">Waiting for simulation…</div>`;
      return;
    }
    const n = snapshot.nations.find(x => x.id === selectedId) || snapshot.nations[0];
    milEl.innerHTML = `
      <h3>Military</h3>
      <div class="row"><div><b>Army:</b></div><div>${fmt(n.units.army)}</div></div>
      <div class="row"><div><b>Armor:</b></div><div>${fmt(n.units.armor)}</div></div>
      <div class="row"><div><b>Air:</b></div><div>${fmt(n.units.air)}</div></div>
      <div class="row"><div><b>Navy:</b></div><div>${fmt(n.units.navy)}</div></div>
      <div class="row"><div><b>Supply:</b></div><div>${(n.supply*100|0)}%</div></div>
      <div style="margin-top:8px; display:grid; gap:6px;">
        <button id="recruit-army">Recruit Army (-$5)</button>
        <button id="recruit-armor">Build Armor (-$7)</button>
        <button id="recruit-air">Procure Air (-$8)</button>
        <button id="recruit-navy">Build Navy (-$9)</button>
      </div>
    `;
    milEl.querySelector('#recruit-army').onclick = () => onAction('RECRUIT', { type: 'army', cost: 5 });
    milEl.querySelector('#recruit-armor').onclick = () => onAction('RECRUIT', { type: 'armor', cost: 7 });
    milEl.querySelector('#recruit-air').onclick = () => onAction('RECRUIT', { type: 'air', cost: 8 });
    milEl.querySelector('#recruit-navy').onclick = () => onAction('RECRUIT', { type: 'navy', cost: 9 });
  }

  function updateDiplomacy(snapshot, selectedId) {
    if (!snapshot || snapshot.nations.length === 0) {
      dipEl.innerHTML = `<h3>Diplomacy</h3><div class="small">Waiting for simulation…</div>`;
      return;
    }
    const self = snapshot.nations.find(x => x.id === selectedId) || snapshot.nations[0];
    dipEl.innerHTML = `
      <h3>Diplomacy</h3>
      <div class="small" style="margin-bottom:6px;">Relations: -100 to 100.</div>
      <div id="dip-list"></div>
    `;
    const list = dipEl.querySelector('#dip-list');
    snapshot.nations.forEach(n => {
      if (n.id === self.id) return;
      const rel = self.relations[n.id] ?? 0;
      const atWar = self.wars.includes(n.id);
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `
        <div>${n.name}</div>
        <div>${rel} ${atWar ? '<span class="bad">(War)</span>' : ''}</div>
      `;
      row.addEventListener('click', () => {
        dipEl.innerHTML += `
          <div style="margin-top:8px; display:flex; gap:6px;">
            <button id="btn-improve-${n.id}">Improve relations (-$3)</button>
            <button id="btn-ally-${n.id}">Propose alliance</button>
            <button id="btn-war-${n.id}" class="bad">Declare war</button>
          </div>
        `;
        document.getElementById(`btn-improve-${n.id}`).onclick = () => onAction('IMPROVE_REL', { targetId: n.id, amount: 10, cost: 3 });
        document.getElementById(`btn-ally-${n.id}`).onclick = () => onAction('ALLY', { targetId: n.id });
        document.getElementById(`btn-war-${n.id}`).onclick = () => onAction('DECLARE_WAR', { targetId: n.id });
      }, { once: true });
      list.appendChild(row);
    });
  }

  function updateSelected(snapshot, selectedId) {
    if (!snapshot || snapshot.nations.length === 0) {
      selEl.innerHTML = `<h3>Selected</h3><div class="small">Waiting for simulation…</div>`;
      return;
    }
    const n = snapshot.nations.find(x => x.id === selectedId) || snapshot.nations[0];
    selEl.innerHTML = `
      <h3>Selected</h3>
      <div class="row"><div><b>Nation:</b></div><div>${n.name}</div></div>
      <div class="row"><div><b>Personality:</b></div><div>${n.personality}</div></div>
      <div class="row"><div><b>Color:</b></div><div><span style="display:inline-block;width:14px;height:14px;background:${n.color};border:1px solid #000;border-radius:3px;margin-right:6px;"></span>${n.color}</div></div>
    `;
  }

  function updateAll(snapshot, selectedId) {
    updateNation(snapshot, selectedId);
    updateEconomy(snapshot, selectedId);
    updateMilitary(snapshot, selectedId);
    updateDiplomacy(snapshot, selectedId);
    updateSelected(snapshot, selectedId);
  }

  function pushLog(entry) {
    const line = document.createElement('div');
    line.textContent = `Day ${entry.day}: ${entry.text}`;
    logBody.prepend(line);
  }

  // Provide a minimal selector UI when nations exist (wired later in Part 2/3 snapshot)
  function renderNationSelector(snapshot) {
    if (!snapshot || snapshot.nations.length === 0) return;
    const container = document.createElement('div');
    container.className = 'panel';
    container.innerHTML = `<h3>Switch nation</h3>`;
    snapshot.nations.forEach(n => {
      const btn = document.createElement('button');
      btn.textContent = n.name;
      btn.style.marginTop = '6px';
      btn.onclick = () => onSelectNation(n.id);
      container.appendChild(btn);
    });
    document.getElementById('left-panel').prepend(container);
  }

  return { updateAll, pushLog, renderNationSelector };
}

function fmt(x) {
  return (Math.round(x * 10) / 10).toFixed(1);
}
