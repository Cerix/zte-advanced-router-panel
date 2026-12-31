// Every element id of the panel is prefixed, so it can never clash with the router page.
export const byId = (id) => document.getElementById(`zte_${id}`);

export function setText(id, value) {
  const el = byId(id);
  const text = value === undefined || value === null || value === "" ? "—" : String(value);
  // Skip identical writes: they would drop the user's text selection every second.
  if (el && el.textContent !== text) el.textContent = text;
}

export function show(id, visible) {
  const el = byId(id);
  if (el) el.hidden = !visible;
}

/** h("div", {class: "x", onclick: fn}, child, "text"): text is always escaped by the DOM. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else if (key === "id") el.id = `zte_${value}`;
    else if (key in el && key !== "list" && typeof value !== "string") el[key] = value;
    else el.setAttribute(key, value === true ? "" : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export function downloadText(filename, text, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h("a", { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text) {
  // navigator.clipboard only exists in secure contexts and the router is plain HTTP.
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const area = h("textarea", { style: "position:fixed;opacity:0" });
  area.value = text;
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
}
