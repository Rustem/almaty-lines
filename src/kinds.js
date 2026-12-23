/* Almaty Lines - the kinds of places and transport, with one colour each: for signs over the roofs, stop signs and
   shelters, stop card, strip on board, small map and city map alike. label: the filter button of the map; one: a place of
   this kind on a card; ink: the colour of letters on it where white would be hard to read. */
export const KINDS = {
  sight: { label: 'Sights', one: 'Sight', color: '#1f2a30' },
  metro: { label: 'Metro', one: 'Metro entrance', color: '#7647a8' },
  tram: { label: 'Tram', one: 'Tram stop', color: '#c8372d' },
  trolley: { label: 'Trolleybus', one: 'Trolleybus stop', color: '#2467b8' },
  bus: { label: 'Bus', one: 'Bus stop', color: '#e6a91f', ink: '#241a04' },
  bike: { label: 'Bicycles', one: 'Bicycles', color: '#3b8233' },
  scooter: { label: 'Scooters', one: 'Scooters', color: '#cf4f0a' },
  gondola: { label: 'Gondola', one: 'Gondola station', color: '#1f6f78' },
  walk: { label: 'On foot', one: 'On foot', color: '#5c666b' },
};
export const inkOf = (kind) => KINDS[kind].ink || '#fff';
