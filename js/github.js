// Storage format, per-device settings and the GitHub contents API.
// Loaded by index.html as a plain script: all the files share one global scope and run in the order listed there.

// ============ storage format (shared with tickets.py) ============
// { version: 1, nextId, tickets: [{ id, type: epic|task|bug, title, status: todo|in-progress|resolved,
//   epic: id|null, priority: 1-10|null (1 = highest), description, created, updated, archived }] }
const STATUSES = [["todo", "To do"], ["in-progress", "In progress"], ["resolved", "Resolved"]];
const STATUS_LABEL = Object.fromEntries(STATUSES);
const TYPES = [["task", "Task"], ["bug", "Bug"], ["epic", "Epic"]];
const PRIORITIES = Array.from({ length: 10 }, (_, i) => i + 1); // 1 = highest
const prioOptions = (sel, none = "No priority") => `<option value="">${none}</option>` +
  PRIORITIES.map((p) => `<option value="${p}" ${sel === p ? "selected" : ""}>P${p}${p === 1 ? " (highest)" : ""}</option>`).join("");
// higher priority first; tickets without one go last, then by id
const byPriority = (a, b) => (a.priority ?? 99) - (b.priority ?? 99) || a.id - b.id;
const POLL_MS = 30000;
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const now = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
const setVar = (k, v) => document.documentElement.style.setProperty(k, v);

// ============ settings (per device) ============
const cfg = JSON.parse(localStorage.getItem("tickets.cfg") || "{}");
cfg.branch ||= "main"; cfg.path ||= "tickets.json"; cfg.api ||= "https://api.github.com";
const saveCfg = () => localStorage.setItem("tickets.cfg", JSON.stringify(cfg));
// the data repo was renamed: move devices that still have the old name saved
if (cfg.owner?.toLowerCase() === "thanathors" && cfg.repo === "tickets") { cfg.repo = "davids-data"; saveCfg(); }
const configured = () => cfg.owner && cfg.repo && cfg.token;

// ============ GitHub contents API ============
const fileUrl = (path = cfg.path) => `${cfg.api}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
const headers = () => ({ Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json" });

function b64decode(b64) {
  const bin = atob(b64.replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
function b64encode(str) {
  return toB64(new TextEncoder().encode(str));
}

// ============ encryption (same format in vault.py of the data repo and Fetcher.java) ============
// With a data key in Settings, every file is saved as "DAVIDS1:" + base64(12-byte nonce + AES-256-GCM ciphertext).
// Plain files can still be read, so a repo that isn't encrypted (yet) works too.
const SEALED = "DAVIDS1:";
const validKey = (key) => /^[\w-]{43}$/.test(key);  // 32 bytes, base64url
const toBytes = (b64) => Uint8Array.from(atob(b64.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
function toB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const aesKey = () => crypto.subtle.importKey("raw", toBytes(cfg.key), "AES-GCM", false, ["encrypt", "decrypt"]);
async function seal(text) {
  if (!cfg.key) return text;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), new TextEncoder().encode(text)));
  const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
  return SEALED + toB64(all) + "\n";
}
async function unseal(text) {
  if (!text.startsWith(SEALED)) return text;
  if (!cfg.key) throw new Error("The data is encrypted — add the data key in Settings");
  const all = toBytes(text.slice(SEALED.length));
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.subarray(0, 12) }, await aesKey(), all.subarray(12)));
  } catch { throw new Error("The data key doesn't match — check Settings"); }
}

// A file as { text, sha }, or null when it isn't in the repo.
async function fetchFile(path) {
  const r = await fetch(`${fileUrl(path)}?ref=${encodeURIComponent(cfg.branch)}`, { headers: headers(), cache: "no-store" });
  if (r.status === 404) {
    // GitHub also says 404 when the repo is gone or the token can't see it: that must not pass for an empty file
    const repo = await fetch(fileUrl("").replace(/\/contents\/$/, ""), { headers: headers(), cache: "no-store" });
    if (!repo.ok) throw new Error("Can't reach the data repository — check its name and the token in Settings");
    return null;
  }
  if (r.status === 401) throw new Error("GitHub rejected the token — check Settings");
  if (!r.ok) throw new Error(`GitHub error ${r.status}`);
  const j = await r.json();
  return { text: await unseal(b64decode(j.content)), sha: j.sha };
}

async function fetchRemote(path) {
  const f = await fetchFile(path);
  return f ? { data: JSON.parse(f.text), sha: f.sha } : { data: null, sha: null };  // not made yet: each file fills in its own empty shape
}

async function pushRemote(text, sha, message, path) {
  // commit messages name tickets and to-dos: with a key they say nothing
  const body = { message: cfg.key ? "Update" : message, content: b64encode(await seal(text)), branch: cfg.branch };
  if (sha) body.sha = sha;
  const r = await fetch(fileUrl(path), { method: "PUT", headers: { ...headers(), "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) { const e = new Error("conflict"); e.conflict = true; throw e; }
  if (r.status === 401 || r.status === 403) throw new Error("GitHub refused the write — the token needs Contents: read & write");
  if (!r.ok) throw new Error(`GitHub error ${r.status}`);
  return (await r.json()).content.sha;
}

const serialize = (data) => JSON.stringify(data, null, 2) + "\n";
