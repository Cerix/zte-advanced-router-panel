<img src="img/icon.svg" width="72" alt="">

# ZTE Advanced Router Panel

**Userscript for ZTE MC888 / MC889**  
Version 2026-v6.2.4 — by [Cerix](https://github.com/Cerix)

A floating control panel injected directly into the router's web UI that exposes signal data, band locking, cell locking, traffic statistics and device info that the stock firmware hides or makes hard to reach.

<p>
  <img src="img/screen1.png" width="48%" alt="Panel, light theme: network, signal, history and known sites">
  <img src="img/screen2.png" width="48%" alt="Panel, dark theme: bands, cell lock, traffic and DNS">
</p>

*Screenshots use made-up data.*

---

## What's new in 6.x

- Rewritten as separate modules and built into a single userscript
- Search for the eNodeBs near you, with automatic learning of their cells
- Signal history charts with CSV export
- One-click DNS with separate IPv4 and IPv6 servers, and automatic rollback
- 5G band locks per mode (SA / NSA) that can be undone
- SMS inbox, connected devices, backup, dark theme
- Many fixes, including wrong eNodeB and PCI values and manual DNS being saved as automatic

---

## Features

| Section | What it does |
|---|---|
| **Network** | Provider, network type, active bands, LTE / 5G carrier aggregation, eNodeB and sector, WAN IP, TX power, temperatures, active cell locks |
| **Signal** | One card per LTE and 5G carrier: RSRP, RSRQ, RSSI, SINR, (E)ARFCN, PCI, bandwidth |
| **Signal history** | Live RSRP and SINR charts for the last 10 minutes, with CSV export |
| **Known sites (eNodeB)** | Enter the eNodeB IDs of the sites near you, see which ones you receive and lock to them. Learns PCI and EARFCN by itself |
| **Cell scan & force connect** | Collects neighbour cells for 18 s and locks to one of them with a click |
| **Network mode** | Auto, 5G NSA, 5G SA, 5G + LTE, LTE only, 3G only, custom |
| **LTE / 5G bands** | Pick any combination of bands and lock it. 5G locks can apply to SA, NSA or both, can be undone, and the panel reports whether 5G comes up |
| **Cell lock** | Lock/unlock an LTE cell (PCI + EARFCN) or a 5G cell (PCI + ARFCN + band + SCS), reconnect the WAN without rebooting |
| **Traffic** | Live speed, session and monthly totals, counter reset |
| **SMS inbox** | Read received messages and mark them as read |
| **Connected devices** | Name, IP and MAC of LAN and Wi-Fi clients |
| **DNS & APN** | One-click DNS (Cloudflare, Quad9, Google, AdGuard or custom), with separate IPv4 and IPv6 servers. Uses its own APN profile and rolls back if the connection does not return |
| **Device info** | SIM, IMSI, IMEI, firmware versions, LAN IP, WAN IPv6, GPS |
| **Advanced** | Bridge mode, ARP proxy, hidden elements and pages, automatic login, signal report, backup of the eNodeB list, reboot |

The panel has a light and a dark theme, can be dragged and minimized, and remembers its layout.

---

## Requirements

- Router: **ZTE MC889** (or MC888)  
  *(may work on other ZTE CPE devices with the same firmware structure)*
- A userscript manager installed in your browser:
  - [Violentmonkey](https://violentmonkey.github.io/) ← recommended
  - [Tampermonkey](https://www.tampermonkey.net/)

---

## Installation

1. Install one of the userscript managers above.
2. In Violentmonkey open the dashboard, press **+ → Install from URL** and paste this address:

   ```
   https://github.com/Cerix/zte-advanced-router-panel/raw/main/ZTE%20Advanced%20Router%20Panel.user.js
   ```

   In Tampermonkey use **Utilities → Import from URL**, or just
   [open the link](https://github.com/Cerix/zte-advanced-router-panel/raw/main/ZTE%20Advanced%20Router%20Panel.user.js).
3. Open your router's page, for example [http://192.168.192.1](http://192.168.192.1).
4. Log in: the panel appears in the top-left corner.

### Automatic updates

Installed from that address, the script **updates by itself** when a new version is published: Violentmonkey checks
periodically, or right away with the update button next to the script. Reload the router page afterwards; the version is
shown at the bottom of the panel.

- **Pasted the code by hand?** Delete that copy and install from the address above, otherwise it may not update.
  Your eNodeB list, learned cells and preferences are kept.
- Do not edit the script inside the manager: edited scripts may be skipped by automatic updates.

> **Tip:** use **🔑 Auto login** in the Advanced section to log in automatically on every visit. It stores a hash of the password in the browser (localStorage). The hash is enough to log in to the router, so do not use it on a shared computer.

---

## Configuration

These router addresses work out of the box: `192.168.192.1`, `192.168.0.1`, `192.168.1.1`, `192.168.8.1`,
`192.168.254.1`. For another one, add a `@match` line at the top of the script.

---

## Finding known eNodeBs

The router tells the eNodeB only of the cell it is connected to. For the others it gives just PCI and
EARFCN, so the panel links the two by itself:

- **Learning:** every time the router connects to a cell, the panel remembers its eNodeB, PCI and EARFCN.
- **Probable match:** a cell with the same PCI as a learned one, on another frequency, is usually the same site.
- **Operator:** PCIs do not tell the operator, frequencies do. A cell on a frequency the router has already used
  is marked as yours; on any other one you may not be able to connect.
- **Explore other bands:** if the router always picks the same cell, this allows one LTE band at a time,
  learns the cell found on each, then restores your bands. Internet drops meanwhile. If the page is closed
  halfway, the panel offers to restore the bands the next time it opens.

Exploring cannot reach a second cell on the same band: use "Lock" on it for that. Double-check PCI and EARFCN
first, because the firmware warns that a wrong cell lock may be unrecoverable.

The list and the learned cells stay in your browser and are never part of reports or CSV exports. Only the backup file
contains them: keep it private.

## Changing DNS

Pick a provider in **DNS & APN**, or **Custom…** for your own servers. The panel copies the APN profile in use
into a separate one called `PanelDNS`, so your profiles are not modified, and restarts the connection. If it does
not come back within about a minute, the previous profile is restored: keep the page open until the final message.
**Previous DNS** goes back at any time.

Devices and browsers with their own DNS settings ignore the router's.

## Unlocking 5G bands

In **5G bands** choose SA, NSA or both, then **Unlock**. The panel watches for about 90 seconds and reports whether
5G comes up. In NSA mode 5G often activates only under traffic, so start a download meanwhile.
**Restore previous 5G lock** undoes the last change. Unlocking lets the router use more bands; it does not
improve the signal.

## Backup

**Advanced → Backup** exports the eNodeB list, learned cells and preferences. Importing merges them with the current
ones. The file has no password, but it reveals your area.

---

## Status

| | |
|---|---|
| **Used on a real MC889** | Login, signal, charts, cell scan, SMS, connected devices, band exploration, DNS change |
| **6.x version tested only against a simulated router** | DNS rollback, 5G band unlock and restore, LTE band lock buttons, 5G cell unlock, WAN reconnect |
| **Not tested in 6.x** | Setting a cell lock, bridge mode, ARP proxy, reboot |

Reports are welcome in the [issues](https://github.com/Cerix/zte-advanced-router-panel/issues): include model and firmware, but
**remove IMEI, IMSI, serial number, phone number, IP addresses and location** from text and screenshots.

## Notes

- Use it at your own risk, on a router you own. Band and cell locks can leave you without a connection.
- The script talks only to the router, over plain HTTP on the local network. It does not collect or send data elsewhere.
  External links, such as the GPS position on Google Maps, open only when you click them.
- Band locking and cell locking changes persist after reboot.  
  Always note your original band lock value before experimenting.
- Tested on firmware `BD_WINDTREITMC889V1.0.0B10` / Web UI `WEB_WINDTREITMC889V1.0.0B08`.

---

## Development

`ZTE Advanced Router Panel.user.js` is generated: edit the files in `src/` instead.

```bash
npm install
npm test         # unit tests
npm run build    # regenerates the userscript
npm run watch    # rebuilds on every change
```

| Folder | Content |
|---|---|
| `src/router/` | HTTP API, login, field lists |
| `src/radio/` | Pure parsers for cells and bands |
| `src/features/` | Band lock, cell lock, scan, SMS, history... |
| `src/ui/` | Panel, dialogs, chart, styles |

Options such as polling intervals are in `src/config.js`; the version is in `package.json`.

Planned work is in [TODO.md](TODO.md).

## License

[MIT](LICENSE)
