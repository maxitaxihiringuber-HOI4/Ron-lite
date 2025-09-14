export function createVictoryPanel() {
  const el = document.getElementById('victory-panel');
  el.innerHTML = `
    <h3>Victory</h3>
    <div class="small">Win conditions and score will appear here.</div>
    <div id="victory-body" class="small" style="margin-top:8px;"></div>
  `;
  const body = document.getElementById('victory-body');

  function update(snapshot, selectedId) {
    if (!snapshot) {
      body.textContent = 'Waiting for simulation…';
      return;
    }
    const board = snapshot.scoreboard ?? { domination: 0, economy: 0, alliance: 0 };
    body.innerHTML = `
      <div class="row"><div><b>Domination:</b></div><div>${board.domination}%</div></div>
      <div class="row"><div><b>Economic:</b></div><div>${board.economy}%</div></div>
      <div class="row"><div><b>Alliance:</b></div><div>${board.alliance}%</div></div>
    `;
  }

  return { update };
}
