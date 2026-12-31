// Known eNodeBs and automatic learning. Everything stays in this browser:
// the list tells where the user lives, so it never goes in reports or exports.
import { storage } from "../lib/storage.js";
import { networkFlags, parseCellId, parseLteCells, parseNeighbors } from "../radio/cells.js";
import { cellKey, matchSites } from "../radio/sites.js";

const MAX_LEARNED = 500;
const RECEIVED_TTL = 2 * 60 * 1000; // the router rotates its neighbour list
const STABLE_SAMPLES = 3;

let sites = storage.get("sites", []);
let learned = storage.get("learned", {});
// Frequencies used at least once, per network (MCC-MNC): each operator has its own,
// so a cell on one of these belongs to the SIM's operator. PCIs say nothing about it.
let ownArfcns = storage.get("own_arfcns", {});
let plmn = "";
export const isOwnArfcn = (arfcn) => (ownArfcns[plmn] || []).includes(Number(arfcn));

function learnArfcns(d, arfcns) {
  plmn = d.rmcc && d.rmnc ? `${d.rmcc}-${d.rmnc}` : "unknown";
  const fresh = arfcns.filter((a) => a && !isOwnArfcn(a));
  if (!fresh.length) return;
  ownArfcns = { ...ownArfcns, [plmn]: [...(ownArfcns[plmn] || []), ...new Set(fresh)] };
  storage.set("own_arfcns", ownArfcns);
}
const received = new Map();
let candidate = { id: "", count: 0 };
let current = null;

export const learnedCells = () => learned;
export const connectedCell = () => current;
export const siteStatus = () => matchSites(sites, learned, receivedCells());

export function receivedCells(now = Date.now()) {
  for (const [key, c] of received) if (now - c.time > RECEIVED_TTL) received.delete(key);
  return [...received.values()].sort((a, b) => (parseFloat(b.rsrp) || -999) - (parseFloat(a.rsrp) || -999));
}

export function saveSite(site) {
  sites = [...sites.filter((s) => s.enodeb !== site.enodeb), site].sort((a, b) => a.enodeb - b.enodeb);
  storage.set("sites", sites);
}

export function removeSite(enodeb) {
  sites = sites.filter((s) => s.enodeb !== enodeb);
  storage.set("sites", sites);
}

export function forgetLearned() {
  learned = {};
  storage.set("learned", learned);
  ownArfcns = {};
  storage.set("own_arfcns", ownArfcns);
}

/** Feeds one signal sample: updates received cells and learns the connected one. */
export function observe(d, now = Date.now()) {
  if (!networkFlags(d.network_type).lte) {
    current = null;
    candidate = { id: "", count: 0 };
    return;
  }
  const [main, ...carriers] = parseLteCells(d);
  // A cell_id means the router is really attached, not just listening.
  if (parseCellId(d.cell_id)) learnArfcns(d, [main, ...carriers].map((c) => Number(c.arfcn)));
  for (const c of received.values()) c.connected = false;
  const add = (pci, arfcn, rsrp, rsrq, connected = false) => {
    if (pci === null || !arfcn) return;
    received.set(cellKey(pci, arfcn), { pci, arfcn, rsrp, rsrq, connected, sameCarrier: isOwnArfcn(arfcn), time: now });
  };
  parseNeighbors(d.ngbr_cell_info).forEach((c) => add(c.pci, c.arfcn, c.rsrp, c.rsrq));
  carriers.forEach((c) => add(c.pci, Number(c.arfcn), c.rsrp[0], c.rsrq));
  add(main.pci, Number(main.arfcn), main.rsrp[0], main.rsrq, true);

  // During a handover the fields can briefly mix two cells: trust only a stable reading.
  const cell = parseCellId(d.cell_id);
  if (!cell || main.pci === null || !Number(main.arfcn)) {
    current = null;
    candidate = { id: "", count: 0 };
    return;
  }
  const id = `${cell.eci}/${main.pci}/${main.arfcn}`;
  candidate = { id, count: candidate.id === id ? candidate.count + 1 : 1 };
  if (candidate.count < STABLE_SAMPLES) {
    current = null;
    return;
  }
  current = { enodeb: cell.enodeb, sector: cell.sector, pci: main.pci, arfcn: Number(main.arfcn), band: main.band };
  if (candidate.count === STABLE_SAMPLES) {
    learned[cellKey(main.pci, main.arfcn)] = { ...current, seen: now };
    const keys = Object.keys(learned);
    if (keys.length > MAX_LEARNED) delete learned[keys.sort((a, b) => learned[a].seen - learned[b].seen)[0]];
    storage.set("learned", learned);
  }
}
