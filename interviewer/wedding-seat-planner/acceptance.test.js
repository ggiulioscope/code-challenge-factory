'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createPlanner } = require('../../candidates/wedding-seat-planner/server');

async function planner(t) {
  const server = createPlanner();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port;
  const read = async () => (await fetch(url + '/plan')).json();
  async function post(path, data, status = 200) {
    const res = await fetch(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await res.json();
    assert.equal(res.status, status, JSON.stringify(result.error));
    return result;
  }
  return { read, post };
}

function verifyRoom(room) {
  const ids = room.guests.map(g => g.id).sort();
  const accounted = [...room.unseated, ...room.tables.flatMap(t => t.guests)];
  assert.deepEqual(accounted.sort(), ids);
  assert.equal(room.tables.length, 6);
  for (const t of room.tables) {
    assert.equal(t.capacity, 5);
    assert.ok(t.guests.length <= 5);
    const scores = t.guests.flatMap((id, i) => t.guests.slice(i + 1).map(other => room.affinities[id][other]));
    const minimum = Math.min(...scores);
    assert.equal(t.level, !scores.length ? 'neutral' : minimum < .40 ? 'red' : minimum < .70 ? 'yellow' : 'green');
    if (!scores.length) assert.equal(t.weakest, null);
    else {
      assert.ok(t.weakest.ids.every(id => t.guests.includes(id)));
      const [a,b] = t.weakest.ids;
      assert.equal(room.affinities[a][b], minimum);
      assert.equal(t.weakest.score, minimum);
    }
  }
}

test('generate, seat, reject a full table, park a guest, move and reload', async t => {
  const { read, post } = await planner(t);
  const counts = { family: 4, school: 4, work: 3 };
  const generated = await post('/generate', { counts, version: 0 });
  assert.equal(generated.unseated.length, 11);
  let room = await post('/organize', { version: generated.version });
  verifyRoom(room);
  assert.deepEqual(room.tables.map(t => t.guests.length), [5,5,1,0,0,0]);
  const guestId = room.tables[0].guests[0];
  const parked = room.tables[1].guests[0];
  const full = await post('/move', { version: room.version, guestId, destination: 't2' }, 400);
  assert.match(full.error, /full/);
  assert.deepEqual(await read(), room);
  for (const [id, destination] of [[parked, 'unseated'], [guestId, 't2'], [parked, 't1']]) {
    room = await post('/move', { version: room.version, guestId: id, destination });
    verifyRoom(room);
    assert.deepEqual(room.affinities, generated.affinities);
    assert.deepEqual(await read(), room);
  }
  const refreshed = await post('/generate', { counts, version: room.version });
  verifyRoom(refreshed);
  assert.ok(refreshed.guests.every(g => !Object.hasOwn(room.affinities, g.id)));
  assert.equal(refreshed.unseated.length, 11);
  await post('/move', { version: room.version, guestId, destination: 't3' }, 409);
  assert.deepEqual(await read(), refreshed);
});

test('invalid counts or destinations leave the saved hall intact', async t => {
  const { post, read } = await planner(t);
  const room = await post('/generate', { counts: { family: 1, school: 1, work: 0 }, version: 0 });
  for (const counts of [{ family:-1, school:0, work:0 }, { family:1, school:1 }]) {
    await post('/generate', { version: room.version, counts }, 400);
  }
  for (const [id, target] of [['missing', 't1'], [room.guests[0].id, 't7']]) {
    await post('/move', {version:room.version,guestId:id,destination:target},400);
  }
  assert.deepEqual(await read(),room);
});

test('overflow seating uses whole-roster averages after reserving manual seats', async t => {
  const { read, post } = await planner(t);
  let room = await post('/generate', { version: 0, counts: { family: 33, school: 4, work: 3 } });
  const totals = new Map();
  for (const guest of room.guests) {
    const peers = room.guests.filter(other => other.id !== guest.id);
    const total = peers.reduce((sum, other) => sum + Math.round(100 * room.affinities[other.id][guest.id]), 0);
    totals.set(guest.id, total);
    assert.equal(guest.overallAffinity, total / (100 * peers.length));
  }
  const ranked = room.guests.map(g => g.id).sort((a, b) => totals.get(b) - totals.get(a));
  room = await post('/organize', { version: room.version });
  assert.deepEqual(room.unseated.toSorted(), ranked.slice(30).toSorted());
  verifyRoom(room);

  // Make room at table six, then manually give the last-ranked guest that seat.
  const destination = room.tables[5];
  const displaced = destination.seats[4];
  const pinned = ranked.at(-1);
  room = await post('/move', { version: room.version, guestId: displaced, destination: 'unseated' });
  room = await post('/move', { version: room.version, guestId: pinned, destination: destination.id });
  for (let i = 0; i < 2; i++) {
    room = await post('/organize', { version: room.version });
    verifyRoom(room);
    assert.equal(room.tables[5].seats[4], pinned);
    assert.equal(room.tables[5].locks[pinned], 4);
    assert.deepEqual(room.unseated.toSorted(), ranked.slice(29, -1).toSorted());
  }
  assert.deepEqual(await read(), room);
  const rejected = await post('/move', { version: room.version, guestId: pinned, destination: 't1' }, 400);
  assert.match(rejected.error, /full/);
  assert.deepEqual(await read(), room);
  room = await post('/move', { version: room.version, guestId: pinned, destination: 'unseated' });
  room = await post('/organize', { version: room.version });
  assert.deepEqual(room.unseated.toSorted(), ranked.slice(30).toSorted());
});

test('clear seating restores the whole unseated roster and releases manual locks', async t => {
  const { read, post } = await planner(t);
  const generated = await post('/generate', { version: 0, counts: { family: 12, school: 12, work: 12 } });
  const locked = await post('/move', { version: generated.version, guestId: generated.guests[0].id, destination: 't6' });
  const seated = await post('/organize', { version: locked.version });
  assert.equal(seated.unseated.length, 6);
  await post('/clear', { version: locked.version }, 409);
  assert.deepEqual(await read(), seated);
  const cleared = await post('/clear', { version: seated.version });
  assert.deepEqual(cleared, { ...generated, version: seated.version + 1 });
  assert.deepEqual(await read(), cleared);
  const reorganized = await post('/organize', { version: cleared.version });
  verifyRoom(reorganized);
  assert.equal(reorganized.unseated.length, 6);
});

test('overlapping edits cannot silently replace a later published room', async t => {
  const { post, read } = await planner(t);
  const generated = await post('/generate', { version:0, counts:{family:5,school:0,work:0} });
  const seated = await post('/organize', { version:generated.version });
  const latest = await post('/move', { version:seated.version, guestId:seated.guests[0].id, destination:'unseated' });
  await post('/organize', { version:seated.version },409);
  assert.deepEqual(await read(),latest);
});

test('the hall report includes both guests after the first chair is vacated', async t => {
  const { post, read } = await planner(t);
  let room = await post('/generate', { version: 0, counts: { family: 3, school: 0, work: 0 } });
  const [first, second, third] = room.unseated;
  for (const guestId of [first, second, third]) {
    room = await post('/move', { version: room.version, guestId, destination: 't1' });
  }
  room = await post('/move', { version: room.version, guestId: first, destination: 'unseated' });
  const score = room.affinities[second][third];
  for (const plan of [room, await read()]) {
    const table = plan.tables[0];
    assert.deepEqual(table.seats, [null, second, third, null, null]);
    assert.deepEqual(table.weakest?.ids.toSorted(), [second, third].sort());
    assert.equal(table.weakest.score, score);
    assert.equal(table.level, 'green'); // A family-only roster generates scores of 0.70 or higher.
  }
});

test('locking an automatically filled chair preserves its occupant and the adjacent reservation', async t => {
  const { post, read } = await planner(t);
  let room = await post('/generate', { version: 0, counts: { family: 4, school: 0, work: 0 } });
  const [first, neighbor] = room.unseated;
  for (const guestId of [first, neighbor]) {
    room = await post('/move', { version: room.version, guestId, destination: 't1' });
  }
  room = await post('/move', { version: room.version, guestId: first, destination: 'unseated' });
  room = await post('/organize', { version: room.version });
  const chairs = room.tables[0].seats;
  const occupant = chairs[0];
  assert.ok(occupant);
  assert.equal(chairs[1], neighbor);
  room = await post('/move', { version: room.version, guestId: occupant, destination: 't1' });
  for (const plan of [room, await read()]) {
    assert.deepEqual(plan.tables[0].locks, { [occupant]: 0, [neighbor]: 1 });
    assert.deepEqual(plan.tables[0].seats, chairs);
  }
});
