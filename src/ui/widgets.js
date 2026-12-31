import { h } from "../lib/dom.js";
import { storage } from "../lib/storage.js";
import { toast } from "./toast.js";

/** Button that shows its errors as toasts and cannot be pressed twice while working. */
export function button(label, action, cls = "") {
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

export const buttons = (...list) => h("div", { class: "zte_btns" }, list);
export const note = (text) => h("p", { class: "zte_note" }, text);

/** Collapsible section that remembers whether it was open. */
export function section(title, content, { open = true, onOpen } = {}) {
  const key = `open_${title}`;
  const el = h("details", { class: "zte_sec" }, h("summary", {}, title), content);
  el.open = storage.get(key, open);
  el.addEventListener("toggle", () => {
    storage.set(key, el.open);
    if (el.open && onOpen) onOpen();
  });
  return el;
}

export function table(headers, rows) {
  return h("div", { class: "zte_scroll" }, h("table", {},
    h("thead", {}, h("tr", {}, headers.map((t) => h("th", {}, t)))),
    h("tbody", {}, rows.map((cells) => h("tr", {}, cells.map((c) => h("td", {}, c ?? "—")))))));
}
