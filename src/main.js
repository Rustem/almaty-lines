/* Almaty Lines - the map has to be there before the game is built on it. */
import './style.css';
import { loadMap, loadNet } from './map.js';
import { loadRange } from './range.js';
import { loadEra } from './era.js';

Promise.all([loadMap(), loadNet(), loadRange()])
  .then(loadEra)
  .then(() => import('./game.js'))
  .catch((e) => {
    console.error(e);
    const b = document.getElementById('load');
    if (b) b.textContent = 'The city did not load. Check the connection and reload the page.';
  });
