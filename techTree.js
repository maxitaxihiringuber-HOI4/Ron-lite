export function createTechTreePanel({ onResearch }) {
  const el = document.getElementById('tech-panel');
  el.innerHTML = `
    <h3>Tech</h3>
    <div class="small">Research tree will appear here. You can still queue research from events or UI when available.</div>
    <div id="tech-body" class="small" style="margin-top:8px;"></div>
  `;
  const body = document.getElementById('tech-body');

  function update(snapshot, selectedId) {
    if (!snapshot || snapshot.nations.length === 0) {
      body.textContent = 'Waiting for simulation…';
      return;
    }
    const n = snapshot.nations.find(x => x.id === selectedId) || snapshot.nations[0];
    body.innerHTML = `
      <div class="row"><div><b>Current tier:</b></div><div>Tier ${n.tech}</div></div>
      <div style="margin-top:8px; display:grid; gap:6px;">
        <button id="btn-research">Attempt research (-$10)</button>
      </div>
    `;
    document.getElementById('btn-research').onclick = () => onResearch('AUTO_NEXT');
  }

  return { update };
}
