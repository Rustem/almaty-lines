/* Almaty Lines - the kinds of places and transport, with one colour each: for signs over the roofs, stop signs and
   shelters, stop card, strip on board, small map and city map alike. label (kind.* in src/lang/): the filter button of the
   map; one (one.*): a place of this kind on a card; ink: the colour of letters on it where white would be hard to read. */
import { tr } from './lang.js';

export const KINDS = {
  sight: { color: '#1f2a30' },
  metro: { color: '#7647a8' },
  tram: { color: '#c8372d' },
  trolley: { color: '#2467b8' },
  bus: { color: '#e6a91f', ink: '#241a04' },
  bike: { color: '#3b8233' },
  scooter: { color: '#cf4f0a' },
  gondola: { color: '#1f6f78' },
  walk: { color: '#5c666b' },
};
for (const k in KINDS)
  Object.defineProperties(KINDS[k], { label: { get: () => tr('kind.' + k) }, one: { get: () => tr('one.' + k) } });
export const inkOf = (kind) => KINDS[kind].ink || '#fff';
