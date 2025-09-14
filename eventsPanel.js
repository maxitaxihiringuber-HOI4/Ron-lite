export function createEventsPanel({ onChooseEventOption }) {
  const el = document.getElementById('events-panel');
  el.innerHTML = `
    <h3>Events</h3>
    <div class="small">Scripted and random events will be listed here with choices.</div>
    <div id="events-body" class="small" style="margin-top:8px;"></div>
  `;
  const body = document.getElementById('events-body');

  function update(snapshot, selectedId) {
    if (!snapshot) {
      body.textContent = 'Waiting for simulation…';
      return;
    }
    const events = snapshot.events ?? [];
    if (events.length === 0) {
      body.textContent = 'No active events.';
      return;
    }
    body.innerHTML = '';
    events.forEach(ev => {
      const div = document.createElement('div');
      div.className = 'panel';
      div.innerHTML = `
        <div class="row"><div><b>${ev.title}</b></div><div>Day ${ev.day}</div></div>
        <div class="small" style="margin:6px 0;">${ev.text}</div>
        <div id="opts-${ev.id}" style="display:grid;gap:6px;"></div>
      `;
      const opts = div.querySelector(`#opts-${ev.id}`);
      ev.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.textContent = opt.text;
        btn.onclick = () => onChooseEventOption(ev.id, opt.id);
        opts.appendChild(btn);
      });
      body.appendChild(div);
    });
  }

  return { update };
}
