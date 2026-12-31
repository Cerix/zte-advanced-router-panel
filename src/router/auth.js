import { get, getAdToken, rawPost } from "./api.js";
import { sha256 } from "../lib/sha256.js";
import { storage } from "../lib/storage.js";
import { ask } from "../ui/dialog.js";
import { toast } from "../ui/toast.js";

const LEGACY_COOKIE = "admin_password_hash";
let sessionHash = null; // hash typed during this page visit, never persisted

/** Older versions kept the hash in a cookie, which was sent in clear with every request. */
export function migrateLegacyCookie() {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${LEGACY_COOKIE}=([^;]+)`));
  if (!match) return;
  if (!hasSavedPassword()) storage.set("hash", match[1]);
  document.cookie = `${LEGACY_COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT`;
}

export const hasSavedPassword = () => Boolean(storage.get("hash"));

export function forgetPassword() {
  sessionHash = null;
  storage.remove("hash");
}

export async function isLoggedIn() {
  return ((await get("loginfo")).loginfo || "").toLowerCase() === "ok";
}

export async function isDeveloper() {
  return ((await get("developer_option_loginfo")).developer_option_loginfo || "").toLowerCase() === "ok";
}

async function askHash(title) {
  const answer = await ask({
    title,
    fields: [{ name: "password", label: "Router password", type: "password" }],
    confirmLabel: "Log in",
  });
  return answer && answer.password ? sha256(answer.password) : null;
}

/** Same as the firmware: password = SHA256(SHA256(plain) + LD). */
async function submit(goformId, hash) {
  const { LD } = await get("LD");
  if (!LD) throw new Error("Could not get the login token");
  const { result } = await rawPost({
    goformId,
    password: sha256(hash + LD),
    AD: await getAdToken(),
  });
  const code = String(result);
  if (code === "0" || (goformId === "LOGIN" && code === "4")) return;
  if (code === "3") {
    // Never retry a wrong password by itself: the router locks after 5 failures.
    forgetPassword();
    const { psw_fail_num_str: left } = await get("psw_fail_num_str").catch(() => ({}));
    throw new Error(`Wrong password${left ? ` (${left} attempts left)` : ""}`);
  }
  if (code === "2" || code === "5") throw new Error("Another user is logged in, retry later");
  throw new Error(`Login failed (code ${code})`);
}

async function authenticate(goformId, title) {
  const hash = sessionHash || storage.get("hash") || (await askHash(title));
  if (!hash) throw new Error("Login cancelled");
  await submit(goformId, hash);
  sessionHash = hash;
}

export const login = () => authenticate("LOGIN", "Router login");

/** The developer session is a second login on top of the normal one. */
export async function ensureDeveloper() {
  if (!(await isLoggedIn())) await login();
  if (await isDeveloper()) return;
  await authenticate("DEVELOPER_OPTION_LOGIN", "Developer login");
  toast("Developer session active", "ok");
}

/** Asks for the password, checks it with a real login and only then stores its hash. */
export async function savePassword() {
  const hash = await askHash("Save password for automatic login");
  if (!hash) return false;
  await submit("LOGIN", hash);
  sessionHash = hash;
  storage.set("hash", hash);
  return true;
}
