import test from "node:test";
import assert from "node:assert/strict";
import { identify, matchSites, parseCellList } from "../src/radio/sites.js";
import { connectedCell, learnedCells, observe, receivedCells } from "../src/features/sites.js";

const learned = { "210:1300": { enodeb: 100, pci: 210, arfcn: 1300 } };
const site = (enodeb, cells = []) => ({ enodeb, name: "", cells });

test("cell list input", () => {
  assert.deepEqual(parseCellList("210/1300, 311/6300"), [{ pci: 210, arfcn: 1300 }, { pci: 311, arfcn: 6300 }]);
  assert.deepEqual(parseCellList(""), []);
  assert.equal(parseCellList("210"), null);
  assert.equal(parseCellList("504/1300"), null);
});

test("identification: confirmed, declared, probable, ambiguous", () => {
  assert.equal(identify({ pci: 210, arfcn: 1300 }, [], learned).how, "confirmed");
  assert.equal(identify({ pci: 311, arfcn: 6300 }, [site(7, [{ pci: 311, arfcn: 6300 }])], learned).how, "declared");
  assert.equal(identify({ pci: 210, arfcn: 100 }, [], learned).how, "probable");
  const two = { ...learned, "210:6300": { enodeb: 200, pci: 210, arfcn: 6300 } };
  assert.equal(identify({ pci: 210, arfcn: 100 }, [], two), null);
});

test("site status", () => {
  const status = (sites, cells) => matchSites(sites, learned, cells).map((s) => s.status);
  assert.deepEqual(status([site(100), site(5), site(6, [{ pci: 1, arfcn: 100 }])], [{ pci: 210, arfcn: 1300, connected: true }]),
    ["connected", "unknown", "not received"]);
  assert.deepEqual(status([site(100)], [{ pci: 210, arfcn: 100 }]), ["probable"]);
});

test("learns only after a stable reading", () => {
  const d = { network_type: "LTE", cell_id: "6401", lte_pci: "D2", wan_active_channel: "1300", lte_ca_pcell_band: "3",
    ngbr_cell_info: "1300,210,-10,-90,-60;6300,311,-12,-95,-65;" };
  observe(d); observe(d);
  assert.equal(connectedCell(), null);
  observe({ ...d, cell_id: "6501" }); observe(d); observe(d);
  assert.deepEqual(learnedCells(), {});
  observe(d);
  assert.equal(learnedCells()["210:1300"].enodeb, 100);
  assert.equal(connectedCell().band, "B3");
  assert.deepEqual(receivedCells().map((c) => [c.pci, c.connected]), [[311, false], [210, true]]);
  // Operator comes from the frequencies used, not from the PCI.
  assert.deepEqual(receivedCells().map((c) => [c.arfcn, c.sameCarrier]), [[6300, false], [1300, true]]);
  const b20 = { ...d, wan_active_channel: "6300", lte_pci: "137" };
  observe(b20);
  observe(d);
  assert.ok(receivedCells().every((c) => c.sameCarrier));
  observe({ ...d, network_type: "No Service" });
  assert.equal(connectedCell(), null);
});
