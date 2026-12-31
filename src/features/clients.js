import { query } from "../router/api.js";

export async function listClients() {
  const [lan, wifi] = await Promise.all([
    query({ cmd: "lan_station_list" }).catch(() => ({})),
    query({ cmd: "station_list" }).catch(() => ({})),
  ]);
  const seen = new Map();
  const add = (items, link) => (Array.isArray(items) ? items : []).forEach((c) =>
    seen.set(c.mac_addr, { name: c.hostname, ip: c.ip_addr, mac: c.mac_addr, link }));
  add(lan.lan_station_list || lan.station_list, "LAN");
  add(wifi.station_list, "Wi-Fi");
  return [...seen.values()];
}
