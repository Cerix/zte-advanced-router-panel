import { CFG } from "./config.js";
import { state } from "./state.js";
import { poll, sleep } from "./lib/poll.js";
import { get } from "./router/api.js";
import { DEVICE_FIELDS, SIGNAL_FIELDS, TRAFFIC_FIELDS } from "./router/fields.js";
import { hasSavedPassword, isLoggedIn, login, migrateLegacyCookie } from "./router/auth.js";
import { applyHidden, enableApnDns } from "./features/pages.js";
import { observe } from "./features/sites.js";
import { recoverInterrupted } from "./features/explore.js";
import { record } from "./features/history.js";
import { createPanel, setStatus } from "./ui/panel.js";
import { renderDevice, renderSignal, renderTraffic } from "./ui/update.js";
import { toast } from "./ui/toast.js";

/** The page notices the new session with some delay: insist until it leaves the login form. */
async function leaveLoginPage() {
  const onLogin = () => ["", "#", "#login"].includes(location.hash) || document.querySelector("#container #frmLogin");
  for (let i = 0, away = 0; i < 40 && away < 3; i++) {
    if (onLogin()) {
      away = 0;
      if (location.hash === "#home") location.hash = "#login"; // setting the same hash does nothing
      location.hash = "#home";
    } else away++;
    await sleep(300);
  }
}

async function autoLogin() {
  await login();
  await leaveLoginPage(); // before the panel appears, so it cannot override a click
}

async function waitForLogin() {
  let tried = false;
  for (;;) {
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
        // Without a session the router answers with blanks: keep the last values.
        setStatus("warn", "Session expired: log in again");
        return;
      }
      state.signal = d;
      observe(d);
      renderSignal(d);
      panel.updateSites();
      record(d);
      panel.updateHistory();
      setStatus("ok", `Updated ${new Date().toLocaleTimeString()}`);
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

  // Loading a page template counts as activity and keeps the session alive.
  poll(() => state.loggedIn && fetch(`/tmpl/network/apn_setting.html?v=${Date.now()}`), CFG.keepAliveInterval);

  recoverInterrupted().catch((err) => toast(err.message, "error"));
  console.log(`[ZTE] panel ${CFG.version} active`);
}

start();
