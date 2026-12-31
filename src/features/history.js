import { CFG } from "../config.js";
import { parseLteCells, parseNrCells } from "../radio/cells.js";

export const samples = [];
const value = (v) => (Number.isNaN(parseFloat(v)) ? null : parseFloat(v));

export function record(signal, time = Date.now()) {
  const [lte] = parseLteCells(signal);
  const [nr] = parseNrCells(signal);
  samples.push({
    time,
    type: signal.network_type || "",
    lteCell: lte ? `${lte.band}/${lte.pci}` : "",
    nrCell: nr ? `${nr.band}/${nr.pci}` : "",
    lteRsrp: value(lte?.rsrp[0]),
    nrRsrp: value(nr?.rsrp[0]),
    lteSinr: value(lte?.sinr[0]),
    nrSinr: value(nr?.sinr[0]),
  });
  if (samples.length > CFG.historySamples) samples.splice(0, samples.length - CFG.historySamples);
}

export function toCsv(rows = samples) {
  const cols = ["type", "lteCell", "lteRsrp", "lteSinr", "nrCell", "nrRsrp", "nrSinr"];
  return [["time", ...cols].join(","),
    ...rows.map((s) => [new Date(s.time).toISOString(), ...cols.map((c) => s[c] ?? "")].join(","))].join("\n");
}
