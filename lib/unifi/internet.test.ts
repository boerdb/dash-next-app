import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeIsp } from "./internet";

test("vat metingen samen, sorteert en slaat gaten over", () => {
  const r = summarizeIsp(
    [
      { metricTime: "2026-12-30T10:05:00Z", data: { wan: { avgLatency: 20, packetLoss: 2, uptime: 0, ispName: "KPN" } } },
      { metricTime: "2026-12-30T10:00:00Z", data: { wan: { avgLatency: 10, packetLoss: 0, uptime: 100 } } },
      { metricTime: "2026-12-30T10:10:00Z", data: null },
    ],
    "24h"
  );
  assert.equal(r.points[0].avgLatency, 10);
  assert.equal(r.avgLatency, 15);
  assert.equal(r.packetLoss, 1);
  assert.equal(r.downMinutes, 5);
  assert.equal(r.isp, "KPN");
  assert.equal(r.points[2].uptime, null);
});

test("lege reeks", () => {
  const r = summarizeIsp([], "7d");
  assert.equal(r.avgLatency, null);
  assert.equal(r.downMinutes, 0);
});
