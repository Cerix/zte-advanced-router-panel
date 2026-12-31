import { query, send } from "../router/api.js";

/** Bodies and (on some firmwares) numbers are hex encoded UTF-16. */
export function decodeSms(text) {
  if (!text || text.length % 4 || !/^[0-9a-f]+$/i.test(text)) return text || "";
  return text.match(/.{4}/g).map((c) => String.fromCharCode(parseInt(c, 16))).join("").replace(/\0/g, "");
}

/** "26,12,31,16,05,09,+4" -> "2026-12-31 16:05" */
export function formatSmsDate(date) {
  const p = String(date || "").split(",").map((v) => v.padStart(2, "0"));
  return p.length < 5 ? "" : `20${p[0]}-${p[1]}-${p[2]} ${p[3]}:${p[4]}`;
}

export async function listSms() {
  const { messages = [] } = await query({
    cmd: "sms_data_total", page: "0", data_per_page: "50", mem_store: "1", tags: "10", order_by: "order by id desc",
  });
  return messages.filter((m) => m.tag === "0" || m.tag === "1").map((m) => ({
    id: m.id,
    // A plain phone number is short or starts with "+"; an encoded one starts with 00xx.
    from: /^00[0-7]/.test(m.number) && m.number.length >= 12 ? decodeSms(m.number) : m.number,
    text: decodeSms(m.content),
    date: formatSmsDate(m.date),
    unread: m.tag === "1",
  }));
}

export const markSmsRead = (id) => send("SET_MSG_READ", { msg_id: `${id};`, tag: "0" });
