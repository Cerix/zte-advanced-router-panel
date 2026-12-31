import { CFG } from "../config.js";
import { byId, h } from "../lib/dom.js";

export function toast(message, type = "info") {
  let box = byId("toasts");
  if (!box) {
    box = h("div", { id: "toasts", role: "status", "aria-live": "polite" });
    document.body.append(box);
  }
  const el = h("div", { class: `zte_toast ${type}` }, message);
  box.append(el);
  setTimeout(() => el.remove(), type === "error" ? CFG.toastDuration * 2 : CFG.toastDuration);
}
