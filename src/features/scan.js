import { CFG } from "../config.js";
import { get } from "../router/api.js";
import { sleep } from "../lib/poll.js";
import { isOwnArfcn } from "./sites.js";
import { networkFlags, parseCellId, parseNeighbors } from "../radio/cells.js";

let running = null;

export const isScanning = () => running !== null;
export const stopScan = () => { running = null; };

/** The router rotates its neighbour list, so collect it for a while and merge. */
export async function scan(onUpdate) {
  if (running) return null;
  const token = (running = {});
  const found = new Map();
  const steps = Math.ceil(CFG.scanTotalTime / CFG.scanInterval);
  const list = () => [...found.values()].sort((a, b) => (parseFloat(b.rsrp) || -999) - (parseFloat(a.rsrp) || -999));
  try {
    for (let i = 0; i <= steps && running === token; i++) {
      if (i) await sleep(CFG.scanInterval);
      if (running !== token) break;
      const d = await get("ngbr_cell_info,cell_id,wan_active_channel,lte_pci,lte_rsrp_1,lte_rsrq,network_type");
      const mainArfcn = Number(d.wan_active_channel);
      if (networkFlags(d.network_type).lte) {
        for (const c of parseNeighbors(d.ngbr_cell_info)) {
          found.set(`${c.pci}:${c.arfcn}`, { ...c, sameCarrier: isOwnArfcn(c.arfcn) });
        }
        const pci = parseInt(d.lte_pci, 16);
        for (const c of found.values()) c.connected = false;
        if (!Number.isNaN(pci) && mainArfcn) {
          found.set(`${pci}:${mainArfcn}`, {
            pci, arfcn: mainArfcn, rsrp: d.lte_rsrp_1, rsrq: d.lte_rsrq,
            enodeb: parseCellId(d.cell_id)?.enodeb, connected: true, sameCarrier: true,
          });
        }
      }
      onUpdate(list(), Math.round((i / steps) * 100));
    }
    return list();
  } finally {
    if (running === token) running = null;
  }
}
