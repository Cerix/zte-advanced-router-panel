// Pure parsers: router fields in, plain objects out.
import { decodeNrBands, isNrLocked } from "./bands.js";

const UMTS = /^(UMTS|HSPA\+?|HSDPA|HSUPA|DC|DC-HSPA\+?|WCDMA|TDSCDMA|CDMA.*|EVDO.*)$/i;
const LTE = /^(LTE|LTE_CA|LTE_A|LTE-NSA|ENDC|EN-DC)$/i;

/** LTE-NSA = LTE anchor that supports 5G, but with no 5G leg connected. */
export function networkFlags(type = "") {
  const endc = /^(ENDC|EN-DC)$/i.test(type);
  const sa = /^SA$/i.test(type);
  return { umts: UMTS.test(type), lte: LTE.test(type), sa, nsa: endc, nr: sa || endc };
}

const hex = (v) => (/^[0-9a-f]+$/i.test(v || "") ? parseInt(v, 16) : null);
const dec = (v) => (/^\d+$/.test(v || "") ? Number(v) : null);
const mhz = (v) => (v || "").replace(/MHz/i, "").replace(/\.0+$/, "").trim();
/** Blanks the firmware's "no measurement" placeholders. */
const reading = (v, ...invalid) => (v === undefined || invalid.includes(v) ? "" : v);
const nrBand = (v) => {
  const n = String(v || "").replace(/[^0-9]/g, "");
  return n && !String(v).includes("-") ? `n${n}` : "n??";
};

/** The router reports cell_id in hex: ECI (28 bit) = eNodeB (20 bit) + sector (8 bit). */
export function parseCellId(cellId) {
  const eci = hex(cellId);
  return eci ? { eci, enodeb: Math.floor(eci / 256), sector: eci % 256 } : null;
}

/** lte_pci is hex, but the PCIs inside the CA and neighbour lists are decimal. */
export function parseLteCells(d) {
  if (!networkFlags(d.network_type).lte) return [];
  // The lte_ca_* fields keep their old values when aggregation ends: the active band wins.
  const active = /LTE BAND (\d+)/i.exec(d.wan_active_band || "")?.[1];
  const caBand = (d.lte_ca_pcell_band || "").replace(/\D/g, "");
  const stale = Boolean(active && caBand && active !== caBand);
  const cells = [{
    pci: hex(d.lte_pci),
    band: `B${active || caBand || (d.lte_band || d.wan_active_band || "").replace(/\D/g, "") || "??"}`,
    arfcn: d.wan_active_channel || d.lte_ca_pcell_freq || "",
    bandwidth: mhz((!stale && d.lte_ca_pcell_bandwidth) || d.bandwidth),
    rssi: d.lte_rssi || "",
    rsrp: [d.lte_rsrp_1 || d.lte_rsrp, d.lte_rsrp_2, d.lte_rsrp_3, d.lte_rsrp_4].map((v) => v || ""),
    sinr: [d.lte_snr_1 || d.lte_snr, d.lte_snr_2, d.lte_snr_3, d.lte_snr_4].map((v) => v || ""),
    rsrq: d.lte_rsrq || "",
  }];
  if (stale || d.wan_lte_ca === "ca_deconfigured") return cells;
  const signals = (d.lte_multi_ca_scell_sig_info || "").split(";").filter(Boolean);
  (d.lte_multi_ca_scell_info || "").split(";").filter(Boolean).forEach((entry, i) => {
    const p = entry.split(",");
    if (p.length < 6) return;
    const [rsrp, rsrq, sinr] = (signals[i] || "").split(",");
    cells.push({
      pci: dec(p[1]),
      band: `B${p[3]}`,
      arfcn: p[4],
      bandwidth: mhz(p[5]),
      rssi: "",
      rsrp: [reading(rsrp, "-44.0")],
      sinr: [reading(sinr)],
      rsrq: reading(rsrq),
    });
  });
  return cells;
}

/** nr_multi_ca_scell_info: "idx,pci,?,band,arfcn,bw,?,rsrp,rsrq,sinr;..." */
export function parseNrCells(d) {
  const flags = networkFlags(d.network_type);
  if (!flags.nr) return [];
  const cells = [{
    pci: hex(d.nr5g_pci),
    band: nrBand(d.nr_ca_pcell_band || (flags.nsa && d.nr5g_action_nsa_band) || d.nr5g_action_band),
    arfcn: d.nr_ca_pcell_freq || d.nr5g_action_channel || "",
    bandwidth: mhz(flags.nsa ? d.nr5g_nsa_bandwidth : d.bandwidth),
    rsrp: [d["5g_rx0_rsrp"] || d.Z5g_rsrp || "", d["5g_rx1_rsrp"] || ""],
    sinr: [reading(d.Z5g_SINR, "-20.0", "-3276.8")],
    rsrq: d.Z5g_rsrq || "",
  }];
  // The router may keep listing carriers excluded by the active band lock.
  const lock = flags.nsa ? d.nr5g_nsa_band_lock : d.nr5g_sa_band_lock;
  const allowed = isNrLocked(lock) ? decodeNrBands(lock) : null;
  for (const entry of (d.nr_multi_ca_scell_info || "").split(";").filter(Boolean)) {
    const p = entry.split(",");
    if (p.length < 6) continue;
    const band = nrBand(p[3]);
    if (allowed && !allowed.includes(Number(band.slice(1)))) continue;
    cells.push({
      pci: p[1],
      band,
      arfcn: p[4],
      bandwidth: mhz(p[5]),
      rsrp: [reading(p[7])],
      sinr: [reading(p[9], "0.0")],
      rsrq: reading(p[8]),
    });
  }
  return cells;
}

/** ngbr_cell_info: "earfcn,pci,rsrq,rsrp,rssi;..." with decimal PCI; it includes the connected cell. */
export function parseNeighbors(raw) {
  return (raw || "").split(";").filter(Boolean).flatMap((entry) => {
    const [arfcn, pci, rsrq, rsrp] = entry.split(",");
    const n = dec(pci);
    return arfcn && n !== null ? [{ arfcn: Number(arfcn), pci: n, rsrq, rsrp }] : [];
  });
}

export const describeBands = (cells) =>
  cells.map((c) => c.band + (c.bandwidth ? ` (${c.bandwidth} MHz)` : "")).join(" + ");

/** 5G "1,1,1,1" is what the firmware writes to clear the lock. */
export const isNrCellLocked = (v) => Boolean(v) && !/^[0,]*$/.test(v) && v !== "1,1,1,1";
export const isLteCellLocked = (d) => Boolean(d.lte_pci_lock && d.lte_earfcn_lock && d.lte_earfcn_lock !== "0");

const level = (good, fair) => (v) => {
  const n = parseFloat(v);
  return Number.isNaN(n) ? "" : n >= good ? "good" : n >= fair ? "warn" : "bad";
};
export const rsrpLevel = level(-80, -100);
export const sinrLevel = level(20, 10);
