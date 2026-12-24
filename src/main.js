/* Almaty Lines - the map has to be there before the game is built on it. */
import './style.css';
import { page, tr } from './lang.js';
import { loadMap, loadNet } from './map.js';
import { loadRange } from './range.js';
import { loadEra } from './era.js';
import { loadWalls } from './places.js';
import { loadNames } from './names.js';

const fail = (e) => {
  console.error(e);
  const b = document.getElementById('load');
  if (b) b.textContent = tr('load.fail');
};
page();
Promise.all([loadMap(), loadNet(), loadRange(), loadWalls(), loadNames().then(() => page())])
  .then(loadEra)
  .then(() => import('./game.js'))
  .catch(fail);
