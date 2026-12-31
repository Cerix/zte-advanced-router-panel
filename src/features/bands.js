import { get, send } from "../router/api.js";
import { ensureDeveloper } from "../router/auth.js";
import { SIGNAL_FIELDS } from "../router/fields.js";
import { sleep } from "../lib/poll.js";
import { storage } from "../lib/storage.js";
import { parseNrCells } from "../radio/cells.js";
import { ALL_LTE_MASK, ALL_NR_BANDS, decodeNrBands, encodeLteMask } from "../radio/bands.js";
import { ask, confirmAction } from "../ui/dialog.js";
import { toast } from "../ui/toast.js";

const NR_TYPES = { SA: "0", NSA: "1" };

export async function setNetworkMode(mode) {
  if (!mode) {
    const answer = await ask({
      title: "Custom network mode",
      text: "Examples: WL_AND_5G, LTE_AND_5G, Only_5G, Only_LTE, WCDMA_AND_LTE, Only_WCDMA, Only_GSM",
      fields: [{ name: "mode", label: "BearerPreference", value: "WL_AND_5G" }],
    });
    if (!answer || !answer.mode) return;
    mode = answer.mode;
  }
  await send("SET_BEARER_PREFERENCE", { BearerPreference: mode });
  toast(`Network mode: ${mode}`, "ok");
}

export const sendLteMask = (mask) =>
  send("BAND_SELECT", { is_gw_band: "0", gw_band_mask: "0", is_lte_band: "1", lte_band_mask: mask });

const sendNrBands = (kind, bands) =>
  send("WAN_PERFORM_NR5G_SANSA_BAND_LOCK", { nr5g_band_mask: bands.join(","), type: NR_TYPES[kind] });

export async function lockLteBands(bands) {
  await ensureDeveloper();
  await sendLteMask(encodeLteMask(bands));
  toast(`LTE locked to ${bands.map((b) => `B${b}`).join(" + ")}`, "ok");
}

const names = (bands) => bands.map((b) => `n${b}`).join(" + ");
const FIELDS = { SA: "nr5g_sa_band_lock", NSA: "nr5g_nsa_band_lock" };

/** Saves the current 5G locks, so that an experiment can be undone. */
async function rememberNr() {
  const d = await get(Object.values(FIELDS).join(","));
  storage.set("previous_nr", { SA: decodeNrBands(d[FIELDS.SA]), NSA: decodeNrBands(d[FIELDS.NSA]) });
}

/** Reports whether 5G comes up after a change. Runs in background. */
async function watch5g() {
  toast("Waiting for 5G… start a download or a speed test: in NSA it is often enabled only under traffic.", "info");
  await sleep(8000); // let the modem leave the old configuration
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    const d = await get(SIGNAL_FIELDS.join(",")).catch(() => ({}));
    const [cell] = parseNrCells(d);
    if (cell) {
      toast(`5G active on ${cell.band}: RSRP ${cell.rsrp[0] || "—"} dBm, SINR ${cell.sinr[0] || "—"} dB`, "ok");
      return;
    }
    await sleep(2000);
  }
  toast("No 5G within 90 seconds. LTE keeps working; you can restore the previous 5G lock.", "warn");
}

/** SA and NSA have separate locks. */
export async function lockNrBands(bands, kinds = ["SA", "NSA"]) {
  await ensureDeveloper();
  await rememberNr();
  for (const kind of kinds) await sendNrBands(kind, bands);
  toast(`5G locked to ${names(bands)} (${kinds.join(" + ")})`, "ok");
  watch5g();
}

export async function restoreNrBands() {
  const previous = storage.get("previous_nr");
  if (!previous) throw new Error("There is no previous 5G lock to restore");
  const label = (list) => (list.length ? names(list) : "all bands");
  if (!(await confirmAction("Restore the previous 5G lock?", `SA: ${label(previous.SA)}. NSA: ${label(previous.NSA)}.`, "Restore"))) return;
  await ensureDeveloper();
  await rememberNr();
  for (const kind of ["SA", "NSA"]) await sendNrBands(kind, previous[kind].length ? previous[kind] : ALL_NR_BANDS);
  toast("Previous 5G lock restored", "ok");
}

/** nr: list of 5G modes to unlock, e.g. ["NSA"]. */
export async function unlockBands({ lte = false, nr = [] }) {
  const what = [lte && "LTE", nr.length && `5G ${nr.join(" + ")}`].filter(Boolean).join(" and ");
  if (!(await confirmAction(`Remove the ${what} band lock?`, "The router will be free to use every supported band. The connection may drop for a few seconds."))) return;
  await ensureDeveloper();
  if (lte) await sendLteMask(ALL_LTE_MASK);
  if (nr.length) await rememberNr();
  // The stock page cannot send an empty list: "unlocked" means every band selected.
  for (const kind of nr) await sendNrBands(kind, ALL_NR_BANDS);
  toast(`${what} band lock removed`, "ok");
  if (nr.length) watch5g();
}
