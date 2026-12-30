// scripts/check.mjs
import fs2 from "node:fs";
import path2 from "node:path";

// scripts/stats.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
var YEAR = 2026;
var PROMO = { start: /* @__PURE__ */ new Date("2026-12-21T19:00:00Z"), cutoff: /* @__PURE__ */ new Date("2026-12-21T18:00:00Z"), reset: /* @__PURE__ */ new Date("2026-12-25T07:59:59Z") };
var OVER = 2;
function offer(a) {
  const paid = /^claude_(pro|max|ultra|team)$/.test(a?.organizationType || ""), before = (x) => !!x && new Date(x) < PROMO.cutoff;
  return { double: paid && before(a.accountCreatedAt), reset: paid && before(a.subscriptionCreatedAt) };
}
function account() {
  const h = os.homedir(), c = process.env.CLAUDE_CONFIG_DIR;
  for (const p of [c && path.join(c, ".claude.json"), path.join(h, ".claude.json")].filter(Boolean)) try {
    const a = JSON.parse(fs.readFileSync(p, "utf8")).oauthAccount;
    if (a) return a;
  } catch {
  }
  return null;
}
function began(dirs, seen) {
  const own = [];
  for (const p of /* @__PURE__ */ new Set([path.join(os.homedir(), ".claude.json"), ...dirs.map((d) => path.join(d, ".claude.json"))])) try {
    const j = JSON.parse(fs.readFileSync(p, "utf8"));
    for (const k of ["firstStartTime", "claudeCodeFirstTokenDate"]) if (+new Date(j[k] || NaN)) own.push(+new Date(j[k]));
  } catch {
  }
  return own.length ? new Date(Math.min(...own, ...seen.map((x) => +new Date(x)).filter((x) => x > 0))) : null;
}
var SAFE = ["continue", "yes", "ok", "okay", "go", "go on", "go ahead", "proceed", "next", "retry", "try again", "again", "do it", "fix it", "keep going", "sure", "yep", "thanks", "commit", "push", "run it", "undo", "stop", "wait", "no", "why", "hi", "hello"];
var day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
var sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
var inc = (o, k, n2 = 1) => {
  o[k] = (o[k] || 0) + n2;
};
function roots() {
  const h = os.homedir(), r = /* @__PURE__ */ new Set();
  if (process.env.CLAUDE_CONFIG_DIR) r.add(process.env.CLAUDE_CONFIG_DIR);
  else for (const d of fs.readdirSync(h)) if (/^\.claude(-|$)/.test(d) && fs.existsSync(path.join(h, d, "projects"))) r.add(path.join(h, d));
  return [...r];
}
function* walk(dir) {
  let e;
  try {
    e = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const x of e) {
    const p = path.join(dir, x.name);
    if (x.isDirectory()) yield* walk(p);
    else if (x.name.endsWith(".jsonl")) yield p;
  }
}
var appDirs = () => {
  const h = os.homedir(), l = process.env.LOCALAPPDATA, d = process.platform === "win32" ? [path.join(process.env.APPDATA || path.join(h, "AppData", "Roaming"), "Claude")] : process.platform === "darwin" ? [path.join(h, "Library", "Application Support", "Claude")] : [path.join(process.env.XDG_CONFIG_HOME || path.join(h, ".config"), "Claude")];
  if (process.platform === "win32" && l) try {
    for (const x of fs.readdirSync(path.join(l, "Packages"))) if (/^Claude_/.test(x)) d.push(path.join(l, "Packages", x, "LocalCache", "Roaming", "Claude"));
  } catch {
  }
  return d.filter((x) => fs.existsSync(x));
};
function cowork() {
  const out = [], find = (d, n2) => {
    let e;
    try {
      e = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const x of e) if (x.isDirectory()) {
      const p = path.join(d, x.name);
      if (x.name.startsWith("local_")) {
        const f = [...walk(path.join(p, ".claude", "projects"))], a = path.join(p, "audit.jsonl");
        if (f.length) out.push(...f);
        else if (fs.existsSync(a)) out.push(a);
      } else if (n2 < 3) find(p, n2 + 1);
    }
  };
  for (const d of appDirs()) find(path.join(d, "local-agent-mode-sessions"), 0);
  return out;
}
function meterRose(a, b) {
  for (const d of appDirs()) try {
    const s2 = JSON.parse(fs.readFileSync(path.join(d, "plan-usage-history.json"), "utf8")).samples.filter((x) => x.t >= +a && x.t <= +b).sort((x, y) => x.t - y.t);
    for (let i = 1; i < s2.length; i++) if (s2[i].org === s2[i - 1].org && (s2[i].u?.sd || 0) > (s2[i - 1].u?.sd || 0)) return true;
  } catch {
  }
  return false;
}
var LEAD = /^\s*(?:(?:cd|export|source|set)\b[^\n;&]*(?:&&|;|\n)\s*|[A-Z_]+=\S+\s+)*/;
var DOES_EDIT = /^(?:(?:cat|tee)\b[^\n|]*<<|(?:cat|tee)\s*>|sed -i|apply_patch|git (?:apply|commit)|python3? - <<|patch\b)/;
var DOES_READ = /^(?:cat|head|tail|ls|grep|rg|ugrep|find|sed -n|wc|stat|du|tree|jq|diff|git (?:log|diff|show|status|blame|grep))\b/;
function use(n2, i) {
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(n2)) return "edit";
  if (/^(Read|Grep|Glob)$/.test(n2)) return "read";
  if (n2 === "Agent" || n2 === "Task") return "agent";
  if (!/(^|__)bash$/i.test(n2)) return "other";
  const c = String(i?.command || "").replace(LEAD, "");
  return DOES_EDIT.test(c) ? "edit" : DOES_READ.test(c) ? "read" : "run";
}
var typedBy = (o) => !(o.isMeta || o.isSidechain || o.isCompactSummary || o.isReplay || o.isSynthetic || o.textNotTyped || o.hostSaysNotTyped) && ["human", void 0].includes(o.origin?.kind) && ["human", void 0, null].includes(o.turnOrigin) && o.promptSource !== "system" && !/^sdk/.test(o.entrypoint || "");
async function* lines(f) {
  try {
    for await (const l of readline.createInterface({ input: fs.createReadStream(f), crlfDelay: Infinity })) yield l;
  } catch {
  }
}
function resetTime(text, at) {
  const m = /resets (?:([A-Z][a-z]{2}) (\d+),? (?:at )?)?(\d+)(?::(\d+))?(am|pm)/.exec(text);
  if (!m) return null;
  const h = +m[3] % 12 + (m[5] === "pm" ? 12 : 0), d = new Date(at);
  if (m[1]) {
    const mo = "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(m[1]) / 3;
    d.setMonth(mo, +m[2]);
    d.setHours(h, +(m[4] || 0), 0, 0);
    if (d < at) d.setFullYear(d.getFullYear() + 1);
  } else {
    d.setHours(h, +(m[4] || 0), 0, 0);
    if (d <= at) d.setDate(d.getDate() + 1);
  }
  return d;
}
async function stats(now = /* @__PURE__ */ new Date()) {
  const T = ["input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"], msg = /* @__PURE__ */ new Map(), raw = {}, tools = /* @__PURE__ */ new Map(), turns = /* @__PURE__ */ new Map(), limits = /* @__PURE__ */ new Map(), seen = /* @__PURE__ */ new Set(), tdays = /* @__PURE__ */ new Set(), tprompts = [], hist = [], inHist = /* @__PURE__ */ new Map(), from = {};
  let cache = {}, firstLog = null, act = {}, last = "", usage = {}, first = "";
  for (const r of roots()) {
    try {
      const c = JSON.parse(fs.readFileSync(path.join(r, "stats-cache.json"), "utf8"));
      for (const x of c.dailyModelTokens || []) {
        cache[x.date] ??= {};
        for (const [m, n2] of Object.entries(x.tokensByModel)) inc(cache[x.date], m, n2);
      }
      for (const x of c.dailyActivity || []) {
        const a = act[x.date] ??= { m: 0, t: 0 };
        a.m += x.messageCount || 0;
        a.t += x.toolCallCount || 0;
      }
      for (const [m, u] of Object.entries(c.modelUsage || {})) inc(usage, m, (u.inputTokens || 0) + (u.outputTokens || 0) + (u.cacheReadInputTokens || 0) + (u.cacheCreationInputTokens || 0));
      if ((c.lastComputedDate || "") > last) last = c.lastComputedDate;
      if (!first || c.firstSessionDate < first) first = c.firstSessionDate || first;
    } catch {
    }
    for await (const l of lines(path.join(r, "history.jsonl"))) {
      try {
        const o = JSON.parse(l);
        if (o.timestamp) {
          const s2 = String(o.display || "");
          hist.push({ t: new Date(o.timestamp), s: s2 });
          if (!inHist.has(o.sessionId)) inHist.set(o.sessionId, /* @__PURE__ */ new Set());
          inHist.get(o.sessionId).add(s2.trim());
        }
      } catch {
      }
    }
  }
  {
    const logs = [];
    for (const r of roots()) for (const f of walk(path.join(r, "projects"))) logs.push([f, false]);
    for (const f of cowork()) logs.push([f, true]);
    for (const [f, co] of logs) {
      try {
        if (fs.statSync(f).mtimeMs < Date.UTC(YEAR, 0, 1) - 864e5) continue;
      } catch {
        continue;
      }
      for await (const l of lines(f)) {
        if (!l.includes('timestamp"')) continue;
        let o;
        try {
          o = JSON.parse(l);
        } catch {
          continue;
        }
        if (!o || typeof o !== "object") continue;
        o.timestamp ??= o._audit_timestamp;
        if (typeof o.timestamp !== "string") continue;
        const t = new Date(o.timestamp);
        if (t.getFullYear() !== YEAR) continue;
        if (o.type === "system" && o.subtype === "turn_duration") {
          turns.set(o.uuid, o.durationMs || 0);
          continue;
        }
        if (o.type !== "user" && o.type !== "assistant") continue;
        const d = day(t), m = o.message || {}, c = m.content;
        if (o.type === "user") {
          if (!typedBy(o) || seen.has(o.uuid)) continue;
          seen.add(o.uuid);
          const s2 = typeof c === "string" ? c : Array.isArray(c) && c.length && c.every((x) => x.type === "text") ? c.map((x) => x.text).join("\n") : "";
          if (s2 && !s2.startsWith("<") && !s2.startsWith("[Request interrupted")) {
            tprompts.push({ t, s: s2, id: o.sessionId, app: o.entrypoint === "claude-desktop", co });
            tdays.add(d);
            const k = co ? "cowork" : o.entrypoint || "unknown", e = from[k] ??= { prompts: 0, replies: 0, first: d };
            e.prompts++;
          }
          continue;
        }
        if (o.isApiErrorMessage) {
          const s2 = Array.isArray(c) && c[0]?.text || "";
          const q = o.quotaLimits;
          if (/(hit|reached) your .*limit/.test(s2) || q?.status === "rejected") {
            const k = q?.rateLimitType || "", weekly = k ? k.startsWith("seven_day") : /week/.test(s2), end = q?.resetsAt ? new Date(q.resetsAt * 1e3) : resetTime(s2, t);
            limits.set(o.uuid, { t, s: s2, weekly, end, whole: k ? k === "seven_day" : /hit your weekly limit/.test(s2), paid: !!q?.overageStatus && q.overageStatus !== "rejected" });
          }
          continue;
        }
        if (!m.id || m.model === "<synthetic>") continue;
        tdays.add(d);
        if (!firstLog || t < firstLog) firstLog = t;
        if (!msg.has(m.id)) {
          const e = from[co ? "cowork" : o.entrypoint || "unknown"] ??= { prompts: 0, replies: 0, first: d };
          e.replies++;
          if (d < e.first) e.first = d;
        }
        const u = m.usage || {}, v = T.map((k) => u[k] || 0), n2 = v[0] + v[1] + v[2] + v[3];
        if (!co && last && d <= last) {
          raw[d] ??= {};
          inc(raw[d], m.model, n2);
        }
        const old = msg.get(m.id);
        if (!old || n2 >= old.n) msg.set(m.id, { t, d, m: m.model || "unknown", v, n: n2, co });
        if (Array.isArray(c)) {
          for (const b of c) if (b?.type === "tool_use" && b.id && !tools.has(b.id)) tools.set(b.id, { t, d, n: b.name || "?", k: use(b.name || "", b.input), sub: !!o.isSidechain });
        }
      }
    }
  }
  const ded = {}, types = [0, 0, 0, 0], models = {}, daily = {};
  for (const x of msg.values()) {
    if (!x.co) {
      ded[x.d] ??= {};
      inc(ded[x.d], x.m, x.n);
    }
    inc(daily, x.d, x.n);
    inc(models, x.m, x.n);
    x.v.forEach((n2, i) => types[i] += n2);
  }
  const cdays = Object.keys(cache).filter((d) => d <= last && d.startsWith(YEAR + "-"));
  const over1 = cdays.filter((d) => ded[d]).map((d) => sum(cache[d]) / (sum(ded[d]) || 1)).sort((a, b) => a - b), R = !over1.length || over1.some((k) => Math.abs(k - 1) < 0.02) ? 1 : Math.max(1, over1[over1.length >> 1]);
  let est = 0;
  for (const d of cdays) for (const [m, n2] of Object.entries(cache[d])) {
    const e = Math.max(0, n2 / R - (ded[d]?.[m] || 0));
    if (e <= n2 * 0.02) continue;
    est += e;
    inc(models, m, e);
    inc(daily, d, e);
  }
  if (first && new Date(first).getFullYear() === YEAR) {
    const d0 = cdays.sort()[0];
    for (const [m, n2] of Object.entries(usage)) {
      const dated = cdays.reduce((a, d) => a + (cache[d][m] || 0), 0);
      if (n2 > dated && (!dated || cache[d0]?.[m])) {
        const e = (n2 - dated) / R;
        est += e;
        inc(models, m, e);
      }
    }
  }
  const measured = types.reduce((a, b) => a + b, 0);
  const once = /* @__PURE__ */ new Set(), extra = tprompts.filter((x) => !once.has(+x.t + x.s) && once.add(+x.t + x.s)).filter((x) => !inHist.has(x.id) || x.app && !inHist.get(x.id).has(x.s.trim())), P = [...hist.filter((x) => x.t.getFullYear() === YEAR), ...extra].sort((a, b) => a.t - b.t);
  const own = (x) => x.id === void 0 ? x.s : ((q) => q.split("\n").length > 20 ? "" : q)(x.s.replace(/<([a-z_-]+)[^>]*>[\s\S]*?<\/\1>/g, "").trim());
  const typed = P.filter((x) => !x.s.startsWith("/")).map((x) => own(x).replace(/\[(Pasted|Image)[^\]]*\]/g, "").toLowerCase()), hours = Array(24).fill(0), short = {};
  let words = 0, please = 0, thanks = 0, wait = 0;
  for (const x of P) hours[x.t.getHours()]++;
  for (const s2 of typed) {
    const w = s2.replace(/https?:\/\/\S+|[~/][\w./-]+/g, "").match(/[\p{L}']+/gu) || [];
    words += w.length;
    if (/\b(please|pls|plz)\b/.test(s2)) please++;
    if (/\b(thanks|thank you|thx|ty)\b/.test(s2)) thanks++;
    if (w[0] === "wait") wait++;
    const k = s2.trim().replace(/[.!?]+$/, "");
    if (SAFE.includes(k)) inc(short, k);
  }
  const nights = {};
  for (const x of P) {
    const q = new Date(x.t - 6 * 36e5);
    (nights[day(q)] ??= []).push(x.t);
  }
  let late = null, lk = -1;
  for (const v of Object.values(nights)) {
    const t = v[v.length - 1], q = new Date(t - 6 * 36e5), k = q.getHours() * 60 + q.getMinutes();
    if (k > lk) {
      lk = k;
      late = t;
    }
  }
  let gap = null;
  for (let i = 1; i < P.length; i++) {
    const ms = P[i].t - P[i - 1].t;
    if (!gap || ms > gap.ms) gap = { ms, from: P[i - 1].t, to: P[i].t };
  }
  const active = [.../* @__PURE__ */ new Set([...P.map((x) => day(x.t)), ...tdays, ...Object.keys(act).filter((d) => d.startsWith(YEAR + "-") && act[d].m >= 10)])].sort();
  let streak = 0, run = 0, prev = 0;
  for (const d of active) {
    const t = Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x));
    run = t - prev === 864e5 ? run + 1 : 1;
    streak = Math.max(streak, run);
    prev = t;
  }
  const tn = {}, pm = {}, td = {};
  for (const x of tools.values()) {
    if (!x.n.startsWith("mcp__")) inc(tn, x.n);
    inc(pm, Math.floor(x.t / 6e4));
    inc(td, x.d);
  }
  for (const d in act) if (d.startsWith(YEAR + "-")) td[d] = Math.max(td[d] || 0, act[d].t);
  const dk = Object.keys(daily).sort((a, b) => daily[b] - daily[a]);
  let week = 0;
  for (const d of dk) {
    const t0 = /* @__PURE__ */ new Date(d + "T12:00:00");
    let s2 = 0;
    for (let i = 0; i < 7; i++) {
      const q = new Date(t0);
      q.setDate(q.getDate() + i);
      s2 += daily[day(q)] || 0;
    }
    week = Math.max(week, s2);
  }
  const between = (a, b) => {
    let n2 = 0;
    for (const x of msg.values()) if (x.t >= a && x.t < b) n2 += x.n;
    return n2;
  };
  let limit = null;
  const promo0 = PROMO.start, promo1 = PROMO.reset, acc = account(), off = offer(acc), all = [...msg.values()], GRACE = 12e4;
  const worked = (a, b) => all.some((x) => +x.t > +a + GRACE && x.t < b) || P.some((x) => +x.t > +a + GRACE && x.t < b && !x.s.startsWith("/")), replied = (a, b) => all.some((x) => +x.t > +a + GRACE && x.t < b), later2 = (a, b) => a > b ? a : b;
  for (const x of [...limits.values()].sort((a, b) => a.t - b.t)) {
    const { weekly, end } = x, inPromo = x.t >= promo0 && x.t <= promo1;
    if (!end) continue;
    const start = new Date(end - (weekly ? 7 * 24 : 5) * 36e5), went = replied(x.t, end), L = {
      at: x.t,
      weekly,
      end,
      start,
      text: x.s,
      inPromo,
      before: between(start, x.t),
      after: between(x.t, end < now ? end : now),
      banked: inPromo && x.whole && went && off.reset && !x.paid && !acc?.hasExtraUsageEnabled,
      rested: inPromo && x.whole && now > promo1 && !worked(x.t, later2(end, promo1)) && !meterRose(+x.t + 36e5, later2(end < now ? end : now, promo1))
    };
    const score = (L.banked || L.rested ? 4 : 0) + (weekly ? 2 : 0);
    if (!limit || score > limit.score || score === limit.score && +end !== +limit.end) limit = { ...L, score };
  }
  if (limit) {
    const p = [...P, ...tprompts].filter((x) => x.t > limit.at && !x.s.startsWith("/")).sort((a, b) => a.t - b.t)[0], k = p?.s.trim().toLowerCase();
    limit.word = SAFE.includes(k) ? k : null;
  }
  const inWeek = (x) => x.t >= promo0 && x.t <= promo1, quiet2 = now > promo1 && !all.some(inWeek) && !P.some(inWeek) && ![...limits.values()].some(inWeek) && !meterRose(promo0, promo1), before = active.filter((d) => d < day(promo0)).length, rested = !!limit?.rested, wall = [...limits.values()].some((x) => x.weekly && inWeek(x));
  const usual = Array.from({ length: 28 }, (_, i) => daily[day(new Date(+promo0 - (i + 1) * 864e5))] || 0).filter(Boolean), rush = [0, 1, 2, 3, 4].map((i) => /* @__PURE__ */ new Date(day(new Date(+promo0 + i * 864e5)) + "T12:00:00")).filter((inDay) => inDay >= promo0 && inDay <= promo1).map((d) => daily[day(d)] || 0);
  const pace = usual.length >= 5 && rush.length ? sum(rush) / rush.length / (sum(usual) / usual.length) : null, over = wall || pace >= OVER;
  const oldest = (x) => Math.min(...all.filter(x).map((m) => +m.t)), sure = Math.min(oldest((m) => !m.co), Infinity) <= +promo0 || !all.some((m) => !m.co) && oldest(() => true) <= +promo0;
  const newest = Math.max(0, ...all.map((x) => +x.t)), since = newest - 31 * 864e5, recent = { prompts: P.filter((x) => +x.t >= since).length, agent: 0, edit: 0, read: 0, run: 0, other: 0, days: new Set(all.filter((x) => +x.t >= since).map((x) => x.d)).size };
  for (const x of tools.values()) if (!x.sub && +x.t >= since) recent[x.k]++;
  const start0 = began(roots(), [...hist.map((x) => x.t), ...P.map((x) => x.t), first || NaN, active[0] ? active[0] + "T12:00:00" : NaN].filter((x) => +new Date(x) > 0)), p1 = (P.find((x) => !x.s.startsWith("/")) || P[0])?.t || null, after = (x) => x && p1 && x >= p1 ? x : null;
  const newest1 = start0 && now - start0 <= 30 * 864e5 && now >= start0, firsts = {
    prompt: p1,
    edit: after([...tools.values()].filter((x) => /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(x.n)).map((x) => x.t).sort((a, b) => a - b)[0]),
    late: P.find((x) => x.t.getHours() >= 22 || x.t.getHours() < 5)?.t || null,
    thanks: P.find((x) => !x.s.startsWith("/") && /\b(thanks|thank you|thx|ty)\b/.test(own(x).toLowerCase()))?.t || null,
    back: active[1] || null,
    met: !acc?.accountCreatedAt || !start0 || start0 - new Date(acc.accountCreatedAt) < 30 * 864e5
  };
  const limitDays = new Set([...limits.values()].filter((x) => x.end).map((x) => day(x.t))).size, promptsFrom = P.length ? day(P[0].t) : null;
  const hits = [];
  for (const x of [...limits.values()].filter((x2) => x2.end).sort((a, b) => a.t - b.t)) if (!hits.some((y) => y.weekly === x.weekly && Math.abs(y.end - x.end) < 6e5)) hits.push(x);
  const limitsMonth = Math.max(0, ...hits.map((x, i) => hits.filter((y, j) => j >= i && y.t - x.t < 30 * 864e5).length));
  return {
    started: start0,
    fresh: !!newest1,
    firsts,
    holiday: { quiet: quiet2 && (sure || !sum(rush)), rested, wall, pace, over, sure, before, ...off },
    year: YEAR,
    now,
    prompts: P.length,
    promptsFrom,
    recent,
    limitDays,
    limitHits: hits.length,
    limitsMonth,
    from,
    cowork: P.filter((x) => x.co).length,
    terminal: P.length - extra.length,
    firstLog,
    words,
    please,
    thanks,
    wait,
    short,
    hours,
    late,
    gap,
    active,
    streak,
    first: active[0],
    last: active[active.length - 1],
    tokens: { total: measured + est, measured, est, cacheShare: measured ? types[2] / measured : 0 },
    models,
    daily,
    peakDay: dk[0] || null,
    week,
    tools: tn,
    toolCalls: sum(td),
    dayTools: Math.max(0, ...Object.values(td)),
    busiestMinute: Math.max(0, ...Object.values(pm)),
    longestTurn: Math.max(0, ...turns.values()),
    limit
  };
}
if (/[\\/]stats\.mjs$/.test(process.argv[1] || "")) console.log(JSON.stringify(await stats(), null, 1));

// scripts/script.mjs
var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var num = (n2) => Math.round(n2).toLocaleString("en-US");
var big = (n2) => {
  const f = (x, u) => `${x < 10 ? String(+x.toFixed(1)) : Math.round(x)} ${u}`;
  return n2 >= 9995e5 ? f(n2 / 1e9, "billion") : n2 >= 999500 ? f(n2 / 1e6, "million") : num(n2);
};
var s = (n2, w, p = w + "s") => `${num(n2)} ${n2 === 1 ? w : p}`;
var round2 = (n2) => n2 < 100 ? Math.round(n2) : +n2.toPrecision(2);
var D = (x) => {
  if (typeof x === "string") {
    const [y, m, d] = x.split("-");
    return new Date(+y, m - 1, +d, 12);
  }
  return new Date(x);
};
var md = (x) => `${MON[D(x).getMonth()]} ${D(x).getDate()}`;
var mdl = (x) => `${MONTH[D(x).getMonth()]} ${D(x).getDate()}`;
var clock = (x, min = true) => {
  const d = new Date(x), h = d.getHours();
  return `${h % 12 || 12}${min ? ":" + String(d.getMinutes()).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}`;
};
var dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
var HOL = { "12-24": "on Christmas Eve", "12-25": "on Christmas Day", "12-31": "on New Year’s Eve", "01-01": "on New Year’s Day", "10-31": "on Halloween", "02-14": "on Valentine’s Day" };
var onDay = (k) => HOL[k.slice(5)] || `on ${mdl(k)}`;
var modelName = (id) => {
  let m = /claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-|$)/.exec(id);
  if (m) return `${m[1][0].toUpperCase() + m[1].slice(1)} ${m[2]}${m[3] ? "." + m[3] : ""}`;
  m = /claude-(\d+)(?:-(\d))?-([a-z]+)/.exec(id);
  if (m) return `${m[3][0].toUpperCase() + m[3].slice(1)} ${m[1]}${m[2] ? "." + m[2] : ""}`;
  return id.replace(/^.*\//, "").slice(0, 14);
};
var dur = (ms) => {
  const m = ms / 6e4;
  if (m >= 90) return `${(m / 60).toFixed(1).replace(/\.0$/, "")} hours`;
  return m >= 1.5 ? `${Math.round(m)} minutes` : s(Math.max(1, Math.round(ms / 1e3)), "second");
};
function aura(t) {
  const r = t.recent || { prompts: t.prompts, agent: 0, edit: 0, read: 0, run: 0, other: 0 }, all = r.agent + r.edit + r.read + r.run + r.other || 1, night = (t.hours.slice(0, 5).reduce((a, b) => a + b, 0) + t.hours[22] + t.hours[23]) / (t.prompts || 1);
  if (r.agent >= 5 && r.agent > r.prompts * 0.3) return ["conductor", "The", "Conductor", "You ran an orchestra of agents."];
  if (night > 0.35) return ["night", "The Night", "Shift", "Your best ideas showed up after 10 PM."];
  if (r.edit / all > 0.4) return ["shipper", "The", "Shipper", "Less talk, more diffs."];
  if (r.read / all > 0.45) return ["detective", "The", "Detective", "You read before you write."];
  return ["pair", "The Pair", "Programmer", "Back and forth, prompt by prompt."];
}
function pick(t) {
  const L = t.limit, h = t.holiday || {};
  return t.fresh && t.firsts?.prompt ? "first" : L?.banked ? "reset" : h.rested && h.reset ? "peace" : h.quiet && h.double && h.before >= 20 ? "away" : h.double && h.over && !h.wall && h.sure !== false ? "break" : "ride";
}
var resting = (t) => (!t.fresh || !t.prompts) && t.active.every((d) => d === dayKey(new Date(t.now)));
var quiet = () => ({ story: "quiet", app: { model: "Claude", thought: "Looked twice", note: ["I looked through 2026 on this computer, and there’s nothing here to wrap up.", "I hope that means you got some rest.", "You don’t have to make something every year for it to be a good one.", "No catching up to do. I’ll be here whenever you feel like it.", "Happy holidays, / Claude"] } });
function script(t, story = pick(t)) {
  if (resting(t)) return quiet();
  const y = t.year, nx = t.prompts, tok = t.tokens.total, wp = tok / 75e4, ph = t.hours.indexOf(Math.max(...t.hours)), lh = t.late.getHours(), L = t.limit;
  const top = Object.entries(t.short).sort((a2, b) => b[1] - a2[1])[0];
  let word = top?.[0] || "please", wc = top?.[1] || 0, wl = `was the whole prompt. ${s(wc, "time")}.`;
  if (wc < 3 && t.please >= 3) {
    word = "please";
    wc = t.please;
    wl = `${s(wc, "time")}. I noticed.`;
  } else if (wc < 3 && t.wait >= 3) {
    word = "wait";
    wc = t.wait;
    wl = `is how you started ${num(wc)} prompts.`;
  } else if (wc < 3) {
    word = "hello";
    wc = 12;
    wl = "Every one of them started somewhere.";
  }
  const mods = Object.entries(t.models).filter(([m, n2]) => n2 > 0 && m !== "unknown").sort((a2, b) => b[1] - a2[1]).slice(0, 4).map(([m, n2]) => [modelName(m), big(n2)]), tl = Object.entries(t.tools).sort((a2, b) => b[1] - a2[1]).map(([n2, c]) => [n2.slice(0, 14), s(c, "call")]);
  const cast = [...mods];
  for (const x of tl) if (cast.length < 4) cast.push(x);
  if (!mods.length) cast.unshift(["Claude", ""]);
  for (const x of [["You", s(nx, "prompt")], ["Your keyboard", s(t.words, "word")], ["Your calendar", s(t.active.length, "active day")]]) if (cast.length < 4) cast.push(x);
  const lead = mods[0] || ["Claude", big(tok)];
  const gapDays = t.gap ? t.gap.ms / 864e5 : 0, gapS = gapDays >= 1.5 ? `${Math.round(gapDays)} days` : gapDays * 24 >= 1.5 ? `${Math.round(gapDays * 24)} hours` : "a moment", pk = t.peakDay || t.last, pkTok = t.daily[pk] || 0, a = aura(t);
  const promo = /* @__PURE__ */ new Date("2026-12-21T19:00:00Z"), hrs = L ? Math.max(1, Math.round((L.at - L.start) / 36e5)) : 0;
  const end = L && (L.weekly ? `resets ${md(L.end)} at ${clock(L.end, L.end.getMinutes() > 0).replace(" ", "").toLowerCase()}` : `resets ${clock(L.end, L.end.getMinutes() > 0).replace(" ", "").toLowerCase()}`);
  const part = t.promptsFrom && (D(t.promptsFrom) - D(t.first)) / 864e5 >= 14, mostly = (t.terminal ?? nx) >= nx / 2, where = t.cowork ? "Claude Code and Cowork" : "Claude Code";
  const f = {
    story,
    ...t.holiday?.reset ? { card: true } : {},
    app: { length: { peace: "2:09", away: "1:39", break: "1:44", ride: "1:16" }[story] || "1:58", model: lead[0], thinking: `Reading ${s(t.active.length, "day")} of us` },
    title: { range: `${md(t.first)} — ${md(t.last)}, ${y}`, line: part ? `${s(t.active.length, "day")} and one extremely busy Claude.` : `${s(nx, "prompt")} and one extremely busy ${mostly ? "terminal" : "Claude"}.` },
    prompts: { intro: nx >= 300 ? "You had a lot to say." : "You had something to say.", big: num(nx), label: part ? `${nx === 1 ? "prompt" : "prompts"} since ${md(t.promptsFrom)}` : `${nx === 1 ? "prompt" : "prompts"} sent in ${y}`, line: `${num(round2(t.words) === t.words ? t.words : +t.words.toPrecision(3))} words. ${t.words >= 5e5 ? "You typed a whole shelf of novels at me." : t.words >= 2e4 ? "You typed a small novel at me." : t.words >= 5e3 ? "That is a proper short story." : "You know how to keep it short."}`, word, count: Math.min(25, wc), wordLine: wl },
    tokens: { about: tok >= 1e6 ? "about" : "exactly", big: big(tok), line: wp >= 1.5 ? `Enough to read War and Peace ${num(round2(wp))} times.` : `That is ${Math.max(1, Math.round(wp * 100))}% of War and Peace.`, share: `${Math.round(t.tokens.cacheShare * 100)}%`, s1: "was me re-reading", s2: "our conversations.", s3: "I really was listening.", ...t.limitsMonth >= 3 ? { ran: { n: t.limitsMonth, line: "And you still ran out.", big: `${num(t.limitsMonth)} times.`, small: "In one month." } } : {} },
    clock: { hours: t.hours, peakHour: ph, peakLabel: `Peak hour · ${s(t.hours[ph], "prompt")}`, peak: clock(new Date(y, 0, 1, ph), false), lateHour: lh + t.late.getMinutes() / 60, lateLabel: `Latest night · ${md(t.late)}`, late: clock(t.late), line: lh >= 4 && lh < 6 ? "We should have been asleep." : lh < 4 ? "One more prompt, you said." : "In bed by midnight. Respect." },
    boss: { date: `${mdl(promo)}.` },
    rush: [story === "reset" || story === "peace" ? [big(L.before), `tokens in ${s(hrs, "hour")}.`] : [big(t.week), "tokens in your wildest week."], t.longestTurn >= 6e4 ? ["One request.", `${dur(t.longestTurn)}.`] : ["One day.", `${s(t.dayTools, "tool call")}.`], t.busiestMinute >= 3 ? [`${num(t.busiestMinute)} tool calls`, "in a single minute."] : [s(t.toolCalls, "tool call"), "and counting."]],
    wall: !L || story === "break" || story === "away" || story === "ride" ? { title: gapDays * 24 >= 1.5 ? `No prompts for ${gapS}` : "Claude is resting", sub: mostly ? "the terminal went quiet" : "everything went quiet", when: t.gap ? `${md(t.gap.from)}${md(t.gap.from) === md(t.gap.to) ? "" : " — " + md(t.gap.to)}` : md(t.last) } : { title: `You’ve hit your ${L.weekly ? "weekly" : "5-hour"} limit`, sub: end, when: `${md(L.at)} · ${clock(L.at)}` },
    chip: story === "reset" || story === "peace" ? { title: "1 banked reset", sub: "expires on Christmas", button: "Use it" } : { title: "Claude is still here", sub: "right where you left off", button: "Go" },
    burn: story === "reset" ? { big: big(L.after), line: L.word ? `more. On one “${L.word}”.` : "more. On one reset." } : t.busiestMinute >= 3 ? { big: num(t.toolCalls), line: "tool calls this year." } : { big: num(t.words), line: "words, typed by you." },
    peak: { day: pk, big: big(pkTok), line: `tokens ${onDay(pk)}.`, quip: "Claude has asked for a day off." },
    cast: { lead: lead[0], leadLine: mods.length ? `as your lead, with ${lead[1]} tokens.` : "as your lead.", others: cast.slice(1, 4) },
    aura: { key: a[0], l1: a[1], l2: a[2], line: a[3], manners: t.please + t.thanks + t.wait ? [t.please && s(t.please, "please"), t.thanks && s(t.thanks, "thank-you"), t.wait && `${num(t.wait)} “wait”${t.wait === 1 ? "" : "s"}`].filter(Boolean).join(". ") + "." : "All business. No small talk." },
    end: { lines: [part ? `${s(nx, "prompt")} since ${md(t.promptsFrom)}.` : `${s(nx, "prompt")}.`, `${big(tok)} tokens.`, `${s(t.active.length, "active day")}.`, t.streak > 1 ? `A ${t.streak}-day streak.` : "One day at a time.", story === "reset" ? "One banked reset." : story === "ride" && t.limitsMonth >= 3 ? `${num(t.limitsMonth)} limits in a month.` : "One good break.", "Zero regrets."], foot: `${where} on this computer.${t.tokens.est > tok * 5e-3 ? " Includes estimates for lost logs." : ""}` },
    days: Object.fromEntries(Object.entries(t.daily).map(([k, n2]) => [k, Math.round(n2)]))
  };
  return story === "first" ? { ...f, ...dayOne(t, lead[0], f) } : f;
}
var later = (ms) => {
  const m = ms / 6e4;
  return m < 1.5 ? "Moments" : m < 90 ? `${Math.round(m)} minutes` : m < 36 * 60 ? `${Math.round(m / 60)} hours` : `${Math.round(m / 1440)} days`;
};
function dayOne(t, lead, f) {
  const o = t.firsts, p = new Date(o.prompt), n2 = Math.max(1, Math.round((D(t.last) - D(dayKey(p))) / 864e5) + 1), e = o.edit && new Date(o.edit), th = o.thanks && new Date(o.thanks), l = o.late && new Date(o.late), took = e && later(e - p);
  const second = e ? { ink: ["The first", "file we", "changed"], about: md(e), big: took, line: took === "Moments" ? "after your first prompt. No warm-up." : "after your first prompt.", end: `First file, ${took.toLowerCase()} in.` } : th ? { ink: ["The first", "thank", "you"], about: md(th), big: clock(th), line: "I noticed.", end: `First thank-you, ${md(th)}.` } : o.back ? { ink: ["The first", "time you", "came back"], about: "back on", big: md(o.back), line: "I was hoping you would.", end: `First comeback, ${md(o.back)}.` } : { ink: ["Your", "first", "words"], about: "typed by you", big: num(t.words), line: "And I read every one.", end: `${num(t.words)} first words.` };
  return {
    app: { ...f.app, length: "1:12", say: o.met === false ? "We only just started building, so there isn’t a year yet.|But I kept our firsts.|Turn the sound on." : "We only just met, so there isn’t a year to look back on yet.|But I kept our firsts.|Turn the sound on.", thought: `Thought for ${s(n2, "day")}` },
    title: { l1: "Our first", l2: n2 === 1 ? "day." : `${n2} days.`, range: n2 === 1 ? `${mdl(p)}, ${t.year}` : f.title.range, line: `Day 1 was ${mdl(p)}.` },
    prompts: { intro: "Your first prompt.", big: md(p), label: clock(p), line: "Everything started here.", word: "hello", count: 25, wordLine: "Nice to meet you." },
    tokens: { about: second.about, big: second.big, line: second.line, ink: second.ink, share: "", s1: "", s2: "", s3: "" },
    clock: { ...f.clock, one: true, lateHour: (l || t.late).getHours() + (l || t.late).getMinutes() / 60, lateLabel: l ? `First late night · ${md(l)}` : `Latest prompt so far · ${md(t.late)}`, late: clock(l || t.late), line: l ? "One more prompt, you said." : "Good hours. Keep them." },
    cast: { lead, leadLine: "as your first co-star.", you: "And you, as yourself.", others: [] },
    aura: { key: "voyager", l1: "The", l2: "Voyager", line: "You just set sail.", manners: "Welcome aboard." },
    end: { head: n2 === 1 ? "My first day with Claude" : "My first days with Claude", lines: [`Day 1: ${mdl(p)}.`, second.end, l ? `First late night, ${md(l)}.` : `${s(n2, "day")} so far.`, `First co-star, ${lead}.`, "One new voyager.", "2026 was the hello."], foot: f.end.foot }
  };
}

// scripts/check.mjs
var n = (x) => Math.round(x).toLocaleString("en-US");
var yes = (x) => x ? "yes" : "no";
var KNOWN = { cli: "Claude Code, terminal", "claude-desktop": "Claude Code, desktop app", "claude-vscode": "Claude Code, VS Code", cowork: "Cowork" };
function coworkFolders() {
  let both = 0, copy = 0, none = 0;
  const seen = /* @__PURE__ */ new Set();
  const go = (d, k) => {
    let e;
    try {
      e = fs2.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const x of e) if (x.isDirectory()) {
      const p = path2.join(d, x.name);
      if (!x.name.startsWith("local_")) {
        if (k < 3) go(p, k + 1);
        continue;
      }
      if (seen.has(x.name)) continue;
      seen.add(x.name);
      fs2.existsSync(path2.join(p, ".claude", "projects")) ? both++ : fs2.existsSync(path2.join(p, "audit.jsonl")) ? copy++ : none++;
    }
  };
  for (const d of appDirs()) go(path2.join(d, "local-agent-mode-sessions"), 0);
  return { both, copy, none };
}
async function check(now = /* @__PURE__ */ new Date()) {
  const t = await stats(now), c = coworkFolders(), r = t.recent, all = r.agent + r.edit + r.read + r.run + r.other || 1, pc = (x) => `${Math.round(x / all * 100)}%`, src = {};
  for (const [k, v] of Object.entries(t.from)) {
    const l = KNOWN[k] || "Other", e = src[l] ??= { prompts: 0, replies: 0, first: v.first };
    e.prompts += v.prompts;
    e.replies += v.replies;
    if (v.first < e.first) e.first = v.first;
  }
  const night = (t.hours.slice(0, 5).reduce((a, b) => a + b, 0) + t.hours[22] + t.hours[23]) / (t.prompts || 1), quiet2 = resting(t), f = t.prompts && !quiet2 ? script(t) : null, L = t.limit;
  return [
    "CLAUDE WRAPPED CHECK 1",
    `computer: ${{ darwin: "Mac", win32: "Windows" }[process.platform] || "Linux"}`,
    "",
    "Logs still on this computer",
    ...Object.entries(src).map(([l, e]) => `  ${l}: ${n(e.prompts)} prompts, ${n(e.replies)} replies, since ${e.first}`),
    `  Cowork sessions: ${c.both} normal, ${c.copy} second copy only, ${c.none} without logs`,
    "",
    "The year",
    `  prompts: ${n(t.prompts)} (${n(t.terminal)} from the terminal's history), first one ${t.promptsFrom || "none"}`,
    `  began: ${t.started ? `${Math.floor((now - t.started) / 864e5)} days ago` : "not known"}${t.fresh ? `, first file changed: ${yes(t.firsts.edit)}, first late night: ${yes(t.firsts.late)}` : ""}`,
    `  active days: ${t.active.length} (${t.holiday.before} before the holiday offer), longest streak ${t.streak}`,
    `  tokens: ${n(t.tokens.total / 1e6)} million, ${Math.round(t.tokens.est / (t.tokens.total || 1) * 100)}% estimated`,
    "",
    "Limits and the holiday offer",
    `  days with a limit, in the logs that are left: ${t.limitDays}`,
    `  separate limits: ${t.limitHits}, most in 30 days: ${t.limitsMonth}`,
    `  weekly limit during the offer: ${yes(L?.inPromo && L.weekly)}`,
    `  offered 2x: ${yes(t.holiday.double)}, offered a reset: ${yes(t.holiday.reset)}`,
    `  pace from 22 to 25 December: ${t.holiday.pace == null ? "not known (fewer than 5 active days before)" : t.holiday.pace.toFixed(1) + "x a usual day"}, over the threshold: ${yes(t.holiday.over)}`,
    `  quiet from the offer to Christmas: ${yes(t.holiday.quiet)}`,
    "",
    "The last month of logs",
    `  editing ${pc(r.edit)}, reading ${pc(r.read)}, running ${pc(r.run)}, starting agents ${pc(r.agent)}, other ${pc(r.other)}`,
    `  agents started per 100 prompts: ${Math.round(r.agent / (r.prompts || 1) * 100)}`,
    `  prompts after 10 PM: ${Math.round(night * 100)}%`,
    "",
    "What the film would pick",
    f ? `  story: ${f.story}, aura: ${f.aura.key}` : quiet2 ? "  story: quiet (nothing before today)" : "  nothing: no prompts found"
  ].join("\n");
}
if (/[\\/](claude-)?check[^\\/]*\.mjs$/.test(process.argv[1] || "")) {
  console.log("Reading only counts. Nothing is sent anywhere.\n");
  console.log(await check());
  if (process.platform === "win32") console.log("\nIf you also use Claude Code inside WSL, run this there too: it keeps its own logs.");
  console.log("\nThat is everything. Read it, and if you are happy with it, copy it and send it back. Does the story sound right to you?");
}
export {
  check
};
