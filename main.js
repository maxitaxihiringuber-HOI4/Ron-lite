import { createPanels } from './ui/panels.js';
import { createTechTreePanel } from './ui/techTree.js';
import { createEventsPanel } from './ui/eventsPanel.js';
import { createVictoryPanel } from './ui/victoryPanel.js';
import { MSG } from './sim/messages.js';
import { saveGame, loadGame, deleteGame } from './sim/saveLoad.js';

const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d', { alpha: false });

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);

let worker;
let simSnapshot = null;
let selectedNationId = null;

function boot() {
  resizeCanvas();

  // Start worker
  worker = new Worker('./src/sim/worker.js', { type: 'module' });

  // Panels
  const ui = createPanels({
    onAction: (action, data) => {
      worker.postMessage({ type: MSG.ACTION, payload: { action, data, nationId: selectedNationId } });
    },
    onSelectNation: (id) => { selectedNationId = id; updatePanels(); },
  });
  const techUI = createTechTreePanel({
    onResearch: (techId) => worker.postMessage({ type: MSG.ACTION, payload: { action: 'RESEARCH', data: { techId }, nationId: selectedNationId } })
  });
  const eventsUI = createEventsPanel({
    onChooseEventOption: (eventId, optionId) =>
      worker.postMessage({ type: MSG.ACTION, payload: { action: 'EVENT_CHOICE', data: { eventId, optionId }, nationId: selectedNationId } })
  });
  const victoryUI = createVictoryPanel({});

  // Worker messages
  worker.onmessage = (ev) => {
    const msg = ev.data;
    switch (msg.type) {
      case MSG.SNAPSHOT:
        simSnapshot = msg.payload;
        if (!selectedNationId && simSnapshot.nations.length > 0) {
          selectedNationId = simSnapshot.nations[0].id;
        }
        updatePanels();
        document.getElementById('status').textContent =
          `Day ${simSnapshot.time.day} • Speed x${simSnapshot.speed}`;
        break;
      case MSG.LOG:
        ui.pushLog(msg.payload);
        break;
      case MSG.SAVE_OK:
        ui.pushLog({ day: simSnapshot?.time?.day ?? 0, text: 'Game saved.' });
        break;
      case MSG.SAVE_ERR:
        ui.pushLog({ day: simSnapshot?.time?.day ?? 0, text: `Save failed: ${msg.payload}` });
        break;
      default:
        break;
    }
  };

  // Init worker with no external data (Part 2 will add data loading)
  worker.postMessage({ type: MSG.INIT, payload: {} });

  // Speed controls
  const speedButtons = document.querySelectorAll('#speed-controls button');
  speedButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      speedButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const speed = Number(btn.dataset.speed);
      worker.postMessage({ type: MSG.SPEED, payload: { speed } });
    });
  });
  document.querySelector('#speed-controls button[data-speed="1"]').click();

  // Save/Load/Delete
  document.getElementById('btn-save').addEventListener('click', async () => {
    if (!simSnapshot) return;
    try {
      await saveGame(simSnapshot);
      ui.pushLog({ day: simSnapshot.time.day, text: 'Saved game to browser storage.' });
    } catch (e) {
      ui.pushLog({ day: simSnapshot?.time?.day ?? 0, text: `Save error: ${e.message || e}` });
    }
  });
  document.getElementById('btn-load').addEventListener('click', async () => {
    try {
      const saved = await loadGame();
      if (saved) {
        worker.postMessage({ type: MSG.LOAD, payload: saved });
      } else {
        ui.pushLog({ day: simSnapshot?.time?.day ?? 0, text: 'No saved game found.' });
      }
    } catch (e) {
      ui.pushLog({ day: simSnapshot?.time?.day ?? 0, text: `Load error: ${e.message || e}` });
    }
  });
  document.getElementById('btn-delete').addEventListener('click', async () => {
    try {
      await deleteGame();
      ui.pushLog({ day: simSnapshot?.time?.day ?? 0, text: 'Deleted saved game.' });
    } catch (e) {
      ui.pushLog({ day: simSnapshot?.time?.day ?? 0, text: `Delete error: ${e.message || e}` });
    }
  });

  // Minimal render loop (background only in Part 1)
  function frame() {
    drawBackground();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function updatePanels() {
    ui.updateAll(simSnapshot, selectedNationId);
    techUI.update(simSnapshot, selectedNationId);
    eventsUI.update(simSnapshot, selectedNationId);
    victoryUI.update(simSnapshot, selectedNationId);
  }
}

function drawBackground() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#07111e';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#122135';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, i * (h / 6), w, 1);
  }
  ctx.fillStyle = '#2b3f5a';
  ctx.font = '12px system-ui';
  ctx.fillText('Map will render here (Part 2)', 12, 20);
}

boot();
