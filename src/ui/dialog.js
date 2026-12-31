import { h } from "../lib/dom.js";

/**
 * Small modal form. Resolves with {name: value} or null when cancelled.
 * Replaces prompt()/confirm(), which freeze polling and show passwords in clear.
 */
export function ask({ title, text = "", fields = [], confirmLabel = "OK", danger = false }) {
  return new Promise((resolve) => {
    const inputs = fields.map((f) =>
      h("input", { name: f.name, type: f.type || "text", value: f.value ?? "", placeholder: f.placeholder ?? "",
        autocomplete: "off" }));
    let result = null;
    const form = h("form", { method: "dialog", onsubmit: () => {
      result = Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]));
      // A password may legitimately start or end with a space.
      inputs.filter((i) => i.type === "password").forEach((i) => { result[i.name] = i.value; });
    } },
      h("h3", {}, title),
      text && h("p", {}, text),
      fields.map((f, i) => h("label", {}, h("span", {}, f.label), inputs[i])),
      h("div", { class: "zte_dialog_btns" },
        h("button", { type: "button", class: "zte_btn", onclick: () => dialog.close() }, "Cancel"),
        h("button", { type: "submit", class: `zte_btn primary${danger ? " danger" : ""}` }, confirmLabel)));
    const dialog = h("dialog", { class: "zte_dialog", onclose: () => { dialog.remove(); resolve(result); } }, form);
    document.body.append(dialog);
    dialog.showModal();
    if (inputs[0]) inputs[0].select();
  });
}

export const confirmAction = async (title, text, confirmLabel = "Continue") =>
  (await ask({ title, text, confirmLabel, danger: true })) !== null;
