import test from "node:test";
import assert from "node:assert/strict";
import { isIPv4, isIPv6, parseActive, parseProfiles, saveParams } from "../src/router/apn.js";
import { parseBackup } from "../src/features/backup.js";

const item = (name, apn, dns = ["auto", "", ""]) => [name, apn, "manual", "*99#", "none", "", "", "IPv4v6", "auto", "", ...dns].join("($)");

test("IPv4 and IPv6 DNS are saved separately", () => {
  const active = parseActive({ apn_interface_version: "2", apn_mode: "manual", profile_name_ui: "Base", pdp_type_ui: "IPv4v6", wan_apn_ui: "web", ipv6_wan_apn_ui: "web" });
  const p = saveParams({ ...active, name: "PanelDNS", index: 2 }, { v4: ["9.9.9.9"], v6: ["2620:fe::fe"] });
  assert.equal(p.prefer_dns_manual, "9.9.9.9");
  assert.equal(p.ipv6_prefer_dns_manual, "2620:fe::fe");
  assert.equal(p.wan_apn, "web");
  assert.equal(p.index, "2");
  const only4 = saveParams({ ...active, index: 2 }, { v4: ["9.9.9.9"], v6: [] });
  assert.equal(only4.ipv6_dns_mode, "auto");
});

test("profiles keep the router's index", () => {
  const list = parseProfiles({ APN_config0: item("A", "a"), APN_config1: item("B", "b", ["manual", "1.1.1.1", ""]), APN_config2: "" });
  assert.deepEqual(list.map((p) => [p.index, p.name, p.v4.dns[0]]), [[0, "A", ""], [1, "B", "1.1.1.1"]]);
});

test("address validation", () => {
  assert.ok(isIPv4("192.168.1.1") && !isIPv4("256.1.1.1") && !isIPv4("1.1.1"));
  assert.ok(isIPv6("2620:fe::9") && !isIPv6("9.9.9.9") && !isIPv6("a::b::c"));
});

test("backup rejects foreign files and drops malformed entries", () => {
  assert.throws(() => parseBackup("{}"));
  assert.throws(() => parseBackup("nope"));
  const b = parseBackup(JSON.stringify({ app: "zte-advanced-router-panel", format: 1, hash: "X",
    sites: [{ enodeb: 100, name: "A", cells: [{ pci: 1, arfcn: 100 }, { pci: 9999, arfcn: 1 }] }, { enodeb: "x" }],
    learned: { junk: { enodeb: 100, pci: 1, arfcn: 100, band: "B1", seen: 5 }, bad: null }, ownArfcns: { "001-01": [100, "a"], __proto__x: [1] } }));
  assert.deepEqual(b.sites, [{ enodeb: 100, name: "A", cells: [{ pci: 1, arfcn: 100 }] }]);
  assert.deepEqual(Object.keys(b.learned), ["1:100"]);
  assert.deepEqual(b.ownArfcns, { "001-01": [100] });
  assert.equal("hash" in b, false);
});
