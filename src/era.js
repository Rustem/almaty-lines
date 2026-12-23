/* Almaty Lines - the year the city is shown in. Chosen on the title screen or with ?year=1992, fixed until reload. */
export const ERAS = [
  { year: 2026, label: 'Now' },
  { year: 2000, label: '2000' },
  { year: 1992, label: '1990–95' },
];
const asked = typeof location === 'undefined' ? 0 : +new URLSearchParams(location.search).get('year');
export const YEAR = asked >= 1900 && asked <= 2100 ? asked : 2026;
/* does something with optional from / to years exist now? `to` is the first year it is gone */
export const stands = (o) => !(o.from > YEAR) && !(o.to <= YEAR);
