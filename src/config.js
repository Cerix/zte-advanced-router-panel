/* global __VERSION__ */
export const CFG = {
  version: typeof __VERSION__ === "undefined" ? "dev" : __VERSION__, // set by build.mjs
  bmac: true, // false hides the Buy Me a Coffee banner
  signalInterval: 1000,
  trafficInterval: 2000,
  deviceInterval: 60000,
  keepAliveInterval: 60000,
  loginCheckInterval: 2000,
  ajaxTimeout: 10000,
  toastDuration: 4000,
  scanInterval: 3000,
  scanTotalTime: 18000,
  historySamples: 600, // 10 minutes at one sample per second
  showHiddenDefault: true,
  // Hours between automatic IP reassignment (Very/WindTre SIMs reconnect every 4h).
  // 0 disables the countdown.
  ipCycleHours: 4,
};
