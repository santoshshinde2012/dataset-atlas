/** First-visit orientation card: three steps and a guided CTA, shown once. */
import { $ } from '../utils/dom.js';
import { icon } from '../icons.js';
import { trapModalFocus } from './focus-trap.js';

const FLAG = 'atlas-welcomed';

export function initWelcome({ store }) {
  let seen = false;
  try { seen = localStorage.getItem(FLAG) === '1'; } catch { /* session-only */ }
  // a shared deep link is its own orientation — don't stack a card on it
  if (seen || location.hash.length > 1) return;

  const card = $('#welcome-card');
  card.innerHTML = `
    <h2 id="welcome-title">Find a usable dataset, not just a page</h2>
    <ol class="welcome-steps">
      <li>${icon('globe')} <div><b>Pick a region</b><span>click a glowing node — or any single country</span></div></li>
      <li>${icon('layers')} <div><b>Pick a domain</b><span>the dock above recolors the whole map</span></div></li>
      <li>${icon('download')} <div><b>Open the file or source</b><span>download when a file is verified; otherwise the landing page</span></div></li>
    </ol>
    <div class="welcome-actions">
      <button class="primary" id="welcome-try">${icon('search')} Try it: India's datasets</button>
      <button id="welcome-skip">Explore on my own</button>
    </div>`;

  const dismiss = () => {
    if (card.open) card.close();
    try { localStorage.setItem(FLAG, '1'); } catch { /* session-only */ }
  };
  $('#welcome-skip').onclick = dismiss;
  $('#welcome-try').onclick = () => {
    dismiss();
    store.actions.selectRegion('asia', 'IN');
  };
  card.addEventListener('click', (event) => { if (event.target === card) dismiss(); });
  card.addEventListener('cancel', (event) => { event.preventDefault(); dismiss(); });
  card.addEventListener('keydown', (event) => trapModalFocus(card, event));
  card.showModal();
  $('#welcome-skip').focus();
}
