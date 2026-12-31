import { CFG } from "../config.js";
import { byId, h, setText, show } from "../lib/dom.js";
import { formatBytes, formatDuration, formatSpeed } from "../lib/format.js";
import { decodeLteMask, decodeNrBands, isLteLocked, isNrLocked } from "../radio/bands.js";
import {
  describeBands, isLteCellLocked, isNrCellLocked, networkFlags, parseCellId, parseLteCells, parseNeighbors,
  parseNrCells, rsrpLevel, sinrLevel,
} from "../radio/cells.js";

const optional = (id, value) => {
  show(`${id}_row`, Boolean(value));
  setText(id, value);
};

const selecting = (el) => {
  const sel = getSelection();
  return !sel.isCollapsed && el.contains(sel.anchorNode);
};

/** Redraws a container only when its data changed and nobody is selecting its text. */
const drawn = new Map();
function redraw(id, data, build) {
  const el = byId(id);
  const key = JSON.stringify(data);
  if (!el || drawn.get(id) === key || selecting(el)) return;
  drawn.set(id, key);
  el.replaceChildren(...build());
}

const metric = (label, value, level) =>
  h("div", { class: "zte_row" }, h("span", {}, label), h("span", { class: (level && level(value)) || "" }, String(value ?? "—")));

const antennas = (label, values, level) =>
  values.map((v, i) => v !== "" && metric(values.length > 1 ? `${label}${i + 1}` : label, v, level));

function cellCard(cell, i, nr) {
  return h("div", { class: `zte_cell${nr ? " nr" : ""}` },
    h("h4", {}, `${nr ? "5G" : "LTE"} ${i ? `SCell ${i}` : "PCell"}: ${cell.band}`),
    h("div", { class: "zte_grid" },
      h("div", {}, antennas("RSRP", cell.rsrp, rsrpLevel), cell.rsrq && metric("RSRQ", cell.rsrq), cell.rssi && metric("RSSI", cell.rssi)),
      h("div", {}, antennas("SINR", cell.sinr, sinrLevel), metric(nr ? "ARFCN" : "EARFCN", cell.arfcn || "—"),
        metric("PCI", cell.pci ?? "—"), cell.bandwidth && metric("BW", `${cell.bandwidth} MHz`))));
}

function umtsCard(d) {
  return h("div", { class: "zte_cell" }, h("h4", {}, `UMTS ${d.wan_active_band || ""}`), h("div", { class: "zte_grid" },
    h("div", {}, [1, 2, 3, 4].map((n) => d[`rscp_${n}`] && metric(`RSCP${n}`, d[`rscp_${n}`]))),
    h("div", {}, [1, 2, 3, 4].map((n) => d[`ecio_${n}`] && metric(`EC/IO${n}`, d[`ecio_${n}`])))));
}

function caText(cells, idle = false) {
  if (cells.length < 2) return "✕ not active";
  return `${idle ? "○ idle" : "✓ active"}: ${cells.map((c) => c.band).join(" + ")}`;
}

export function renderSignal(d) {
  const flags = networkFlags(d.network_type);
  const lte = parseLteCells(d);
  const nr = parseNrCells(d);
  const id = parseCellId(d.cell_id);

  setText("provider", d.network_provider_fullname);
  setText("plmn", d.rmcc && d.rmnc ? `${d.rmcc}-${d.rmnc}` : "");
  setText("type", d.network_type);
  setText("bands", describeBands([...lte, ...nr]) || d.wan_active_band);
  optional("lte_ca", flags.lte && caText(lte, d.wan_lte_ca === "ca_deactivated"));
  optional("nr_ca", flags.nr && caText(nr));
  optional("enodeb", flags.lte && id && `${id.enodeb} / ${id.sector}`);
  optional("cell_id", id && `${id.eci} (0x${d.cell_id})`);
  optional("nr_cell_id", flags.nr && d.nr5g_cell_id);
  optional("wan_ip", d.wan_ipaddr);
  const tx = parseFloat(d.tx_power);
  optional("tx_power", flags.lte && !flags.nsa && !Number.isNaN(tx) && `${d.tx_power} dBm (${(10 ** (tx / 10)).toFixed(2)} mW)`);
  optional("temps", [["Ambient", d.pm_sensor_ambient], ["Modem", d.pm_sensor_mdm], ["5G", d.pm_sensor_5g], ["PA", d.pm_sensor_pa1], ["Wi-Fi", d.wifi_chip_temp]]
    .filter(([, v]) => v && Number(v) > -40).map(([n, v]) => `${n} ${v}°C`).join(" · "));

  optional("lte_cell_lock", isLteCellLocked(d) && `🔒 PCI ${d.lte_pci_lock}, EARFCN ${d.lte_earfcn_lock}`);
  optional("nr_cell_lock", isNrCellLocked(d.nr5g_cell_lock) && `🔒 ${d.nr5g_cell_lock}`);
  setText("lte_band_lock", isLteLocked(d.lte_band_lock) ? `🔒 ${decodeLteMask(d.lte_band_lock).map((b) => `B${b}`).join(" + ")}` : "Unlocked");
  for (const kind of ["sa", "nsa"]) {
    const lock = d[`nr5g_${kind}_band_lock`];
    setText(`nr_${kind}_band_lock`, isNrLocked(lock) ? `🔒 ${decodeNrBands(lock).map((b) => `n${b}`).join(" + ")}` : "Unlocked");
  }

  redraw("cells", [lte, nr, flags.umts && d], () => {
    const cards = [...lte.map((c, i) => cellCard(c, i, false)), ...nr.map((c, i) => cellCard(c, i, true))];
    if (flags.umts) cards.push(umtsCard(d));
    return cards.length ? cards : [h("p", { class: "zte_note" }, "No signal data.")];
  });

  const neighbors = flags.lte ? parseNeighbors(d.ngbr_cell_info) : [];
  redraw("neighbors", neighbors, () => (neighbors.length
    ? [h("table", {}, h("tr", {}, ["RSRP", "PCI", "EARFCN", "RSRQ"].map((t) => h("th", {}, t))),
      neighbors.map((c) => h("tr", {}, h("td", { class: rsrpLevel(c.rsrp) }, c.rsrp), h("td", {}, String(c.pci)), h("td", {}, String(c.arfcn)), h("td", {}, c.rsrq))))]
    : [h("p", { class: "zte_note" }, "None reported right now.")]));
}

export function renderTraffic(t) {
  const sum = (a, b) => (parseInt(a, 10) || 0) + (parseInt(b, 10) || 0);
  setText("tx_speed", formatSpeed(t.realtime_tx_thrpt));
  setText("rx_speed", formatSpeed(t.realtime_rx_thrpt));
  setText("sess_tx", formatBytes(t.realtime_tx_bytes));
  setText("sess_rx", formatBytes(t.realtime_rx_bytes));
  setText("sess_total", formatBytes(sum(t.realtime_tx_bytes, t.realtime_rx_bytes)));
  setText("month_tx", formatBytes(t.monthly_tx_bytes));
  setText("month_rx", formatBytes(t.monthly_rx_bytes));
  setText("month_total", formatBytes(sum(t.monthly_tx_bytes, t.monthly_rx_bytes)));
  setText("month_time", formatDuration(t.monthly_time));
  const secs = parseInt(t.realtime_time, 10) || 0;
  setText("session", formatDuration(secs));
  const cycle = CFG.ipCycleHours * 3600;
  optional("ip_cycle", cycle > 0 && secs > 0 && `in ${formatDuration(cycle - (secs % cycle))}`);
}

export function renderDevice(d) {
  setText("sim", d.modem_main_state);
  setText("pin", d.pin_status);
  setText("imsi", d.imsi || d.sim_imsi);
  setText("msisdn", d.msisdn);
  setText("imei", d.imei);
  setText("firmware", d.wa_inner_version);
  setText("hardware", d.hardware_version);
  setText("web", d.web_version);
  setText("mac", d.mac_address);
  setText("lan_ip", d.lan_ipaddr);
  setText("wan_ipv6", d.ipv6_wan_ipaddr);
  setText("wan_mode", d.opms_wan_mode);
  setText("pdp", d.pdp_type);
  setText("domain", d.LocalDomain);
  const gps = parseFloat(d.gps_lat) && parseFloat(d.gps_lon);
  show("gps_row", Boolean(gps));
  if (gps) {
    const where = `${d.gps_lat}, ${d.gps_lon}`;
    redraw("gps", where, () => [h("a", { target: "_blank", rel: "noopener noreferrer",
      href: `https://www.google.com/maps?q=${encodeURIComponent(where)}` }, where)]);
  }
}
