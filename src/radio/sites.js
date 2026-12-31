// Pure logic to recognise known eNodeBs. Cells are identified by "pci:earfcn".
export const cellKey = (pci, arfcn) => `${pci}:${arfcn}`;

/** "210/1300, 311/6300" -> [{pci, arfcn}]; null when malformed. */
export function parseCellList(text) {
  const parts = String(text || "").split(/[,;\s]+/).filter(Boolean);
  const cells = parts.map((p) => p.match(/^(\d{1,3})\/(\d{1,5})$/)).map((m) => m && { pci: Number(m[1]), arfcn: Number(m[2]) });
  return cells.every((c) => c && c.pci <= 503 && c.arfcn <= 68935) ? cells : null;
}

/**
 * Who owns a received cell?
 * - confirmed: the router was connected to it and read its eNodeB
 * - declared: PCI + EARFCN typed by the user
 * - probable: same PCI as a confirmed cell on another frequency (sites usually
 *   reuse the PCI of a sector on every carrier)
 */
export function identify(cell, sites, learned) {
  const exact = learned[cellKey(cell.pci, cell.arfcn)];
  if (exact) return { enodeb: exact.enodeb, how: "confirmed" };
  const declared = sites.find((s) => s.cells.some((c) => c.pci === cell.pci && c.arfcn === cell.arfcn));
  if (declared) return { enodeb: declared.enodeb, how: "declared" };
  const owners = new Set(Object.values(learned).filter((l) => l.pci === cell.pci).map((l) => l.enodeb));
  return owners.size === 1 ? { enodeb: [...owners][0], how: "probable" } : null;
}

/** State of each site given the cells received now. */
export function matchSites(sites, learned, received) {
  const owned = received.map((c) => ({ ...c, id: identify(c, sites, learned) }));
  return sites.map((site) => {
    const cells = owned.filter((c) => c.id?.enodeb === site.enodeb);
    const known = site.cells.length > 0 || Object.values(learned).some((l) => l.enodeb === site.enodeb);
    let status = known ? "not received" : "unknown";
    if (cells.some((c) => c.connected)) status = "connected";
    else if (cells.some((c) => c.id.how !== "probable")) status = "received";
    else if (cells.length) status = "probable";
    return { ...site, status, received: cells };
  });
}
