import { get, send } from "../router/api.js";
import { confirmAction } from "../ui/dialog.js";
import { toast } from "../ui/toast.js";
import { sleep } from "../lib/poll.js";

export async function rebootNow() {
  await send("REBOOT_DEVICE").catch((err) => {
    // The router may drop the connection before answering.
    if (!(err instanceof TypeError) && err.name !== "TimeoutError") throw err;
  });
  toast("Router rebooting…", "warn");
}

export async function reboot() {
  if (await confirmAction("Reboot the router?", "The connection drops for a couple of minutes.", "Reboot")) await rebootNow();
}

export async function offerReboot(message) {
  if (await confirmAction(message, "A reboot may be needed to apply it. Reboot now?", "Reboot")) await rebootNow();
}

export async function setBridge(on) {
  const text = on
    ? "The router stops routing: this page may become unreachable until you disable bridge mode or reset the router. It reboots now."
    : "The router goes back to normal routing and reboots now.";
  if (!(await confirmAction(`${on ? "Enable" : "Disable"} bridge mode?`, text))) return;
  await send("OPERATION_MODE", { opMode: on ? "LTE_BRIDGE" : "PPP", ethernet_port_specified: "1" });
  await rebootNow();
}

export async function setArpProxy(on) {
  if (!(await confirmAction(`${on ? "Enable" : "Disable"} ARP proxy?`, "The router reboots to apply it."))) return;
  await send("ARP_PROXY_SWITCH", { arp_proxy_switch: on ? "1" : "0" });
  await rebootNow();
}

export async function resetTraffic() {
  if (!(await confirmAction("Reset traffic counters?", "Session and monthly statistics are cleared."))) return;
  await send("RESET_DATA_COUNTER");
  toast("Traffic counters reset", "ok");
}

export async function testConnection() {
  const start = performance.now();
  await get("loginfo");
  toast(`Router OK: ${Math.round(performance.now() - start)} ms`, "ok");
}

/** Drops and restores the data connection, without rebooting. */
export async function reconnectWan() {
  if (!(await confirmAction("Reconnect the mobile network?",
    "Internet drops for 10-20 seconds. The modem gets a new IP and may attach to another cell."))) return;
  await send("DISCONNECT_NETWORK");
  toast("Disconnecting…", "warn");
  for (let i = 0; i < 15; i++) {
    await sleep(1000);
    const { ppp_status: status } = await get("ppp_status").catch(() => ({}));
    if (status === "ppp_disconnected") break;
  }
  // Leaving the user offline is the worst outcome, so insist.
  for (let attempt = 1; ; attempt++) {
    try {
      await send("CONNECT_NETWORK");
      toast("Reconnecting…", "ok");
      return;
    } catch (err) {
      if (attempt === 3) throw new Error(`Reconnect failed, use Connect in the router home page (${err.message})`);
      await sleep(3000);
    }
  }
}
