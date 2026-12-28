// The children who can sit in the cockpit. The player picks one in the Workshop (Planes tab)
// and it is saved as G.pilot. Each is drawn by render/pilot.js from these few facts, so that
// adding a child is adding a line here:
//   skin, hair   colours
//   style        how the hair shows behind the flying cap: short, puff, braid, long or curls
//   scarf        the colour of the scarf that streams behind
export const PILOTS = [
  { id: 'a', skin: '#f3c9a5', hair: '#6b3f1d', style: 'short', scarf: '#e2334a' },
  { id: 'b', skin: '#8d5a3b', hair: '#1f1410', style: 'puff', scarf: '#f5b324' },
  { id: 'c', skin: '#c98f62', hair: '#2a1a12', style: 'braid', scarf: '#14b8a6' },
  { id: 'd', skin: '#5c3a26', hair: '#15100c', style: 'short', scarf: '#ff7a2e' },
  { id: 'e', skin: '#e9bb8c', hair: '#1b1b1f', style: 'long', scarf: '#3fa34d' },
  { id: 'f', skin: '#f6d6ba', hair: '#d99a3a', style: 'curls', scarf: '#8f66cf' },
];

/** The pilot record for a saved number; the first for anything unknown. */
export const pilotOf = (n) => PILOTS[n | 0] || PILOTS[0];
