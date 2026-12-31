import { state } from "../state.js";
import { describeBands, parseCellId, parseLteCells, parseNrCells } from "../radio/cells.js";

/** Plain-text report meant for forums: it deliberately leaves out IP, IMEI and IMSI. */
export function signalReport(d = state.signal) {
  const lte = parseLteCells(d);
  const nr = parseNrCells(d);
  const id = parseCellId(d.cell_id);
  const line = (label, c) =>
    `${label} ${c.band} | RSRP ${c.rsrp[0] || "—"} dBm | RSRQ ${c.rsrq || "—"} dB | SINR ${c.sinr[0] || "—"} dB | ` +
    `BW ${c.bandwidth || "—"} MHz | ARFCN ${c.arfcn || "—"} | PCI ${c.pci ?? "—"}`;
  return [
    `=== ZTE signal report, ${new Date().toLocaleString()} ===`,
    `Provider: ${d.network_provider_fullname || "—"} (${d.rmcc || "?"}-${d.rmnc || "?"})`,
    `Network: ${d.network_type || "—"}`,
    `Bands: ${describeBands([...lte, ...nr]) || "—"}`,
    `eNodeB / sector: ${id ? `${id.enodeb} / ${id.sector}` : "—"}`,
    ...lte.map((c, i) => line(i ? `LTE SCell ${i}` : "LTE PCell", c)),
    ...nr.map((c, i) => line(i ? `NR SCell ${i}` : "NR PCell", c)),
  ].join("\n");
}
