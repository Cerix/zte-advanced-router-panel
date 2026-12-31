import { get, send } from "../router/api.js";
import { APN_ACTIVE_FIELDS, APN_FIELDS, hasV4, hasV6, isIPv4, isIPv6, parseActive, parseProfiles, saveParams } from "../router/apn.js";
import { sleep } from "../lib/poll.js";
import { storage } from "../lib/storage.js";
import { ask, confirmAction } from "../ui/dialog.js";
import { toast } from "../ui/toast.js";

const NAME = "PanelDNS"; // the user's own profiles are never modified
const MAX_PROFILES = 10; // limit of the stock page

async function read() {
  return { active: parseActive(await get(APN_ACTIVE_FIELDS.join(","))), profiles: parseProfiles(await get(APN_FIELDS.join(","))) };
}

export async function describeDns() {
  const { active } = await read();
  const text = (p) => (p.dnsMode === "manual" ? p.dns.filter(Boolean).join(", ") : "automatic");
  return { profile: active.name, v4: hasV4(active.pdp) ? text(active.v4) : "not used", v6: hasV6(active.pdp) ? text(active.v6) : "not used" };
}

const activate = ({ mode, index, pdp }) => send("APN_PROC_EX", mode === "auto" ? { apn_mode: "auto" }
  : { apn_mode: "manual", apn_action: "set_default", set_default_flag: "1", pdp_type: pdp, index: String(index) });

async function online(seconds) {
  await sleep(5000); // the old status lingers for a moment
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(2000)) {
    const { ppp_status: status = "" } = await get("ppp_status").catch(() => ({}));
    if (/(^|_)connected$/.test(status)) return true;
  }
  return false;
}

export async function setDns(label, dns) {
  const { active, profiles } = await read();
  if (!active.v4.apn && !active.v6.apn) throw new Error("Could not read the current APN: DNS not changed");
  if (!hasV6(active.pdp) && !dns.v4[0]) throw new Error("This connection is IPv4 only: enter an IPv4 DNS");
  if (!hasV4(active.pdp) && !dns.v6[0]) throw new Error("This connection is IPv6 only: enter an IPv6 DNS");
  if (!(await confirmAction(`Use ${label} DNS?`,
    `A separate APN profile "${NAME}" is created with the settings of "${active.name}" and the new DNS. ` +
    "The connection restarts; if it does not come back the previous profile is restored."))) return false;

  const mine = profiles.find((p) => p.name === NAME);
  const inUse = active.mode === "manual" && active.name === NAME;
  if (!mine && profiles.length >= MAX_PROFILES) throw new Error("No room for another APN profile: delete one first");
  const index = mine ? mine.index : profiles.length ? profiles[profiles.length - 1].index + 1 : 0;
  const before = profiles.find((p) => p.name === active.name);
  if (active.mode === "manual" && !before) throw new Error("The active APN profile is not in the list: DNS not changed");
  const previous = inUse ? storage.get("previous_apn") : { mode: active.mode, name: active.name, index: before?.index, pdp: active.pdp };
  // When only the DNS of our own profile changes, going back means its old DNS.
  const undo = inUse ? { save: saveParams({ ...active, index }, { v4: active.v4.dns, v6: active.v6.dns }), target: { mode: "manual", index, pdp: active.pdp } }
    : { target: previous };

  await send("APN_PROC_EX", saveParams({ ...active, name: NAME, index }, dns));
  const saved = (await read()).profiles.find((p) => p.name === NAME);
  const ok = saved && saved.index === index && (!hasV4(active.pdp) || saved.v4.dns[0] === (dns.v4[0] || "")) &&
    (!hasV6(active.pdp) || saved.v6.dns[0].toLowerCase() === (dns.v6[0] || "").toLowerCase());
  if (!ok) {
    if (undo.save) await send("APN_PROC_EX", undo.save);
    throw new Error("The router did not store the profile as expected: it was not activated");
  }
  storage.set("previous_apn", previous);
  toast("Restarting the connection with the new DNS…", "info");
  let failure = "";
  try {
    await activate({ mode: "manual", index, pdp: active.pdp });
    if (await online(60)) {
      toast(`${label} DNS active`, "ok");
      return true;
    }
    failure = "the connection did not come back";
  } catch (err) {
    failure = err.message;
  }
  if (undo.save) await send("APN_PROC_EX", undo.save);
  await activate(undo.target);
  throw new Error(`Previous APN profile restored: ${failure}`);
}

export async function customDns() {
  const answer = await ask({
    title: "Custom DNS",
    text: "Leave the IPv6 fields empty to keep the operator's IPv6 DNS.",
    fields: [
      { name: "a", label: "IPv4 primary", placeholder: "192.168.192.10" }, { name: "b", label: "IPv4 secondary (optional)" },
      { name: "c", label: "IPv6 primary (optional)" }, { name: "d", label: "IPv6 secondary (optional)" }],
    confirmLabel: "Next",
  });
  if (!answer) return false;
  const v4 = [answer.a, answer.b].filter(Boolean);
  const v6 = [answer.c, answer.d].filter(Boolean);
  if (!v4.length && !v6.length) throw new Error("Enter at least one DNS server");
  if (!v4.every(isIPv4)) throw new Error("Invalid IPv4 address");
  if (!v6.every(isIPv6)) throw new Error("Invalid IPv6 address");
  return setDns("custom", { v4, v6 });
}

export async function automaticDns() {
  const { active, profiles } = await read();
  if (active.name !== NAME) throw new Error("The DNS set by this panel is not in use");
  const previous = storage.get("previous_apn");
  const target = previous?.mode === "auto" ? previous : profiles.find((p) => p.name === previous?.name && p.name !== NAME);
  if (!target) throw new Error("The previous APN profile is unknown: choose it in the APN page and press Set as default");
  if (!(await confirmAction("Go back to the previous DNS?", `The APN profile "${previous.name}" becomes active again and the connection restarts.`))) return false;
  await activate({ mode: previous.mode, index: target.index, pdp: target.pdp });
  toast((await online(60)) ? "Previous DNS restored" : "Profile restored, but the connection is not up yet", "ok");
  return true;
}
