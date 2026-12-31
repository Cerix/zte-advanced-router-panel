// ==UserScript==
// @name         ZTE Advanced Router Panel
// @namespace    Cerix
// @version      2026-v6.2.4
// @description  ZTE signal monitor: eNodeB, signal history, BTS scan, band lock, cell lock, bridge mode, DNS, NR CA, SMS, traffic stats, device info
// @author       Cerix
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTQiIGZpbGw9IiMxNTU3YjAiLz48ZyBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS13aWR0aD0iNSI+PHBhdGggZD0iTTIzIDI1YTEyLjcgMTIuNyAwIDAgMSAxOCAwIiBzdHJva2U9IiNmZmYiLz48cGF0aCBkPSJNMTUuNSAxN2EyMy4zIDIzLjMgMCAwIDEgMzMgMCIgc3Ryb2tlPSIjZmY3YTJmIi8+PC9nPjxwYXRoIGQ9Ik0zMiAzMXYxMCIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxyZWN0IHg9IjkiIHk9IjM4IiB3aWR0aD0iNDYiIGhlaWdodD0iMTciIHJ4PSI1IiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iMTguNSIgY3k9IjQ2LjUiIHI9IjMuNSIgZmlsbD0iIzFmYTg0ZiIvPjxwYXRoIGQ9Ik0yOSA0Ni41aDE3IiBzdHJva2U9IiMxNTU3YjAiIHN0cm9rZS13aWR0aD0iNCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+
// @match        http://192.168.192.1/*
// @match        http://192.168.0.1/*
// @match        http://192.168.1.1/*
// @match        http://192.168.8.1/*
// @match        http://192.168.254.1/*
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==

// GENERATED FILE - do not edit. Sources are in src/, build with "npm run build".

(() => {
  // src/config.js
  var CFG = {
    version: false ? "dev" : "2026-v6.2.4",
    // set by build.mjs
    bmac: true,
    // false hides the Buy Me a Coffee banner
    signalInterval: 1e3,
    trafficInterval: 2e3,
    deviceInterval: 6e4,
    keepAliveInterval: 6e4,
    loginCheckInterval: 2e3,
    ajaxTimeout: 1e4,
    toastDuration: 4e3,
    scanInterval: 3e3,
    scanTotalTime: 18e3,
    historySamples: 600,
    // 10 minutes at one sample per second
    showHiddenDefault: true,
    // Hours between automatic IP reassignment (Very/WindTre SIMs reconnect every 4h).
    // 0 disables the countdown.
    ipCycleHours: 4
  };

  // src/state.js
  var state = {
    signal: {},
    traffic: {},
    device: {},
    loggedIn: false
  };

  // src/lib/poll.js
  var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function poll(fn, interval) {
    for (; ; ) {
      try {
        await fn();
      } catch (err) {
        console.warn("[ZTE] poll:", err.message);
      }
      await sleep(document.hidden ? Math.max(interval, 5e3) : interval);
    }
  }

  // src/lib/sha256.js
  var K = new Uint32Array([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  var rotr = (x, n) => x >>> n | x << 32 - n;
  function sha256(text2) {
    const msg = new TextEncoder().encode(text2);
    const data = new Uint8Array(Math.ceil((msg.length + 9) / 64) * 64);
    data.set(msg);
    data[msg.length] = 128;
    const view = new DataView(data.buffer);
    view.setUint32(data.length - 8, Math.floor(msg.length / 536870912));
    view.setUint32(data.length - 4, msg.length * 8);
    const H2 = new Uint32Array([
      1779033703,
      3144134277,
      1013904242,
      2773480762,
      1359893119,
      2600822924,
      528734635,
      1541459225
    ]);
    const W2 = new Uint32Array(64);
    for (let off = 0; off < data.length; off += 64) {
      for (let i = 0; i < 16; i++) W2[i] = view.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W2[i - 15], 7) ^ rotr(W2[i - 15], 18) ^ W2[i - 15] >>> 3;
        const s1 = rotr(W2[i - 2], 17) ^ rotr(W2[i - 2], 19) ^ W2[i - 2] >>> 10;
        W2[i] = W2[i - 16] + s0 + W2[i - 7] + s1;
      }
      let [a, b, c, d, e, f, g, h2] = H2;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const t1 = h2 + S1 + (e & f ^ ~e & g) + K[i] + W2[i] | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const t2 = S0 + (a & b ^ a & c ^ b & c) | 0;
        h2 = g;
        g = f;
        f = e;
        e = d + t1 | 0;
        d = c;
        c = b;
        b = a;
        a = t1 + t2 | 0;
      }
      [a, b, c, d, e, f, g, h2].forEach((v, i) => {
        H2[i] += v;
      });
    }
    return Array.from(H2, (v) => v.toString(16).padStart(8, "0")).join("").toUpperCase();
  }

  // src/router/api.js
  var GET_URL = "/goform/goform_get_cmd_process";
  var SET_URL = "/goform/goform_set_cmd_process";
  async function request(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      cache: "no-store",
      credentials: "same-origin",
      signal: AbortSignal.timeout(CFG.ajaxTimeout),
      headers: { "X-Requested-With": "XMLHttpRequest", ...options.headers }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text2 = await res.text();
    try {
      return JSON.parse(text2);
    } catch {
      throw new Error("Unexpected answer from the router");
    }
  }
  function get(cmd) {
    return query({ multi_data: "1", cmd });
  }
  function query(params) {
    return request(`${GET_URL}?${new URLSearchParams({ isTest: "false", ...params, _: Date.now() })}`);
  }
  async function rawPost(params) {
    return request(SET_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
      body: new URLSearchParams({ isTest: "false", ...params }).toString()
    });
  }
  async function getAdToken() {
    const { wa_inner_version: wa = "", cr_version: cr = "", RD } = await get("wa_inner_version,cr_version,RD");
    if (!wa || !RD) throw new Error("Could not get the AD token");
    return sha256(sha256(wa + cr) + RD);
  }
  var queue = Promise.resolve();
  function send(goformId, params = {}) {
    const run = async () => {
      const answer = await rawPost({ goformId, ...params, AD: await getAdToken() });
      if (answer.result !== "success") {
        throw new Error(`${goformId}: router answered ${JSON.stringify(answer.result ?? answer)}`);
      }
      return answer;
    };
    const result = queue.then(run);
    queue = result.catch(() => {
    });
    return result;
  }

  // src/router/fields.js
  var SIGNAL_FIELDS = `
loginfo wan_active_band wan_active_channel wan_lte_ca wan_ipaddr cell_id network_type
network_provider_fullname rmcc rmnc bandwidth tx_power net_select ppp_status
rscp_1 ecio_1 rscp_2 ecio_2 rscp_3 ecio_3 rscp_4 ecio_4
ngbr_cell_info lte_multi_ca_scell_info lte_multi_ca_scell_sig_info
lte_band lte_rsrp lte_rsrq lte_rssi lte_snr
lte_ca_pcell_band lte_ca_pcell_freq lte_ca_pcell_bandwidth
lte_rsrp_1 lte_rsrp_2 lte_rsrp_3 lte_rsrp_4 lte_snr_1 lte_snr_2 lte_snr_3 lte_snr_4
lte_pci lte_pci_lock lte_earfcn_lock lte_band_lock
5g_rx0_rsrp 5g_rx1_rsrp Z5g_rsrp Z5g_rsrq Z5g_SINR
nr5g_cell_id nr5g_pci nr5g_action_channel nr5g_action_band nr5g_action_nsa_band
nr_ca_pcell_band nr_ca_pcell_freq nr_multi_ca_scell_info
nr5g_sa_band_lock nr5g_nsa_band_lock nr5g_cell_lock nr5g_nsa_bandwidth
pm_sensor_ambient pm_sensor_mdm pm_sensor_5g pm_sensor_pa1 wifi_chip_temp
`.trim().split(/\s+/);
  var TRAFFIC_FIELDS = `
realtime_tx_thrpt realtime_rx_thrpt realtime_tx_bytes realtime_rx_bytes realtime_time
monthly_tx_bytes monthly_rx_bytes monthly_time date_month
`.trim().split(/\s+/);
  var DEVICE_FIELDS = `
modem_main_state pin_status imsi sim_imsi msisdn imei wa_inner_version cr_version hardware_version
web_version mac_address lan_ipaddr ipv6_wan_ipaddr opms_wan_mode pdp_type LocalDomain
gps_lat gps_lon
`.trim().split(/\s+/);

  // src/lib/storage.js
  var PREFIX = "zte_panel_";
  var storage = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value2) {
      try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value2));
      } catch {
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(PREFIX + key);
      } catch {
      }
    }
  };

  // src/lib/dom.js
  var byId = (id) => document.getElementById(`zte_${id}`);
  function setText(id, value2) {
    const el = byId(id);
    const text2 = value2 === void 0 || value2 === null || value2 === "" ? "—" : String(value2);
    if (el && el.textContent !== text2) el.textContent = text2;
  }
  function show(id, visible) {
    const el = byId(id);
    if (el) el.hidden = !visible;
  }
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value2] of Object.entries(props || {})) {
      if (value2 === void 0 || value2 === null || value2 === false) continue;
      if (key.startsWith("on")) el.addEventListener(key.slice(2), value2);
      else if (key === "id") el.id = `zte_${value2}`;
      else if (key in el && key !== "list" && typeof value2 !== "string") el[key] = value2;
      else el.setAttribute(key, value2 === true ? "" : value2);
    }
    el.append(...children.flat(Infinity).filter((c) => c !== null && c !== void 0 && c !== false));
    return el;
  }
  function downloadText(filename, text2, type = "text/plain") {
    const url = URL.createObjectURL(new Blob([text2], { type }));
    const a = h("a", { href: url, download: filename });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
  async function copyText(text2) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text2);
      return true;
    }
    const area = h("textarea", { style: "position:fixed;opacity:0" });
    area.value = text2;
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }

  // src/ui/dialog.js
  function ask({ title, text: text2 = "", fields = [], confirmLabel = "OK", danger = false }) {
    return new Promise((resolve) => {
      const inputs = fields.map((f) => h("input", {
        name: f.name,
        type: f.type || "text",
        value: f.value ?? "",
        placeholder: f.placeholder ?? "",
        autocomplete: "off"
      }));
      let result = null;
      const form = h(
        "form",
        { method: "dialog", onsubmit: () => {
          result = Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]));
          inputs.filter((i) => i.type === "password").forEach((i) => {
            result[i.name] = i.value;
          });
        } },
        h("h3", {}, title),
        text2 && h("p", {}, text2),
        fields.map((f, i) => h("label", {}, h("span", {}, f.label), inputs[i])),
        h(
          "div",
          { class: "zte_dialog_btns" },
          h("button", { type: "button", class: "zte_btn", onclick: () => dialog.close() }, "Cancel"),
          h("button", { type: "submit", class: `zte_btn primary${danger ? " danger" : ""}` }, confirmLabel)
        )
      );
      const dialog = h("dialog", { class: "zte_dialog", onclose: () => {
        dialog.remove();
        resolve(result);
      } }, form);
      document.body.append(dialog);
      dialog.showModal();
      if (inputs[0]) inputs[0].select();
    });
  }
  var confirmAction = async (title, text2, confirmLabel = "Continue") => await ask({ title, text: text2, confirmLabel, danger: true }) !== null;

  // src/ui/toast.js
  function toast(message, type = "info") {
    let box = byId("toasts");
    if (!box) {
      box = h("div", { id: "toasts", role: "status", "aria-live": "polite" });
      document.body.append(box);
    }
    const el = h("div", { class: `zte_toast ${type}` }, message);
    box.append(el);
    setTimeout(() => el.remove(), type === "error" ? CFG.toastDuration * 2 : CFG.toastDuration);
  }

  // src/router/auth.js
  var LEGACY_COOKIE = "admin_password_hash";
  var sessionHash = null;
  function migrateLegacyCookie() {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${LEGACY_COOKIE}=([^;]+)`));
    if (!match) return;
    if (!hasSavedPassword()) storage.set("hash", match[1]);
    document.cookie = `${LEGACY_COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT`;
  }
  var hasSavedPassword = () => Boolean(storage.get("hash"));
  function forgetPassword() {
    sessionHash = null;
    storage.remove("hash");
  }
  async function isLoggedIn() {
    return ((await get("loginfo")).loginfo || "").toLowerCase() === "ok";
  }
  async function isDeveloper() {
    return ((await get("developer_option_loginfo")).developer_option_loginfo || "").toLowerCase() === "ok";
  }
  async function askHash(title) {
    const answer = await ask({
      title,
      fields: [{ name: "password", label: "Router password", type: "password" }],
      confirmLabel: "Log in"
    });
    return answer && answer.password ? sha256(answer.password) : null;
  }
  async function submit(goformId, hash) {
    const { LD } = await get("LD");
    if (!LD) throw new Error("Could not get the login token");
    const { result } = await rawPost({
      goformId,
      password: sha256(hash + LD),
      AD: await getAdToken()
    });
    const code = String(result);
    if (code === "0" || goformId === "LOGIN" && code === "4") return;
    if (code === "3") {
      forgetPassword();
      const { psw_fail_num_str: left } = await get("psw_fail_num_str").catch(() => ({}));
      throw new Error(`Wrong password${left ? ` (${left} attempts left)` : ""}`);
    }
    if (code === "2" || code === "5") throw new Error("Another user is logged in, retry later");
    throw new Error(`Login failed (code ${code})`);
  }
  async function authenticate(goformId, title) {
    const hash = sessionHash || storage.get("hash") || await askHash(title);
    if (!hash) throw new Error("Login cancelled");
    await submit(goformId, hash);
    sessionHash = hash;
  }
  var login = () => authenticate("LOGIN", "Router login");
  async function ensureDeveloper() {
    if (!await isLoggedIn()) await login();
    if (await isDeveloper()) return;
    await authenticate("DEVELOPER_OPTION_LOGIN", "Developer login");
    toast("Developer session active", "ok");
  }
  async function savePassword() {
    const hash = await askHash("Save password for automatic login");
    if (!hash) return false;
    await submit("LOGIN", hash);
    sessionHash = hash;
    storage.set("hash", hash);
    return true;
  }

  // src/features/pages.js
  var HIDDEN_PAGES = [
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
    ["developer_login", "Developer options"]
  ];
  function enableApnDns() {
    return new Promise((resolve) => {
      if (typeof window.require !== "function") return resolve(false);
      window.require(["config/config"], (config) => {
        config.SHOW_APN_DNS = true;
        resolve(true);
      }, () => resolve(false));
    });
  }
  async function openApn() {
    const ok = await enableApnDns();
    if (location.hash === "#apn_setting") {
      location.hash = "#home";
      await new Promise((r) => setTimeout(r, 600));
    }
    location.hash = "#apn_setting";
    toast(ok ? "APN page opened with DNS fields enabled" : "APN page opened, but DNS fields could not be enabled", ok ? "ok" : "warn");
  }
  var hiddenShown = () => storage.get("show_hidden", CFG.showHiddenDefault);
  function applyHidden(on = hiddenShown()) {
    storage.set("show_hidden", on);
    document.documentElement.classList.toggle("zte_show_hidden", on);
  }

  // src/radio/bands.js
  var ALL_LTE_MASK = "0xA3E2AB0908DF";
  var ALL_NR_BANDS = [
    1,
    2,
    3,
    5,
    7,
    8,
    12,
    13,
    14,
    18,
    20,
    25,
    26,
    28,
    29,
    38,
    40,
    41,
    48,
    66,
    71,
    75,
    76,
    77,
    78,
    79
  ];
  var COMMON_LTE_BANDS = [1, 3, 7, 8, 20, 28, 32, 38, 40, 42];
  var COMMON_NR_BANDS = [1, 3, 7, 28, 38, 40, 75, 77, 78];
  function parseBandList(text2, max) {
    const parts = String(text2).split(/[+,\s]+/).filter(Boolean);
    const bands = parts.map((p) => /^[bn]?\d+$/i.test(p) ? Number(p.replace(/\D/g, "")) : NaN);
    if (!bands.length || bands.some((b) => !(b >= 1 && b <= max))) return null;
    return [...new Set(bands)].sort((a, b) => a - b);
  }
  function encodeLteMask(bands) {
    const mask = bands.reduce((m, b) => m | 1n << BigInt(b - 1), 0n);
    return `0x${mask.toString(16).padStart(12, "0")}`;
  }
  function toBigInt(mask) {
    const hex2 = String(mask || "").trim().replace(/^0x/i, "");
    return /^[0-9a-f]+$/i.test(hex2) ? BigInt(`0x${hex2}`) : 0n;
  }
  function decodeLteMask(mask) {
    const value2 = toBigInt(mask);
    const bands = [];
    for (let b = 1; b <= 64; b++) if (value2 >> BigInt(b - 1) & 1n) bands.push(b);
    return bands;
  }
  function isLteLocked(mask) {
    const all = toBigInt(ALL_LTE_MASK);
    const value2 = toBigInt(mask);
    return value2 !== 0n && (value2 & all) !== all;
  }
  function decodeNrBands(list) {
    return String(list || "").split(",").map((b) => parseInt(b.replace(/\D/g, ""), 10)).filter((b) => b > 0);
  }
  function isNrLocked(list) {
    const bands = decodeNrBands(list);
    return bands.length > 0 && !ALL_NR_BANDS.every((b) => bands.includes(b));
  }
  var TDD_NR_BANDS = [38, 40, 41, 48, 77, 78, 79];
  var defaultScs = (band) => TDD_NR_BANDS.includes(Number(band)) ? 30 : 15;

  // src/radio/cells.js
  var UMTS = /^(UMTS|HSPA\+?|HSDPA|HSUPA|DC|DC-HSPA\+?|WCDMA|TDSCDMA|CDMA.*|EVDO.*)$/i;
  var LTE = /^(LTE|LTE_CA|LTE_A|LTE-NSA|ENDC|EN-DC)$/i;
  function networkFlags(type = "") {
    const endc = /^(ENDC|EN-DC)$/i.test(type);
    const sa = /^SA$/i.test(type);
    return { umts: UMTS.test(type), lte: LTE.test(type), sa, nsa: endc, nr: sa || endc };
  }
  var hex = (v) => /^[0-9a-f]+$/i.test(v || "") ? parseInt(v, 16) : null;
  var dec = (v) => /^\d+$/.test(v || "") ? Number(v) : null;
  var mhz = (v) => (v || "").replace(/MHz/i, "").replace(/\.0+$/, "").trim();
  var reading = (v, ...invalid) => v === void 0 || invalid.includes(v) ? "" : v;
  var nrBand = (v) => {
    const n = String(v || "").replace(/[^0-9]/g, "");
    return n && !String(v).includes("-") ? `n${n}` : "n??";
  };
  function parseCellId(cellId) {
    const eci = hex(cellId);
    return eci ? { eci, enodeb: Math.floor(eci / 256), sector: eci % 256 } : null;
  }
  function parseLteCells(d) {
    if (!networkFlags(d.network_type).lte) return [];
    const active = /LTE BAND (\d+)/i.exec(d.wan_active_band || "")?.[1];
    const caBand = (d.lte_ca_pcell_band || "").replace(/\D/g, "");
    const stale = Boolean(active && caBand && active !== caBand);
    const cells = [{
      pci: hex(d.lte_pci),
      band: `B${active || caBand || (d.lte_band || d.wan_active_band || "").replace(/\D/g, "") || "??"}`,
      arfcn: d.wan_active_channel || d.lte_ca_pcell_freq || "",
      bandwidth: mhz(!stale && d.lte_ca_pcell_bandwidth || d.bandwidth),
      rssi: d.lte_rssi || "",
      rsrp: [d.lte_rsrp_1 || d.lte_rsrp, d.lte_rsrp_2, d.lte_rsrp_3, d.lte_rsrp_4].map((v) => v || ""),
      sinr: [d.lte_snr_1 || d.lte_snr, d.lte_snr_2, d.lte_snr_3, d.lte_snr_4].map((v) => v || ""),
      rsrq: d.lte_rsrq || ""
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
        rsrq: reading(rsrq)
      });
    });
    return cells;
  }
  function parseNrCells(d) {
    const flags = networkFlags(d.network_type);
    if (!flags.nr) return [];
    const cells = [{
      pci: hex(d.nr5g_pci),
      band: nrBand(d.nr_ca_pcell_band || flags.nsa && d.nr5g_action_nsa_band || d.nr5g_action_band),
      arfcn: d.nr_ca_pcell_freq || d.nr5g_action_channel || "",
      bandwidth: mhz(flags.nsa ? d.nr5g_nsa_bandwidth : d.bandwidth),
      rsrp: [d["5g_rx0_rsrp"] || d.Z5g_rsrp || "", d["5g_rx1_rsrp"] || ""],
      sinr: [reading(d.Z5g_SINR, "-20.0", "-3276.8")],
      rsrq: d.Z5g_rsrq || ""
    }];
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
        rsrq: reading(p[8])
      });
    }
    return cells;
  }
  function parseNeighbors(raw) {
    return (raw || "").split(";").filter(Boolean).flatMap((entry) => {
      const [arfcn, pci, rsrq, rsrp] = entry.split(",");
      const n = dec(pci);
      return arfcn && n !== null ? [{ arfcn: Number(arfcn), pci: n, rsrq, rsrp }] : [];
    });
  }
  var describeBands = (cells) => cells.map((c) => c.band + (c.bandwidth ? ` (${c.bandwidth} MHz)` : "")).join(" + ");
  var isNrCellLocked = (v) => Boolean(v) && !/^[0,]*$/.test(v) && v !== "1,1,1,1";
  var isLteCellLocked = (d) => Boolean(d.lte_pci_lock && d.lte_earfcn_lock && d.lte_earfcn_lock !== "0");
  var level = (good, fair) => (v) => {
    const n = parseFloat(v);
    return Number.isNaN(n) ? "" : n >= good ? "good" : n >= fair ? "warn" : "bad";
  };
  var rsrpLevel = level(-80, -100);
  var sinrLevel = level(20, 10);

  // src/radio/sites.js
  var cellKey = (pci, arfcn) => `${pci}:${arfcn}`;
  function parseCellList(text2) {
    const parts = String(text2 || "").split(/[,;\s]+/).filter(Boolean);
    const cells = parts.map((p) => p.match(/^(\d{1,3})\/(\d{1,5})$/)).map((m) => m && { pci: Number(m[1]), arfcn: Number(m[2]) });
    return cells.every((c) => c && c.pci <= 503 && c.arfcn <= 68935) ? cells : null;
  }
  function identify(cell, sites2, learned2) {
    const exact = learned2[cellKey(cell.pci, cell.arfcn)];
    if (exact) return { enodeb: exact.enodeb, how: "confirmed" };
    const declared = sites2.find((s2) => s2.cells.some((c) => c.pci === cell.pci && c.arfcn === cell.arfcn));
    if (declared) return { enodeb: declared.enodeb, how: "declared" };
    const owners = new Set(Object.values(learned2).filter((l) => l.pci === cell.pci).map((l) => l.enodeb));
    return owners.size === 1 ? { enodeb: [...owners][0], how: "probable" } : null;
  }
  function matchSites(sites2, learned2, received2) {
    const owned = received2.map((c) => ({ ...c, id: identify(c, sites2, learned2) }));
    return sites2.map((site) => {
      const cells = owned.filter((c) => c.id?.enodeb === site.enodeb);
      const known = site.cells.length > 0 || Object.values(learned2).some((l) => l.enodeb === site.enodeb);
      let status = known ? "not received" : "unknown";
      if (cells.some((c) => c.connected)) status = "connected";
      else if (cells.some((c) => c.id.how !== "probable")) status = "received";
      else if (cells.length) status = "probable";
      return { ...site, status, received: cells };
    });
  }

  // src/features/sites.js
  var MAX_LEARNED = 500;
  var RECEIVED_TTL = 2 * 60 * 1e3;
  var STABLE_SAMPLES = 3;
  var sites = storage.get("sites", []);
  var learned = storage.get("learned", {});
  var ownArfcns = storage.get("own_arfcns", {});
  var plmn = "";
  var isOwnArfcn = (arfcn) => (ownArfcns[plmn] || []).includes(Number(arfcn));
  function learnArfcns(d, arfcns) {
    plmn = d.rmcc && d.rmnc ? `${d.rmcc}-${d.rmnc}` : "unknown";
    const fresh = arfcns.filter((a) => a && !isOwnArfcn(a));
    if (!fresh.length) return;
    ownArfcns = { ...ownArfcns, [plmn]: [...ownArfcns[plmn] || [], ...new Set(fresh)] };
    storage.set("own_arfcns", ownArfcns);
  }
  var received = /* @__PURE__ */ new Map();
  var candidate = { id: "", count: 0 };
  var current = null;
  var learnedCells = () => learned;
  var connectedCell = () => current;
  var siteStatus = () => matchSites(sites, learned, receivedCells());
  function receivedCells(now = Date.now()) {
    for (const [key, c] of received) if (now - c.time > RECEIVED_TTL) received.delete(key);
    return [...received.values()].sort((a, b) => (parseFloat(b.rsrp) || -999) - (parseFloat(a.rsrp) || -999));
  }
  function saveSite(site) {
    sites = [...sites.filter((s2) => s2.enodeb !== site.enodeb), site].sort((a, b) => a.enodeb - b.enodeb);
    storage.set("sites", sites);
  }
  function removeSite(enodeb) {
    sites = sites.filter((s2) => s2.enodeb !== enodeb);
    storage.set("sites", sites);
  }
  function forgetLearned() {
    learned = {};
    storage.set("learned", learned);
    ownArfcns = {};
    storage.set("own_arfcns", ownArfcns);
  }
  function observe(d, now = Date.now()) {
    if (!networkFlags(d.network_type).lte) {
      current = null;
      candidate = { id: "", count: 0 };
      return;
    }
    const [main, ...carriers] = parseLteCells(d);
    if (parseCellId(d.cell_id)) learnArfcns(d, [main, ...carriers].map((c) => Number(c.arfcn)));
    for (const c of received.values()) c.connected = false;
    const add = (pci, arfcn, rsrp, rsrq, connected = false) => {
      if (pci === null || !arfcn) return;
      received.set(cellKey(pci, arfcn), { pci, arfcn, rsrp, rsrq, connected, sameCarrier: isOwnArfcn(arfcn), time: now });
    };
    parseNeighbors(d.ngbr_cell_info).forEach((c) => add(c.pci, c.arfcn, c.rsrp, c.rsrq));
    carriers.forEach((c) => add(c.pci, Number(c.arfcn), c.rsrp[0], c.rsrq));
    add(main.pci, Number(main.arfcn), main.rsrp[0], main.rsrq, true);
    const cell = parseCellId(d.cell_id);
    if (!cell || main.pci === null || !Number(main.arfcn)) {
      current = null;
      candidate = { id: "", count: 0 };
      return;
    }
    const id = `${cell.eci}/${main.pci}/${main.arfcn}`;
    candidate = { id, count: candidate.id === id ? candidate.count + 1 : 1 };
    if (candidate.count < STABLE_SAMPLES) {
      current = null;
      return;
    }
    current = { enodeb: cell.enodeb, sector: cell.sector, pci: main.pci, arfcn: Number(main.arfcn), band: main.band };
    if (candidate.count === STABLE_SAMPLES) {
      learned[cellKey(main.pci, main.arfcn)] = { ...current, seen: now };
      const keys = Object.keys(learned);
      if (keys.length > MAX_LEARNED) delete learned[keys.sort((a, b) => learned[a].seen - learned[b].seen)[0]];
      storage.set("learned", learned);
    }
  }

  // src/features/bands.js
  var NR_TYPES = { SA: "0", NSA: "1" };
  async function setNetworkMode(mode) {
    if (!mode) {
      const answer = await ask({
        title: "Custom network mode",
        text: "Examples: WL_AND_5G, LTE_AND_5G, Only_5G, Only_LTE, WCDMA_AND_LTE, Only_WCDMA, Only_GSM",
        fields: [{ name: "mode", label: "BearerPreference", value: "WL_AND_5G" }]
      });
      if (!answer || !answer.mode) return;
      mode = answer.mode;
    }
    await send("SET_BEARER_PREFERENCE", { BearerPreference: mode });
    toast(`Network mode: ${mode}`, "ok");
  }
  var sendLteMask = (mask) => send("BAND_SELECT", { is_gw_band: "0", gw_band_mask: "0", is_lte_band: "1", lte_band_mask: mask });
  var sendNrBands = (kind, bands) => send("WAN_PERFORM_NR5G_SANSA_BAND_LOCK", { nr5g_band_mask: bands.join(","), type: NR_TYPES[kind] });
  async function lockLteBands(bands) {
    await ensureDeveloper();
    await sendLteMask(encodeLteMask(bands));
    toast(`LTE locked to ${bands.map((b) => `B${b}`).join(" + ")}`, "ok");
  }
  var names = (bands) => bands.map((b) => `n${b}`).join(" + ");
  var FIELDS = { SA: "nr5g_sa_band_lock", NSA: "nr5g_nsa_band_lock" };
  async function rememberNr() {
    const d = await get(Object.values(FIELDS).join(","));
    storage.set("previous_nr", { SA: decodeNrBands(d[FIELDS.SA]), NSA: decodeNrBands(d[FIELDS.NSA]) });
  }
  async function watch5g() {
    toast("Waiting for 5G… start a download or a speed test: in NSA it is often enabled only under traffic.", "info");
    await sleep(8e3);
    const deadline = Date.now() + 9e4;
    while (Date.now() < deadline) {
      const d = await get(SIGNAL_FIELDS.join(",")).catch(() => ({}));
      const [cell] = parseNrCells(d);
      if (cell) {
        toast(`5G active on ${cell.band}: RSRP ${cell.rsrp[0] || "—"} dBm, SINR ${cell.sinr[0] || "—"} dB`, "ok");
        return;
      }
      await sleep(2e3);
    }
    toast("No 5G within 90 seconds. LTE keeps working; you can restore the previous 5G lock.", "warn");
  }
  async function lockNrBands(bands, kinds = ["SA", "NSA"]) {
    await ensureDeveloper();
    await rememberNr();
    for (const kind of kinds) await sendNrBands(kind, bands);
    toast(`5G locked to ${names(bands)} (${kinds.join(" + ")})`, "ok");
    watch5g();
  }
  async function restoreNrBands() {
    const previous = storage.get("previous_nr");
    if (!previous) throw new Error("There is no previous 5G lock to restore");
    const label = (list) => list.length ? names(list) : "all bands";
    if (!await confirmAction("Restore the previous 5G lock?", `SA: ${label(previous.SA)}. NSA: ${label(previous.NSA)}.`, "Restore")) return;
    await ensureDeveloper();
    await rememberNr();
    for (const kind of ["SA", "NSA"]) await sendNrBands(kind, previous[kind].length ? previous[kind] : ALL_NR_BANDS);
    toast("Previous 5G lock restored", "ok");
  }
  async function unlockBands({ lte = false, nr = [] }) {
    const what = [lte && "LTE", nr.length && `5G ${nr.join(" + ")}`].filter(Boolean).join(" and ");
    if (!await confirmAction(`Remove the ${what} band lock?`, "The router will be free to use every supported band. The connection may drop for a few seconds.")) return;
    await ensureDeveloper();
    if (lte) await sendLteMask(ALL_LTE_MASK);
    if (nr.length) await rememberNr();
    for (const kind of nr) await sendNrBands(kind, ALL_NR_BANDS);
    toast(`${what} band lock removed`, "ok");
    if (nr.length) watch5g();
  }

  // src/features/explore.js
  var DEFAULT_BANDS = [1, 3, 7, 8, 20, 28];
  var BAND_TIMEOUT = 35e3;
  var ORPHAN_AFTER = 6e4;
  var KEY = "restore_lte_mask";
  var running = false;
  var cancelled = false;
  var cancelExplore = () => {
    cancelled = true;
  };
  var warnBeforeLeaving = (e) => e.preventDefault();
  async function restore(mask) {
    let error;
    for (let i = 0; i < 4; i++) {
      try {
        await ensureDeveloper();
        await sendLteMask(mask);
        const { lte_band_lock: now } = await get("lte_band_lock");
        if (decodeLteMask(now).join() === decodeLteMask(mask).join() || !isLteLocked(mask) && !isLteLocked(now)) {
          storage.remove(KEY);
          return;
        }
        error = new Error("the router kept another value");
      } catch (err) {
        error = err;
      }
      await sleep(3e3);
    }
    throw new Error(`Original LTE bands NOT restored: set ${decodeLteMask(mask).map((b) => `B${b}`).join("+")} by hand (${error.message})`);
  }
  async function explore(onProgress) {
    if (running) return null;
    if (storage.get(KEY)) throw new Error("Another exploration is running or was interrupted: reload the page");
    const { lte_band_lock: before } = await get("lte_band_lock");
    const original = isLteLocked(before) ? encodeLteMask(decodeLteMask(before)) : ALL_LTE_MASK;
    const bands = isLteLocked(before) ? decodeLteMask(before) : DEFAULT_BANDS;
    if (!await confirmAction(
      "Explore the other cells?",
      `The router is limited to one band at a time (${bands.map((b) => `B${b}`).join(", ")}), then the current bands are restored. Internet will drop or slow down for up to ${Math.ceil(bands.length * BAND_TIMEOUT / 6e4)} minutes. Keep this page open.`,
      "Explore"
    )) return null;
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
          await sleep(1e3);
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
  async function recoverInterrupted() {
    let pending = storage.get(KEY);
    while (pending && Date.now() - pending.time < ORPHAN_AFTER) {
      await sleep(5e3);
      if (running) return;
      pending = storage.get(KEY);
    }
    if (!pending) return;
    if (await confirmAction(
      "Restore the LTE bands?",
      "An exploration was interrupted and the router may still be limited to a single band.",
      "Restore"
    )) await restore(pending.mask);
    else storage.remove(KEY);
  }

  // src/features/history.js
  var samples = [];
  var value = (v) => Number.isNaN(parseFloat(v)) ? null : parseFloat(v);
  function record(signal2, time = Date.now()) {
    const [lte] = parseLteCells(signal2);
    const [nr] = parseNrCells(signal2);
    samples.push({
      time,
      type: signal2.network_type || "",
      lteCell: lte ? `${lte.band}/${lte.pci}` : "",
      nrCell: nr ? `${nr.band}/${nr.pci}` : "",
      lteRsrp: value(lte?.rsrp[0]),
      nrRsrp: value(nr?.rsrp[0]),
      lteSinr: value(lte?.sinr[0]),
      nrSinr: value(nr?.sinr[0])
    });
    if (samples.length > CFG.historySamples) samples.splice(0, samples.length - CFG.historySamples);
  }
  function toCsv(rows = samples) {
    const cols = ["type", "lteCell", "lteRsrp", "lteSinr", "nrCell", "nrRsrp", "nrSinr"];
    return [
      ["time", ...cols].join(","),
      ...rows.map((s2) => [new Date(s2.time).toISOString(), ...cols.map((c) => s2[c] ?? "")].join(","))
    ].join("\n");
  }

  // src/features/system.js
  async function rebootNow() {
    await send("REBOOT_DEVICE").catch((err) => {
      if (!(err instanceof TypeError) && err.name !== "TimeoutError") throw err;
    });
    toast("Router rebooting…", "warn");
  }
  async function reboot() {
    if (await confirmAction("Reboot the router?", "The connection drops for a couple of minutes.", "Reboot")) await rebootNow();
  }
  async function offerReboot(message) {
    if (await confirmAction(message, "A reboot may be needed to apply it. Reboot now?", "Reboot")) await rebootNow();
  }
  async function setBridge(on) {
    const text2 = on ? "The router stops routing: this page may become unreachable until you disable bridge mode or reset the router. It reboots now." : "The router goes back to normal routing and reboots now.";
    if (!await confirmAction(`${on ? "Enable" : "Disable"} bridge mode?`, text2)) return;
    await send("OPERATION_MODE", { opMode: on ? "LTE_BRIDGE" : "PPP", ethernet_port_specified: "1" });
    await rebootNow();
  }
  async function setArpProxy(on) {
    if (!await confirmAction(`${on ? "Enable" : "Disable"} ARP proxy?`, "The router reboots to apply it.")) return;
    await send("ARP_PROXY_SWITCH", { arp_proxy_switch: on ? "1" : "0" });
    await rebootNow();
  }
  async function resetTraffic() {
    if (!await confirmAction("Reset traffic counters?", "Session and monthly statistics are cleared.")) return;
    await send("RESET_DATA_COUNTER");
    toast("Traffic counters reset", "ok");
  }
  async function testConnection() {
    const start2 = performance.now();
    await get("loginfo");
    toast(`Router OK: ${Math.round(performance.now() - start2)} ms`, "ok");
  }
  async function reconnectWan() {
    if (!await confirmAction(
      "Reconnect the mobile network?",
      "Internet drops for 10-20 seconds. The modem gets a new IP and may attach to another cell."
    )) return;
    await send("DISCONNECT_NETWORK");
    toast("Disconnecting…", "warn");
    for (let i = 0; i < 15; i++) {
      await sleep(1e3);
      const { ppp_status: status } = await get("ppp_status").catch(() => ({}));
      if (status === "ppp_disconnected") break;
    }
    for (let attempt = 1; ; attempt++) {
      try {
        await send("CONNECT_NETWORK");
        toast("Reconnecting…", "ok");
        return;
      } catch (err) {
        if (attempt === 3) throw new Error(`Reconnect failed, use Connect in the router home page (${err.message})`);
        await sleep(3e3);
      }
    }
  }

  // src/features/cellLock.js
  var inRange = (v, min, max) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max;
  async function lockLteCell() {
    const [cell] = parseLteCells(state.signal);
    const answer = await ask({
      title: "Lock LTE cell",
      text: "Defaults to the connected cell. If it becomes unreachable the router stays without service until you unlock it.",
      fields: [
        { name: "pci", label: "PCI (0-503)", value: cell?.pci ?? "" },
        { name: "earfcn", label: "EARFCN", value: cell?.arfcn ?? "" }
      ],
      confirmLabel: "Lock",
      danger: true
    });
    if (!answer) return;
    if (!inRange(answer.pci, 0, 503)) throw new Error("PCI must be between 0 and 503");
    if (!inRange(answer.earfcn, 0, 68935)) throw new Error("EARFCN must be between 0 and 68935");
    await send("LTE_LOCK_CELL_SET", { lte_pci_lock: answer.pci, lte_earfcn_lock: answer.earfcn });
    await offerReboot("LTE cell lock set");
  }
  async function forceCell(cell) {
    const text2 = `PCI ${cell.pci}, EARFCN ${cell.arfcn}. The router reboots to apply it. ` + (cell.sameCarrier ? "The router has already used this frequency, so it should belong to your operator." : "WARNING: the router has never used this frequency, so it may belong to another operator. In that case you get no service until you remove the cell lock.");
    if (!await confirmAction("Force connection to this cell?", text2, "Lock and reboot")) return;
    await send("LTE_LOCK_CELL_SET", { lte_pci_lock: cell.pci, lte_earfcn_lock: cell.arfcn });
    await rebootNow();
  }
  async function unlockLteCell() {
    if (!await confirmAction("Remove the LTE cell lock?", "The router will choose the cell by itself.")) return;
    await send("LTE_LOCK_CELL_SET", { lte_pci_lock: "", lte_earfcn_lock: "" });
    await offerReboot("LTE cell lock removed");
  }
  async function lockNrCell() {
    const [cell] = parseNrCells(state.signal);
    const band = (cell?.band || "").replace(/\D/g, "");
    const answer = await ask({
      title: "Lock 5G cell",
      text: "Defaults to the connected cell. Check the SCS: usually 30 kHz on n38/n40/n77/n78, 15 kHz on n1/n3/n7/n28.",
      fields: [
        { name: "pci", label: "PCI (0-1007)", value: cell?.pci ?? "" },
        { name: "arfcn", label: "ARFCN", value: cell?.arfcn ?? "" },
        { name: "band", label: "Band", value: band },
        { name: "scs", label: "SCS (15/30/60/120)", value: band ? defaultScs(band) : "" }
      ],
      confirmLabel: "Lock",
      danger: true
    });
    if (!answer) return;
    if (!inRange(answer.pci, 0, 1007)) throw new Error("PCI must be between 0 and 1007");
    if (!inRange(answer.arfcn, 1, 3279165)) throw new Error("Invalid ARFCN");
    if (!inRange(answer.band, 1, 261)) throw new Error("Invalid band");
    if (!["15", "30", "60", "120"].includes(answer.scs)) throw new Error("SCS must be 15, 30, 60 or 120");
    await send("NR5G_LOCK_CELL_SET", { nr5g_cell_lock: [answer.pci, answer.arfcn, answer.band, answer.scs].join(",") });
    await offerReboot("5G cell lock set");
  }
  async function unlockNrCell() {
    if (!await confirmAction("Remove the 5G cell lock?", "The router will choose the cell by itself.")) return;
    await send("NR5G_LOCK_CELL_SET", { nr5g_cell_lock: "1,1,1,1" });
    await offerReboot("5G cell lock removed");
  }

  // src/features/scan.js
  var running2 = null;
  var isScanning = () => running2 !== null;
  var stopScan = () => {
    running2 = null;
  };
  async function scan(onUpdate) {
    if (running2) return null;
    const token = running2 = {};
    const found = /* @__PURE__ */ new Map();
    const steps = Math.ceil(CFG.scanTotalTime / CFG.scanInterval);
    const list = () => [...found.values()].sort((a, b) => (parseFloat(b.rsrp) || -999) - (parseFloat(a.rsrp) || -999));
    try {
      for (let i = 0; i <= steps && running2 === token; i++) {
        if (i) await sleep(CFG.scanInterval);
        if (running2 !== token) break;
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
              pci,
              arfcn: mainArfcn,
              rsrp: d.lte_rsrp_1,
              rsrq: d.lte_rsrq,
              enodeb: parseCellId(d.cell_id)?.enodeb,
              connected: true,
              sameCarrier: true
            });
          }
        }
        onUpdate(list(), Math.round(i / steps * 100));
      }
      return list();
    } finally {
      if (running2 === token) running2 = null;
    }
  }

  // src/features/sms.js
  function decodeSms(text2) {
    if (!text2 || text2.length % 4 || !/^[0-9a-f]+$/i.test(text2)) return text2 || "";
    return text2.match(/.{4}/g).map((c) => String.fromCharCode(parseInt(c, 16))).join("").replace(/\0/g, "");
  }
  function formatSmsDate(date) {
    const p = String(date || "").split(",").map((v) => v.padStart(2, "0"));
    return p.length < 5 ? "" : `20${p[0]}-${p[1]}-${p[2]} ${p[3]}:${p[4]}`;
  }
  async function listSms() {
    const { messages = [] } = await query({
      cmd: "sms_data_total",
      page: "0",
      data_per_page: "50",
      mem_store: "1",
      tags: "10",
      order_by: "order by id desc"
    });
    return messages.filter((m) => m.tag === "0" || m.tag === "1").map((m) => ({
      id: m.id,
      // A plain phone number is short or starts with "+"; an encoded one starts with 00xx.
      from: /^00[0-7]/.test(m.number) && m.number.length >= 12 ? decodeSms(m.number) : m.number,
      text: decodeSms(m.content),
      date: formatSmsDate(m.date),
      unread: m.tag === "1"
    }));
  }
  var markSmsRead = (id) => send("SET_MSG_READ", { msg_id: `${id};`, tag: "0" });

  // src/features/clients.js
  async function listClients() {
    const [lan, wifi] = await Promise.all([
      query({ cmd: "lan_station_list" }).catch(() => ({})),
      query({ cmd: "station_list" }).catch(() => ({}))
    ]);
    const seen = /* @__PURE__ */ new Map();
    const add = (items, link) => (Array.isArray(items) ? items : []).forEach((c) => seen.set(c.mac_addr, { name: c.hostname, ip: c.ip_addr, mac: c.mac_addr, link }));
    add(lan.lan_station_list || lan.station_list, "LAN");
    add(wifi.station_list, "Wi-Fi");
    return [...seen.values()];
  }

  // src/router/apn.js
  var SEP = "($)";
  var DNS_PRESETS = {
    Cloudflare: { v4: ["1.1.1.1", "1.0.0.1"], v6: ["2606:4700:4700::1111", "2606:4700:4700::1001"] },
    Quad9: { v4: ["9.9.9.9", "149.112.112.112"], v6: ["2620:fe::fe", "2620:fe::9"] },
    Google: { v4: ["8.8.8.8", "8.8.4.4"], v6: ["2001:4860:4860::8888", "2001:4860:4860::8844"] },
    AdGuard: { v4: ["94.140.14.14", "94.140.15.15"], v6: ["2a10:50c0::ad1:ff", "2a10:50c0::ad2:ff"] }
  };
  var range = [...Array(20).keys()];
  var UI = [
    "profile_name",
    "pdp_type",
    "wan_apn",
    "ppp_auth_mode",
    "ppp_username",
    "ppp_passwd",
    "dns_mode",
    "prefer_dns_manual",
    "standby_dns_manual",
    "ipv6_wan_apn",
    "ipv6_ppp_auth_mode",
    "ipv6_ppp_username",
    "ipv6_ppp_passwd",
    "ipv6_dns_mode",
    "ipv6_prefer_dns_manual",
    "ipv6_standby_dns_manual"
  ];
  var APN_FIELDS = [...range.map((i) => `APN_config${i}`), ...range.map((i) => `ipv6_APN_config${i}`)];
  var APN_ACTIVE_FIELDS = ["apn_interface_version", "apn_mode", "m_profile_name", ...UI, ...UI.map((f) => `${f}_ui`)];
  function parseItem(text2) {
    const f = (text2 || "").split(SEP);
    if (!f[0]) return null;
    return {
      name: f[0],
      apn: f[1] || "",
      auth: (f[4] || "none").toLowerCase(),
      user: f[5] || "",
      pass: f[6] || "",
      pdp: f[7] || "",
      dnsMode: f[10] || "auto",
      dns: [f[11] || "", f[12] || ""]
    };
  }
  function parseProfiles(d) {
    return range.flatMap((index) => {
      const v4 = parseItem(d[`APN_config${index}`]);
      const v6 = parseItem(d[`ipv6_APN_config${index}`]);
      const base = v4 || v6;
      return base ? [{ index, name: base.name, pdp: base.pdp || v6?.pdp || "", v4: v4 || v6, v6: v6 || v4 }] : [];
    });
  }
  function parseActive(d) {
    const v = (field) => (Number(d.apn_interface_version) >= 2 ? d[`${field}_ui`] : d[field]) || "";
    const part = (p) => ({
      apn: v(`${p}wan_apn`),
      auth: (v(`${p}ppp_auth_mode`) || "none").toLowerCase(),
      user: v(`${p}ppp_username`),
      pass: v(`${p}ppp_passwd`),
      dnsMode: v(`${p}dns_mode`) || "auto",
      dns: [v(`${p}prefer_dns_manual`), v(`${p}standby_dns_manual`)]
    });
    const v4 = part("");
    const v6 = part("ipv6_");
    return {
      mode: d.apn_mode,
      name: v("profile_name") || d.m_profile_name || "",
      pdp: v("pdp_type"),
      v4: v4.apn ? v4 : { ...v6, dnsMode: "auto", dns: ["", ""] },
      v6: v6.apn ? v6 : { ...v4, dnsMode: "auto", dns: ["", ""] }
    };
  }
  var hasV4 = (pdp) => pdp !== "IPv6";
  var hasV6 = (pdp) => /v6/i.test(pdp);
  function saveParams({ index, name, pdp, v4, v6 }, dns) {
    const family = (prefix, p, servers) => ({
      [`${prefix}wan_apn`]: p.apn,
      [`${prefix}ppp_auth_mode`]: p.auth,
      [`${prefix}ppp_username`]: p.user,
      [`${prefix}ppp_passwd`]: p.pass,
      [`${prefix}dns_mode`]: servers[0] ? "manual" : "auto",
      [`${prefix}prefer_dns_manual`]: servers[0] || "",
      [`${prefix}standby_dns_manual`]: servers[1] || ""
    });
    return {
      apn_action: "save",
      apn_mode: "manual",
      profile_name: name,
      wan_dial: "*99#",
      apn_select: "manual",
      pdp_type: pdp,
      pdp_select: "auto",
      pdp_addr: "",
      index: String(index),
      ...hasV4(pdp) && family("", v4, dns.v4),
      ...hasV6(pdp) && family("ipv6_", v6, dns.v6)
    };
  }
  var isIPv4 = (v) => /^(\d{1,3}\.){3}\d{1,3}$/.test(v) && v.split(".").every((n) => Number(n) <= 255);
  function isIPv6(v) {
    if (!/^[0-9a-f:]+$/i.test(v) || !v.includes(":")) return false;
    try {
      return Boolean(new URL(`http://[${v}]/`));
    } catch {
      return false;
    }
  }

  // src/features/dns.js
  var NAME = "PanelDNS";
  var MAX_PROFILES = 10;
  async function read() {
    return { active: parseActive(await get(APN_ACTIVE_FIELDS.join(","))), profiles: parseProfiles(await get(APN_FIELDS.join(","))) };
  }
  async function describeDns() {
    const { active } = await read();
    const text2 = (p) => p.dnsMode === "manual" ? p.dns.filter(Boolean).join(", ") : "automatic";
    return { profile: active.name, v4: hasV4(active.pdp) ? text2(active.v4) : "not used", v6: hasV6(active.pdp) ? text2(active.v6) : "not used" };
  }
  var activate = ({ mode, index, pdp }) => send("APN_PROC_EX", mode === "auto" ? { apn_mode: "auto" } : { apn_mode: "manual", apn_action: "set_default", set_default_flag: "1", pdp_type: pdp, index: String(index) });
  async function online(seconds) {
    await sleep(5e3);
    for (const end = Date.now() + seconds * 1e3; Date.now() < end; await sleep(2e3)) {
      const { ppp_status: status = "" } = await get("ppp_status").catch(() => ({}));
      if (/(^|_)connected$/.test(status)) return true;
    }
    return false;
  }
  async function setDns(label, dns) {
    const { active, profiles } = await read();
    if (!active.v4.apn && !active.v6.apn) throw new Error("Could not read the current APN: DNS not changed");
    if (!hasV6(active.pdp) && !dns.v4[0]) throw new Error("This connection is IPv4 only: enter an IPv4 DNS");
    if (!hasV4(active.pdp) && !dns.v6[0]) throw new Error("This connection is IPv6 only: enter an IPv6 DNS");
    if (!await confirmAction(
      `Use ${label} DNS?`,
      `A separate APN profile "${NAME}" is created with the settings of "${active.name}" and the new DNS. The connection restarts; if it does not come back the previous profile is restored.`
    )) return false;
    const mine = profiles.find((p) => p.name === NAME);
    const inUse = active.mode === "manual" && active.name === NAME;
    if (!mine && profiles.length >= MAX_PROFILES) throw new Error("No room for another APN profile: delete one first");
    const index = mine ? mine.index : profiles.length ? profiles[profiles.length - 1].index + 1 : 0;
    const before = profiles.find((p) => p.name === active.name);
    if (active.mode === "manual" && !before) throw new Error("The active APN profile is not in the list: DNS not changed");
    const previous = inUse ? storage.get("previous_apn") : { mode: active.mode, name: active.name, index: before?.index, pdp: active.pdp };
    const undo = inUse ? { save: saveParams({ ...active, index }, { v4: active.v4.dns, v6: active.v6.dns }), target: { mode: "manual", index, pdp: active.pdp } } : { target: previous };
    await send("APN_PROC_EX", saveParams({ ...active, name: NAME, index }, dns));
    const saved = (await read()).profiles.find((p) => p.name === NAME);
    const ok = saved && saved.index === index && (!hasV4(active.pdp) || saved.v4.dns[0] === (dns.v4[0] || "")) && (!hasV6(active.pdp) || saved.v6.dns[0].toLowerCase() === (dns.v6[0] || "").toLowerCase());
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
  async function customDns() {
    const answer = await ask({
      title: "Custom DNS",
      text: "Leave the IPv6 fields empty to keep the operator's IPv6 DNS.",
      fields: [
        { name: "a", label: "IPv4 primary", placeholder: "192.168.192.10" },
        { name: "b", label: "IPv4 secondary (optional)" },
        { name: "c", label: "IPv6 primary (optional)" },
        { name: "d", label: "IPv6 secondary (optional)" }
      ],
      confirmLabel: "Next"
    });
    if (!answer) return false;
    const v4 = [answer.a, answer.b].filter(Boolean);
    const v6 = [answer.c, answer.d].filter(Boolean);
    if (!v4.length && !v6.length) throw new Error("Enter at least one DNS server");
    if (!v4.every(isIPv4)) throw new Error("Invalid IPv4 address");
    if (!v6.every(isIPv6)) throw new Error("Invalid IPv6 address");
    return setDns("custom", { v4, v6 });
  }
  async function automaticDns() {
    const { active, profiles } = await read();
    if (active.name !== NAME) throw new Error("The DNS set by this panel is not in use");
    const previous = storage.get("previous_apn");
    const target = previous?.mode === "auto" ? previous : profiles.find((p) => p.name === previous?.name && p.name !== NAME);
    if (!target) throw new Error("The previous APN profile is unknown: choose it in the APN page and press Set as default");
    if (!await confirmAction("Go back to the previous DNS?", `The APN profile "${previous.name}" becomes active again and the connection restarts.`)) return false;
    await activate({ mode: previous.mode, index: target.index, pdp: target.pdp });
    toast(await online(60) ? "Previous DNS restored" : "Profile restored, but the connection is not up yet", "ok");
    return true;
  }

  // src/features/backup.js
  var int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  var isCell = (c) => c && int(c.pci, 0, 503) && int(c.arfcn, 0, 68935);
  var text = (v) => String(v ?? "").slice(0, 100);
  function createBackup() {
    return JSON.stringify({
      app: "zte-advanced-router-panel",
      format: 1,
      sites: storage.get("sites", []),
      learned: storage.get("learned", {}),
      ownArfcns: storage.get("own_arfcns", {}),
      dark: storage.get("dark"),
      showHidden: storage.get("show_hidden")
    }, null, 2);
  }
  function parseBackup(raw) {
    let d;
    try {
      d = JSON.parse(raw);
    } catch {
      throw new Error("This is not a valid backup file");
    }
    if (d?.app !== "zte-advanced-router-panel" || d.format !== 1) throw new Error("This is not a backup of this panel");
    const sites2 = (Array.isArray(d.sites) ? d.sites : []).filter((s2) => s2 && int(s2.enodeb, 1, 1048575)).map((s2) => ({
      enodeb: s2.enodeb,
      name: text(s2.name),
      cells: (Array.isArray(s2.cells) ? s2.cells : []).filter(isCell).map(({ pci, arfcn }) => ({ pci, arfcn }))
    }));
    const learned2 = {};
    for (const c of Object.values(d.learned || {})) {
      if (isCell(c) && int(c.enodeb, 1, 1048575)) {
        learned2[cellKey(c.pci, c.arfcn)] = { enodeb: c.enodeb, sector: int(c.sector, 0, 255) ? c.sector : 0, pci: c.pci, arfcn: c.arfcn, band: text(c.band), seen: Number(c.seen) || 0 };
      }
    }
    const ownArfcns2 = {};
    for (const [plmn2, list] of Object.entries(d.ownArfcns || {})) {
      if (/^(\d{3}-\d{2,3}|unknown)$/.test(plmn2) && Array.isArray(list)) ownArfcns2[plmn2] = list.filter((a) => int(a, 0, 68935));
    }
    return { sites: sites2, learned: learned2, ownArfcns: ownArfcns2, dark: d.dark, showHidden: d.showHidden };
  }
  function restoreBackup(b) {
    const sites2 = new Map(storage.get("sites", []).map((s2) => [s2.enodeb, s2]));
    b.sites.forEach((s2) => sites2.set(s2.enodeb, s2));
    storage.set("sites", [...sites2.values()].sort((x, y) => x.enodeb - y.enodeb));
    const learned2 = storage.get("learned", {});
    for (const [k, c] of Object.entries(b.learned)) if (!learned2[k] || learned2[k].seen < c.seen) learned2[k] = c;
    storage.set("learned", learned2);
    const own = storage.get("own_arfcns", {});
    for (const [k, list] of Object.entries(b.ownArfcns)) own[k] = [.../* @__PURE__ */ new Set([...own[k] || [], ...list])];
    storage.set("own_arfcns", own);
    if (typeof b.dark === "boolean") storage.set("dark", b.dark);
    if (typeof b.showHidden === "boolean") storage.set("show_hidden", b.showHidden);
  }

  // src/features/report.js
  function signalReport(d = state.signal) {
    const lte = parseLteCells(d);
    const nr = parseNrCells(d);
    const id = parseCellId(d.cell_id);
    const line = (label, c) => `${label} ${c.band} | RSRP ${c.rsrp[0] || "—"} dBm | RSRQ ${c.rsrq || "—"} dB | SINR ${c.sinr[0] || "—"} dB | BW ${c.bandwidth || "—"} MHz | ARFCN ${c.arfcn || "—"} | PCI ${c.pci ?? "—"}`;
    return [
      `=== ZTE signal report, ${(/* @__PURE__ */ new Date()).toLocaleString()} ===`,
      `Provider: ${d.network_provider_fullname || "—"} (${d.rmcc || "?"}-${d.rmnc || "?"})`,
      `Network: ${d.network_type || "—"}`,
      `Bands: ${describeBands([...lte, ...nr]) || "—"}`,
      `eNodeB / sector: ${id ? `${id.enodeb} / ${id.sector}` : "—"}`,
      ...lte.map((c, i) => line(i ? `LTE SCell ${i}` : "LTE PCell", c)),
      ...nr.map((c, i) => line(i ? `NR SCell ${i}` : "NR PCell", c))
    ].join("\n");
  }

  // src/ui/widgets.js
  function button(label, action, cls = "") {
    return h("button", { type: "button", class: `zte_btn ${cls}`, onclick: async (e) => {
      const el = e.currentTarget;
      el.disabled = true;
      try {
        await action(el);
      } catch (err) {
        toast(err.message, "error");
      } finally {
        el.disabled = false;
      }
    } }, label);
  }
  var buttons = (...list) => h("div", { class: "zte_btns" }, list);
  var note = (text2) => h("p", { class: "zte_note" }, text2);
  function section(title, content, { open = true, onOpen } = {}) {
    const key = `open_${title}`;
    const el = h("details", { class: "zte_sec" }, h("summary", {}, title), content);
    el.open = storage.get(key, open);
    el.addEventListener("toggle", () => {
      storage.set(key, el.open);
      if (el.open && onOpen) onOpen();
    });
    return el;
  }
  function table(headers, rows) {
    return h("div", { class: "zte_scroll" }, h(
      "table",
      {},
      h("thead", {}, h("tr", {}, headers.map((t) => h("th", {}, t)))),
      h("tbody", {}, rows.map((cells) => h("tr", {}, cells.map((c) => h("td", {}, c ?? "—")))))
    ));
  }

  // src/ui/sitesSection.js
  var STATUS = {
    connected: ["★ connected", "good"],
    received: ["● received", "good"],
    probable: ["◐ probably received", "warn"],
    "not received": ["○ not received now", ""],
    unknown: ["? PCI not known yet", ""]
  };
  async function editSite(site = { enodeb: "", name: "", cells: [] }) {
    const answer = await ask({
      title: site.enodeb ? `eNodeB ${site.enodeb}` : "Add an eNodeB",
      text: "Only the eNodeB is required: PCI and EARFCN are learned when the router connects to it. The list stays in this browser.",
      fields: [
        { name: "enodeb", label: "eNodeB ID (decimal)", value: site.enodeb },
        { name: "name", label: "Name (optional)", value: site.name },
        { name: "cells", label: "Cells as PCI/EARFCN (optional)", value: site.cells.map((c) => `${c.pci}/${c.arfcn}`).join(", "), placeholder: "210/1300, 311/6300" }
      ],
      confirmLabel: "Save"
    });
    if (!answer) return;
    const enodeb = /^\d+$/.test(answer.enodeb) ? Number(answer.enodeb) : 0;
    if (enodeb < 1 || enodeb > 1048575) throw new Error("The eNodeB must be a number between 1 and 1048575");
    const cells = parseCellList(answer.cells);
    if (!cells) throw new Error("Write the cells as PCI/EARFCN, e.g. 210/1300, 311/6300");
    if (site.enodeb && site.enodeb !== enodeb) removeSite(site.enodeb);
    saveSite({ enodeb, name: answer.name, cells });
  }
  var lockButton = (c) => c.connected ? "★" : button(c.sameCarrier ? "Lock" : "⚠ Lock", () => forceCell(c));
  var signal = (c) => h("b", { class: rsrpLevel(c.rsrp) }, c.rsrp || "—");
  function sitesSection() {
    const list = h("div");
    const others = h("div");
    const progress = h("p", { class: "zte_note", role: "status", hidden: true });
    let drawn2 = "";
    function update(force = false) {
      if (!el.open) return;
      const sites2 = siteStatus();
      const mine = new Set(sites2.map((s2) => s2.enodeb));
      const learned2 = learnedCells();
      const rest = receivedCells().map((c) => ({ ...c, id: identify(c, sites2, learned2) })).filter((c) => !mine.has(c.id?.enodeb));
      const strip = (cells) => cells.map(({ time, ...c }) => c);
      const key = JSON.stringify([sites2.map((s2) => ({ ...s2, received: strip(s2.received) })), strip(rest), Object.keys(learned2).length]);
      if (!force && (key === drawn2 || list.matches(":hover") || others.matches(":hover"))) return;
      drawn2 = key;
      list.replaceChildren(...sites2.length ? sites2.map((s2) => {
        const [label, cls] = STATUS[s2.status];
        return h(
          "div",
          { class: "zte_cell" },
          h("h4", {}, `eNodeB ${s2.enodeb}${s2.name ? ` · ${s2.name}` : ""} `, h("span", { class: cls }, label)),
          s2.received.length ? table(["RSRP", "PCI", "EARFCN", "Match", ""], s2.received.map((c) => [signal(c), c.pci, c.arfcn, c.id.how, lockButton(c)])) : null,
          buttons(
            button("✏ Edit", async () => {
              await editSite(s2);
              update(true);
            }),
            button("🗑 Remove", () => {
              removeSite(s2.enodeb);
              update(true);
            }, "danger")
          )
        );
      }) : [note("Add the eNodeB IDs of the sites around you (from public cell maps) to see which ones you receive.")]);
      others.replaceChildren(
        h("h4", {}, "Other received cells"),
        rest.length ? table(["RSRP", "PCI", "EARFCN", "Operator", "eNodeB", ""], rest.map((c) => [
          signal(c),
          c.pci,
          c.arfcn,
          c.sameCarrier ? "yours" : "unknown",
          c.id ? `${c.id.enodeb}${c.id.how === "probable" ? " ?" : ""}` : "—",
          lockButton(c)
        ])) : note("None."),
        note(`${Object.keys(learned2).length} cells learned so far. "?" means probable. Operator is "yours" when the router has already used that frequency.`)
      );
    }
    const el = section("Known sites (eNodeB)", [
      list,
      others,
      progress,
      buttons(
        button("➕ Add eNodeB…", async () => {
          await editSite();
          update(true);
        }),
        button("Forget learned cells", async () => {
          if (await confirmAction("Forget the learned cells?", "Your eNodeB list is kept.", "Forget")) {
            forgetLearned();
            update(true);
          }
        }, "danger"),
        button("🧭 Explore other bands", async () => {
          try {
            const result = await explore((text2) => {
              progress.hidden = false;
              progress.textContent = text2;
            });
            if (!result) return;
            const ids = [...new Set(result.found.map((c) => c.enodeb))];
            toast(`Exploration ${result.cancelled ? "stopped" : "finished"}: ${result.found.length} cells identified (eNodeB ${ids.join(", ") || "none"}). Bands restored.`, "ok");
          } finally {
            progress.hidden = true;
            update(true);
          }
        }),
        h("button", { type: "button", class: "zte_btn", onclick: cancelExplore }, "⏹ Stop exploring")
      )
    ], { onOpen: () => update(true) });
    return { el, update };
  }

  // src/ui/chart.js
  var NS = "http://www.w3.org/2000/svg";
  var s = (tag, attrs = {}, text2) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text2 !== void 0) el.textContent = text2;
    return el;
  };
  var W = 400;
  var H = 110;
  var PAD = { l: 34, r: 8, t: 6, b: 16 };
  function createChart({ title, unit, step, series }) {
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "none", role: "img", "aria-label": title });
    const tip = h("div", { class: "zte_tip", hidden: true });
    const key = (c) => h("span", { class: "zte_key", style: `background:var(${c})` });
    const node = h(
      "div",
      { class: "zte_chart" },
      h("h4", {}, `${title} (${unit})`),
      h("div", { class: "zte_legend" }, series.map((x2) => h("span", {}, key(x2.color), x2.label))),
      svg,
      tip
    );
    let data = [];
    let hover = null;
    const x = (i) => PAD.l + (data.length > 1 ? i / (data.length - 1) : 1) * (W - PAD.l - PAD.r);
    function render() {
      svg.replaceChildren();
      const values = data.flatMap((d) => series.map((q) => d[q.key])).filter((v) => v !== null);
      if (!values.length) {
        svg.append(s("text", { x: W / 2, y: H / 2, "text-anchor": "middle" }, "No data yet"));
        tip.hidden = true;
        return;
      }
      const min = Math.floor((Math.min(...values) - 1) / step) * step;
      const max = Math.ceil((Math.max(...values) + 1) / step) * step;
      const y = (v) => PAD.t + (max - v) / (max - min) * (H - PAD.t - PAD.b);
      for (const v of [min, (min + max) / 2, max]) {
        svg.append(
          s("line", { class: "grid", x1: PAD.l, x2: W - PAD.r, y1: y(v), y2: y(v) }),
          s("text", { x: PAD.l - 4, y: y(v) + 3, "text-anchor": "end" }, Math.round(v))
        );
      }
      const ago = Math.round((data[data.length - 1].time - data[0].time) / 1e3);
      svg.append(
        s("text", { x: PAD.l, y: H - 3 }, ago >= 60 ? `${Math.round(ago / 60)} min ago` : `${ago} s ago`),
        s("text", { x: W - PAD.r, y: H - 3, "text-anchor": "end" }, "now")
      );
      for (const q of series) {
        let path = "";
        let pen = "M";
        data.forEach((d, i2) => {
          if (d[q.key] === null) {
            pen = "M";
            return;
          }
          path += `${pen}${x(i2).toFixed(1)} ${y(d[q.key]).toFixed(1)}`;
          pen = "L";
        });
        svg.append(s("path", { d: path, style: `stroke:var(${q.color})` }));
      }
      const i = hover === null ? data.length - 1 : Math.min(hover, data.length - 1);
      if (hover !== null) svg.append(s("line", { class: "cross", x1: x(i), x2: x(i), y1: PAD.t, y2: H - PAD.b }));
      for (const q of series) {
        if (data[i][q.key] !== null) svg.append(s("circle", { cx: x(i), cy: y(data[i][q.key]), r: 4, style: `fill:var(${q.color})` }));
      }
      tip.hidden = hover === null;
      if (hover !== null) {
        tip.replaceChildren(
          h("div", {}, new Date(data[i].time).toLocaleTimeString()),
          ...series.map((q) => h("div", {}, key(q.color), h("b", {}, data[i][q.key] === null ? "—" : `${data[i][q.key]} ${unit}`), q.label))
        );
        const left = x(i) / W * 100;
        tip.style.left = left < 50 ? `calc(${left}% + 10px)` : "auto";
        tip.style.right = left < 50 ? "auto" : `calc(${100 - left}% + 10px)`;
      }
    }
    svg.addEventListener("pointermove", (e) => {
      if (!data.length) return;
      const box = svg.getBoundingClientRect();
      const ratio = ((e.clientX - box.left) / box.width * W - PAD.l) / (W - PAD.l - PAD.r);
      hover = Math.round(Math.min(1, Math.max(0, ratio)) * (data.length - 1));
      render();
    });
    svg.addEventListener("pointerleave", () => {
      hover = null;
      render();
    });
    return { node, update(rows) {
      data = rows;
      render();
    } };
  }

  // src/ui/styles.css
  var styles_default = '#zte_panel, .zte_dialog, #zte_toasts {\n  --bg: #f7f8fa; --card: #ffffff; --ink: #191919; --muted: #666666; --line: #e3e5e8;\n  --accent: #1b64be; --accent-ink: #ffffff; --hover: #eaf2fc;\n  --good: #00701a; --warn: #a35200; --bad: #c22f30;\n  --s1: #257de0; --s2: #f47230;\n  color-scheme: light;\n  font: 12px/1.4 "Segoe UI", system-ui, sans-serif; color: var(--ink);\n}\n:root.zte_dark :is(#zte_panel, .zte_dialog, #zte_toasts) {\n  --bg: #121212; --card: #191919; --ink: #efefef; --muted: #9c9c9c; --line: #333333;\n  --accent: #6aabf1; --accent-ink: #0b1a2b; --hover: #22303f;\n  --good: #4fd062; --warn: #fbb315; --bad: #f58a8b;\n  --s1: #338ced; --s2: #e76624;\n  color-scheme: dark;\n}\n#zte_panel { position: fixed; top: 12px; left: 12px; z-index: 2147483000; width: 440px; max-width: calc(100vw - 24px);\n  max-height: 94vh; display: flex; flex-direction: column; background: var(--bg); border: 1px solid var(--line);\n  border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,.2); text-align: left; }\n:is(#zte_panel, .zte_dialog) * { box-sizing: border-box; }\n#zte_panel [hidden] { display: none !important; }\n#zte_header { display: flex; align-items: center; gap: 8px; padding: 9px 12px; background: #1757ac; color: #fff;\n  border-radius: 11px 11px 0 0; cursor: move; user-select: none; touch-action: none; }\n#zte_panel.min #zte_header { border-radius: 11px; }\n#zte_panel.min > :not(#zte_header) { display: none; }\n#zte_header h2 { flex: 1; margin: 0; font-size: 13px; font-weight: 700; color: #fff; }\n#zte_dot { width: 10px; height: 10px; border-radius: 50%; background: #9c9c9c; }\n#zte_dot.ok { background: #4fd062; } #zte_dot.warn { background: #fbb315; } #zte_dot.error { background: #ff6b6b; }\n.zte_icon { padding: 3px 8px; border: 1px solid rgba(255,255,255,.35); border-radius: 5px; background: rgba(255,255,255,.14);\n  color: #fff; font: inherit; cursor: pointer; }\n.zte_icon:hover { background: rgba(255,255,255,.3); }\n#zte_body { flex: 1; overflow-y: auto; padding: 10px; scrollbar-width: thin; }\n#zte_footer { padding: 5px; text-align: center; font-size: 10px; color: var(--muted); }\n.zte_sec { margin: 0 0 8px; padding: 0 10px; background: var(--card); border: 1px solid var(--line); border-radius: 8px; }\n.zte_sec > summary { display: list-item; padding: 8px 0; font-size: 11px; font-weight: 700; color: var(--accent); cursor: pointer; }\n.zte_sec[open] { padding-bottom: 9px; }\n#zte_panel h4 { margin: 8px 0 3px; font-size: 11px; font-weight: 700; color: var(--ink); }\n.zte_note { margin: 0 0 6px; font-size: 11px; color: var(--muted); }\n.zte_row { display: flex; justify-content: space-between; gap: 10px; padding: 3px 0; border-bottom: 1px solid var(--line); font-size: 11px; }\n.zte_row > :first-child { flex-shrink: 0; color: var(--muted); }\n.zte_row > :last-child { font-weight: 600; text-align: right; word-break: break-word; }\n#zte_panel .good { color: var(--good); } #zte_panel .warn { color: var(--warn); } #zte_panel .bad { color: var(--bad); }\n.zte_cell { margin-bottom: 6px; padding: 6px 9px; background: var(--bg); border-left: 3px solid var(--s1); border-radius: 6px; }\n.zte_cell.nr { border-left-color: var(--s2); }\n#zte_panel .zte_cell h4 { margin: 0 0 3px; }\n.zte_grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px; }\n.zte_btns { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 6px; }\n.zte_btn { padding: 6px 8px; background: var(--card); border: 1px solid var(--line); border-radius: 6px; color: var(--ink);\n  font: inherit; font-size: 11px; text-align: center; text-decoration: none; cursor: pointer; }\n.zte_btn:hover { background: var(--hover); border-color: var(--accent); color: var(--ink); text-decoration: none; }\n.zte_btn:disabled { opacity: .5; cursor: progress; }\n.zte_btn.danger { color: var(--bad); } .zte_btn.full { grid-column: 1 / -1; }\n.zte_btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }\n.zte_btn.primary.danger { background: #c22f30; border-color: #c22f30; color: #fff; }\n.zte_btn.coffee, .zte_btn.coffee:hover { background: #ffdd00; border-color: #e0c200; color: #1a1a1a; font-weight: 600; }\n.zte_btn.coffee:hover { background: #ffe74d; }\n.zte_chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }\n.zte_chip { padding: 3px 9px; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; color: var(--ink);\n  font: inherit; font-size: 11px; cursor: pointer; }\n.zte_chip[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }\n#zte_panel :focus-visible, .zte_dialog :focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }\n#zte_panel table { width: 100%; border-collapse: collapse; font-size: 11px; }\n#zte_panel :is(th, td) { padding: 3px 5px; border-bottom: 1px solid var(--line); text-align: left; }\n#zte_panel th { font-weight: 600; color: var(--muted); }\n.zte_scroll { max-height: 240px; overflow: auto; }\n.zte_sms { padding: 6px 0; border-bottom: 1px solid var(--line); }\n.zte_sms p { margin: 2px 0 0; white-space: pre-wrap; word-break: break-word; }\n.zte_sms small { color: var(--muted); }\n.zte_chart { position: relative; margin-bottom: 8px; }\n.zte_chart svg { display: block; width: 100%; height: 110px; }\n.zte_chart text { fill: var(--muted); font-size: 10px; }\n.zte_chart .grid { stroke: var(--line); } .zte_chart .cross { stroke: var(--muted); }\n.zte_chart path { fill: none; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }\n.zte_chart circle { stroke: var(--card); stroke-width: 2; }\n.zte_legend { display: flex; gap: 12px; font-size: 11px; color: var(--muted); }\n.zte_key { display: inline-block; width: 12px; height: 2px; margin-right: 5px; vertical-align: middle; }\n.zte_tip { position: absolute; top: 18px; padding: 5px 8px; background: var(--card); border: 1px solid var(--line); border-radius: 6px;\n  font-size: 11px; pointer-events: none; box-shadow: 0 2px 8px rgba(0,0,0,.15); white-space: nowrap; }\n.zte_tip b { margin-right: 5px; }\n#zte_toasts { position: fixed; top: 18px; right: 18px; z-index: 2147483647; display: flex; flex-direction: column; gap: 8px; max-width: 360px; }\n.zte_toast { padding: 11px 16px; border-radius: 8px; background: #1757ac; color: #fff; font-size: 13px; box-shadow: 0 4px 15px rgba(0,0,0,.25); word-break: break-word; }\n.zte_toast.ok { background: #00701a; } .zte_toast.warn { background: #9a4d00; } .zte_toast.error { background: #b32425; }\n.zte_dialog { width: 380px; max-width: 92vw; padding: 16px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; }\n.zte_dialog::backdrop { background: rgba(0,0,0,.45); }\n.zte_dialog h3 { margin: 0 0 8px; font-size: 15px; font-weight: 700; color: var(--ink); }\n.zte_dialog p { margin: 0 0 10px; }\n.zte_dialog label { display: block; margin-bottom: 8px; font-weight: 400; }\n.zte_dialog input { display: block; width: 100%; margin-top: 3px; padding: 7px; background: var(--bg); border: 1px solid var(--line); border-radius: 6px; color: var(--ink); font: inherit; }\n.zte_dialog_btns { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }\n\n/* Router page: reveal what the firmware hides with .hide (popups excluded). */\n.zte_show_hidden .hide:not(.promptDiv, [style*="display: none"]) { display: revert !important; outline: 1px dashed #9c9c9c; }\n.zte_show_hidden #ipv4_section .row { display: block !important; }\n';

  // src/ui/panel.js
  var row = (label, id) => h("div", { class: "zte_row", id: `${id}_row` }, h("span", {}, label), h("span", { id }, "—"));
  function bandPicker({ prefix, common, max, lock, unlock, extra: control }) {
    const chosen = /* @__PURE__ */ new Set();
    const chips = h("div", { class: "zte_chips" }, common.map((b) => h("button", { type: "button", class: "zte_chip", "aria-pressed": "false", onclick: (e) => {
      if (!chosen.delete(b)) chosen.add(b);
      e.currentTarget.setAttribute("aria-pressed", String(chosen.has(b)));
    } }, prefix + b)));
    const other = h("input", { type: "text", placeholder: "others, e.g. 5+26", style: "width:120px", "aria-label": "Other bands" });
    chips.append(other, ...control ? [control] : []);
    return [chips, buttons(
      button("🔒 Lock selected bands", async () => {
        const extra = other.value.trim() ? parseBandList(other.value, max) : [];
        if (!extra) throw new Error(`Invalid band list: use numbers up to ${max}, e.g. 1+3+7`);
        const list = [.../* @__PURE__ */ new Set([...chosen, ...extra])].sort((a, b) => a - b);
        if (!list.length) throw new Error("Select at least one band");
        await lock(list);
      }),
      button("🔓 Unlock", unlock, "danger")
    )];
  }
  function scanSection() {
    const status = h("p", { class: "zte_note" }, "Collects the cells seen by the router for 18 seconds. The router does not report the eNodeB of neighbours.");
    const out = h("div");
    const draw = (cells) => out.replaceChildren(table(["RSRP", "PCI", "EARFCN", "RSRQ", ""], cells.map((c) => [
      h("b", { class: rsrpLevel(c.rsrp) }, c.rsrp || "—"),
      c.pci,
      c.arfcn,
      c.rsrq,
      c.connected ? `★ eNodeB ${c.enodeb ?? "?"}` : button(c.sameCarrier ? "Force" : "⚠ Force", () => forceCell(c))
    ])));
    return [status, buttons(
      button("🔍 Start scan", async () => {
        const cells = await scan((list, pct) => {
          status.textContent = `Scanning… ${pct}%`;
          draw(list);
        });
        if (cells) status.textContent = `Scan finished: ${cells.length} cells`;
      }),
      h("button", { type: "button", class: "zte_btn", onclick: () => isScanning() && stopScan() }, "⏹ Stop")
    ), out];
  }
  function historySection() {
    const series = (kind) => [
      { key: `lte${kind}`, label: "LTE", color: "--s1" },
      { key: `nr${kind}`, label: "5G", color: "--s2" }
    ];
    const charts = [
      createChart({ title: "RSRP", unit: "dBm", step: 10, series: series("Rsrp") }),
      createChart({ title: "SINR", unit: "dB", step: 10, series: series("Sinr") })
    ];
    const el = section("Signal history", [
      charts.map((c) => c.node),
      buttons(button("⬇ Export CSV", () => {
        if (!samples.length) throw new Error("No samples yet");
        downloadText(`zte-signal-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/:/g, "")}.csv`, toCsv(), "text/csv");
      }), button("Clear", () => {
        samples.length = 0;
        charts.forEach((c) => c.update([]));
      }))
    ]);
    return { el, update: () => el.open && charts.forEach((c) => c.update(samples)) };
  }
  function loadable(title, load) {
    const out = h("div", {}, note("Press Refresh to load."));
    const refresh = button("↻ Refresh", async () => {
      out.replaceChildren(...[await load(() => refresh.click())].flat());
    }, "full");
    return section(title, [out, buttons(refresh)], { open: false, onOpen: () => refresh.click() });
  }
  var smsSection = () => loadable("SMS inbox", async (reload) => {
    const list = await listSms();
    if (!list.length) return note("No messages.");
    return h("div", { class: "zte_scroll" }, list.map((m) => h(
      "div",
      { class: "zte_sms" },
      h("b", {}, `${m.unread ? "● " : ""}${m.from}`),
      " ",
      h("small", {}, m.date),
      h("p", {}, m.text),
      m.unread && button("Mark as read", async () => {
        await markSmsRead(m.id);
        reload();
      })
    )));
  });
  var clientsSection = () => loadable("Connected devices", async () => {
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
        await refresh().catch(() => {
        });
      }
    }, cls);
    return section("DNS & APN", [
      row("APN profile", "dns_profile"),
      row("IPv4 DNS", "dns_v4"),
      row("IPv6 DNS", "dns_v6"),
      buttons(
        Object.entries(DNS_PRESETS).map(([name, dns]) => action(name, () => setDns(name, dns))),
        action("✏ Custom…", customDns),
        action("↩ Previous DNS", automaticDns),
        button("⚙ Open APN page", openApn, "full")
      ),
      note("Devices or browsers with their own DNS settings ignore this one.")
    ], { open: false, onOpen: () => refresh().catch((err) => toast(err.message, "error")) });
  }
  function backupButtons() {
    const file = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: async () => {
      const [chosen] = file.files;
      file.value = "";
      if (!chosen) return;
      try {
        const data = parseBackup(await chosen.text());
        if (!await confirmAction("Import this backup?", `${data.sites.length} eNodeB and ${Object.keys(data.learned).length} learned cells are merged with the current ones. The page reloads.`, "Import")) return;
        restoreBackup(data);
        location.reload();
      } catch (err) {
        toast(err.message, "error");
      }
    } });
    return [
      h("h4", {}, "Backup"),
      note("eNodeB list, learned cells and preferences. No password, but it reveals your area: keep it private."),
      buttons(
        button("⬇ Export backup", () => downloadText(`zte-panel-backup-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`, createBackup(), "application/json")),
        button("⬆ Import backup…", () => file.click())
      ),
      file
    ];
  }
  function advanced() {
    const label = () => `👁 Hidden elements: ${hiddenShown() ? "ON" : "OFF"}`;
    const saved = () => hasSavedPassword() ? "🔑 Forget password" : "🔑 Auto login…";
    return [
      buttons(
        button("Bridge ON", () => setBridge(true)),
        button("Bridge OFF", () => setBridge(false)),
        button("ARP proxy ON", () => setArpProxy(true)),
        button("ARP proxy OFF", () => setArpProxy(false)),
        button(label(), (el) => {
          applyHidden(!hiddenShown());
          el.textContent = label();
        }),
        button(saved(), async (el) => {
          if (hasSavedPassword()) {
            forgetPassword();
            toast("Saved password removed", "ok");
          } else if (await savePassword()) toast("Automatic login enabled", "ok");
          el.textContent = saved();
        }),
        button("🛠 Developer login", async () => {
          await ensureDeveloper();
          toast("Developer session ready", "ok");
        }),
        button("📋 Copy signal report", async () => {
          if (!await copyText(signalReport())) throw new Error("Copy blocked by the browser");
          toast("Report copied", "ok");
        }),
        button("🔄 Reboot router", reboot, "danger full")
      ),
      backupButtons(),
      h("h4", {}, "Hidden router pages"),
      h("div", { class: "zte_btns" }, HIDDEN_PAGES.map(([hash, name]) => h("a", { class: "zte_btn", href: `#${hash}` }, name)))
    ];
  }
  var setDark = (on) => {
    storage.set("dark", on);
    document.documentElement.classList.toggle("zte_dark", on);
  };
  function makeDraggable(panel, header) {
    const place = (left, top) => {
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
  function createPanel() {
    const nrKinds = h(
      "select",
      { "aria-label": "Apply to" },
      ["SA+NSA", "NSA", "SA"].map((k) => h("option", { value: k }, k))
    );
    document.head.append(h("style", {}, styles_default));
    setDark(storage.get("dark", matchMedia("(prefers-color-scheme: dark)").matches));
    const history = historySection();
    const sites2 = sitesSection();
    const mode = (label, value2, cls) => button(label, () => setNetworkMode(value2), cls);
    const panel = h("div", { id: "panel" });
    const minimize = h("button", { type: "button", class: "zte_icon", title: "Minimize", onclick: () => setMin(!panel.classList.contains("min")) });
    const setMin = (min) => {
      panel.classList.toggle("min", min);
      minimize.textContent = min ? "+" : "−";
      storage.set("min", min);
    };
    const icon = (text2, title, fn) => h("button", { type: "button", class: "zte_icon", title, "aria-label": title, onclick: fn }, text2);
    const header = h(
      "div",
      { id: "header" },
      h("span", { id: "dot" }),
      h("h2", {}, "ZTE Advanced Router Panel"),
      icon("⚡", "Test connection", () => testConnection().catch(() => toast("Router unreachable", "error"))),
      icon("◐", "Light / dark", () => setDark(!document.documentElement.classList.contains("zte_dark"))),
      minimize
    );
    const body = h(
      "div",
      { id: "body" },
      section("Network", [
        row("Provider", "provider"),
        row("MCC-MNC", "plmn"),
        row("Type", "type"),
        row("Bands", "bands"),
        row("LTE CA", "lte_ca"),
        row("5G CA", "nr_ca"),
        row("eNodeB / sector", "enodeb"),
        row("Cell ID", "cell_id"),
        row("5G Cell ID", "nr_cell_id"),
        row("WAN IP", "wan_ip"),
        row("TX power", "tx_power"),
        row("Temperature", "temps"),
        row("Session", "session"),
        row("Next IP change", "ip_cycle"),
        row("LTE cell lock", "lte_cell_lock"),
        row("5G cell lock", "nr_cell_lock")
      ]),
      section("Signal", h("div", { id: "cells" })),
      history.el,
      sites2.el,
      section("Neighbour cells", h("div", { id: "neighbors" }), { open: false }),
      section("Cell scan & force connect", scanSection(), { open: false }),
      section("Network mode", buttons(
        mode("Auto (5G/4G)", "WL_AND_5G"),
        mode("5G NSA", "LTE_AND_5G"),
        mode("5G SA", "Only_5G"),
        mode("5G + LTE", "4G_AND_5G"),
        mode("LTE only", "Only_LTE"),
        mode("3G only", "Only_WCDMA"),
        mode("✏ Custom…", null, "full")
      )),
      section("LTE bands", [row("Lock", "lte_band_lock"), bandPicker({
        prefix: "B",
        common: COMMON_LTE_BANDS,
        max: 48,
        lock: lockLteBands,
        unlock: () => unlockBands({ lte: true })
      })]),
      section("5G bands", [
        row("SA lock", "nr_sa_band_lock"),
        row("NSA lock", "nr_nsa_band_lock"),
        bandPicker({
          prefix: "n",
          common: COMMON_NR_BANDS,
          max: 261,
          extra: nrKinds,
          lock: (list) => lockNrBands(list, nrKinds.value.split("+")),
          unlock: () => unlockBands({ nr: nrKinds.value.split("+") })
        }),
        buttons(
          button("↩ Restore previous 5G lock", restoreNrBands, "full"),
          button("🔓 Unlock all bands (LTE + 5G)", () => unlockBands({ lte: true, nr: ["SA", "NSA"] }), "danger full")
        )
      ]),
      section("Cell lock", buttons(
        button("🔒 LTE lock…", lockLteCell),
        button("🔓 LTE unlock", unlockLteCell, "danger"),
        button("🔒 5G lock…", lockNrCell),
        button("🔓 5G unlock", unlockNrCell, "danger"),
        button("🔀 Reconnect WAN (no reboot)", reconnectWan, "full")
      )),
      section("Traffic", [
        row("⬆ Upload", "tx_speed"),
        row("⬇ Download", "rx_speed"),
        row("Session sent", "sess_tx"),
        row("Session received", "sess_rx"),
        row("Session total", "sess_total"),
        row("Month sent", "month_tx"),
        row("Month received", "month_rx"),
        row("Month total", "month_total"),
        row("Month connected", "month_time"),
        buttons(button("↺ Reset counters", resetTraffic, "danger full"))
      ]),
      smsSection(),
      clientsSection(),
      dnsSection(),
      section("Device info", [
        row("SIM", "sim"),
        row("PIN status", "pin"),
        row("IMSI", "imsi"),
        row("Number", "msisdn"),
        row("IMEI", "imei"),
        row("Firmware", "firmware"),
        row("Hardware", "hardware"),
        row("Web UI", "web"),
        row("MAC", "mac"),
        row("LAN IP", "lan_ip"),
        row("WAN IPv6", "wan_ipv6"),
        row("WAN mode", "wan_mode"),
        row("PDP type", "pdp"),
        row("LAN domain", "domain"),
        row("GPS", "gps")
      ], { open: false }),
      section("Advanced", advanced()),
      CFG.bmac && h("div", { class: "zte_btns" }, h("a", {
        class: "zte_btn coffee full",
        href: "https://buymeacoffee.com/cerix",
        target: "_blank",
        rel: "noopener noreferrer"
      }, "☕ Buy me a coffee"))
    );
    panel.append(header, body, h("div", { id: "footer" }, `v${CFG.version} · by Cerix · drag the header to move`));
    document.body.append(panel);
    setMin(storage.get("min", false));
    makeDraggable(panel, header);
    return { updateHistory: history.update, updateSites: sites2.update };
  }
  function setStatus(status, title) {
    const dot = byId("dot");
    if (dot) {
      dot.className = status;
      dot.title = title;
    }
  }

  // src/lib/format.js
  var num = (v) => Number.parseInt(v, 10) || 0;
  function formatBytes(value2) {
    const b = num(value2);
    if (b < 1024) return `${b} B`;
    if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} KB`;
    if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(2)} MB`;
    return `${(b / 1024 ** 3).toFixed(2)} GB`;
  }
  function formatSpeed(value2) {
    const b = num(value2);
    return `${(b * 8 / 1e6).toFixed(2)} Mbit/s (${formatBytes(b)}/s)`;
  }
  function formatDuration(value2) {
    const s2 = Math.max(0, num(value2));
    return [Math.floor(s2 / 3600), Math.floor(s2 % 3600 / 60), s2 % 60].map((n) => String(n).padStart(2, "0")).join(":");
  }

  // src/ui/update.js
  var optional = (id, value2) => {
    show(`${id}_row`, Boolean(value2));
    setText(id, value2);
  };
  var selecting = (el) => {
    const sel = getSelection();
    return !sel.isCollapsed && el.contains(sel.anchorNode);
  };
  var drawn = /* @__PURE__ */ new Map();
  function redraw(id, data, build) {
    const el = byId(id);
    const key = JSON.stringify(data);
    if (!el || drawn.get(id) === key || selecting(el)) return;
    drawn.set(id, key);
    el.replaceChildren(...build());
  }
  var metric = (label, value2, level2) => h("div", { class: "zte_row" }, h("span", {}, label), h("span", { class: level2 && level2(value2) || "" }, String(value2 ?? "—")));
  var antennas = (label, values, level2) => values.map((v, i) => v !== "" && metric(values.length > 1 ? `${label}${i + 1}` : label, v, level2));
  function cellCard(cell, i, nr) {
    return h(
      "div",
      { class: `zte_cell${nr ? " nr" : ""}` },
      h("h4", {}, `${nr ? "5G" : "LTE"} ${i ? `SCell ${i}` : "PCell"}: ${cell.band}`),
      h(
        "div",
        { class: "zte_grid" },
        h("div", {}, antennas("RSRP", cell.rsrp, rsrpLevel), cell.rsrq && metric("RSRQ", cell.rsrq), cell.rssi && metric("RSSI", cell.rssi)),
        h(
          "div",
          {},
          antennas("SINR", cell.sinr, sinrLevel),
          metric(nr ? "ARFCN" : "EARFCN", cell.arfcn || "—"),
          metric("PCI", cell.pci ?? "—"),
          cell.bandwidth && metric("BW", `${cell.bandwidth} MHz`)
        )
      )
    );
  }
  function umtsCard(d) {
    return h("div", { class: "zte_cell" }, h("h4", {}, `UMTS ${d.wan_active_band || ""}`), h(
      "div",
      { class: "zte_grid" },
      h("div", {}, [1, 2, 3, 4].map((n) => d[`rscp_${n}`] && metric(`RSCP${n}`, d[`rscp_${n}`]))),
      h("div", {}, [1, 2, 3, 4].map((n) => d[`ecio_${n}`] && metric(`EC/IO${n}`, d[`ecio_${n}`])))
    ));
  }
  function caText(cells, idle = false) {
    if (cells.length < 2) return "✕ not active";
    return `${idle ? "○ idle" : "✓ active"}: ${cells.map((c) => c.band).join(" + ")}`;
  }
  function renderSignal(d) {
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
    optional("temps", [["Ambient", d.pm_sensor_ambient], ["Modem", d.pm_sensor_mdm], ["5G", d.pm_sensor_5g], ["PA", d.pm_sensor_pa1], ["Wi-Fi", d.wifi_chip_temp]].filter(([, v]) => v && Number(v) > -40).map(([n, v]) => `${n} ${v}°C`).join(" · "));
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
    redraw("neighbors", neighbors, () => neighbors.length ? [h(
      "table",
      {},
      h("tr", {}, ["RSRP", "PCI", "EARFCN", "RSRQ"].map((t) => h("th", {}, t))),
      neighbors.map((c) => h("tr", {}, h("td", { class: rsrpLevel(c.rsrp) }, c.rsrp), h("td", {}, String(c.pci)), h("td", {}, String(c.arfcn)), h("td", {}, c.rsrq)))
    )] : [h("p", { class: "zte_note" }, "None reported right now.")]);
  }
  function renderTraffic(t) {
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
    optional("ip_cycle", cycle > 0 && secs > 0 && `in ${formatDuration(cycle - secs % cycle)}`);
  }
  function renderDevice(d) {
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
      redraw("gps", where, () => [h("a", {
        target: "_blank",
        rel: "noopener noreferrer",
        href: `https://www.google.com/maps?q=${encodeURIComponent(where)}`
      }, where)]);
    }
  }

  // src/main.js
  async function leaveLoginPage() {
    const onLogin = () => ["", "#", "#login"].includes(location.hash) || document.querySelector("#container #frmLogin");
    for (let i = 0, away = 0; i < 40 && away < 3; i++) {
      if (onLogin()) {
        away = 0;
        if (location.hash === "#home") location.hash = "#login";
        location.hash = "#home";
      } else away++;
      await sleep(300);
    }
  }
  async function autoLogin() {
    await login();
    await leaveLoginPage();
  }
  async function waitForLogin() {
    let tried = false;
    for (; ; ) {
      try {
        if (await isLoggedIn()) return;
        if (hasSavedPassword() && !tried) {
          tried = true;
          await autoLogin();
          continue;
        }
      } catch (err) {
        if (tried) toast(err.message, "error");
      }
      await sleep(CFG.loginCheckInterval);
    }
  }
  async function start() {
    migrateLegacyCookie();
    enableApnDns();
    await waitForLogin();
    applyHidden();
    const panel = createPanel();
    state.loggedIn = true;
    poll(async () => {
      try {
        const d = await get(SIGNAL_FIELDS.join(","));
        state.loggedIn = (d.loginfo || "").toLowerCase() === "ok";
        if (!state.loggedIn) {
          setStatus("warn", "Session expired: log in again");
          return;
        }
        state.signal = d;
        observe(d);
        renderSignal(d);
        panel.updateSites();
        record(d);
        panel.updateHistory();
        setStatus("ok", `Updated ${(/* @__PURE__ */ new Date()).toLocaleTimeString()}`);
      } catch (err) {
        setStatus("error", `Router unreachable: ${err.message}`);
      }
    }, CFG.signalInterval);
    poll(async () => {
      if (!state.loggedIn) return;
      state.traffic = await get(TRAFFIC_FIELDS.join(","));
      renderTraffic(state.traffic);
    }, CFG.trafficInterval);
    poll(async () => {
      if (!state.loggedIn) return;
      state.device = await get(DEVICE_FIELDS.join(","));
      renderDevice(state.device);
    }, CFG.deviceInterval);
    poll(() => state.loggedIn && fetch(`/tmpl/network/apn_setting.html?v=${Date.now()}`), CFG.keepAliveInterval);
    recoverInterrupted().catch((err) => toast(err.message, "error"));
    console.log(`[ZTE] panel ${CFG.version} active`);
  }
  start();
})();
