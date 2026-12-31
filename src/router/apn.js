// APN profiles, as stored by the firmware: 13 fields joined by "($)".
const SEP = "($)";

export const DNS_PRESETS = {
  Cloudflare: { v4: ["1.1.1.1", "1.0.0.1"], v6: ["2606:4700:4700::1111", "2606:4700:4700::1001"] },
  Quad9: { v4: ["9.9.9.9", "149.112.112.112"], v6: ["2620:fe::fe", "2620:fe::9"] },
  Google: { v4: ["8.8.8.8", "8.8.4.4"], v6: ["2001:4860:4860::8888", "2001:4860:4860::8844"] },
  AdGuard: { v4: ["94.140.14.14", "94.140.15.15"], v6: ["2a10:50c0::ad1:ff", "2a10:50c0::ad2:ff"] },
};

const range = [...Array(20).keys()];
const UI = ["profile_name", "pdp_type", "wan_apn", "ppp_auth_mode", "ppp_username", "ppp_passwd", "dns_mode", "prefer_dns_manual",
  "standby_dns_manual", "ipv6_wan_apn", "ipv6_ppp_auth_mode", "ipv6_ppp_username", "ipv6_ppp_passwd", "ipv6_dns_mode",
  "ipv6_prefer_dns_manual", "ipv6_standby_dns_manual"];

export const APN_FIELDS = [...range.map((i) => `APN_config${i}`), ...range.map((i) => `ipv6_APN_config${i}`)];
export const APN_ACTIVE_FIELDS = ["apn_interface_version", "apn_mode", "m_profile_name", ...UI, ...UI.map((f) => `${f}_ui`)];

function parseItem(text) {
  const f = (text || "").split(SEP);
  if (!f[0]) return null;
  return { name: f[0], apn: f[1] || "", auth: (f[4] || "none").toLowerCase(), user: f[5] || "", pass: f[6] || "",
    pdp: f[7] || "", dnsMode: f[10] || "auto", dns: [f[11] || "", f[12] || ""] };
}

/** Lists the manual profiles; index is the position the router expects. */
export function parseProfiles(d) {
  return range.flatMap((index) => {
    const v4 = parseItem(d[`APN_config${index}`]);
    const v6 = parseItem(d[`ipv6_APN_config${index}`]);
    const base = v4 || v6;
    return base ? [{ index, name: base.name, pdp: base.pdp || v6?.pdp || "", v4: v4 || v6, v6: v6 || v4 }] : [];
  });
}

/** The profile in use, whether chosen by hand or automatically. */
export function parseActive(d) {
  const v = (field) => (Number(d.apn_interface_version) >= 2 ? d[`${field}_ui`] : d[field]) || "";
  const part = (p) => ({ apn: v(`${p}wan_apn`), auth: (v(`${p}ppp_auth_mode`) || "none").toLowerCase(), user: v(`${p}ppp_username`),
    pass: v(`${p}ppp_passwd`), dnsMode: v(`${p}dns_mode`) || "auto", dns: [v(`${p}prefer_dns_manual`), v(`${p}standby_dns_manual`)] });
  const v4 = part("");
  const v6 = part("ipv6_");
  return { mode: d.apn_mode, name: v("profile_name") || d.m_profile_name || "", pdp: v("pdp_type"), v4: v4.apn ? v4 : { ...v6, dnsMode: "auto", dns: ["", ""] },
    v6: v6.apn ? v6 : { ...v4, dnsMode: "auto", dns: ["", ""] } };
}

export const hasV4 = (pdp) => pdp !== "IPv6";
export const hasV6 = (pdp) => /v6/i.test(pdp);

/** Parameters to save a profile. IPv4 and IPv6 DNS stay separate, unlike in the stock page. */
export function saveParams({ index, name, pdp, v4, v6 }, dns) {
  const family = (prefix, p, servers) => ({
    [`${prefix}wan_apn`]: p.apn, [`${prefix}ppp_auth_mode`]: p.auth, [`${prefix}ppp_username`]: p.user, [`${prefix}ppp_passwd`]: p.pass,
    [`${prefix}dns_mode`]: servers[0] ? "manual" : "auto",
    [`${prefix}prefer_dns_manual`]: servers[0] || "", [`${prefix}standby_dns_manual`]: servers[1] || "",
  });
  return { apn_action: "save", apn_mode: "manual", profile_name: name, wan_dial: "*99#", apn_select: "manual", pdp_type: pdp,
    pdp_select: "auto", pdp_addr: "", index: String(index),
    ...(hasV4(pdp) && family("", v4, dns.v4)), ...(hasV6(pdp) && family("ipv6_", v6, dns.v6)) };
}

export const isIPv4 = (v) => /^(\d{1,3}\.){3}\d{1,3}$/.test(v) && v.split(".").every((n) => Number(n) <= 255);
export function isIPv6(v) {
  if (!/^[0-9a-f:]+$/i.test(v) || !v.includes(":")) return false;
  try {
    return Boolean(new URL(`http://[${v}]/`));
  } catch {
    return false;
  }
}
