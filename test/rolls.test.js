import { test } from "node:test";
import assert from "node:assert/strict";
import { degreeOf, parseDc, matchStat, statMod, rollParty, rollView, ROLL_STATS } from "../src/lib/rolls.js";

const pc = (id, per, will, stealth) => ({
  id, name: id, perception: { total: per },
  saves: [{ key: "fortitude", total: 5 }, { key: "reflex", total: 6 }, { key: "will", total: will }],
  skills: [{ key: "stealth", total: stealth }, { key: "society", total: 1 }],
});

test("degrees follow the dc ±10 bands", () => {
  assert.equal(degreeOf(14, 24, 12), 3); // dc + 10 or more
  assert.equal(degreeOf(10, 22, 12), 3);
  assert.equal(degreeOf(9, 21, 12), 2);
  assert.equal(degreeOf(6, 12, 12), 2);  // meets the dc
  assert.equal(degreeOf(5, 11, 12), 1);
  assert.equal(degreeOf(2, 3, 12), 1);   // dc - 9
  assert.equal(degreeOf(2, 2, 12), 0);   // dc - 10 or less
});

test("a natural 20 or 1 shifts the degree one step", () => {
  assert.equal(degreeOf(20, 21, 30), 2); // failure -> success
  assert.equal(degreeOf(20, 25, 12), 3); // already crit, stays
  assert.equal(degreeOf(20, 20, 40), 1); // crit failure -> failure
  assert.equal(degreeOf(1, 6, 12), 0);   // failure -> crit failure
  assert.equal(degreeOf(1, 15, 12), 1);  // success -> failure
  assert.equal(degreeOf(1, 30, 12), 2);  // crit success -> success
});

test("parseDc reads a dc or gives null", () => {
  assert.equal(parseDc("12"), 12);
  assert.equal(parseDc(15), 15);
  assert.equal(parseDc(" dc 18 "), 18);
  assert.equal(parseDc(""), null);
  assert.equal(parseDc(null), null);
  assert.equal(parseDc("0"), null);
  assert.equal(parseDc("hard"), null);
});

test("matchStat finds the stat a check's skill text names", () => {
  assert.equal(matchStat("Perception (Sense Motive, each PC)"), "perception");
  assert.equal(matchStat("Society or Warfare Lore"), "society");
  assert.equal(matchStat("Fort save"), "fortitude");
  assert.equal(matchStat("DC 18 Will"), "will");
  assert.equal(matchStat("goodwill of the crowd"), null);
  assert.equal(matchStat("Warfare Lore"), null);
  assert.equal(matchStat(""), null);
});

test("statMod reads perception, saves and skills off a parsed pc", () => {
  const p = pc("a", 7, 9, 11);
  assert.equal(statMod(p, "perception"), 7);
  assert.equal(statMod(p, "will"), 9);
  assert.equal(statMod(p, "stealth"), 11);
  assert.equal(statMod(p, "arcana"), 0); // not on this stub
  assert.equal(statMod(null, "will"), 0);
  assert.equal(ROLL_STATS.length, 20);
});

test("rollParty snapshots name and modifier, one die each", () => {
  const dice = [3, 14];
  const res = rollParty([pc("a", 7, 0, 0), pc("b", 10, 0, 0)], "perception", () => dice.shift());
  assert.deepEqual(res, [{ pcId: "a", name: "a", mod: 7, die: 3 }, { pcId: "b", name: "b", mod: 10, die: 14 }]);
  assert.deepEqual(rollParty([], "perception"), []);
});

test("rollView sorts high to low and only grades when there is a dc", () => {
  const results = [{ pcId: "a", name: "a", mod: 7, die: 3 }, { pcId: "b", name: "b", mod: 10, die: 14 }, { pcId: "c", name: "c", mod: 5, die: 1 }, { pcId: "d", name: "d", mod: 4, die: 6 }];
  const v = rollView({ dc: "12", results });
  assert.deepEqual(v.map((r) => [r.name, r.total, r.degree, r.nat]), [["b", 24, 3, null], ["a", 10, 1, null], ["d", 10, 1, null], ["c", 6, 0, 1]]);
  assert.deepEqual(rollView({ dc: null, results }).map((r) => r.degree), [null, null, null, null]);
  assert.deepEqual(rollView({}), []);
});
