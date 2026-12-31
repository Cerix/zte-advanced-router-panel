// Tweaks to the router's own pages.
import { toast } from "../ui/toast.js";
import { storage } from "../lib/storage.js";
import { CFG } from "../config.js";

/** Pages that exist in the firmware but have no menu entry (or a well hidden one). */
export const HIDDEN_PAGES = [
  ["network_lock", "Network debug"],
  ["network_info", "Network info"],
  ["net_select", "Network selection"],
  ["ping_log", "Ping / tools"],
  ["restart_schedule", "Reboot schedule"],
  ["ipa_settings", "IP accelerator"],
  ["vpn_client", "VPN client"],
  ["static_router", "Static routes"],
  ["vlan_tag", "VLAN tag"],
  ["tr069config", "TR-069"],
  ["developer_login", "Developer options"],
];

/**
 * With SHOW_APN_DNS off, the APN page not only hides the DNS fields: it always
 * saves "auto". Flipping the firmware's own flag shows them and makes them work.
 */
export function enableApnDns() {
  return new Promise((resolve) => {
    if (typeof window.require !== "function") return resolve(false);
    window.require(["config/config"], (config) => {
      config.SHOW_APN_DNS = true;
      resolve(true);
    }, () => resolve(false));
  });
}

export async function openApn() {
  const ok = await enableApnDns();
  // The page reads the flag when it opens: leave it first if it is already there.
  if (location.hash === "#apn_setting") {
    location.hash = "#home";
    await new Promise((r) => setTimeout(r, 600));
  }
  location.hash = "#apn_setting";
  toast(ok ? "APN page opened with DNS fields enabled" : "APN page opened, but DNS fields could not be enabled", ok ? "ok" : "warn");
}

export const hiddenShown = () => storage.get("show_hidden", CFG.showHiddenDefault);

/** Pure CSS (see styles.css), so it follows page changes and is fully reversible. */
export function applyHidden(on = hiddenShown()) {
  storage.set("show_hidden", on);
  document.documentElement.classList.toggle("zte_show_hidden", on);
}
