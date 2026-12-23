/* Pure helpers with no imports. koktobe.js uses these while it loads, so they must
   stay outside the city.js <-> koktobe.js <-> transport.js import cycle. */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
