'use strict';

const http = require('node:http');
const { randomUUID } = require('node:crypto');

const groups = ['family', 'school', 'work'];
const capacity = 5;
const tableCount = 6;
const firstNames = 'Alma Oscar Juan Inez Ada Luna Noel Elena Alex Leo Luz Nico June Vera Robin Lina Hugo Mara Luca Sam Clara Milo Iris Felix Eva Maya Bruno Nora Rosa Theo'.split(' ');
const surnames = 'Reyes Rivera Park Cruz Costa Silva Moreno Diaz Santos Soto Chen Ruiz Kim Vega Flores Marin'.split(' ');
const fullNames = firstNames.flatMap(first => surnames.map(last => first + ' ' + last));

function emptyTables() {
  return Array.from({ length: tableCount }, (_, i) => ({
    id: 't' + (i + 1), name: 'Table ' + (i + 1), guests: [], locks: {},
  }));
}

class InputError extends Error {}

function generate(counts, random = Math.random) {
  if (!counts || typeof counts !== 'object' || Array.isArray(counts) ||
      Object.keys(counts).length !== groups.length ||
      !groups.every(group => Number.isInteger(counts[group]) && counts[group] >= 0)) {
    throw new InputError('Enter a nonnegative whole number for each of the three groups.');
  }
  if (groups.reduce((sum, group) => sum + counts[group], 0) > fullNames.length) {
    throw new InputError('The generator has ' + fullNames.length + ' distinct names. Reduce the guest list to that size.');
  }
  const pick = list => list[Math.floor(random() * list.length)];
  const guests = [];
  const preferredGroup = new Map();
  // Randomly draw names without replacement. Identity is independent of the display name.
  const names = [...fullNames];
  for (const group of groups) {
    const members = [];
    for (let i = 0; i < counts[group]; i++) {
      const [name] = names.splice(Math.floor(random() * names.length), 1);
      const guest = { id: randomUUID(), name, group };
      guests.push(guest);
      members.push(guest);
    }
    const others = groups.filter(other => other !== group && counts[other] > 0);
    const exceptions = others.length ? Math.round(members.length / 6) : 0;
    for (let i = 0; i < exceptions; i++) {
      const [guest] = members.splice(Math.floor(random() * members.length), 1);
      preferredGroup.set(guest.id, pick(others));
    }
  }
  const affinities = Object.fromEntries(guests.map(guest => [guest.id, {}]));
  for (const [i, guest] of guests.entries()) {
    for (const other of guests.slice(i + 1)) {
      const preferred = preferredGroup.get(guest.id) === other.group || preferredGroup.get(other.id) === guest.group;
      let range = [15, 66];
      if (preferred) range = [66, 96];
      else if (guest.group === other.group) {
        range = preferredGroup.has(guest.id) || preferredGroup.has(other.id) ? [18, 52] : [70, 99];
      }
      const [low, high] = range;
      const score = (low + Math.floor(random() * (high - low + 1))) / 100;
      affinities[guest.id][other.id] = score;
      affinities[other.id][guest.id] = score;
    }
  }
  for (const guest of guests) {
    const scores = Object.values(affinities[guest.id]);
    const total = scores.reduce((sum, score) => sum + Math.round(score * 100), 0);
    guest.overallAffinity = scores.length ? total / (100 * scores.length) : null;
  }
  return { counts: { ...counts }, guests, affinities, tables: emptyTables() };
}

function level(score) {
  if (score == null) return 'neutral';
  if (score < 0.40) return 'red';
  return score < 0.70 ? 'yellow' : 'green';
}

function weakestPair(ids, affinities) {
  let weakest = null;
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const score = affinities[ids[i]][ids[j]];
      if (!weakest || score < weakest.score) weakest = { ids: [ids[i], ids[j]], score };
    }
  }
  return weakest;
}

function seatSlots(table) {
  const slots = Array(capacity).fill(null);
  for (const [id, slot] of Object.entries(table.locks)) slots[slot] = id;
  for (const id of table.guests) {
    if (!Object.hasOwn(table.locks, id)) slots[slots.indexOf(null)] = id;
  }
  return slots;
}

function snapshot(room, version) {
  const seated = new Set(room.tables.flatMap(table => table.guests));
  const tables = room.tables.map(table => {
    const seats = seatSlots(table);
    const occupied = seats.slice(0, table.guests.length).filter(id => id !== null);
    const weakest = weakestPair(occupied, room.affinities);
    return { ...table, seats, capacity, weakest, level: level(weakest?.score) };
  });
  return { ...room, version, tables, unseated: room.guests.filter(g => !seated.has(g.id)).map(g => g.id) };
}

function move(room, guestId, destination) {
  if (!room.guests.some(g => g.id === guestId)) throw new InputError('Choose a guest from the current list.');
  const target = room.tables.find(t => t.id === destination);
  if (!target && destination !== 'unseated') throw new InputError('Choose a table or the unseated area.');
  const source = room.tables.find(t => t.guests.includes(guestId));
  if (source === target) {
    if (target && !Object.hasOwn(target.locks, guestId)) target.locks[guestId] = target.guests.indexOf(guestId);
    return;
  }
  if (target && target.guests.length >= capacity) throw new InputError(target.name + ' is full. Move a seated guest out first.');
  if (source) {
    source.guests.splice(source.guests.indexOf(guestId), 1);
    delete source.locks[guestId];
  }
  if (target) {
    target.locks[guestId] = seatSlots(target).indexOf(null);
    target.guests.push(guestId);
  }
}

function organize(room) {
  const tables = room.tables.map(t => ({ ...t, guests: t.guests.filter(id => Object.hasOwn(t.locks, id)) }));
  const locked = new Set(tables.flatMap(t => t.guests));
  // Stable sort resolves equal overall averages in the original guest-list order.
  const eligible = room.guests.filter(g => !locked.has(g.id)).sort((a, b) => b.overallAffinity - a.overallAffinity);
  const chosen = eligible.slice(0, tableCount * capacity - locked.size);
  room.tables = arrange(tables, chosen.map(g => g.id), room.affinities);
}

// Fill each available seat at the current table before opening the next one.
// Try each starting guest, then favor the layout with the strongest worst pairs.
function arrange(startingTables, waiting, affinities) {
  if (!waiting.length) return startingTables;
  let bestTables;
  let bestQuality;
  for (let start = 0; start < waiting.length; start++) {
    const remaining = waiting.slice(start).concat(waiting.slice(0, start));
    const tables = startingTables.map(t => ({ ...t, guests: [...t.guests] }));
    let totalScore = 0;
    for (const table of tables) {
      while (table.guests.length < capacity && remaining.length) {
        let bestIndex = 0;
        let strongestMinimum = -1;
        let strongestSum = -1;
        remaining.forEach((id, index) => {
          const scores = table.guests.map(other => affinities[id][other]);
          const minimum = Math.min(1, ...scores);
          const sum = scores.reduce((a, b) => a + b, 0);
          if (minimum > strongestMinimum || (minimum === strongestMinimum && sum > strongestSum)) {
            bestIndex = index;
            strongestMinimum = minimum;
            strongestSum = sum;
          }
        });
        table.guests.push(remaining.splice(bestIndex, 1)[0]);
        totalScore += strongestSum;
      }
    }
    const quality = tables.map(t => weakestPair(t.guests, affinities)?.score ?? 1).sort((a, b) => a - b);
    quality.push(totalScore);
    const difference = bestQuality ? quality.findIndex((n, i) => n !== bestQuality[i]) : -1;
    if (!bestQuality || (difference >= 0 && quality[difference] > bestQuality[difference])) {
      bestQuality = quality;
      bestTables = tables;
    }
  }
  return bestTables;
}


const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reception hall · Wedding seat planner</title>
<style>
:root {
  color-scheme: light;
  --ink: #253c35;
  --muted: #556a62;
  --paper: #faf8f3;
  --rule: #cdd5c9;
  --pine: #254c3c;
  font-family: "DM Sans",system-ui,sans-serif;
  color: var(--ink);
  background: var(--paper);
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

main {
  max-width: 1440px;
  margin: auto;
  padding: clamp(18px,3.4vw,52px);
}

h1,h2,h3,p {
  margin: 0;
}

h1,h2,h3 {
  font-family: "Baskervville",Baskerville,Georgia,serif;
  font-weight: 400;
}

h1 {
  font-size: clamp(40px,5vw,64px);
  letter-spacing: -.045em;
  line-height: 1.05;
}

h2 {
  font-size: 27px;
}

header {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 22px;
  border-bottom: 2px solid var(--pine);
}

header p,.detail,.hint {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.5;
}

.layout {
  display: grid;
  grid-template-columns: minmax(195px,245px) minmax(0,1fr);
  gap: clamp(18px,3vw,42px);
  margin-top: 26px;
}

.sidebar section {
  padding: 18px 0;
  border-top: 1px solid var(--rule);
}

.sidebar form {
  padding-bottom: 20px;
}

.sidebar h2 {
  margin-bottom: 12px;
}

label.count {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 9px 0;
  font-size: 14px;
}

input[type=number] {
  width: 64px;
  padding: 7px;
  border: 1px solid #9ca99e;
  border-radius: 5px;
  background: white;
  color: var(--ink);
  font: inherit;
}

button,select {
  font: inherit;
  color: inherit;
}

button,select,input {
  touch-action: manipulation;
}

button {
  cursor: pointer;
}

.action {
  border: 1px solid var(--pine);
  border-radius: 6px;
  padding: 9px 15px;
  background: var(--pine);
  color: white;
  font-size: 14px;
  font-weight: 600;
}

.action.secondary {
  color: var(--pine);
  background: transparent;
}

.action:hover {
  filter: brightness(.9);
}

button:disabled {
  opacity: .5;
  cursor: default;
}

.wide {
  width: 100%;
  margin-top: 7px;
}

:focus-visible {
  outline: 3px solid #98651e;
  outline-offset: 3px;
}

.toolbar,.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar {
  margin-bottom: 13px;
}

.floor {
  display: grid;
  grid-template-columns: repeat(auto-fit,minmax(min(100%,max(250px,30%)),1fr));
  padding: 12px;
  gap: 6px;
  border: 1px solid #c0cbbb;
  border-radius: 12px;
  background-color: #f0f1e9;
  background-image: linear-gradient(90deg,#dce2d75c 1px,transparent 1px),linear-gradient(#dce2d75c 1px,transparent 1px);
  background-size: 18px 18px;
}

.table {
  position: relative;
  min-width: 0;
  height: 208px;
  border-radius: 10px;
  container-type: inline-size;
}

.surface {
  position: absolute;
  left: 24%;
  right: 24%;
  top: 22%;
  height: 53%;
  border-radius: 50%;
  display: grid;
  place-content: center;
  text-align: center;
  border: 2px solid var(--edge);
  background: var(--tint);
  box-shadow: inset 0 0 0 5px #ffffff5c,0 3px 5px #263f2c14;
}

.neutral {
  --edge: #89988b;
  --tint: #e3e8dd;
  --tone: #48564b;
}

.green {
  --edge: #589072;
  --tint: #d0e5d6;
  --tone: #24543c;
}

.yellow {
  --edge: #ae852c;
  --tint: #f5e3ad;
  --tone: #68500b;
}

.red {
  --edge: #ae6250;
  --tint: #f1cfc3;
  --tone: #783827;
}

.surface h3 {
  font-size: clamp(20px,8cqw,30px);
}

.surface small {
  color: var(--tone);
  font-size: 12px;
}

.seat {
  position: absolute;
  transform: translate(-50%,-50%);
  width: 32%;
  max-width: 98px;
  height: 45px;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1px;
  border: 1px solid #9ca99e;
  border-radius: 8px;
  background: #fffef9;
  font-size: 12px;
  line-height: 1.12;
  text-align: center;
  padding: 2px;
  color: var(--ink);
}

.seat[data-guest] {
  cursor: grab;
}

.lock-mark {
  position: absolute;
  right: -4px;
  top: -7px;
  padding: 1px 3px;
  border-radius: 4px;
  background: var(--paper);
  font-size: 12px;
}

.person small {
  display: block;
  color: var(--muted);
}

.seat:focus-visible,.person:focus-visible {
  outline: 3px solid #98651e;
}

.seat.empty {
  height: 26px;
  width: 26px;
  border: 1px dashed #a2afa0;
  border-radius: 50%;
  color: #798777;
  background: #f7f8f2;
}

.seat.slot0 {
  left: 50%;
  top: 13%;
}

.seat.slot1 {
  left: 83%;
  top: 41%;
}

.seat.slot2 {
  left: 71%;
  top: 79%;
}

.seat.slot3 {
  left: 29%;
  top: 79%;
}

.seat.slot4 {
  left: 17%;
  top: 41%;
}

.seat small {
  font-size: 10px;
  font-weight: 650;
  color: var(--muted);
}

.seat[data-selected=true],.person[data-selected=true] {
  outline: 2px solid #315143;
  outline-offset: 1px;
}

.seat[data-rating] {
  background: var(--tint);
  border: 2px solid var(--edge);
}

.seat[data-rating] small {
  color: var(--tone);
}

#waiting {
  min-height: 67px;
  max-height: 285px;
  overflow: auto;
  display: flex;
  align-content: flex-start;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 5px;
  border: 1px dashed #9caa9a;
  border-radius: 7px;
  padding: 9px;
  margin-top: 8px;
}

.person {
  background: #fffef9;
  border: 1px solid #b9c5b7;
  border-radius: 5px;
  padding: 5px 7px;
  font-size: 12px;
  cursor: grab;
}

.drop-over {
  outline: 2px dashed var(--pine);
  outline-offset: -2px;
}

.reports {
  margin: 22px 0 0;
}

.reports ul {
  padding: 0;
  margin: 8px 0 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit,minmax(min(100%,265px),1fr));
  gap: 0 22px;
}

.reports li {
  border-top: 1px solid var(--rule);
  padding: 9px 0;
  font-size: 13px;
  line-height: 1.45;
}

.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--edge);
  margin-right: 6px;
}

.report-detail {
  display: block;
  margin-left: 16px;
  color: var(--muted);
}

#error {
  color: #833c2b;
  font-size: 14px;
  margin-top: 8px;
}

#error:empty {
  display: none;
}

#selection {
  margin-top: 12px;
}

#selection label {
  display: block;
  font-size: 13px;
  margin-bottom: 5px;
}

#destination {
  padding: 6px;
  max-width: 100%;
}

.move-row {
  display: flex;
  gap: 6px;
}

.move-row button {
  padding: 5px 10px;
}

.hint {
  margin-top: 6px;
}

@media(max-width:710px) {
  .layout {
    grid-template-columns: 1fr;
  }
  .sidebar {
    display: grid;
    grid-template-columns: repeat(auto-fit,minmax(min(100%,210px),1fr));
    gap: 18px;
  }
  .sidebar section {
    border: 0;
    padding: 0;
  }
  .sidebar form {
    padding: 0;
  }
  header {
    align-items: start;
    flex-direction: column;
  }
}

</style></head><body><main>
<header><h1>Reception hall</h1><p>Wedding seat planner · 6 tables · 30 seats</p></header>
<div class="layout"><aside class="sidebar">
<form id="roster"><h2>Guest list</h2><label class="count">Family<input name="family" type="number" min="0" max="${fullNames.length}" step="1" required value="8"></label>
<label class="count">School friends<input name="school" type="number" min="0" max="${fullNames.length}" step="1" required value="6"></label>
<label class="count">Work friends<input name="work" type="number" min="0" max="${fullNames.length}" step="1" required value="6"></label>
<button class="action secondary wide" id="generate">Generate guests</button></form>
<section><div class="section-head"><h2>Unseated</h2><span id="unseated-count" class="detail"></span></div>
<div id="waiting" data-zone="unseated" aria-label="Unseated guests"></div>
<p class="hint">Drag a guest or use Move. Manual placements lock the seat. Organize fills the remaining seats by overall affinity.</p>
<div id="selection" hidden><label for="destination" id="move-label">Move guest</label><div class="move-row"><select id="destination"></select><button type="button" id="move" class="action">Move</button></div>
<button type="button" id="lock" class="action secondary wide" hidden>Lock this seat</button></div></section>
</aside><div><div class="toolbar"><h2>Floor plan</h2>
<button type="button" class="action secondary" id="clear" disabled>Clear seating</button>
<button type="button" class="action" id="organize" disabled>Organize</button></div>
<p id="error" role="alert"></p><div id="floor" class="floor"></div>
<section class="reports"><div class="section-head"><h2>Hall report</h2><span id="summary" class="detail" role="status"></span></div>
<p class="hint">Lowest pair score · Green ≥ 0.70 · Yellow ≥ 0.40 · Red &lt; 0.40</p><ul id="report"></ul></section>
</div></div></main><script>` + '(' + client.toString() + ')();' + `</script></body></html>`;


function client() {
  const $ = selector => document.querySelector(selector);
  const groupNames = { family: 'Family', school: 'School', work: 'Work' };
  const ratings = { green: 'Strong', yellow: 'Caution', red: 'Danger', neutral: 'Unrated' };
  let room, selected, hovered, focused;
  let lastInteraction = 'focus';
  let people = new Map();
  let busy = false;
  const form = $('#roster');
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function guestButton(id, slot, locked = false) {
    const guest = people.get(id);
    const btn = node('button', null, slot == null ? 'person' : 'seat slot' + slot);
    btn.type = 'button';
    btn.dataset.guest = id;
    btn.draggable = true;
    const average = guest.overallAffinity == null ? 'No pair scores' : 'Avg ' + guest.overallAffinity.toFixed(3);
    const description = [guest.name, groupNames[guest.group], average];
    if (locked) description.push('Locked seat');
    btn.setAttribute('aria-label', description.join(', '));
    btn.append(node('span', guest.name));
    btn.append(node('small', slot == null ? average : groupNames[guest.group]));
    if (locked) {
      const mark = node('span', '🔒', 'lock-mark');
      mark.setAttribute('aria-hidden', 'true');
      mark.title = 'Organize keeps this guest in this seat';
      btn.append(mark);
    }
    return btn;
  }
  function refreshSelection() {
    document.querySelectorAll('[data-guest]').forEach(btn => {
      btn.dataset.selected = String(btn.dataset.guest === selected);
      btn.setAttribute('aria-pressed', btn.dataset.selected);
    });
    $('#selection').hidden = !selected;
    if (!selected) return;
    $('#move-label').textContent = 'Move ' + people.get(selected).name;
    const current = room.tables.find(t => t.guests.includes(selected));
    $('#lock').hidden = !current || Object.hasOwn(current.locks, selected);
    const destinations = $('#destination');
    destinations.replaceChildren();
    if (!room.unseated.includes(selected)) destinations.add(new Option('Unseated area', 'unseated'));
    for (const t of room.tables) {
      if (!t.guests.includes(selected) && t.guests.length < t.capacity) destinations.add(new Option(t.name, t.id));
    }
    $('#move').disabled = !destinations.length;
  }
  function paintAffinities() {
    const active = (lastInteraction === 'focus' ? focused || hovered : hovered || focused) || selected;
    for (const table of room.tables) {
      const section = document.getElementById(table.id);
      const inspecting = table.guests.includes(active);
      const weakest = table.weakest;
      const note = section.querySelector('.pair-note');
      note.textContent = weakest ? 'Low ' + weakest.score.toFixed(2) : '';
      for (const btn of section.querySelectorAll('[data-guest]')) {
        const id = btn.dataset.guest;
        btn.classList.remove('green', 'yellow', 'red');
        delete btn.dataset.rating;
        const label = btn.querySelector('small');
        label.textContent = groupNames[people.get(id).group];
        let score;
        if (inspecting && id !== active) score = room.affinities[active][id];
        if (!inspecting && weakest?.ids.includes(id)) score = weakest.score;
        if (score != null) {
          const color = score < .40 ? 'red' : score < .70 ? 'yellow' : 'green';
          btn.classList.add(color);
          btn.dataset.rating = color;
          label.textContent = score.toFixed(2);
        }
      }
    }
  }
  function render(state) {
    const firstRead = !room;
    room = state;
    people = new Map(room.guests.map(g => [g.id,g]));
    if (!people.has(selected)) selected = null;
    hovered = focused = null;
    if (firstRead && room.version) {
      for (const [group,count] of Object.entries(room.counts)) form.elements[group].value = count;
    }
    const sections = [], reports = [];
    for (const t of room.tables) {
      const section = node('article', null, 'table ' + t.level);
      section.id = t.id;
      section.dataset.zone = t.id;
      section.setAttribute('aria-label', t.name + ', ' + t.guests.length + ' of 5 seated, ' + ratings[t.level]);
      const surface = node('div', null, 'surface');
      surface.append(node('h3',t.name), node('small',t.guests.length + ' / 5 seated'), node('small',null,'pair-note'));
      section.append(surface);
      for (let slot = 0; slot < t.capacity; slot++) {
        const id = t.seats[slot];
        if (id) section.append(guestButton(id, slot, Object.hasOwn(t.locks, id)));
        else {
          const empty = node('span','·','seat empty slot' + slot);
          empty.setAttribute('aria-label','Empty seat');
          section.append(empty);
        }
      }
      sections.push(section);
      const row = node('li',null,t.level);
      row.append(node('span',null,'dot'),node('strong',t.name + ' · ' + ratings[t.level]));
      const reason = t.weakest
        ? t.weakest.ids.map(id => people.get(id).name).join(' ↔ ') + ' · ' + t.weakest.score.toFixed(2)
        : t.guests.length ? 'One guest seated' : 'Empty table';
      row.append(node('span',reason,'report-detail'));
      reports.push(row);
    }
    $('#floor').replaceChildren(...sections);
    $('#report').replaceChildren(...reports);
    $('#waiting').replaceChildren(...room.unseated.map(id => guestButton(id)));
    if (!room.unseated.length) $('#waiting').append(node('span',room.guests.length ? 'All guests seated' : 'No guests yet','detail'));
    $('#unseated-count').textContent = room.unseated.length;
    $('#summary').textContent = (room.guests.length - room.unseated.length) + ' seated · ' + room.unseated.length + ' unseated';
    updateActions();
    refreshSelection();
    paintAffinities();
  }
  async function readRoom() {
    const res = await fetch('/plan',{cache:'no-store'});
    if (!res.ok) throw new Error('Could not load the hall. Reload to try again.');
    render(await res.json());
  }
  async function change(path, data = {}) {
    if (busy || !room) return;
    busy = true;
    updateActions();
    $('#error').textContent = '';
    try {
      const res = await fetch(path,{method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ ...data, version:room.version })});
      const result = await res.json();
      if (!res.ok) {
        if (res.status === 409) await readRoom();
        throw new Error(result.error);
      }
      if (path !== '/move') selected = null;
      render(result);
    } catch (error) {
      $('#error').textContent = error.message;
    } finally {
      busy = false;
      updateActions();
    }
  }
  function updateActions() {
    $('#generate').disabled = busy;
    $('#organize').disabled = busy || !room.guests.length;
    $('#clear').disabled = busy || room.unseated.length === room.guests.length;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const counts = Object.fromEntries(Object.keys(groupNames).map(group => [group,form.elements[group].valueAsNumber]));
    change('/generate',{counts});
  });
  $('#organize').onclick = () => change('/organize');
  $('#clear').onclick = () => change('/clear');
  $('#move').onclick = () => { if (selected) change('/move',{guestId:selected,destination:$('#destination').value}); };
  $('#lock').onclick = () => {
    const table = room.tables.find(t => t.guests.includes(selected));
    if (table) change('/move', { guestId: selected, destination: table.id });
  };
  document.addEventListener('click', event => {
    const btn = event.target.closest('[data-guest]');
    if (btn) {
      selected = btn.dataset.guest;
      refreshSelection();
      paintAffinities();
    }
  });
  for (const [enter,leave,key] of [['pointerover','pointerout','hover'],['focusin','focusout','focus']]) {
    function track(event, entering) {
      const btn = event.target.closest('[data-guest]');
      if (!btn || btn.contains(event.relatedTarget)) return;
      if (entering) lastInteraction = key;
      if (key === 'hover') hovered = entering ? btn.dataset.guest : null;
      else focused = entering ? btn.dataset.guest : null;
      paintAffinities();
    }
    document.addEventListener(enter,e => track(e,true));
    document.addEventListener(leave,e => track(e,false));
  }
  let dragging;
  document.addEventListener('dragstart', event => {
    const btn = event.target.closest('[data-guest]');
    if (!btn || busy) return event.preventDefault();
    dragging = btn.dataset.guest;
    event.dataTransfer.setData('text/plain',dragging);
    event.dataTransfer.effectAllowed = 'move';
  });
  function clearDrop() {
    document.querySelectorAll('.drop-over').forEach(el => el.classList.remove('drop-over'));
  }
  document.addEventListener('dragover', event => {
    const zone = event.target.closest('[data-zone]');
    clearDrop();
    if (dragging && zone) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      zone.classList.add('drop-over');
    }
  });
  document.addEventListener('drop', event => {
    const zone = event.target.closest('[data-zone]');
    if (dragging && zone) {
      event.preventDefault();
      change('/move',{guestId:dragging,destination:zone.dataset.zone});
    }
    dragging = null;
    clearDrop();
  });
  document.addEventListener('dragend', () => { dragging = null; clearDrop(); });
  $('#generate').disabled = true;
  readRoom().then(() => { $('#generate').disabled = false; }).catch(error => { $('#error').textContent = error.message; });
}


function createPlanner() {
  let room = generate({ family: 0, school: 0, work: 0 });
  let version = 0;
  return http.createServer(async (req, res) => {
    function json(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    }
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(page);
    }
    if (req.method === 'GET' && req.url === '/plan') return json(200, snapshot(room, version));
    if (req.method !== 'POST' || !['/generate', '/organize', '/clear', '/move'].includes(req.url)) {
      return json(404, { error: 'Route not found.' });
    }
    let input;
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return json(400, { error: 'Send a JSON object.' });
    }
    if (!input || typeof input !== 'object' || !Number.isInteger(input.version)) {
      return json(400, { error: 'Include the hall version from the current plan.' });
    }
    if (input.version !== version) return json(409, { error: 'The hall changed. Review the current seating and try again.' });
    try {
      if (req.url === '/generate') room = generate(input.counts);
      if (req.url === '/organize') organize(room);
      if (req.url === '/clear') room.tables = emptyTables();
      if (req.url === '/move') move(room, input.guestId, input.destination);
      return json(200, snapshot(room, ++version));
    } catch (error) {
      if (error instanceof InputError) return json(400, { error: error.message });
      throw error;
    }
  });
}

module.exports = { createPlanner, generate, snapshot, arrange, organize, move, level };

if (require.main === module) {
  const server = createPlanner();
  server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => {
    console.log('http://127.0.0.1:' + server.address().port);
  });
}
