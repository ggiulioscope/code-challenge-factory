'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { generate, snapshot, arrange, organize, move, level } = require('./server');

test('guest counts are validated before creating a wedding', () => {
  for (const bad of [null, {}, [], { family: -1, school: 0, work: 0 }, { family: 1.5, school: 0, work: 0 },
    { family: 0, school: '5', work: 0 }, { family: 481, school: 0, work: 0 }]) {
    assert.throws(() => generate(bad));
  }
});

test('equal overall averages use guest-list order, with locked seats taking precedence', () => {
  const room = generate({ family: 36, school: 0, work: 0 }, () => .5);
  const ids = room.guests.map(g => g.id);
  const pinned = ids.at(-1);
  move(room, pinned, 't6');
  organize(room);
  let plan = snapshot(room, 1);
  assert.equal(plan.tables[5].seats[0], pinned);
  assert.deepEqual(plan.unseated, ids.slice(29, 35));
  for (const t of plan.tables) {
    for (const id of t.guests) move(room, id, t.id);
  }
  organize(room);
  assert.deepEqual(snapshot(room, 2).tables.map(t => t.seats), plan.tables.map(t => t.seats));
  move(room, pinned, 'unseated');
  organize(room);
  plan = snapshot(room, 3);
  assert.deepEqual(plan.unseated, ids.slice(30));
  assert.equal(Object.keys(plan.tables[5].locks).length, 4);
});

test('pair scores are symmetric and fixed for one generation, including cross-group exceptions', () => {
  const counts = { family: 10, school: 10, work: 10 };
  const room = generate(counts);
  for (const group of Object.keys(counts)) {
    const people = room.guests.filter(g => g.group === group);
    assert.equal(people.length, counts[group]);
    assert.ok(people.some(g => people.some(other => room.affinities[g.id][other.id] < .55) &&
      room.guests.some(other => other.group !== group && room.affinities[g.id][other.id] >= .66)));
  }
  for (const guest of room.guests) {
    assert.equal(Object.keys(room.affinities[guest.id]).length, 29);
    for (const other of room.guests.filter(g => g !== guest)) {
      const score = room.affinities[guest.id][other.id];
      assert.ok(score >= 0 && score <= 1);
      assert.equal(score, room.affinities[other.id][guest.id]);
    }
  }
  const next = generate(counts);
  assert.ok(next.guests.every(g => !Object.hasOwn(room.affinities, g.id)));
});

test('color changes at the two inclusive lower bounds', () => {
  assert.deepEqual([null, 0, .39, .40, .69, .70, 1].map(level),
    ['neutral', 'red', 'red', 'yellow', 'yellow', 'green', 'green']);
});

test('every guest count up to 30 fills tables in order without changing the scores', () => {
  for (let count = 0; count <= 30; count++) {
    const room = generate({ family: count, school: 0, work: 0 });
    const before = structuredClone(room.affinities);
    const ids = room.guests.map(g => g.id);
    room.tables = arrange(room.tables, ids, room.affinities);
    const saved = snapshot(room, 1);
    assert.deepEqual(saved.unseated, []);
    assert.equal(saved.tables.length, 6);
    assert.deepEqual(saved.tables.flatMap(t => t.guests).sort(), ids.sort());
    saved.tables.forEach((t, i) => {
      assert.equal(t.capacity, 5);
      assert.equal(t.guests.length, Math.max(0, Math.min(5, count - 5*i)));
    });
    assert.deepEqual(room.affinities, before);
  }
});

test('a manual move recalculates both table reports and supports parking a guest', () => {
  const room = generate({ family: 4, school: 0, work: 0 });
  const [a,b,c,d] = room.guests.map(g => g.id);
  for (const [x,y,score] of [[a,b,.25],[a,c,.80],[b,c,.75],[b,d,.50]]) {
    room.affinities[x][y] = room.affinities[y][x] = score;
  }
  room.tables[0].guests = [a,b,c];
  room.tables[1].guests = [d];
  assert.equal(snapshot(room, 1).tables[0].level, 'red');
  move(room,b,'t2');
  let plan = snapshot(room,2);
  assert.deepEqual(plan.tables.slice(0,2).map(t=>t.level), ['green','yellow']);
  assert.deepEqual(plan.tables[1].weakest, { ids: [d,b], score: .50 });
  move(room,b,'unseated');
  plan = snapshot(room,3);
  assert.deepEqual(plan.unseated, [b]);
  assert.equal(plan.tables[1].level, 'neutral');
  move(room,b,'t1');
  assert.equal(snapshot(room,4).tables[0].level, 'red');
});
