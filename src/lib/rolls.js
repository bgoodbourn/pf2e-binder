/* ==================================================================== *
 *  Party rolls — pure helpers for GM notes quick rolls
 *
 *  One d20 per PC against a shared stat and optional DC. No React, no
 *  storage: the GM notes editor and the tests both import from here.
 * ==================================================================== */
import { SKILLS, d20 } from "./pf2e.js";

// Shown as chips in the composer; everything else sits behind "more".
export const ROLL_TOP = ["perception", "stealth", "fortitude", "reflex", "will"];
export const ROLL_MORE = SKILLS.map(([key]) => key).filter((key) => !ROLL_TOP.includes(key));
export const ROLL_STATS = [...ROLL_TOP, ...ROLL_MORE];

// A parsed PC's modifier for a stat key (see parseBuild in pf2e.js).
export function statMod(pc, stat) {
  if (!pc) return 0;
  if (stat === "perception") return Number(pc.perception?.total) || 0;
  const row = (pc.saves || []).find((s) => s.key === stat) || (pc.skills || []).find((s) => s.key === stat);
  return Number(row?.total) || 0;
}

// Degree of success: 3 crit success, 2 success, 1 failure, 0 crit failure.
// A natural 20 improves the result one step and a natural 1 worsens it one step.
export function degreeOf(die, total, dc) {
  let d = total >= dc + 10 ? 3 : total >= dc ? 2 : total > dc - 10 ? 1 : 0;
  if (die === 20) d = Math.min(3, d + 1);
  if (die === 1) d = Math.max(0, d - 1);
  return d;
}

// "12", 12, " dc 15 " -> a DC from 1 to 99, or null when there isn't one.
export function parseDc(value) {
  const m = /\d{1,2}/.exec(value == null ? "" : String(value));
  const n = m ? Number(m[0]) : 0;
  return n >= 1 ? n : null;
}

const ALIASES = { fort: "fortitude", ref: "reflex" };
// The stat a check block's free-text skill names, e.g.
// "Perception (Sense Motive, each PC)" -> "perception". The earliest name in
// the text wins ("Society or Warfare Lore" -> "society"). null when none match.
export function matchStat(text) {
  const t = (text || "").toLowerCase();
  let best = null;
  for (const word of [...ROLL_STATS, ...Object.keys(ALIASES)]) {
    const m = new RegExp(`\\b${word}\\b`).exec(t);
    if (m && (!best || m.index < best.at)) best = { at: m.index, stat: ALIASES[word] || word };
  }
  return best ? best.stat : null;
}

// One result per PC, in party order. Name and modifier are snapshotted so the
// saved roll still reads correctly after the party changes or levels up.
export function rollParty(pcs, stat, rng = d20) {
  return (pcs || []).map((pc) => ({ pcId: pc.id, name: pc.name, mod: statMod(pc, stat), die: rng() }));
}

// What the roll line draws: totals and degrees, sorted high to low. Ties keep
// party order. degree is null when the roll has no DC.
export function rollView(block) {
  const dc = parseDc(block?.dc);
  return (block?.results || [])
    .map((r, i) => {
      const total = r.die + r.mod;
      return { ...r, i, total, degree: dc == null ? null : degreeOf(r.die, total, dc), nat: r.die === 20 ? 20 : r.die === 1 ? 1 : null };
    })
    .sort((a, b) => b.total - a.total || a.i - b.i);
}
