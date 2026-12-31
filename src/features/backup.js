import { storage } from "../lib/storage.js";
import { cellKey } from "../radio/sites.js";

// The password hash and the pending/previous router settings are left out on purpose.
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const isCell = (c) => c && int(c.pci, 0, 503) && int(c.arfcn, 0, 68935);
const text = (v) => String(v ?? "").slice(0, 100);

export function createBackup() {
  return JSON.stringify({ app: "zte-advanced-router-panel", format: 1, sites: storage.get("sites", []), learned: storage.get("learned", {}),
    ownArfcns: storage.get("own_arfcns", {}), dark: storage.get("dark"), showHidden: storage.get("show_hidden") }, null, 2);
}

/** Validates a backup file; anything malformed is dropped. */
export function parseBackup(raw) {
  let d;
  try {
    d = JSON.parse(raw);
  } catch {
    throw new Error("This is not a valid backup file");
  }
  if (d?.app !== "zte-advanced-router-panel" || d.format !== 1) throw new Error("This is not a backup of this panel");
  const sites = (Array.isArray(d.sites) ? d.sites : []).filter((s) => s && int(s.enodeb, 1, 0xfffff)).map((s) => ({
    enodeb: s.enodeb, name: text(s.name), cells: (Array.isArray(s.cells) ? s.cells : []).filter(isCell).map(({ pci, arfcn }) => ({ pci, arfcn })) }));
  const learned = {};
  for (const c of Object.values(d.learned || {})) {
    if (isCell(c) && int(c.enodeb, 1, 0xfffff)) {
      learned[cellKey(c.pci, c.arfcn)] = { enodeb: c.enodeb, sector: int(c.sector, 0, 255) ? c.sector : 0, pci: c.pci, arfcn: c.arfcn, band: text(c.band), seen: Number(c.seen) || 0 };
    }
  }
  const ownArfcns = {};
  for (const [plmn, list] of Object.entries(d.ownArfcns || {})) {
    if (/^(\d{3}-\d{2,3}|unknown)$/.test(plmn) && Array.isArray(list)) ownArfcns[plmn] = list.filter((a) => int(a, 0, 68935));
  }
  return { sites, learned, ownArfcns, dark: d.dark, showHidden: d.showHidden };
}

/** Merges with what is already there: nothing is lost, the most recent reading wins. */
export function restoreBackup(b) {
  const sites = new Map(storage.get("sites", []).map((s) => [s.enodeb, s]));
  b.sites.forEach((s) => sites.set(s.enodeb, s));
  storage.set("sites", [...sites.values()].sort((x, y) => x.enodeb - y.enodeb));
  const learned = storage.get("learned", {});
  for (const [k, c] of Object.entries(b.learned)) if (!learned[k] || learned[k].seen < c.seen) learned[k] = c;
  storage.set("learned", learned);
  const own = storage.get("own_arfcns", {});
  for (const [k, list] of Object.entries(b.ownArfcns)) own[k] = [...new Set([...(own[k] || []), ...list])];
  storage.set("own_arfcns", own);
  if (typeof b.dark === "boolean") storage.set("dark", b.dark);
  if (typeof b.showHidden === "boolean") storage.set("show_hidden", b.showHidden);
}
