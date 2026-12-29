import { XS } from './geometry';
import { clamp, eIO, eOut, lerp } from './math';

// The moving light stays within Genie's ice-blue palette on every route.
const ACC: [number, number, number] = [0.54, 0.79, 1];

/** A move of the bead: it starts at `ts` (s), goes from tab `a` to tab `b` and lasts `d` s. */
export type Move = { ts: number; a: number; b: number; d: number };

/** A move's length for a jump of `n` tabs, as in the demo: 1 tab 0.7 s, 2 – 3 tabs 0.9 s, 4 tabs 1 s. */
export const moveLength = (n: number) => (n <= 1 ? 0.7 : n <= 3 ? 0.9 : 1.0);

/**
 * Everything one frame needs. x: the bead's centre; rise: how far it stands above the bar (1 = up, ~0.1 = sunk);
 * sx: its horizontal stretch; acc: the light; tap: [the ripple's x, its age in s, or -1 for none]; sw: the light
 * sweep's progress 0 – 1; cur: the target tab; draw: how much of the target icon's strokes are drawn (0 – 1).
 */
export type SceneState = {
  x: number;
  rise: number;
  sx: number;
  acc: [number, number, number];
  tap: [number, number];
  sw: number;
  cur: number;
  draw: number;
};

/** The state at time t of a list of moves sorted by start: the last move that has started decides it. */
export function state(t: number, moves: Move[]): SceneState {
  let x = XS[0],
    rise = 1,
    sx = 1,
    tap: [number, number] = [0, -1],
    sw = 0,
    cur = 0,
    draw = 1;
  for (const { ts, a, b, d } of moves) {
    if (t < ts) break;
    const u = eIO((t - ts) / d),
      k = clamp((t - ts) / d);
    x = lerp(XS[a], XS[b], u);
    // the bead sinks into the bar and resurfaces, then settles with a small damped bounce
    const dive = Math.sin(Math.PI * Math.min(1, k * 1.08));
    rise = 1 - 0.9 * Math.pow(dive, 0.7);
    if (k >= 1) rise = 1 + 0.06 * Math.exp(-(t - ts - d) * 9) * Math.sin((t - ts - d) * 22);
    sx = 1 + 0.55 * Math.sin(Math.PI * k) * (Math.abs(b - a) > 1 ? 1.25 : 1);
    tap = [XS[b], t - ts];
    sw = clamp((t - ts - d * 0.9) / 0.9);
    cur = b;
    // the target icon's strokes erase during the second quarter, then redraw from the middle on
    draw = k < 0.5 ? 1 - eIO((k - 0.25) / 0.25) : eOut((t - ts - d * 0.5) / 0.6);
  }
  return { x, rise, sx, acc: ACC, tap, sw, cur, draw };
}
