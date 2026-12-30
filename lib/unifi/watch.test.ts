import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFailure, applyMeasurement, isRandomMac } from "./watch";
import { emptyNetState, type NetState, type UnifiClient, type UnifiDevice } from "./types";

const MIN = 60_000;
const T0 = Date.parse("2026-12-30T10:00:00Z");
const client = (n: number, ip = `192.168.1.${n}`): UnifiClient => ({
  id: `c${n}`,
  type: "WIRED",
  name: `Apparaat ${n}`,
  ipAddress: ip,
  macAddress: `00:00:00:00:00:0${n}`,
});
const mac = (n: number) => `00:00:00:00:00:0${n}`;
const run = (s: NetState, clients: UnifiClient[], minute: number, infra: UnifiDevice[] = []) =>
  applyMeasurement(s, clients, infra, T0 + minute * MIN);
const kinds = (r: { events: { kind: string }[] }) => r.events.map((e) => e.kind);

test("eerste meting is de nulmeting: alles bekend, geen meldingen", () => {
  const r = run(emptyNetState, [client(1), client(2)], 0);
  assert.deepEqual(r.events, []);
  assert.ok(r.state.devices[mac(1)].known);
  assert.deepEqual(emptyNetState.devices, {});
});

test("lege eerste meting telt niet als nulmeting", () => {
  const r = run(run(emptyNetState, [], 0).state, [client(1)], 1);
  assert.deepEqual(r.events, []);
});

test("nieuw apparaat geeft één melding", () => {
  const a = run(emptyNetState, [client(1)], 0);
  const b = run(a.state, [client(1), client(2)], 1);
  assert.deepEqual(kinds(b), ["nieuw"]);
  assert.equal(b.state.devices[mac(2)].known, false);
  assert.deepEqual(kinds(run(b.state, [client(1), client(2)], 2)), []);
});

test("bewaakt apparaat: melding na 3 minuten, één keer, en bij terugkeer", () => {
  let s = run(emptyNetState, [client(1), client(2)], 0).state;
  s.devices[mac(2)].watched = true;
  const log: string[] = [];
  for (let m = 1; m <= 6; m++) {
    const r = run(s, [client(1)], m);
    s = r.state;
    log.push(...kinds(r).map((k) => `${m}:${k}`));
  }
  assert.deepEqual(log, ["3:weg"]);
  assert.deepEqual(kinds(run(s, [client(1), client(2)], 7)), ["terug"]);
});

test("korte dip en onbewaakt apparaat geven geen melding", () => {
  const s = run(emptyNetState, [client(1), client(2)], 0).state;
  s.devices[mac(2)].watched = true;
  const dip = run(s, [client(1)], 1);
  assert.deepEqual(kinds(run(dip.state, [client(1), client(2)], 2)), []);
  assert.deepEqual(kinds(run(run(dip.state, [client(2)], 3).state, [client(2)], 9)), []);
});

test("na een gat in de metingen telt één gemiste meting nog niet", () => {
  const s = run(emptyNetState, [client(1), client(2)], 0).state;
  s.devices[mac(2)].watched = true;
  const r = run(s, [client(1)], 60);
  assert.deepEqual(kinds(r), []);
  assert.deepEqual(kinds(run(r.state, [client(1)], 61)), ["weg"]);
});

test("vast IP-adres: één melding per afwijkend adres", () => {
  const s = run(emptyNetState, [client(1)], 0).state;
  s.devices[mac(1)].expectedIp = "192.168.1.1";
  const a = run(s, [client(1, "192.168.1.14")], 1);
  assert.deepEqual(kinds(a), ["ip"]);
  const b = run(a.state, [client(1, "192.168.1.14")], 2);
  assert.deepEqual(kinds(b), []);
  const c = run(b.state, [client(1)], 3);
  assert.deepEqual(kinds(run(c.state, [client(1, "192.168.1.14")], 4)), ["ip"]);
});

test("dubbel IP-adres na 3 minuten", () => {
  let s = emptyNetState;
  const log: string[] = [];
  for (let m = 0; m <= 5; m++) {
    const r = run(s, [client(1, "192.168.1.14"), client(2, "192.168.1.14")], m);
    s = r.state;
    log.push(...kinds(r).map((k) => `${m}:${k}`));
  }
  assert.deepEqual(log, ["3:conflict"]);
});

test("UniFi-apparatuur weg en terug", () => {
  const ap = (state: string): UnifiDevice => ({ id: "ap", name: "AP", model: "U6", state });
  let s = emptyNetState;
  const log: string[] = [];
  ["ONLINE", "OFFLINE", "OFFLINE", "OFFLINE", "OFFLINE", "OFFLINE", "ONLINE"].forEach((st, m) => {
    const r = run(s, [client(1)], m, [ap(st)]);
    s = r.state;
    log.push(...kinds(r).map((k) => `${m}:${k}`));
  });
  assert.deepEqual(log, ["4:weg", "6:terug"]);
});

test("storing: melding na 5 minuten, apparaten blijven online, daarna hersteld", () => {
  let s = run(emptyNetState, [client(1)], 0).state;
  const log: string[] = [];
  for (let m = 1; m <= 8; m++) {
    const r = applyFailure(s, "fout", T0 + m * MIN);
    s = r.state;
    log.push(...kinds(r).map((k) => `${m}:${k}`));
  }
  assert.deepEqual(log, ["6:storing"]);
  assert.ok(s.devices[mac(1)].online);
  assert.deepEqual(kinds(run(s, [client(1)], 9)), ["hersteld"]);
});

test("herkent wisselende MAC-adressen", () => {
  assert.ok(isRandomMac("da:12:00:00:00:00"));
  assert.ok(!isRandomMac("74:ac:b9:14:63:0d"));
});
