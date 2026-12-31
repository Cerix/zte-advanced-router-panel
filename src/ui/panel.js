import { CFG } from "../config.js";
import { byId, copyText, downloadText, h, setText } from "../lib/dom.js";
import { storage } from "../lib/storage.js";
import { COMMON_LTE_BANDS, COMMON_NR_BANDS, parseBandList } from "../radio/bands.js";
import * as auth from "../router/auth.js";
import * as bands from "../features/bands.js";
import * as cellLock from "../features/cellLock.js";
import * as system from "../features/system.js";
import { HIDDEN_PAGES, applyHidden, hiddenShown, openApn } from "../features/pages.js";
import { isScanning, scan, stopScan } from "../features/scan.js";
import { samples, toCsv } from "../features/history.js";
import { listSms, markSmsRead } from "../features/sms.js";
import { listClients } from "../features/clients.js";
import { automaticDns, customDns, describeDns, setDns } from "../features/dns.js";
import { createBackup, parseBackup, restoreBackup } from "../features/backup.js";
import { DNS_PRESETS } from "../router/apn.js";
import { confirmAction } from "./dialog.js";
import { signalReport } from "../features/report.js";
import { rsrpLevel } from "../radio/cells.js";
import { sitesSection } from "./sitesSection.js";
import { button, buttons, note, section, table } from "./widgets.js";
import { createChart } from "./chart.js";
import { toast } from "./toast.js";
import css from "./styles.css";

const row = (label, id) => h("div", { class: "zte_row", id: `${id}_row` }, h("span", {}, label), h("span", { id }, "—"));

function bandPicker({ prefix, common, max, lock, unlock, extra: control }) {
  const chosen = new Set();
  const chips = h("div", { class: "zte_chips" }, common.map((b) =>
    h("button", { type: "button", class: "zte_chip", "aria-pressed": "false", onclick: (e) => {
      if (!chosen.delete(b)) chosen.add(b);
      e.currentTarget.setAttribute("aria-pressed", String(chosen.has(b)));
    } }, prefix + b)));
  const other = h("input", { type: "text", placeholder: "others, e.g. 5+26", style: "width:120px", "aria-label": "Other bands" });
  chips.append(other, ...(control ? [control] : []));
  return [chips, buttons(
    button("🔒 Lock selected bands", async () => {
      const extra = other.value.trim() ? parseBandList(other.value, max) : [];
      if (!extra) throw new Error(`Invalid band list: use numbers up to ${max}, e.g. 1+3+7`);
      const list = [...new Set([...chosen, ...extra])].sort((a, b) => a - b);
      if (!list.length) throw new Error("Select at least one band");
      await lock(list);
    }),
    button("🔓 Unlock", unlock, "danger"))];
}

function scanSection() {
  const status = h("p", { class: "zte_note" }, "Collects the cells seen by the router for 18 seconds. The router does not report the eNodeB of neighbours.");
  const out = h("div");
  const draw = (cells) => out.replaceChildren(table(["RSRP", "PCI", "EARFCN", "RSRQ", ""], cells.map((c) => [
    h("b", { class: rsrpLevel(c.rsrp) }, c.rsrp || "—"), c.pci, c.arfcn, c.rsrq,
    c.connected ? `★ eNodeB ${c.enodeb ?? "?"}` : button(c.sameCarrier ? "Force" : "⚠ Force", () => cellLock.forceCell(c)),
  ])));
  return [status, buttons(
    button("🔍 Start scan", async () => {
      const cells = await scan((list, pct) => { status.textContent = `Scanning… ${pct}%`; draw(list); });
      if (cells) status.textContent = `Scan finished: ${cells.length} cells`;
    }),
    h("button", { type: "button", class: "zte_btn", onclick: () => isScanning() && stopScan() }, "⏹ Stop")), out];
}

function historySection() {
  const series = (kind) => [
    { key: `lte${kind}`, label: "LTE", color: "--s1" }, { key: `nr${kind}`, label: "5G", color: "--s2" }];
  const charts = [
    createChart({ title: "RSRP", unit: "dBm", step: 10, series: series("Rsrp") }),
    createChart({ title: "SINR", unit: "dB", step: 10, series: series("Sinr") }),
  ];
  const el = section("Signal history", [
    charts.map((c) => c.node),
    buttons(button("⬇ Export CSV", () => {
      if (!samples.length) throw new Error("No samples yet");
      downloadText(`zte-signal-${new Date().toISOString().slice(0, 19).replace(/:/g, "")}.csv`, toCsv(), "text/csv");
    }), button("Clear", () => { samples.length = 0; charts.forEach((c) => c.update([])); })),
  ]);
  return { el, update: () => el.open && charts.forEach((c) => c.update(samples)) };
}

/** Section whose content is fetched on opening or on request. */
function loadable(title, load) {
  const out = h("div", {}, note("Press Refresh to load."));
  const refresh = button("↻ Refresh", async () => { out.replaceChildren(...[await load(() => refresh.click())].flat()); }, "full");
  return section(title, [out, buttons(refresh)], { open: false, onOpen: () => refresh.click() });
}

const smsSection = () => loadable("SMS inbox", async (reload) => {
  const list = await listSms();
  if (!list.length) return note("No messages.");
  return h("div", { class: "zte_scroll" }, list.map((m) => h("div", { class: "zte_sms" },
    h("b", {}, `${m.unread ? "● " : ""}${m.from}`), " ", h("small", {}, m.date),
    h("p", {}, m.text),
    m.unread && button("Mark as read", async () => { await markSmsRead(m.id); reload(); }))));
});

const clientsSection = () => loadable("Connected devices", async () => {
  const list = await listClients();
  return list.length ? table(["Name", "IP", "MAC", "Link"], list.map((c) => [c.name || "—", c.ip, c.mac, c.link])) : note("No devices reported.");
});

function dnsSection() {
  const refresh = async () => {
    const d = await describeDns();
    setText("dns_profile", d.profile);
    setText("dns_v4", d.v4);
    setText("dns_v6", d.v6);
  };
  const action = (label, fn, cls) => button(label, async () => {
    try {
      await fn();
    } finally {
      await refresh().catch(() => {});
    }
  }, cls);
  return section("DNS & APN", [
    row("APN profile", "dns_profile"), row("IPv4 DNS", "dns_v4"), row("IPv6 DNS", "dns_v6"),
    buttons(Object.entries(DNS_PRESETS).map(([name, dns]) => action(name, () => setDns(name, dns))),
      action("✏ Custom…", customDns), action("↩ Previous DNS", automaticDns), button("⚙ Open APN page", openApn, "full")),
    note("Devices or browsers with their own DNS settings ignore this one."),
  ], { open: false, onOpen: () => refresh().catch((err) => toast(err.message, "error")) });
}

function backupButtons() {
  const file = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: async () => {
    const [chosen] = file.files;
    file.value = "";
    if (!chosen) return;
    try {
      const data = parseBackup(await chosen.text());
      if (!(await confirmAction("Import this backup?", `${data.sites.length} eNodeB and ${Object.keys(data.learned).length} learned cells are merged with the current ones. The page reloads.`, "Import"))) return;
      restoreBackup(data);
      location.reload();
    } catch (err) {
      toast(err.message, "error");
    }
  } });
  return [h("h4", {}, "Backup"), note("eNodeB list, learned cells and preferences. No password, but it reveals your area: keep it private."),
    buttons(button("⬇ Export backup", () => downloadText(`zte-panel-backup-${new Date().toISOString().slice(0, 10)}.json`, createBackup(), "application/json")),
      button("⬆ Import backup…", () => file.click())), file];
}

function advanced() {
  const label = () => `👁 Hidden elements: ${hiddenShown() ? "ON" : "OFF"}`;
  const saved = () => (auth.hasSavedPassword() ? "🔑 Forget password" : "🔑 Auto login…");
  return [buttons(
    button("Bridge ON", () => system.setBridge(true)), button("Bridge OFF", () => system.setBridge(false)),
    button("ARP proxy ON", () => system.setArpProxy(true)), button("ARP proxy OFF", () => system.setArpProxy(false)),
    button(label(), (el) => { applyHidden(!hiddenShown()); el.textContent = label(); }),
    button(saved(), async (el) => {
      if (auth.hasSavedPassword()) {
        auth.forgetPassword();
        toast("Saved password removed", "ok");
      } else if (await auth.savePassword()) toast("Automatic login enabled", "ok");
      el.textContent = saved();
    }),
    button("🛠 Developer login", async () => { await auth.ensureDeveloper(); toast("Developer session ready", "ok"); }),
    button("📋 Copy signal report", async () => {
      if (!(await copyText(signalReport()))) throw new Error("Copy blocked by the browser");
      toast("Report copied", "ok");
    }),
    button("🔄 Reboot router", system.reboot, "danger full")),
  backupButtons(),
  h("h4", {}, "Hidden router pages"),
  h("div", { class: "zte_btns" }, HIDDEN_PAGES.map(([hash, name]) => h("a", { class: "zte_btn", href: `#${hash}` }, name)))];
}

const setDark = (on) => {
  storage.set("dark", on);
  document.documentElement.classList.toggle("zte_dark", on);
};

function makeDraggable(panel, header) {
  const place = (left, top) => {
    // Keep the header reachable even if the window got smaller.
    panel.style.left = `${Math.max(0, Math.min(left, innerWidth - 80))}px`;
    panel.style.top = `${Math.max(0, Math.min(top, innerHeight - 40))}px`;
  };
  const saved = storage.get("position");
  if (saved) place(saved.left, saved.top);
  addEventListener("resize", () => place(panel.offsetLeft, panel.offsetTop));
  header.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const dx = e.clientX - panel.offsetLeft;
    const dy = e.clientY - panel.offsetTop;
    const move = (ev) => place(ev.clientX - dx, ev.clientY - dy);
    header.setPointerCapture(e.pointerId);
    header.addEventListener("pointermove", move);
    header.addEventListener("lostpointercapture", () => {
      header.removeEventListener("pointermove", move);
      storage.set("position", { left: panel.offsetLeft, top: panel.offsetTop });
    }, { once: true });
  });
}

export function createPanel() {
  const nrKinds = h("select", { "aria-label": "Apply to" },
    ["SA+NSA", "NSA", "SA"].map((k) => h("option", { value: k }, k)));
  document.head.append(h("style", {}, css));
  setDark(storage.get("dark", matchMedia("(prefers-color-scheme: dark)").matches));
  const history = historySection();
  const sites = sitesSection();
  const mode = (label, value, cls) => button(label, () => bands.setNetworkMode(value), cls);

  const panel = h("div", { id: "panel" });
  const minimize = h("button", { type: "button", class: "zte_icon", title: "Minimize", onclick: () => setMin(!panel.classList.contains("min")) });
  const setMin = (min) => {
    panel.classList.toggle("min", min);
    minimize.textContent = min ? "+" : "−";
    storage.set("min", min);
  };
  const icon = (text, title, fn) => h("button", { type: "button", class: "zte_icon", title, "aria-label": title, onclick: fn }, text);
  const header = h("div", { id: "header" }, h("span", { id: "dot" }), h("h2", {}, "ZTE Advanced Router Panel"),
    icon("⚡", "Test connection", () => system.testConnection().catch(() => toast("Router unreachable", "error"))),
    icon("◐", "Light / dark", () => setDark(!document.documentElement.classList.contains("zte_dark"))), minimize);

  const body = h("div", { id: "body" },
    section("Network", [
      row("Provider", "provider"), row("MCC-MNC", "plmn"), row("Type", "type"), row("Bands", "bands"),
      row("LTE CA", "lte_ca"), row("5G CA", "nr_ca"), row("eNodeB / sector", "enodeb"), row("Cell ID", "cell_id"),
      row("5G Cell ID", "nr_cell_id"), row("WAN IP", "wan_ip"), row("TX power", "tx_power"), row("Temperature", "temps"),
      row("Session", "session"), row("Next IP change", "ip_cycle"), row("LTE cell lock", "lte_cell_lock"), row("5G cell lock", "nr_cell_lock"),
    ]),
    section("Signal", h("div", { id: "cells" })),
    history.el,
    sites.el,
    section("Neighbour cells", h("div", { id: "neighbors" }), { open: false }),
    section("Cell scan & force connect", scanSection(), { open: false }),
    section("Network mode", buttons(mode("Auto (5G/4G)", "WL_AND_5G"), mode("5G NSA", "LTE_AND_5G"), mode("5G SA", "Only_5G"),
      mode("5G + LTE", "4G_AND_5G"), mode("LTE only", "Only_LTE"), mode("3G only", "Only_WCDMA"), mode("✏ Custom…", null, "full"))),
    section("LTE bands", [row("Lock", "lte_band_lock"), bandPicker({ prefix: "B", common: COMMON_LTE_BANDS, max: 48,
      lock: bands.lockLteBands, unlock: () => bands.unlockBands({ lte: true }) })]),
    section("5G bands", [row("SA lock", "nr_sa_band_lock"), row("NSA lock", "nr_nsa_band_lock"), bandPicker({ prefix: "n",
      common: COMMON_NR_BANDS, max: 261, extra: nrKinds, lock: (list) => bands.lockNrBands(list, nrKinds.value.split("+")), unlock: () => bands.unlockBands({ nr: nrKinds.value.split("+") }) }),
    buttons(button("↩ Restore previous 5G lock", bands.restoreNrBands, "full"),
      button("🔓 Unlock all bands (LTE + 5G)", () => bands.unlockBands({ lte: true, nr: ["SA", "NSA"] }), "danger full"))]),
    section("Cell lock", buttons(
      button("🔒 LTE lock…", cellLock.lockLteCell), button("🔓 LTE unlock", cellLock.unlockLteCell, "danger"),
      button("🔒 5G lock…", cellLock.lockNrCell), button("🔓 5G unlock", cellLock.unlockNrCell, "danger"),
      button("🔀 Reconnect WAN (no reboot)", system.reconnectWan, "full"))),
    section("Traffic", [
      row("⬆ Upload", "tx_speed"), row("⬇ Download", "rx_speed"),
      row("Session sent", "sess_tx"), row("Session received", "sess_rx"), row("Session total", "sess_total"),
      row("Month sent", "month_tx"), row("Month received", "month_rx"), row("Month total", "month_total"), row("Month connected", "month_time"),
      buttons(button("↺ Reset counters", system.resetTraffic, "danger full"))]),
    smsSection(), clientsSection(),
    dnsSection(),
    section("Device info", [
      row("SIM", "sim"), row("PIN status", "pin"), row("IMSI", "imsi"), row("Number", "msisdn"), row("IMEI", "imei"),
      row("Firmware", "firmware"), row("Hardware", "hardware"), row("Web UI", "web"), row("MAC", "mac"), row("LAN IP", "lan_ip"),
      row("WAN IPv6", "wan_ipv6"), row("WAN mode", "wan_mode"), row("PDP type", "pdp"), row("LAN domain", "domain"),
      row("GPS", "gps")], { open: false }),
    section("Advanced", advanced()),
    CFG.bmac && h("div", { class: "zte_btns" }, h("a", { class: "zte_btn coffee full", href: "https://buymeacoffee.com/cerix",
      target: "_blank", rel: "noopener noreferrer" }, "☕ Buy me a coffee")));

  panel.append(header, body, h("div", { id: "footer" }, `v${CFG.version} · by Cerix · drag the header to move`));
  document.body.append(panel);
  setMin(storage.get("min", false));
  makeDraggable(panel, header);
  return { updateHistory: history.update, updateSites: sites.update };
}

export function setStatus(status, title) {
  const dot = byId("dot");
  if (dot) { dot.className = status; dot.title = title; }
}
