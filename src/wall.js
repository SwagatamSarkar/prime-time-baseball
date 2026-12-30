// The wall line all the way round (phi = 0 is centre field, +/-180 behind the plate). Pure.
import { fenceAt } from './field.js';

/** Distance from home plate to the wall at direction phi (degrees from centre field, -180..180). Fair territory follows the park's fence; foul ground tapers in to the backstop. */
export function wallR(park, phi) {
  const a = Math.abs(phi);
  if (a <= 45) return fenceAt(park, phi).d;
  const edge = fenceAt(park, Math.sign(phi) * 45).d, t = (a - 45) / 135;
  return 26 + (edge - 26) * Math.pow(Math.max(0, 1 - t), 2.2);   // a seat arc can end a hair past 180
}
export function wallH(park, phi) {
  const a = Math.abs(phi);
  if (a <= 45) return fenceAt(park, phi).h;
  const edge = fenceAt(park, Math.sign(phi) * 45).h, t = Math.min(1, (a - 45) / 20);
  return edge + (1.25 - edge) * t;
}
export const polar = (r, phiDeg) => { const p = phiDeg * Math.PI / 180; return [Math.sin(p) * r, -Math.cos(p) * r]; };
