// refresh live data for لوحتي — runs in GitHub Actions, no dependencies
import { readFile, writeFile } from "node:fs/promises";

const UA = "Mozilla/5.0 (Linux; Android 12; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36";
const TZ = "Africa/Casablanca";

const CHANNELS = [
  { key: "zekaa",     name: "ذكاء بالعربي",  id: "UChVJTXhfC7wrwNsP9zALJWg", handle: "zekaa-bilarabi" },
  { key: "sticklife", name: "ستيك لايف",     id: "UCvEXcJY_58HCBeRcSwPZWTA", handle: "sticklife_ma" },
  { key: "hikaya",    name: "حكاية",         id: "UC9M_tqOCLHU-2eLwYhMHD0w", handle: "hikaya.ma.darija" },
  { key: "handasa",   name: "هندسة الحياة",  id: "UCnH9qh3xRFVLZGTTqJdz5vQ", handle: "handasat.alhayah" }
];

const sources = {};

function decodeHtml(s) {
  return String(s || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'");
}
function unesc(s) {
  return String(s || "").replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}
function parseCount(txt) {
  if (!txt) return null;
  const d = txt.match(/[\d.,]+/);
  if (!d) return /واحد|one/i.test(txt) ? 1 : null;
  let n = parseFloat(d[0].replace(/,/g, ""));
  if (/ألف|K\b/.test(txt)) n *= 1000;
  if (/مليون|M\b/.test(txt)) n *= 1000000;
  return Math.round(n);
}
function dayInTZ(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const o = {}; p.forEach(x => { o[x.type] = x.value; });
  return `${o.year}-${o.month}-${o.day}`;
}
async function get(url, headers = {}) {
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ar,en;q=0.8", ...headers }, signal: AbortSignal.timeout(20000) });
  return r;
}

async function channelData(ch) {
  const out = { key: ch.key, name: ch.name, url: `https://www.youtube.com/@${ch.handle}`, videos: [] };
  try {
    const r = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`);
    if (!r.ok) throw new Error("rss " + r.status);
    const xml = await r.text();
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => m[1]);
    out.videos = entries.map(e => ({
      id: (e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || null,
      title: decodeHtml((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "").trim(),
      published: (e.match(/<published>([^<]+)<\/published>/) || [])[1] || null,
      views: Number((e.match(/views="(\d+)"/) || [])[1] || 0)
    })).filter(v => v.id);
    out.latest = out.videos[0] || null;
  } catch (err) {
    out.error = String(err.message || err);
  }
  try {
    const r = await get(`https://www.youtube.com/@${ch.handle}`);
    if (!r.ok) throw new Error("page " + r.status);
    const u = unesc(await r.text());
    out.subs = parseCount((u.match(/"content":"([^"]{0,24}مشترك[^"]{0,14})"/) || [])[1]);
    out.videos_total = parseCount((u.match(/"content":"([^"]{0,24}فيديو[^"]{0,14})"/) || [])[1]);
  } catch (err) {
    out.page_error = String(err.message || err);
  }
  const today = dayInTZ(new Date().toISOString());
  const pub = out.videos.filter(v => v.published && dayInTZ(v.published) === today);
  out.published_today = pub.length;
  out.views_today = pub.reduce((a, v) => a + (v.views || 0), 0);
  return out;
}

async function qirtasData(state) {
  const q = state.qirtas || {};
  const out = { store: q.store || null, products: [], ok: false };
  for (const p of (q.products || [])) {
    try {
      const r = await get(`https://ghylan.gumroad.com/l/${p.slug}`);
      const html = r.ok ? await r.text() : "";
      const price = (html.match(/\$\s?\d+(?:\.\d{2})?/) || [])[0] || null;
      out.products.push({ slug: p.slug, title: p.title, live: r.ok, price });
      if (r.ok) out.ok = true;
    } catch (err) {
      out.products.push({ slug: p.slug, title: p.title, live: false, price: null });
    }
  }
  return out;
}

async function githubData() {
  const token = process.env.GH_READ_TOKEN;
  const out = { runs: [], repos: [] };
  if (!token) { out.note = "بلا توكن — غير الريبو ديال اللوحة"; return out; }
  const H = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" };
  try {
    const r = await get("https://api.github.com/repos/ghylansy3-crypto/zekaa-pipeline/actions/runs?per_page=4", H);
    if (r.ok) {
      const j = await r.json();
      out.runs = (j.workflow_runs || []).map(w => ({ name: w.name, status: w.status, conclusion: w.conclusion, created_at: w.created_at }));
    } else out.runs_error = "runs " + r.status;
  } catch (e) { out.runs_error = String(e.message || e); }
  try {
    const r = await get("https://api.github.com/user/repos?per_page=100&sort=updated", H);
    if (r.ok) {
      const j = await r.json();
      out.repos = j.slice(0, 6).map(x => ({ name: x.name, private: x.private, updated_at: x.updated_at }));
    } else out.repos_error = "repos " + r.status;
  } catch (e) { out.repos_error = String(e.message || e); }
  return out;
}

const state = JSON.parse(await readFile(new URL("../data/state.json", import.meta.url), "utf8"));

const channels = [];
for (const ch of CHANNELS) {
  try {
    const c = await channelData(ch);
    channels.push(c);
    sources[ch.name] = { ok: !c.error, note: c.error ? c.error : `${c.published_today} اليوم · ${c.subs ?? "?"} مشترك` };
  } catch (err) {
    channels.push({ key: ch.key, name: ch.name, error: String(err.message || err), videos: [] });
    sources[ch.name] = { ok: false, note: String(err.message || err) };
  }
}

let qirtas = null;
try {
  qirtas = await qirtasData(state);
  sources["قرطاس"] = { ok: qirtas.ok, note: `${qirtas.products.filter(p => p.live).length}/${qirtas.products.length} منتوجات متاحة` };
} catch (err) { sources["قرطاس"] = { ok: false, note: String(err.message || err) }; }

let github = null;
try {
  github = await githubData();
  sources["جيتهاب"] = { ok: !!(github.runs.length || github.repos.length), note: github.note || `${github.runs.length} run · ${github.repos.length} ريبو` };
} catch (err) { sources["جيتهاب"] = { ok: false, note: String(err.message || err) }; }

const live = {
  generated_at: new Date().toISOString(),
  channels,
  qirtas,
  github,
  sources
};

await writeFile(new URL("../data/live.json", import.meta.url), JSON.stringify(live, null, 2) + "\n", "utf8");
console.log("live.json written:", channels.map(c => `${c.key}:${c.published_today ?? "-"}/${c.subs ?? "?"}`).join(" "));
