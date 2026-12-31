import { CFG } from "../config.js";
import { sha256 } from "../lib/sha256.js";

const GET_URL = "/goform/goform_get_cmd_process";
const SET_URL = "/goform/goform_set_cmd_process";

async function request(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(CFG.ajaxTimeout),
    headers: { "X-Requested-With": "XMLHttpRequest", ...options.headers },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Unexpected answer from the router");
  }
}

/** Reads one or more fields: get("RD,LD"). */
export function get(cmd) {
  return query({ multi_data: "1", cmd });
}

/** Reads a command that takes its own parameters or returns a list. */
export function query(params) {
  return request(`${GET_URL}?${new URLSearchParams({ isTest: "false", ...params, _: Date.now() })}`);
}

export async function rawPost(params) {
  return request(SET_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: new URLSearchParams({ isTest: "false", ...params }).toString(),
  });
}

/** Anti-CSRF token expected by every write command. */
export async function getAdToken() {
  const { wa_inner_version: wa = "", cr_version: cr = "", RD } = await get("wa_inner_version,cr_version,RD");
  if (!wa || !RD) throw new Error("Could not get the AD token");
  return sha256(sha256(wa + cr) + RD);
}

let queue = Promise.resolve();

/**
 * Sends a write command and rejects unless the router answers "success".
 * Commands run one at a time because each one consumes a fresh RD.
 */
export function send(goformId, params = {}) {
  const run = async () => {
    const answer = await rawPost({ goformId, ...params, AD: await getAdToken() });
    if (answer.result !== "success") {
      throw new Error(`${goformId}: router answered ${JSON.stringify(answer.result ?? answer)}`);
    }
    return answer;
  };
  const result = queue.then(run);
  queue = result.catch(() => {});
  return result;
}
