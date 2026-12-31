// The firmware cannot be told to avoid a cell. Allowing one band at a time forces the
// modem to leave the usual cell, so observe() can learn the others. Bands are used
// instead of cell locks because the firmware warns those may be unrecoverable.
import { get } from "../router/api.js";
import { ensureDeveloper } from "../router/auth.js";
import { sleep } from "../lib/poll.js";
import { storage } from "../lib/storage.js";
import { ALL_LTE_MASK, decodeLteMask, encodeLteMask, isLteLocked } from "../radio/bands.js";
import { confirmAction } from "../ui/dialog.js";
import { sendLteMask } from "./bands.js";
import { connectedCell } from "./sites.js";

const DEFAULT_BANDS = [1, 3, 7, 8, 20, 28];
const BAND_TIMEOUT = 35000;
const ORPHAN_AFTER = 60000;
const KEY = "restore_lte_mask";

let running = false;
let cancelled = false;
export const isExploring = () => running;
export const cancelExplore = () => { cancelled = true; };

const warnBeforeLeaving = (e) => e.preventDefault();

async function restore(mask) {
  let error;
  for (let i = 0; i < 4; i++) {
    try {
      await ensureDeveloper();
      await sendLteMask(mask);
      const { lte_band_lock: now } = await get("lte_band_lock");
      if (decodeLteMask(now).join() === decodeLteMask(mask).join() || (!isLteLocked(mask) && !isLteLocked(now))) {
        storage.remove(KEY);
        return;
      }
      error = new Error("the router kept another value");
    } catch (err) {
      error = err;
    }
    await sleep(3000);
  }
  throw new Error(`Original LTE bands NOT restored: set ${decodeLteMask(mask).map((b) => `B${b}`).join("+")} by hand (${error.message})`);
}

/** Tries each allowed band in turn and always puts the original bands back. */
export async function explore(onProgress) {
  if (running) return null;
  if (storage.get(KEY)) throw new Error("Another exploration is running or was interrupted: reload the page");
  const { lte_band_lock: before } = await get("lte_band_lock");
  const original = isLteLocked(before) ? encodeLteMask(decodeLteMask(before)) : ALL_LTE_MASK;
  const bands = isLteLocked(before) ? decodeLteMask(before) : DEFAULT_BANDS;
  if (!(await confirmAction("Explore the other cells?",
    `The router is limited to one band at a time (${bands.map((b) => `B${b}`).join(", ")}), then the current bands are restored. ` +
    `Internet will drop or slow down for up to ${Math.ceil((bands.length * BAND_TIMEOUT) / 60000)} minutes. Keep this page open.`, "Explore"))) return null;

  await ensureDeveloper();
  running = true;
  cancelled = false;
  addEventListener("beforeunload", warnBeforeLeaving);
  const found = [];
  const remember = () => storage.set(KEY, { mask: original, time: Date.now() });
  try {
    for (const band of bands) {
      if (cancelled) break;
      onProgress(`Trying B${band}…`);
      remember();
      await sendLteMask(encodeLteMask([band]));
      const deadline = Date.now() + BAND_TIMEOUT;
      while (Date.now() < deadline && !cancelled) {
        await sleep(1000);
        remember();
        const cell = connectedCell();
        if (cell?.band === `B${band}`) {
          found.push(cell);
          break;
        }
      }
    }
  } finally {
    onProgress("Restoring the original bands…");
    try {
      await restore(original);
    } finally {
      running = false;
      removeEventListener("beforeunload", warnBeforeLeaving);
    }
  }
  return { found, tried: bands.length, cancelled };
}

/** If the page was closed halfway, the router is still limited to one band: offer to fix it. */
export async function recoverInterrupted() {
  let pending = storage.get(KEY);
  // A recent timestamp means that another tab is still exploring.
  while (pending && Date.now() - pending.time < ORPHAN_AFTER) {
    await sleep(5000);
    if (running) return;
    pending = storage.get(KEY);
  }
  if (!pending) return;
  if (await confirmAction("Restore the LTE bands?",
    "An exploration was interrupted and the router may still be limited to a single band.", "Restore")) await restore(pending.mask);
  else storage.remove(KEY);
}
