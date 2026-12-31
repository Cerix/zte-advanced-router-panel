import { h } from "../lib/dom.js";
import { identify, parseCellList } from "../radio/sites.js";
import { rsrpLevel } from "../radio/cells.js";
import { forceCell } from "../features/cellLock.js";
import { cancelExplore, explore } from "../features/explore.js";
import { forgetLearned, learnedCells, receivedCells, removeSite, saveSite, siteStatus } from "../features/sites.js";
import { ask, confirmAction } from "./dialog.js";
import { toast } from "./toast.js";
import { button, buttons, note, section, table } from "./widgets.js";

const STATUS = {
  connected: ["★ connected", "good"],
  received: ["● received", "good"],
  probable: ["◐ probably received", "warn"],
  "not received": ["○ not received now", ""],
  unknown: ["? PCI not known yet", ""],
};

async function editSite(site = { enodeb: "", name: "", cells: [] }) {
  const answer = await ask({
    title: site.enodeb ? `eNodeB ${site.enodeb}` : "Add an eNodeB",
    text: "Only the eNodeB is required: PCI and EARFCN are learned when the router connects to it. The list stays in this browser.",
    fields: [
      { name: "enodeb", label: "eNodeB ID (decimal)", value: site.enodeb },
      { name: "name", label: "Name (optional)", value: site.name },
      { name: "cells", label: "Cells as PCI/EARFCN (optional)", value: site.cells.map((c) => `${c.pci}/${c.arfcn}`).join(", "), placeholder: "210/1300, 311/6300" },
    ],
    confirmLabel: "Save",
  });
  if (!answer) return;
  const enodeb = /^\d+$/.test(answer.enodeb) ? Number(answer.enodeb) : 0;
  if (enodeb < 1 || enodeb > 0xfffff) throw new Error("The eNodeB must be a number between 1 and 1048575");
  const cells = parseCellList(answer.cells);
  if (!cells) throw new Error("Write the cells as PCI/EARFCN, e.g. 210/1300, 311/6300");
  if (site.enodeb && site.enodeb !== enodeb) removeSite(site.enodeb);
  saveSite({ enodeb, name: answer.name, cells });
}

const lockButton = (c) => (c.connected ? "★" : button(c.sameCarrier ? "Lock" : "⚠ Lock", () => forceCell(c)));
const signal = (c) => h("b", { class: rsrpLevel(c.rsrp) }, c.rsrp || "—");

export function sitesSection() {
  const list = h("div");
  const others = h("div");
  const progress = h("p", { class: "zte_note", role: "status", hidden: true });
  let drawn = "";

  function update(force = false) {
    if (!el.open) return;
    const sites = siteStatus();
    const mine = new Set(sites.map((s) => s.enodeb));
    const learned = learnedCells();
    const rest = receivedCells().map((c) => ({ ...c, id: identify(c, sites, learned) })).filter((c) => !mine.has(c.id?.enodeb));
    const strip = (cells) => cells.map(({ time, ...c }) => c);
    const key = JSON.stringify([sites.map((s) => ({ ...s, received: strip(s.received) })), strip(rest), Object.keys(learned).length]);
    // Do not rebuild a button while it is being used.
    if (!force && (key === drawn || list.matches(":hover") || others.matches(":hover"))) return;
    drawn = key;
    list.replaceChildren(...(sites.length ? sites.map((s) => {
      const [label, cls] = STATUS[s.status];
      return h("div", { class: "zte_cell" },
        h("h4", {}, `eNodeB ${s.enodeb}${s.name ? ` · ${s.name}` : ""} `, h("span", { class: cls }, label)),
        s.received.length ? table(["RSRP", "PCI", "EARFCN", "Match", ""], s.received.map((c) => [signal(c), c.pci, c.arfcn, c.id.how, lockButton(c)])) : null,
        buttons(button("✏ Edit", async () => { await editSite(s); update(true); }),
          button("🗑 Remove", () => { removeSite(s.enodeb); update(true); }, "danger")));
    }) : [note("Add the eNodeB IDs of the sites around you (from public cell maps) to see which ones you receive.")]));
    others.replaceChildren(h("h4", {}, "Other received cells"), rest.length
      ? table(["RSRP", "PCI", "EARFCN", "Operator", "eNodeB", ""], rest.map((c) => [signal(c), c.pci, c.arfcn,
        c.sameCarrier ? "yours" : "unknown", c.id ? `${c.id.enodeb}${c.id.how === "probable" ? " ?" : ""}` : "—", lockButton(c)]))
      : note("None."),
    note(`${Object.keys(learned).length} cells learned so far. "?" means probable. Operator is "yours" when the router has already used that frequency.`));
  }

  const el = section("Known sites (eNodeB)", [
    list, others, progress,
    buttons(
      button("➕ Add eNodeB…", async () => { await editSite(); update(true); }),
      button("Forget learned cells", async () => {
        if (await confirmAction("Forget the learned cells?", "Your eNodeB list is kept.", "Forget")) { forgetLearned(); update(true); }
      }, "danger"),
      button("🧭 Explore other bands", async () => {
        try {
          const result = await explore((text) => { progress.hidden = false; progress.textContent = text; });
          if (!result) return;
          const ids = [...new Set(result.found.map((c) => c.enodeb))];
          toast(`Exploration ${result.cancelled ? "stopped" : "finished"}: ${result.found.length} cells identified (eNodeB ${ids.join(", ") || "none"}). Bands restored.`, "ok");
        } finally {
          progress.hidden = true;
          update(true);
        }
      }),
      h("button", { type: "button", class: "zte_btn", onclick: cancelExplore }, "⏹ Stop exploring")),
  ], { onOpen: () => update(true) });
  return { el, update };
}
