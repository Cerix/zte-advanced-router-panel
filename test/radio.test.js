import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sha256 } from "../src/lib/sha256.js";
import * as bands from "../src/radio/bands.js";
import * as cells from "../src/radio/cells.js";
import { decodeSms, formatSmsDate } from "../src/features/sms.js";

test("sha256 matches node for every padding length", () => {
  for (let n = 0; n < 140; n++) {
    const text = "é" + "a".repeat(n);
    assert.equal(sha256(text), createHash("sha256").update(text).digest("hex").toUpperCase());
  }
});

test("LTE masks round-trip and high bands do not lose bits", () => {
  assert.equal(bands.encodeLteMask([1, 3, 20]), "0x000000080005");
  assert.equal(bands.encodeLteMask([48]), "0x800000000000");
  assert.deepEqual(bands.decodeLteMask(bands.encodeLteMask([1, 3, 7, 42])), [1, 3, 7, 42]);
});

test("the full mask is not a lock", () => {
  assert.equal(bands.isLteLocked(bands.ALL_LTE_MASK), false);
  assert.equal(bands.isLteLocked("0x000000000005"), true);
  assert.equal(bands.isLteLocked(""), false);
  assert.equal(bands.isNrLocked(bands.ALL_NR_BANDS.join(",")), false);
  assert.equal(bands.isNrLocked("78"), true);
});

test("band list input", () => {
  assert.deepEqual(bands.parseBandList("B3+1, n7", 48), [1, 3, 7]);
  assert.equal(bands.parseBandList("1+foo", 48), null);
  assert.equal(bands.parseBandList("66", 48), null);
});

test("cell_id is hex even when it only has digits", () => {
  assert.deepEqual(cells.parseCellId("1234501"), { eci: 0x1234501, enodeb: 0x12345, sector: 1 });
  assert.equal(cells.parseCellId(""), null);
});

test("NR SCell SINR of 10.0 or 20.0 is kept, 0.0 means missing", () => {
  const d = (sinr) => ({ network_type: "SA", nr5g_action_band: "n78", nr_multi_ca_scell_info: `1,10,2,n28,152000,10MHz,0,-90.0,-11.0,${sinr};` });
  assert.deepEqual(cells.parseNrCells(d("10.0"))[1].sinr, ["10.0"]);
  assert.deepEqual(cells.parseNrCells(d("0.0"))[1].sinr, [""]);
});

test("network types", () => {
  assert.equal(cells.networkFlags("LTE_CA").lte, true);
  assert.equal(cells.networkFlags("LTE-NSA").nr, false);
  assert.deepEqual(cells.networkFlags("ENDC"), { umts: false, lte: true, sa: false, nsa: true, nr: true });
});

test("the firmware's 5G unlock value is not shown as a lock", () => {
  assert.equal(cells.isNrCellLocked("1,1,1,1"), false);
  assert.equal(cells.isNrCellLocked("100,640000,78,30"), true);
});

test("sms decoding", () => {
  assert.equal(decodeSms("004300690061006F0020D83DDE00"), "Ciao 😀");
  assert.equal(formatSmsDate("26,12,31,9,5,09,+4"), "2026-12-31 09:05");
});

test("PCI is hex for the main cell, decimal in CA and neighbour lists", () => {
  const d = { network_type: "LTE-NSA", lte_pci: "D2", wan_active_channel: "1300", lte_ca_pcell_band: "3",
    lte_multi_ca_scell_info: "1,210,1,1,100,20.0;", lte_multi_ca_scell_sig_info: "-95.0,-11.0,10.0,-70.0,1,1;" };
  assert.deepEqual(cells.parseLteCells(d).map((c) => c.pci), [210, 210]);
  assert.deepEqual(cells.parseNeighbors("1300,210,-10,-90,-60;")[0], { arfcn: 1300, pci: 210, rsrq: "-10", rsrp: "-90" });
});

test("leftover aggregation data does not hide the active band", () => {
  const d = { network_type: "ENDC", wan_active_band: "LTE BAND 20", wan_active_channel: "6300", lte_pci: "D2", wan_lte_ca: "ca_deconfigured",
    lte_ca_pcell_band: "3", lte_ca_pcell_bandwidth: "20.0", lte_multi_ca_scell_info: "1,210,1,1,300,20.0;" };
  const [main, ...others] = cells.parseLteCells(d);
  assert.equal(main.band, "B20");
  assert.doesNotMatch(String(main.bandwidth), /20/);
  assert.equal(others.length, 0);
});
