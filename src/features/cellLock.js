import { send } from "../router/api.js";
import { state } from "../state.js";
import { parseLteCells, parseNrCells } from "../radio/cells.js";
import { defaultScs } from "../radio/bands.js";
import { ask, confirmAction } from "../ui/dialog.js";
import { offerReboot, rebootNow } from "./system.js";

const inRange = (v, min, max) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max;

export async function lockLteCell() {
  const [cell] = parseLteCells(state.signal);
  const answer = await ask({
    title: "Lock LTE cell",
    text: "Defaults to the connected cell. If it becomes unreachable the router stays without service until you unlock it.",
    fields: [
      { name: "pci", label: "PCI (0-503)", value: cell?.pci ?? "" },
      { name: "earfcn", label: "EARFCN", value: cell?.arfcn ?? "" },
    ],
    confirmLabel: "Lock",
    danger: true,
  });
  if (!answer) return;
  if (!inRange(answer.pci, 0, 503)) throw new Error("PCI must be between 0 and 503");
  if (!inRange(answer.earfcn, 0, 68935)) throw new Error("EARFCN must be between 0 and 68935");
  await send("LTE_LOCK_CELL_SET", { lte_pci_lock: answer.pci, lte_earfcn_lock: answer.earfcn });
  await offerReboot("LTE cell lock set");
}

export async function forceCell(cell) {
  const text = `PCI ${cell.pci}, EARFCN ${cell.arfcn}. The router reboots to apply it. ` + (cell.sameCarrier
    ? "The router has already used this frequency, so it should belong to your operator."
    : "WARNING: the router has never used this frequency, so it may belong to another operator. In that case you get no service until you remove the cell lock.");
  if (!(await confirmAction("Force connection to this cell?", text, "Lock and reboot"))) return;
  await send("LTE_LOCK_CELL_SET", { lte_pci_lock: cell.pci, lte_earfcn_lock: cell.arfcn });
  await rebootNow();
}

export async function unlockLteCell() {
  if (!(await confirmAction("Remove the LTE cell lock?", "The router will choose the cell by itself."))) return;
  await send("LTE_LOCK_CELL_SET", { lte_pci_lock: "", lte_earfcn_lock: "" });
  await offerReboot("LTE cell lock removed");
}

export async function lockNrCell() {
  const [cell] = parseNrCells(state.signal);
  const band = (cell?.band || "").replace(/\D/g, "");
  const answer = await ask({
    title: "Lock 5G cell",
    text: "Defaults to the connected cell. Check the SCS: usually 30 kHz on n38/n40/n77/n78, 15 kHz on n1/n3/n7/n28.",
    fields: [
      { name: "pci", label: "PCI (0-1007)", value: cell?.pci ?? "" },
      { name: "arfcn", label: "ARFCN", value: cell?.arfcn ?? "" },
      { name: "band", label: "Band", value: band },
      { name: "scs", label: "SCS (15/30/60/120)", value: band ? defaultScs(band) : "" },
    ],
    confirmLabel: "Lock",
    danger: true,
  });
  if (!answer) return;
  if (!inRange(answer.pci, 0, 1007)) throw new Error("PCI must be between 0 and 1007");
  if (!inRange(answer.arfcn, 1, 3279165)) throw new Error("Invalid ARFCN");
  if (!inRange(answer.band, 1, 261)) throw new Error("Invalid band");
  if (!["15", "30", "60", "120"].includes(answer.scs)) throw new Error("SCS must be 15, 30, 60 or 120");
  await send("NR5G_LOCK_CELL_SET", { nr5g_cell_lock: [answer.pci, answer.arfcn, answer.band, answer.scs].join(",") });
  await offerReboot("5G cell lock set");
}

export async function unlockNrCell() {
  if (!(await confirmAction("Remove the 5G cell lock?", "The router will choose the cell by itself."))) return;
  // Same value sent by the "unlock" button of the firmware's Network Debug page.
  await send("NR5G_LOCK_CELL_SET", { nr5g_cell_lock: "1,1,1,1" });
  await offerReboot("5G cell lock removed");
}
