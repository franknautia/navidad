// Firmas de sesión con Web Crypto (funciona en middleware Edge y en Node).
const enc = new TextEncoder();

function secret() {
  return process.env.AUTH_SECRET || `${process.env.DEMO_PASSWORD ?? ""}|${process.env.ADMIN_PASSWORD ?? ""}`;
}

async function hmac(msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const DEMO_COOKIE = "duendes_demo";
export const ADMIN_COOKIE = "duendes_admin";
export const ADMIN_TTL_S = 12 * 60 * 60;
export const DEMO_TTL_S = 14 * 24 * 60 * 60;

export async function makeToken(kind: "demo" | "admin", ttlS: number) {
  const exp = Math.floor(Date.now() / 1000) + ttlS;
  return `${exp}.${await hmac(`${kind}:${exp}`)}`;
}

export async function verifyToken(kind: "demo" | "admin", token: string | undefined) {
  if (!token) return false;
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);
  if (!exp || !sig || exp < Date.now() / 1000) return false;
  return safeEqual(sig, await hmac(`${kind}:${exp}`));
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
