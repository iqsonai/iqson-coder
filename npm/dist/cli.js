#!/usr/bin/env node
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf, __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from == "object" || typeof from == "function")
    for (let key of __getOwnPropNames(from))
      !__hasOwnProp.call(to, key) && key !== except && __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: !0 }) : target,
  mod
));

// src/cli.ts
var fs13 = __toESM(require("fs")), os6 = __toESM(require("os")), path14 = __toESM(require("path")), readline2 = __toESM(require("readline"));

// src/env.ts
function env(name) {
  return process.env[`IQSON_${name}`] ?? process.env[`IQSON_${name}`];
}

// src/brand.ts
var VERSION = "1.0.12", brand = {
  id: "iqson",
  siteUrl: "https://iqson.ai",
  homeUrl: "https://iqson.ai",
  walletUrl: "https://iqson.ai/wallet",
  keysUrl: "https://iqson.ai/developer",
  keyPrefix: "iq-",
  badKey: "That does not look like an IQ Son coding key. It starts with iq- ; make one on https://iqson.ai/developer.",
  emptyWallet: "Your IQ Son wallet is empty. Top it up at https://iqson.ai/wallet and try again. This request was not charged.",
  clientHeaders: { "X-IQSon-Client": "coder-tools", "X-IQSon-Client-Info": `cli/${VERSION}` },
  errorReport: "/client-log",
  fixedModel: null,
  modelLabel: "",
  serverPrompt: !1,
  webSearch: !1,
  libraryBase: "https://coder.iqson.ai",
  packageName: "iqson-coder",
  manifest: "iqson-coder-cli.json",
  tarball: "iqson-coder-cli.tgz"
};

// src/errorReport.ts
var http = __toESM(require("http")), https = __toESM(require("https")), os = __toESM(require("os"));
var setup = { path: brand.errorReport, base: "", headers: brand.clientHeaders, key: () => {
}, model: () => {
} };
function configureErrorReport(patch) {
  Object.assign(setup, patch);
}
var TIMEOUT_MS = 5e3, SAME_WINDOW_MS = 6e4, MAX_PER_MINUTE = 10, MAX_MESSAGE = 300, MAX_DETAIL = 4e3, MAX_TOOL_DETAIL = 3e3, lastSent = /* @__PURE__ */ new Map(), sentTimes = [], pending = /* @__PURE__ */ new Set(), reported = /* @__PURE__ */ new WeakSet();
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function scrub(text) {
  let out = String(text ?? "");
  try {
    let key = setup.key();
    key && key.length >= 6 && (out = out.split(key).join("[key]"));
  } catch {
  }
  out = out.replace(/Bearer\s+[^\s"',;]+/gi, "Bearer [key]"), brand.keyPrefix && (out = out.replace(new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(brand.keyPrefix)}[A-Za-z0-9_-]{12,}`, "g"), "[key]"));
  let home = "";
  try {
    home = os.homedir();
  } catch {
  }
  if (home && home.length > 1) {
    let pattern = home.split(/[\\/]+/).map(escapeRegExp).join("[\\\\/]+");
    out = out.replace(new RegExp(pattern, process.platform === "win32" ? "gi" : "g"), "~");
  }
  out = out.replace(/(?:[A-Za-z]:)?[\\/]+(?:Users|home)[\\/]+[^\\/\s"'`:;,()<>|]+/g, "~");
  try {
    let user = os.userInfo().username;
    user && user.length >= 3 && (out = out.replace(new RegExp(`(?<![A-Za-z0-9_])${escapeRegExp(user)}(?![A-Za-z0-9_])`, "g"), "[user]"));
  } catch {
  }
  return out;
}
function oneLine(text, max) {
  let line = scrub(text).replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1)}\u2026` : line;
}
function context() {
  let e = process.env, term = [e.TERM_PROGRAM || (e.WT_SESSION ? "windows-terminal" : ""), e.TERM || "", process.stdout.isTTY ? "tty" : "pipe"].filter(Boolean).join(" ");
  return { os: `${process.platform} ${os.release()} ${process.arch}`, node: process.version, term: term.slice(0, 80), version: VERSION };
}
function tidy(value, depth = 0) {
  if (typeof value == "string") return scrub(value).slice(0, 500);
  if (typeof value == "number" || typeof value == "boolean" || value === null) return value;
  if (value && typeof value == "object" && !Array.isArray(value) && depth < 2) {
    let out = {};
    for (let [k, v] of Object.entries(value).slice(0, 30)) out[k.slice(0, 40)] = tidy(v, depth + 1);
    return out;
  }
}
function post(url, headers, body) {
  return new Promise((resolve5) => {
    let req, done = !1, finish = () => {
      done || (done = !0, clearTimeout(timer), resolve5());
    }, timer = setTimeout(() => {
      try {
        req?.destroy();
      } catch {
      }
      finish();
    }, TIMEOUT_MS);
    timer.unref();
    try {
      let target = new URL(url);
      req = (target.protocol === "http:" ? http : https).request(
        target,
        { method: "POST", agent: !1, headers: { ...headers, "Content-Length": String(Buffer.byteLength(body)) } },
        (res) => {
          res.on("error", finish), res.on("end", finish), res.on("close", finish), res.resume();
        }
      ), req.on("socket", (socket) => socket.unref()), req.on("error", finish), req.end(body);
    } catch {
      finish();
    }
  });
}
function reportError(report) {
  try {
    if (!setup.path || !setup.base) return;
    if (report.error && typeof report.error == "object") {
      if (reported.has(report.error)) return;
      reported.add(report.error);
    }
    let code = String(report.code || "error").slice(0, 60), message = oneLine(report.message || code, MAX_MESSAGE), now = Date.now(), where = String(report.where || "unknown").slice(0, 60), same = `${where}|${code}|${message}`, last = lastSent.get(same);
    if (last !== void 0 && now - last < SAME_WINDOW_MS || (sentTimes = sentTimes.filter((t) => now - t < 6e4), sentTimes.length >= MAX_PER_MINUTE)) return;
    if (lastSent.size > 200) for (let [k, t] of lastSent) now - t >= SAME_WINDOW_MS && lastSent.delete(k);
    lastSent.set(same, now), sentTimes.push(now);
    let key, model2;
    try {
      key = setup.key()?.trim() || void 0;
    } catch {
    }
    try {
      model2 = setup.model() || void 0;
    } catch {
    }
    let body = JSON.stringify({
      level: report.level === "warn" ? "warn" : "error",
      code,
      message,
      detail: report.detail ? scrub(report.detail).slice(0, MAX_DETAIL) : "",
      model: model2 ? String(model2).slice(0, 120) : "",
      where,
      context: { ...tidy(report.context ?? {}) ?? {}, ...context(), model: model2 ? String(model2).slice(0, 120) : "" }
    }), headers = { "Content-Type": "application/json", ...setup.headers };
    key && (headers.Authorization = `Bearer ${key}`);
    let job = post(`${setup.base}${setup.path}`, headers, body);
    pending.add(job), job.then(() => pending.delete(job));
  } catch {
  }
}
function frames(err) {
  return (err instanceof Error && typeof err.stack == "string" ? err.stack : "").split(`
`).filter((line) => /^\s+at /.test(line)).slice(0, 30).join(`
`);
}
function safeMessage(err) {
  let e = err;
  if (e && typeof e.code == "string" && typeof e.syscall == "string") return `${e.code} ${e.syscall}`;
  let message = err instanceof Error ? err.message : String(err);
  return err instanceof SyntaxError ? message.split(",")[0] : message;
}
function reportException(where, err, level = "error", context2) {
  try {
    if (!setup.path) return;
    let e = err;
    if (e?.name === "AbortError") return;
    if (e && typeof e == "object" && typeof e.status == "number" && e.name === "ApiError") return reportApiFailure(where, err);
    let code = typeof e?.code == "string" && e.code ? e.code : err instanceof Error ? err.name : "thrown";
    reportError({ level, code, message: safeMessage(err), detail: frames(err), where, error: err, context: context2 });
  } catch {
  }
}
function markReported(err) {
  err && typeof err == "object" && reported.add(err);
}
function reportShown(where, shown2, code = "shown") {
  try {
    if (!setup.path) return;
    if (typeof shown2 == "string") return reportError({ level: "warn", code, message: shown2, where });
    if (shown2 && typeof shown2 == "object" && reported.has(shown2)) return;
    reportException(where, shown2, "warn");
  } catch {
  }
}
function reportApiFailure(where, err, info = {}) {
  try {
    if (!setup.path) return;
    let e = err;
    if (!e || e.name === "AbortError") return;
    let status = typeof e.status == "number" ? e.status : void 0, path15 = info.path ?? (typeof e.path == "string" ? e.path : void 0), server = info.server ?? (typeof e.server == "string" ? e.server : "");
    if (status !== void 0 && status > 0) {
      let serverCode = typeof e.code == "string" && e.code ? ` ${e.code}` : "";
      reportError({
        level: status >= 500 ? "error" : "warn",
        code: `${status}${serverCode}`,
        message: server || String(e.message ?? `HTTP ${status}`),
        detail: info.detail ?? (server || String(e.message ?? "")),
        where,
        error: err,
        context: { path: path15, status }
      });
      return;
    }
    let cause = e.cause, code = typeof cause?.code == "string" && cause.code || typeof e.code == "string" && e.code || (status === 0 ? "network" : "stream");
    reportError({
      code,
      message: String(e.message ?? e),
      detail: info.detail ?? [cause?.message ? `cause: ${cause.message}` : "", frames(err)].filter(Boolean).join(`
`),
      where,
      error: err,
      context: { path: path15 }
    });
  } catch {
  }
}
var SYSTEM_TROUBLE = /* @__PURE__ */ new Set(["ENOSPC", "EMFILE", "ENFILE", "ENOMEM", "EIO"]), PLAIN_ARGS = /* @__PURE__ */ new Set(["path", "from", "to", "cwd", "dir", "command", "glob", "url", "name", "mode", "method", "filter", "branch", "ref", "remote", "symbol", "line", "kind", "action"]);
function toolArgs(args) {
  let out = {};
  for (let [name, value] of Object.entries(args ?? {}).slice(0, 30))
    typeof value == "number" || typeof value == "boolean" || value === null ? out[name] = value : typeof value == "string" ? out[name] = PLAIN_ARGS.has(name) ? value.slice(0, 400) : `[${value.length} chars]` : Array.isArray(value) ? out[name] = `[${value.length} items]` : out[name] = "[object]";
  return out;
}
function isFault(err) {
  let e = err;
  return !(err instanceof Error) || typeof e.code == "string" && SYSTEM_TROUBLE.has(e.code) ? !0 : err instanceof TypeError || err instanceof RangeError || err instanceof ReferenceError ? !(e.code === "ERR_INVALID_URL" || /^fetch failed$|^terminated$|invalid url/i.test(err.message)) : !1;
}
function reportToolFailure(tool, err, args) {
  try {
    if (!setup.path) return;
    let e = err;
    if (!e || e.name === "AbortError") return;
    let fault = isFault(err), text = err instanceof Error ? err.message : String(err), code = typeof e.code == "string" && e.code ? e.code : err instanceof Error ? fault ? err.name : "tool_error" : "thrown", system = typeof e.code == "string" && typeof e.syscall == "string";
    reportError({
      level: fault ? "error" : "warn",
      code,
      message: system || err instanceof SyntaxError ? safeMessage(err) : text.split(`
`)[0],
      detail: (fault ? [system ? safeMessage(err) : text, frames(err)].join(`
`) : system ? safeMessage(err) : text).slice(0, MAX_TOOL_DETAIL),
      where: `tool.${tool}`,
      error: err,
      context: { tool, args: toolArgs(args) }
    });
  } catch {
  }
}
function reportToolResult(tool, result) {
  try {
    if (!setup.path) return;
    reportError({
      level: "warn",
      code: result.code,
      message: result.message,
      // The end of the output is where the error is.
      detail: (result.detail ?? "").slice(-MAX_TOOL_DETAIL),
      where: `tool.${tool}`,
      context: { tool, args: toolArgs(result.args) }
    });
  } catch {
  }
}
function flushErrorReports(ms = 2e3) {
  return pending.size ? new Promise((resolve5) => {
    let timer = setTimeout(resolve5, ms);
    Promise.all([...pending]).then(() => {
      clearTimeout(timer), resolve5();
    });
  }) : Promise.resolve();
}

// src/api.ts
function auth(key) {
  return { Authorization: `Bearer ${key}`, ...brand.clientHeaders };
}
var SITE_URL = brand.siteUrl, HOME_URL = brand.homeUrl, WALLET_URL = brand.walletUrl, API_BASE = env("API_BASE")?.replace(/\/+$/, "") || `${SITE_URL}/api/v1`, MODEL = brand.fixedModel ?? "", PRICE_PROMPT_PER_M = 2.5, PRICE_COMPLETION_PER_M = 20, model = { id: brand.fixedModel ?? "", name: brand.modelLabel, priceIn: PRICE_PROMPT_PER_M, priceOut: PRICE_COMPLETION_PER_M, currency: "USD" };
configureErrorReport({ base: API_BASE, model: () => model.id });
var ApiError = class extends Error {
  status;
  code;
  /** The server's own error message, where the user is shown a friendlier one. */
  server;
  constructor(message, status, code) {
    super(message), this.name = "ApiError", this.status = status, this.code = code;
  }
};
function describeStatus(status, raw) {
  switch (status) {
    case 401:
      return "Your API key was not accepted. Run /key to paste a new one.";
    case 402:
      return brand.emptyWallet;
    case 429:
      return "The model is busy right now. Wait a few seconds and try again.";
    case 0:
      return "Could not reach IQ Son. Check your internet connection and try again.";
    default:
      return raw?.trim() || "The model request failed. Please try again.";
  }
}
function pathOf(url) {
  return url.slice(API_BASE.length).split("?")[0];
}
function placeOf(url) {
  let path15 = pathOf(url);
  return path15 === "/chat/completions" ? "chat.request" : `api.${path15.split("/").filter(Boolean).pop() ?? "request"}`;
}
async function errorFromResponse(res, url) {
  let message = "", code, raw = "";
  try {
    raw = await res.text();
    let body = JSON.parse(raw);
    typeof body?.error == "string" ? message = body.error : (message = body?.error?.message ?? "", code = body?.error?.code ?? void 0);
  } catch {
  }
  let error = new ApiError(describeStatus(res.status, message), res.status, code);
  return error.server = message || void 0, reportApiFailure(placeOf(url), error, { detail: raw || void 0, path: pathOf(url) }), error;
}
async function safeFetch(url, init) {
  try {
    return await fetch(url, init);
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    reportApiFailure(placeOf(url), err, { path: pathOf(url) });
    let error = new ApiError(describeStatus(0), 0, "network");
    throw markReported(error), error;
  }
}
async function verifyKey(key, signal) {
  let res = await safeFetch(`${API_BASE}/models`, {
    headers: { ...auth(key) },
    signal
  });
  if (!res.ok) throw await errorFromResponse(res, `${API_BASE}/models`);
}
function sseParser() {
  let buffer = "", drain = (final) => {
    let out = [], chunks = buffer.split(/\r?\n\r?\n/);
    buffer = final ? "" : chunks.pop() ?? "";
    for (let chunk of chunks) {
      let data = chunk.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, "")).join(`
`);
      data && out.push(data);
    }
    return out;
  };
  return {
    feed(text) {
      return buffer += text, drain(!1);
    },
    flush() {
      return buffer.trim() ? drain(!0) : [];
    }
  };
}
function mergeToolCallDeltas(map, deltas) {
  deltas && deltas.forEach((d, i) => {
    let idx = d.index ?? i, cur = map.get(idx) ?? { id: "", type: "function", function: { name: "", arguments: "" } };
    d.id && (cur.id = d.id), d.function?.name && (cur.function.name += d.function.name), d.function?.arguments && (cur.function.arguments += d.function.arguments), map.set(idx, cur);
  });
}
async function* streamChat(opts) {
  let res = await safeFetch(`${API_BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...auth(opts.key) },
    signal: opts.signal,
    body: JSON.stringify({
      model: model.id,
      messages: opts.messages,
      stream: !0,
      temperature: opts.temperature ?? 0.2,
      ...opts.webSearch && brand.webSearch ? { web_search: !0 } : {},
      max_tokens: opts.maxTokens ?? 8192,
      ...opts.reasoning === "high" ? { reasoning_effort: "high" } : {},
      ...opts.tools?.length ? { tools: opts.tools, tool_choice: "auto" } : {}
    })
  });
  if (!res.ok) throw await errorFromResponse(res, `${API_BASE}/chat/completions`);
  if (!res.body) {
    let error = new ApiError("Empty response from the model.", 502);
    throw reportApiFailure("chat.request", error, { path: "/chat/completions" }), error;
  }
  let reader = res.body.getReader(), decoder2 = new TextDecoder(), parser = sseParser(), calls = /* @__PURE__ */ new Map(), IDLE_MS = 9e4, readWithIdle = () => new Promise((resolve5, reject) => {
    let timer = setTimeout(() => {
      reader.cancel().catch(() => {
      }), reject(new ApiError("The model stopped responding (no data for 90s).", 0, "idle"));
    }, IDLE_MS);
    reader.read().then(
      (r) => {
        clearTimeout(timer), resolve5(r);
      },
      (e) => {
        clearTimeout(timer), reject(e);
      }
    );
  }), finishReason = null, usage, handle = function* (data) {
    if (data === "[DONE]") return;
    let json;
    try {
      json = JSON.parse(data);
    } catch {
      return;
    }
    if (json.error) {
      let status = Number(json.error.code) || 502, error = new ApiError(describeStatus(status, json.error.message), status, typeof json.error.type == "string" ? json.error.type : void 0);
      throw error.server = typeof json.error.message == "string" ? json.error.message : void 0, error;
    }
    let choice = json.choices?.[0];
    choice?.delta?.content && (yield { type: "text", delta: String(choice.delta.content) }), choice?.delta?.tool_calls && mergeToolCallDeltas(calls, choice.delta.tool_calls), choice?.finish_reason && (finishReason = String(choice.finish_reason)), json.usage && (usage = {
      prompt_tokens: Number(json.usage.prompt_tokens ?? 0),
      completion_tokens: Number(json.usage.completion_tokens ?? 0)
    });
  };
  try {
    for (; ; ) {
      let { done, value } = await readWithIdle();
      if (done) break;
      for (let data of parser.feed(decoder2.decode(value, { stream: !0 }))) yield* handle(data);
    }
    for (let data of parser.flush()) yield* handle(data);
  } catch (err) {
    throw opts.signal?.aborted || reportApiFailure("chat.stream", err, { path: "/chat/completions" }), err;
  } finally {
    reader.releaseLock();
  }
  calls.size && (yield {
    type: "tool_calls",
    calls: [...calls.entries()].sort((a, b) => a[0] - b[0]).map(([, c2]) => c2)
  }), usage && (yield { type: "usage", usage }), yield { type: "done", finishReason };
}
function estimateCostUsd(u) {
  return (u.prompt_tokens * model.priceIn + u.completion_tokens * model.priceOut) / 1e6;
}
async function getModels(key, signal) {
  let res = await safeFetch(`${API_BASE}/models`, { headers: { ...auth(key) }, signal });
  if (!res.ok) throw await errorFromResponse(res, `${API_BASE}/models`);
  let body = await res.json(), rows = Array.isArray(body?.data) ? body.data : [], price = (value) => typeof value == "number" && Number.isFinite(value) && value >= 0 ? value : 0;
  return rows.flatMap(
    (item) => typeof item?.id != "string" || !item.id || item.tools === !1 ? [] : [{ id: item.id, name: typeof item.name == "string" && item.name ? item.name : item.id, priceIn: price(item.pricing?.input), priceOut: price(item.pricing?.output), currency: typeof item.pricing?.currency == "string" ? item.pricing.currency : "" }]
  );
}
function useModel(models, chosen) {
  let picked = models.find((item) => item.id === chosen) ?? models[0];
  return picked ? (Object.assign(model, picked), picked.id) : "";
}
async function getJson(key, path15, init = {}) {
  let res = await safeFetch(`${API_BASE}${path15}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...auth(key),
      ...init.headers ?? {}
    }
  });
  if (!res.ok) throw await errorFromResponse(res, `${API_BASE}${path15}`);
  return await res.json();
}
function untilText(at, now) {
  let min = Math.max(1, Math.ceil((at - now) / 6e4));
  if (min < 60) return `${min} min`;
  let hours = Math.floor(min / 60);
  return hours < 48 ? min % 60 ? `${hours} h ${min % 60} min` : `${hours} h` : `${Math.ceil(hours / 24)} days`;
}
function allowanceLines(a, now = Date.now()) {
  let left = (s) => s.limit > 0 ? Math.max(0, Math.min(100, Math.round((s.limit - s.used) / s.limit * 100))) : 0, line = (label, s, note) => `  ${label.padEnd(9)}${String(left(s)).padStart(3)}% left${note ? `  (${note})` : ""}`, resets = (s) => s.resetsAt ? `starts again in ${untilText(s.resetsAt, now)}` : "", lines = ["free coding:", line("5 hours", a.session, resets(a.session))];
  return a.endsAt ? lines.push(line("free day", a.week, `ends in ${untilText(a.endsAt, now)}, then the wallet pays`)) : lines.push(line("week", a.week, resets(a.week)), line("month", a.month, resets(a.month))), a.left <= 0 && lines.push("  used up for now: requests are paid from the wallet"), lines;
}
function getWallet(key) {
  return getJson(key, "/wallet");
}
async function getCoderPrompt(key, signal) {
  let res = await safeFetch(`${API_BASE}/coder-prompts`, {
    headers: { ...auth(key) },
    signal
  });
  if (!res.ok) throw await errorFromResponse(res, `${API_BASE}/coder-prompts`);
  let body = await res.json();
  return typeof body.prompt == "string" ? body.prompt : "";
}

// src/config.ts
var fs = __toESM(require("fs")), os2 = __toESM(require("os")), path = __toESM(require("path"));
var DEFAULT_SETTINGS = {
  // Same defaults as the VS Code extension: apply edits and run commands without asking.
  // Turn off with `/auto off`, `/set autoApproveEdits false`, or start with `iqson --ask`.
  autoApproveEdits: !0,
  autoApproveCommands: !0,
  maxSteps: 40,
  instructions: "",
  maxOutputTokens: 8192,
  reasoning: "low",
  webSearch: !1,
  temperature: 0.2,
  maxCostPerTask: 0,
  // 0 = no limit (user choice); set e.g. 2 to stop a runaway task at ~$2
  gitCheckpoints: !0,
  autoUpdate: !0,
  rtl: "auto"
}, SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);
function defaultConfigDir() {
  let current = path.join(os2.homedir(), ".iqson"), legacy = path.join(os2.homedir(), ".iqson-coder");
  return !fs.existsSync(current) && fs.existsSync(legacy) ? legacy : current;
}
var CONFIG_DIR = process.env.IQSON_HOME || process.env.IQSON_CODER_HOME || defaultConfigDir(), CONFIG_FILE = path.join(CONFIG_DIR, "config.json"), corruptWarned = !1, corruptReported = !1;
function readConfig() {
  let raw;
  try {
    raw = fs.readFileSync(CONFIG_FILE, "utf8");
  } catch {
    return {};
  }
  try {
    let parsed = JSON.parse(raw);
    return parsed && typeof parsed == "object" ? parsed : {};
  } catch {
    corruptReported || (corruptReported = !0, reportError({ level: "warn", code: "config_corrupt", message: "config.json is not valid JSON; defaults are used", where: "startup.config" }));
    try {
      let backup = `${CONFIG_FILE}.corrupt-${Date.now()}`;
      fs.copyFileSync(CONFIG_FILE, backup), corruptWarned || (corruptWarned = !0, process.stderr.write(`Warning: ${CONFIG_FILE} is not valid JSON; a copy was saved as ${backup} and defaults are used.
`));
    } catch {
    }
    return {};
  }
}
function writeConfig(cfg) {
  try {
    fs.mkdirSync(CONFIG_DIR, { recursive: !0 });
    let tmp = `${CONFIG_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), { encoding: "utf8", mode: 384 }), fs.renameSync(tmp, CONFIG_FILE);
  } catch (err) {
    throw reportException("config.write", err, "warn"), err;
  }
}
function getApiKey() {
  return env("API_KEY")?.trim() || readConfig().apiKey;
}
function getLibraryToken() {
  return env("LIBRARY_TOKEN")?.trim() || readConfig().libraryToken;
}
function getModelChoice() {
  return env("MODEL")?.trim() || readConfig().model;
}
function setModelChoice(id) {
  let cfg = readConfig();
  cfg.model = id, writeConfig(cfg);
}
function setLibraryToken(token) {
  let cfg = readConfig();
  token ? cfg.libraryToken = token : delete cfg.libraryToken, writeConfig(cfg);
}
function setApiKey(key) {
  let cfg = readConfig();
  key ? cfg.apiKey = key : delete cfg.apiKey, writeConfig(cfg);
}
function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}
function getSettings() {
  let s = { ...DEFAULT_SETTINGS, ...readConfig().settings ?? {} };
  return s.maxSteps = clamp(Math.floor(Number(s.maxSteps) || 40), 5, 200), s.maxOutputTokens = clamp(Math.floor(Number(s.maxOutputTokens) || 8192), 256, 65536), s.temperature = clamp(Number(s.temperature) || 0, 0, 2), s.maxCostPerTask = Math.max(0, Number(s.maxCostPerTask) || 0), s.reasoning = s.reasoning === "high" ? "high" : "low", s.rtl = s.rtl === "on" || s.rtl === "off" || s.rtl === "shape" ? s.rtl : "auto", s;
}
function updateSettings(patch) {
  let cfg = readConfig();
  cfg.settings = { ...cfg.settings ?? {}, ...patch }, writeConfig(cfg);
}
function parseSetting(key, raw) {
  if (!SETTING_KEYS.includes(key)) throw new Error(`Unknown setting "${key}". Known: ${SETTING_KEYS.join(", ")}`);
  let current = DEFAULT_SETTINGS[key], v = raw.trim();
  if (typeof current == "boolean") {
    if (!/^(true|false|on|off|1|0|yes|no)$/i.test(v)) throw new Error(`${key} expects true/false`);
    return { [key]: /^(true|on|1|yes)$/i.test(v) };
  }
  if (typeof current == "number") {
    let n = Number(v);
    if (!Number.isFinite(n)) throw new Error(`${key} expects a number`);
    return { [key]: n };
  }
  if (key === "reasoning") {
    if (v !== "low" && v !== "high") throw new Error("reasoning expects low or high");
    return { reasoning: v };
  }
  if (key === "rtl") {
    if (v !== "auto" && v !== "on" && v !== "off" && v !== "shape") throw new Error("rtl expects auto, on, off or shape (join letters only, no reordering)");
    return { rtl: v };
  }
  return { [key]: v };
}
function configPath() {
  return CONFIG_FILE;
}

// src/history.ts
var fs2 = __toESM(require("fs")), path2 = __toESM(require("path"));
var HISTORY_DIR = path2.join(CONFIG_DIR, "history"), MAX_ENTRIES = 30;
function fileFor(id) {
  return path2.join(HISTORY_DIR, `${id.replace(/[^\w-]/g, "_")}.json`);
}
function listHistory(workspace) {
  let files;
  try {
    files = fs2.readdirSync(HISTORY_DIR).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  let out = [];
  for (let f of files)
    try {
      let { messages, ...rest } = JSON.parse(fs2.readFileSync(path2.join(HISTORY_DIR, f), "utf8"));
      (!workspace || rest.workspace === workspace) && out.push(rest);
    } catch {
    }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}
function getHistory(id) {
  try {
    return JSON.parse(fs2.readFileSync(fileFor(id), "utf8"));
  } catch {
    return;
  }
}
function saveHistory(entry) {
  fs2.mkdirSync(HISTORY_DIR, { recursive: !0 });
  let file = fileFor(entry.id), tmp = `${file}.${process.pid}.tmp`;
  fs2.writeFileSync(tmp, JSON.stringify({ ...entry, messages: compact(entry.messages) }), "utf8"), fs2.renameSync(tmp, file);
  let all = listHistory();
  for (let old of all.slice(MAX_ENTRIES))
    try {
      fs2.unlinkSync(fileFor(old.id));
    } catch {
    }
}
function removeHistory(id) {
  try {
    fs2.unlinkSync(fileFor(id));
  } catch {
  }
}
function compact(messages) {
  let out = messages.map((m) => Array.isArray(m.content) ? { ...m, content: m.content.map((p) => p.type === "text" ? p.text : "[image]").join(`
`) } : m.role === "tool" && typeof m.content == "string" && m.content.length > 4e3 ? { ...m, content: `${m.content.slice(0, 4e3)}
\u2026 (trimmed in history)` } : m), size = JSON.stringify(out).length;
  for (let i = 1; size > 6e5 && i < out.length - 4; i++) {
    let m = out[i];
    m.role === "tool" && typeof m.content == "string" && m.content.length > 200 && (size -= m.content.length - 40, m.content = "(trimmed in history)");
  }
  return out;
}
function titleFor(messages) {
  let first = messages.find((m) => m.role === "user"), text = (typeof first?.content == "string" ? first.content : Array.isArray(first?.content) ? first.content.map((p) => p.type === "text" ? p.text : "").join(" ") : "").replace(/\s+/g, " ").trim();
  return text.length > 60 ? `${text.slice(0, 57)}\u2026` : text || "Untitled task";
}

// src/paths.ts
var path3 = __toESM(require("path")), SKIPPED_DIRS = /* @__PURE__ */ new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "out",
  ".next",
  ".turbo",
  "coverage",
  ".venv",
  "__pycache__",
  "target",
  "bin",
  "obj"
]);
function resolveInside(root, rel) {
  let cleaned = (rel ?? "").trim().replace(/^[./\\]+(?=[^./\\])/, (m) => m.startsWith("./") || m.startsWith(".\\") ? "" : m), abs = path3.resolve(root, cleaned === "" || cleaned === "." ? "." : cleaned), relative6 = path3.relative(root, abs);
  if (relative6 === "") return abs;
  if (relative6.startsWith("..") || path3.isAbsolute(relative6))
    throw new Error(`Path "${rel}" is outside the workspace and cannot be accessed.`);
  return abs;
}
function toRel(root, abs) {
  return path3.relative(root, abs).split(path3.sep).join("/") || ".";
}
function isSkippedDir(name) {
  return SKIPPED_DIRS.has(name);
}

// src/prompt.ts
var DEFAULT_PROMPT = `Operating manual for this terminal session. It applies together with everything above it (it does not replace or contradict the platform instructions; where the platform sets tone, scope or formatting, keep following it).

You are working as IQ Son, an AI software engineer running in the user's terminal inside the project folder "{{workspaceName}}" ({{platform}}).

Workspace top level:
{{tree}}

Rules:
- Explore before you act: use list_files, search, grep and read_file to understand the code. Never guess file contents.
- Keep answers short and concrete. Do not repeat file contents back to the user.
- Code goes into files through the tools (write_file, apply_patch, multi_edit), never only into the chat. In chat, describe what you changed; show snippets only when the user asks to see code.
- When you are completely done, call task_complete with a brief summary of what changed and how to verify it.
- Speak the user's language (if they write in Persian, answer in Persian; keep code and paths in English).
- Your tools (use them, do not claim you lack them): list_files, glob, read_file, read_lines, read_image, outline, search, grep, get_diagnostics (tsc + eslint errors), go_to_definition, find_references, rename_symbol, detect_project, fetch_url (ANY http(s) URL including http://localhost:PORT), http_request, browser_open/screenshot/click/type/evaluate/wait/console/close (a real headless Chromium via Playwright), write_file, apply_patch, multi_edit, append_file, delete_file, move_file, create_directory, format_file, revert_file, run_command (with cwd and timeoutSeconds), run_tests, run_in_background, list_processes, read_process_output, stop_process, kill_port, wait, env_info, open_in_browser, remember (project notes), git_status/diff/log/branch/stash/commit/push, ask_user, switch_mode, task_complete.
- You have real hands: run_command runs shell commands yourself (git, package managers, builds, tests, scripts), run_in_background starts servers, and the file tools edit the project. NEVER ask the user to run a command, install something or edit a file that you can do yourself with a tool. Do it, then report the result.
- There is no editor here. After editing, call get_diagnostics to see type and lint errors (it runs tsc and eslint for you); for other languages run the project's build or test with run_command.
- Independent read-only calls (read_file, grep, search, outline, ...) may be issued together in one reply; they run in parallel.

Modes:
- PLAN mode: read, search, fetch and inspect, but do NOT change files or run commands. Produce a clear numbered plan (files to touch, what changes, risks, how to test) and end with: "Say 'go' to execute this plan." When the user then approves ("go", "do it", "\u0627\u0646\u062C\u0627\u0645 \u0628\u062F\u0647", or any request to actually change something), call switch_mode('code') immediately and carry out the plan in the same task without asking again.
- CODE mode: implement the task end to end. Make edits with apply_patch (small, exact replacements) or write_file (new files / full rewrites); read a file right before patching it so the search text is exact. Use run_command for installs, builds and tests when they help; check the output and fix failures. The user approves edits and commands; if something is declined, adapt instead of retrying the same thing.`;
function fill(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
}
function modeLine(mode) {
  return `Current mode: ${mode === "plan" ? "PLAN (read-only, do not edit or run anything)" : "CODE"}`;
}
function buildSystemPrompt(mode, workspaceName, tree, platform4, userInstructions = "", template = DEFAULT_PROMPT) {
  let base = fill(template.trim() || DEFAULT_PROMPT, { workspaceName, platform: platform4, tree }), extra = userInstructions.trim() ? `

Instructions from the user (follow them):
${userInstructions.trim()}` : "";
  return `${base}${extra}

${modeLine(mode)}`;
}
function replaceModeLine(system, mode) {
  let idx = system.lastIndexOf(`

Current mode: `);
  return `${idx === -1 ? system : system.slice(0, idx)}

${modeLine(mode)}`;
}

// src/diff.ts
function lcsTable(a, b) {
  let w = b.length + 1, t = new Uint16Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      t[i * w + j] = a[i] === b[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
  return t;
}
function lineDiff(before, after) {
  let a = before.split(`
`), b = after.split(`
`);
  if (before === after) return a.map((text) => ({ kind: "same", text }));
  if (a.length > 1500 || b.length > 1500)
    return [...a.map((text) => ({ kind: "del", text })), ...b.map((text) => ({ kind: "add", text }))];
  let t = lcsTable(a, b), w = b.length + 1, out = [], i = 0, j = 0;
  for (; i < a.length && j < b.length; )
    a[i] === b[j] ? (out.push({ kind: "same", text: a[i] }), i++, j++) : t[(i + 1) * w + j] >= t[i * w + j + 1] ? out.push({ kind: "del", text: a[i++] }) : out.push({ kind: "add", text: b[j++] });
  for (; i < a.length; ) out.push({ kind: "del", text: a[i++] });
  for (; j < b.length; ) out.push({ kind: "add", text: b[j++] });
  return out;
}
function compactDiff(lines, context2 = 3) {
  let keep = new Array(lines.length).fill(!1);
  lines.forEach((l, i) => {
    if (l.kind !== "same")
      for (let k = Math.max(0, i - context2); k <= Math.min(lines.length - 1, i + context2); k++) keep[k] = !0;
  });
  let out = [], skipping = !1;
  return lines.forEach((l, i) => {
    keep[i] ? (out.push(l), skipping = !1) : skipping || (out.push({ kind: "same", text: "\u2026" }), skipping = !0);
  }), out;
}
function diffStats(lines) {
  let added = 0, removed = 0;
  for (let l of lines)
    l.kind === "add" ? added++ : l.kind === "del" && removed++;
  return { added, removed };
}
function applyReplace(content, search, replace) {
  if (!search) return { ok: !1, reason: "search text is empty" };
  let idx = content.indexOf(search);
  if (idx !== -1)
    return content.indexOf(search, idx + 1) !== -1 ? { ok: !1, reason: "search text matches more than once; include more surrounding lines" } : { ok: !0, content: content.slice(0, idx) + replace + content.slice(idx + search.length) };
  let norm2 = (s) => s.replace(/\r\n/g, `
`).split(`
`).map((l) => l.replace(/\s+$/, "")).join(`
`), nContent = norm2(content), nSearch = norm2(search), nIdx = nContent.indexOf(nSearch);
  if (nIdx === -1)
    return { ok: !1, reason: "search text was not found; read the file again and copy the exact lines" };
  if (nContent.indexOf(nSearch, nIdx + 1) !== -1)
    return { ok: !1, reason: "search text matches more than once; include more surrounding lines" };
  let eol = content.includes(`\r
`) ? `\r
` : `
`, merged = nContent.slice(0, nIdx) + replace.replace(/\r\n/g, `
`) + nContent.slice(nIdx + nSearch.length);
  return { ok: !0, content: eol === `\r
` ? merged.replace(/\n/g, `\r
`) : merged };
}

// src/tools/browser.ts
var fs3 = __toESM(require("fs")), path4 = __toESM(require("path")), CHROME_PATHS = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/microsoft-edge"
];
function findBrowser() {
  let configured = env("BROWSER_PATH");
  if (configured && fs3.existsSync(configured)) return configured;
  let local = process.env.LOCALAPPDATA, extra = local ? [path4.join(local, "Google", "Chrome", "Application", "chrome.exe"), path4.join(local, "Microsoft", "Edge", "Application", "msedge.exe")] : [];
  return [...CHROME_PATHS, ...extra].find((p) => fs3.existsSync(p));
}
var Browser = class {
  browser;
  page;
  logs = [];
  async playwright() {
    try {
      return require("playwright-core");
    } catch {
      throw new Error("Browser tools need playwright-core. Install it with: npm i -g playwright-core (or add it next to the CLI).");
    }
  }
  async ensurePage() {
    if (this.page && !this.page.isClosed()) return this.page;
    let exe = findBrowser();
    if (!exe) throw new Error("No Chrome or Edge found on this machine. Install Google Chrome (or set IQSON_BROWSER_PATH) to use browser tools.");
    let { chromium } = await this.playwright();
    this.browser = await chromium.launch({ executablePath: exe, headless: !0, args: ["--no-first-run", "--disable-extensions"] });
    let context2 = await this.browser.newContext({ viewport: { width: 1280, height: 800 }, ignoreHTTPSErrors: !0 });
    return this.page = await context2.newPage(), this.logs = [], this.page.on("console", (m) => {
      (m.type() === "error" || m.type() === "warning") && this.logs.push(`console.${m.type()}: ${m.text().slice(0, 500)}`);
    }), this.page.on("pageerror", (e) => this.logs.push(`uncaught: ${String(e.message ?? e).slice(0, 500)}`)), this.page.on("requestfailed", (r) => this.logs.push(`request failed: ${r.method()} ${r.url().slice(0, 200)} (${r.failure()?.errorText ?? "?"})`)), this.page.on("response", (r) => {
      r.status() >= 400 && this.logs.push(`HTTP ${r.status()}: ${r.url().slice(0, 200)}`);
    }), this.page;
  }
  async open(url) {
    if (!/^https?:\/\//i.test(url)) throw new Error("URL must start with http:// or https://");
    let page = await this.ensurePage();
    this.logs = [];
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 3e4 }), await page.waitForTimeout(800);
    } catch (e) {
      throw new Error(`Could not open ${url}: ${e instanceof Error ? e.message.split(`
`)[0] : String(e)}`);
    }
    return this.describe();
  }
  async describe() {
    let page = await this.ensurePage(), title = await page.title().catch(() => ""), text = await page.evaluate(() => (document.body?.innerText ?? "").replace(/\n{3,}/g, `

`)).catch(() => ""), elements = await page.evaluate(
      () => Array.from(document.querySelectorAll("a, button, input, select, textarea, [role=button]")).slice(0, 60).map((el) => {
        let label = (el.innerText || el.getAttribute("aria-label") || el.placeholder || el.name || "").trim().replace(/\s+/g, " ").slice(0, 60);
        return `${el.tagName.toLowerCase()}${el.type ? `[${el.type}]` : ""}${label ? ` "${label}"` : ""}${el.href ? ` -> ${el.href.slice(0, 80)}` : ""}`;
      })
    ).catch(() => []), body = text.length > 6e3 ? `${text.slice(0, 6e3)}
\u2026 (truncated)` : text;
    return `URL: ${page.url()}
Title: ${title}

Visible text:
${body || "(empty page)"}

Interactive elements:
${elements.join(`
`) || "(none)"}${this.logs.length ? `

Console so far:
${this.logs.slice(0, 20).join(`
`)}` : ""}`;
  }
  async screenshot(fullPage = !1) {
    return `data:image/png;base64,${(await (await this.ensurePage()).screenshot({ type: "png", fullPage })).toString("base64")}`;
  }
  async click(selector) {
    let page = await this.ensurePage();
    return await (selector.startsWith("text=") ? page.getByText(selector.slice(5), { exact: !1 }).first() : page.locator(selector).first()).click({ timeout: 1e4 }), await page.waitForTimeout(600), `Clicked ${selector}.

${await this.describe()}`;
  }
  async type(selector, text, enter = !1) {
    let page = await this.ensurePage(), loc = selector.startsWith("text=") ? page.getByLabel(selector.slice(5)).first() : page.locator(selector).first();
    return await loc.fill(text, { timeout: 1e4 }), enter && await loc.press("Enter"), await page.waitForTimeout(400), `Typed into ${selector}${enter ? " and pressed Enter" : ""}.`;
  }
  async evaluate(expression) {
    if (!expression.trim()) throw new Error("expression is empty");
    let page = await this.ensurePage(), result = await page.evaluate(`(async () => (${expression}))()`).catch(async () => page.evaluate(expression)), text = typeof result == "string" ? result : JSON.stringify(result, null, 1) ?? String(result);
    return text.length > 2e4 ? `${text.slice(0, 2e4)}
\u2026 (truncated)` : text;
  }
  async wait(selector, seconds = 10) {
    let page = await this.ensurePage(), timeout = Math.min(30, Math.max(1, Number(seconds) || 10)) * 1e3;
    return selector?.trim() ? (await (selector.startsWith("text=") ? page.getByText(selector.slice(5), { exact: !1 }).first() : page.locator(selector).first()).waitFor({ state: "visible", timeout }), `${selector} is visible.

${await this.describe()}`) : (await page.waitForLoadState("networkidle", { timeout }).catch(() => {
    }), `Page settled.

${await this.describe()}`);
  }
  console() {
    return this.logs.length ? this.logs.join(`
`) : "No console errors, warnings or failed requests.";
  }
  async close() {
    return await this.browser?.close().catch(() => {
    }), this.browser = void 0, this.page = void 0, "Browser closed.";
  }
};

// src/tools/definitions.ts
var def = (name, description, properties = {}, required) => ({
  type: "function",
  function: { name, description, parameters: { type: "object", properties, ...required ? { required } : {} } }
}), str = (description) => ({ type: "string", ...description ? { description } : {} }), num = (description) => ({ type: "number", ...description ? { description } : {} }), bool = (description) => ({ type: "boolean", ...description ? { description } : {} }), ALL_TOOLS = [
  // Core file tools
  def("list_files", "List files and folders inside the workspace. Use it to discover the project structure before reading files.", {
    path: str("Folder path relative to the workspace root. Default: the root."),
    recursive: bool("Include nested folders (capped at 400 entries).")
  }),
  def("read_file", "Read a text file from the workspace. Always read a file before editing it.", { path: str("File path relative to the workspace root.") }, ["path"]),
  def("read_lines", "Read only part of a file (1-based inclusive line range). Use for large files instead of read_file.", { path: str(), start: num(), end: num() }, ["path", "start", "end"]),
  def("glob", 'Find files by name pattern, e.g. "**/*.test.ts", "src/**/index.*", "*.md". Returns matching paths (newest first, capped).', {
    pattern: str("Glob pattern relative to the workspace root."),
    maxResults: num()
  }, ["pattern"]),
  def("read_image", "Look at an image file from the workspace (png, jpg, webp, gif; up to 5 MB). The image is shown to you in the next message so you can describe it, check a screenshot or a design mock.", { path: str() }, ["path"]),
  def("append_file", "Append text to the end of a file (creates it if missing). Handy for logs, .gitignore, env files and notes.", { path: str(), content: str() }, ["path", "content"]),
  def("search", "Search file contents for a text (case-insensitive). Returns matching lines as path:line: text.", {
    query: str("Text to look for."),
    glob: str('Optional glob to limit files, e.g. "src/**/*.ts".')
  }, ["query"]),
  def("grep", "Fast regex search across the project (ripgrep when available). Returns path:line: text. Prefer this over `search` for regexes, many files, or case-sensitive matching.", {
    pattern: str("Regular expression."),
    glob: str('Limit to files, e.g. "*.ts" or "src/**".'),
    caseSensitive: bool(),
    maxResults: num()
  }, ["pattern"]),
  def("write_file", "Create a new file or completely overwrite an existing one with the given content. Prefer apply_patch for small changes to existing files.", {
    path: str(),
    content: str("The full new file content.")
  }, ["path", "content"]),
  def("apply_patch", "Edit an existing file by replacing one exact block of text with new text. `search` must match the file exactly once (copy it from read_file, include enough surrounding lines to be unique).", {
    path: str(),
    search: str("Exact existing text to replace."),
    replace: str("New text.")
  }, ["path", "search", "replace"]),
  def("multi_edit", "Apply several exact search/replace edits to one file in a single call (each search must match exactly once). Cheaper and less error-prone than many apply_patch calls.", {
    path: str(),
    edits: {
      type: "array",
      items: { type: "object", properties: { search: str(), replace: str() }, required: ["search", "replace"] }
    }
  }, ["path", "edits"]),
  def("delete_file", "Delete a file or an empty folder inside the workspace.", { path: str() }, ["path"]),
  def("move_file", "Move or rename a file or folder inside the workspace.", { from: str(), to: str() }, ["from", "to"]),
  def("create_directory", "Create a folder (and parents) inside the workspace.", { path: str() }, ["path"]),
  def("get_diagnostics", "Run the project's type checker (tsc) and linter (eslint) and return errors/warnings as path:line:col: message. Use it after editing to check your work, or when the user mentions type errors.", {
    path: str("Optional file or folder to limit the results.")
  }),
  def("outline", "List the functions, classes and other symbols of a TypeScript/JavaScript file with their line numbers. Cheaper than reading a big file.", { path: str() }, ["path"]),
  def("go_to_definition", "Find where the TypeScript/JavaScript symbol at a given file position is defined.", { path: str(), line: num(), column: num() }, ["path", "line", "column"]),
  def("find_references", "Find all references to the TypeScript/JavaScript symbol at a given file position across the project.", { path: str(), line: num(), column: num() }, ["path", "line", "column"]),
  def("rename_symbol", "Rename a TypeScript/JavaScript symbol project-wide (safe refactor, updates imports and usages).", { path: str(), line: num(), column: num(), newName: str() }, ["path", "line", "column", "newName"]),
  def("format_file", "Format a file with the project's formatter (Prettier via npx if present).", { path: str() }, ["path"]),
  def("revert_file", "Restore a file to the content it had before this task started (undo all edits made to it in this task).", { path: str() }, ["path"]),
  // Commands and processes
  def("run_command", "Run a shell command in the workspace root (install packages, run tests, build, git status...). Returns stdout/stderr and the exit code. The user may decline.", {
    command: str(),
    cwd: str("Optional subfolder (relative to the workspace) to run in, e.g. for monorepo packages."),
    timeoutSeconds: num("How long to wait before treating it as a background process (default 20, max 600).")
  }, ["command"]),
  def("run_in_background", "Start a long-running command (dev server, watcher, `npm run dev`, `docker compose up`) in the background and return immediately with its pid. Use run_command for commands that finish on their own (build, test, install).", {
    command: str(),
    name: str("Short label, e.g. dev server.")
  }, ["command"]),
  def("run_tests", "Run the project's tests (auto-detected: vitest/jest/mocha via npm scripts, pytest, go test, cargo test). Optionally limit to one file or test name. Waits up to 10 minutes and returns the output.", {
    filter: str("Test file path or test name pattern (optional)."),
    command: str("Override the exact command (optional).")
  }),
  def("list_processes", "List commands you started that are still running in the background (pid, command).", {}),
  def("read_process_output", "Read the latest output of a background process you started (e.g. a dev server) to check for errors or readiness.", { pid: num() }, ["pid"]),
  def("stop_process", "Stop a background process you started, by pid.", { pid: num() }, ["pid"]),
  def("kill_port", "Stop whatever process is listening on a TCP port (e.g. a stale dev server on 3000).", { port: num() }, ["port"]),
  def("wait", "Wait a few seconds (max 30), e.g. for a server to start before checking it.", { seconds: num() }, ["seconds"]),
  def("env_info", "Operating system, shell, and versions of node/npm/pnpm/python/git/docker that are available on this machine.", {}),
  def("detect_project", "Detect the project's language, package manager, frameworks, scripts and test command. Call this once at the start of a task instead of guessing.", {}),
  // Network
  def("fetch_url", "Fetch any http(s) URL as text: web pages, docs, JSON APIs, and local dev servers such as http://localhost:8000 (HTML tags are stripped). Use it to check what the app the user is running actually returns.", { url: str("http(s) URL") }, ["url"]),
  def("http_request", "Send an HTTP request (GET/POST/PUT/PATCH/DELETE) with optional headers and body to test an API, including http://localhost. Returns status, headers and body (truncated).", {
    method: str(),
    url: str(),
    headers: { type: "object" },
    body: str()
  }, ["url"]),
  def("open_in_browser", "Open a URL in the user's own default browser (for them to look at).", { url: str() }, ["url"]),
  // Headless browser
  def("browser_open", "Open a URL in a headless browser (works for http://localhost too). Returns the page title, visible text (trimmed) and clickable elements. Use browser_screenshot afterwards to actually see the page.", { url: str() }, ["url"]),
  def("browser_screenshot", "Take a screenshot of the current browser page. The image is shown to you in the next message so you can check layout and visual bugs.", { fullPage: bool() }),
  def("browser_click", "Click an element by CSS selector or by its visible text.", { selector: str("CSS selector, or text=Button label") }, ["selector"]),
  def("browser_type", "Type text into an input (CSS selector or text=label), optionally pressing Enter.", { selector: str(), text: str(), enter: bool() }, ["selector", "text"]),
  def("browser_console", "Return console errors/warnings and failed network requests collected since the page was opened. Use it to find runtime errors in the app.", {}),
  def("browser_evaluate", "Run a JavaScript expression in the open browser page and return its result as JSON (e.g. document.title, localStorage, fetch results, element counts).", { expression: str() }, ["expression"]),
  def("browser_wait", "Wait for a CSS selector (or text=\u2026) to appear, or for a network-idle state, before continuing. Max 30 seconds.", {
    selector: str("CSS selector or text=label. Omit to wait for network idle."),
    seconds: num()
  }),
  def("browser_close", "Close the browser when you are done with it.", {}),
  // Git
  def("git_status", "Show the git branch and changed files.", {}),
  def("git_diff", "Show uncommitted changes (optionally staged only, or for one path).", { staged: bool(), path: str() }),
  def("git_log", "Recent commits (default 15).", { count: num(), path: str() }),
  def("git_branch", "List branches, or create/switch to a branch.", { name: str("Branch to switch to (created if missing). Omit to list.") }),
  def("git_stash", "Stash or restore uncommitted changes.", { action: { type: "string", enum: ["push", "pop", "list"] } }, ["action"]),
  def("git_commit", "Stage all changes and commit with a message. Only when the user asks to commit.", { message: str() }, ["message"]),
  def("git_push", "Push the current branch to its remote (sets upstream when missing). Only when the user asks to push. Never force-pushes.", { remote: str("Default: origin") }),
  // Conversation control
  def("remember", "Save a short note about this project for future tasks (e.g. 'tests run with pnpm test:unit', 'API lives in src/server'). Notes are shown to you at the start of every task.", { note: str() }, ["note"]),
  def("ask_user", "Ask the user a question with 2-4 short options when the request is genuinely ambiguous or a decision is theirs to make. Do not use it for things you can find out yourself.", {
    question: str(),
    options: { type: "array", items: { type: "string" } }
  }, ["question", "options"]),
  def("switch_mode", "Switch between PLAN (read-only) and CODE (can edit and run). Call switch_mode('code') when the user approves a plan or asks you to do the work; call switch_mode('plan') if they only want analysis.", {
    mode: { type: "string", enum: ["plan", "code"] }
  }, ["mode"]),
  def("task_complete", "Call this when the task is finished. Summarise what was done and anything the user should check.", { summary: str() }, ["summary"])
], READ_ONLY_TOOLS = /* @__PURE__ */ new Set([
  "list_files",
  "read_file",
  "read_lines",
  "glob",
  "read_image",
  "get_diagnostics",
  "outline",
  "go_to_definition",
  "find_references",
  "search",
  "grep",
  "detect_project",
  "list_processes",
  "read_process_output",
  "wait",
  "env_info",
  "fetch_url",
  "http_request",
  "open_in_browser",
  "browser_open",
  "browser_screenshot",
  "browser_click",
  "browser_type",
  "browser_console",
  "browser_close",
  "browser_evaluate",
  "browser_wait",
  "git_status",
  "git_diff",
  "git_log",
  "remember",
  "ask_user",
  "switch_mode",
  "task_complete"
]);
function toolsForMode(mode) {
  return mode === "plan" ? ALL_TOOLS.filter((t) => READ_ONLY_TOOLS.has(t.function.name)) : ALL_TOOLS;
}
function describeCall(name, a) {
  let s = (v) => String(v ?? "");
  switch (name) {
    case "list_files":
      return `Listing ${s(a.path ?? ".")}${a.recursive ? " (recursive)" : ""}`;
    case "read_file":
      return `Reading ${s(a.path)}`;
    case "read_lines":
      return `Reading ${s(a.path)} lines ${s(a.start)}-${s(a.end)}`;
    case "glob":
      return `Finding files ${s(a.pattern)}`;
    case "read_image":
      return `Looking at ${s(a.path)}`;
    case "append_file":
      return `Appending to ${s(a.path)}`;
    case "browser_evaluate":
      return `Evaluating in page: ${s(a.expression).slice(0, 60)}`;
    case "browser_wait":
      return a.selector ? `Waiting for ${s(a.selector)}` : "Waiting for the page to settle";
    case "git_push":
      return `Pushing to ${s(a.remote || "origin")}`;
    case "search":
      return `Searching for "${s(a.query)}"${a.glob ? ` in ${s(a.glob)}` : ""}`;
    case "grep":
      return `grep /${s(a.pattern)}/${a.glob ? ` in ${s(a.glob)}` : ""}`;
    case "write_file":
      return `Writing ${s(a.path)}`;
    case "apply_patch":
      return `Editing ${s(a.path)}`;
    case "multi_edit":
      return `Editing ${s(a.path)} (${Array.isArray(a.edits) ? a.edits.length : 0} changes)`;
    case "delete_file":
      return `Deleting ${s(a.path)}`;
    case "move_file":
      return `Moving ${s(a.from)} \u2192 ${s(a.to)}`;
    case "create_directory":
      return `Creating folder ${s(a.path)}`;
    case "get_diagnostics":
      return `Checking errors${a.path ? ` in ${s(a.path)}` : ""}`;
    case "outline":
      return `Outline of ${s(a.path)}`;
    case "go_to_definition":
      return `Definition at ${s(a.path)}:${s(a.line)}`;
    case "find_references":
      return `References at ${s(a.path)}:${s(a.line)}`;
    case "rename_symbol":
      return `Renaming to ${s(a.newName)}`;
    case "format_file":
      return `Formatting ${s(a.path)}`;
    case "revert_file":
      return `Reverting ${s(a.path)}`;
    case "run_command":
      return `Running: ${s(a.command)}`;
    case "run_in_background":
      return `Starting in background: ${s(a.command)}`;
    case "run_tests":
      return `Running tests${a.filter ? ` (${s(a.filter)})` : ""}`;
    case "list_processes":
      return "Listing background processes";
    case "read_process_output":
      return `Reading output of pid ${s(a.pid)}`;
    case "stop_process":
      return `Stopping pid ${s(a.pid)}`;
    case "kill_port":
      return `Freeing port ${s(a.port)}`;
    case "wait":
      return `Waiting ${s(a.seconds)}s`;
    case "env_info":
      return "Checking environment";
    case "detect_project":
      return "Detecting project setup";
    case "fetch_url":
      return `Fetching ${s(a.url)}`;
    case "http_request":
      return `${s(a.method ?? "GET").toUpperCase()} ${s(a.url)}`;
    case "open_in_browser":
      return `Opening ${s(a.url)} for you`;
    case "browser_open":
      return `Opening ${s(a.url)} in the browser`;
    case "browser_screenshot":
      return "Taking a screenshot";
    case "browser_click":
      return `Clicking ${s(a.selector)}`;
    case "browser_type":
      return `Typing into ${s(a.selector)}`;
    case "browser_console":
      return "Reading browser console";
    case "browser_close":
      return "Closing the browser";
    case "git_status":
      return "Checking git status";
    case "git_diff":
      return `Reading git diff${a.path ? ` of ${s(a.path)}` : ""}`;
    case "git_log":
      return "Reading git log";
    case "git_branch":
      return a.name ? `Switching to branch ${s(a.name)}` : "Listing branches";
    case "git_stash":
      return `git stash ${s(a.action)}`;
    case "git_commit":
      return `Committing: ${s(a.message)}`;
    case "remember":
      return "Saving a project note";
    case "ask_user":
      return "Asking you a question";
    case "switch_mode":
      return `Switching to ${s(a.mode).toUpperCase()} mode`;
    default:
      return name;
  }
}

// src/tools/exec.ts
var import_child_process = require("child_process"), OUTPUT_CAP = 2e4, DEFAULT_TIMEOUT_MS = 2e4, background = /* @__PURE__ */ new Map(), outputs = /* @__PURE__ */ new Map();
function appendOutput(pid, chunk) {
  if (!pid) return;
  let cur = (outputs.get(pid) ?? "") + chunk;
  outputs.set(pid, cur.length > 6e4 ? cur.slice(-6e4) : cur);
}
function killTree(pid) {
  if (pid)
    try {
      if (process.platform === "win32")
        (0, import_child_process.spawn)("taskkill", ["/pid", String(pid), "/T", "/F"], { windowsHide: !0, stdio: "ignore" }).on("error", () => {
        });
      else
        try {
          process.kill(-pid, "SIGKILL");
        } catch {
          process.kill(pid, "SIGKILL");
        }
    } catch {
    }
}
function stopAllBackground() {
  for (let [pid, b] of background)
    killTree(pid), b.child.removeAllListeners(), background.delete(pid);
}
function truncate(out) {
  let t = out.trim();
  return t.length > OUTPUT_CAP && (t = `${t.slice(0, OUTPUT_CAP / 2)}
\u2026 (output truncated) \u2026
${t.slice(-OUTPUT_CAP / 2)}`), t || "(no output)";
}
function runCommand(ctx, command, timeoutMs = DEFAULT_TIMEOUT_MS, onData) {
  return new Promise((resolve5) => {
    let child = (0, import_child_process.spawn)(command, {
      cwd: ctx.root,
      shell: !0,
      windowsHide: !0,
      detached: process.platform !== "win32",
      // stdin closed: a command that waits for input fails fast instead of hanging until the timeout.
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, CI: "1", FORCE_COLOR: "0" }
    }), buf = "", settled = !1, closed = !1, live = onData, onChunk = (c2) => {
      let s = c2.toString("utf8");
      buf += s, buf.length > OUTPUT_CAP * 2 && (buf = buf.slice(-OUTPUT_CAP * 2)), appendOutput(child.pid, s), live?.(s);
    };
    child.stdout?.on("data", onChunk), child.stderr?.on("data", onChunk);
    let finish = (exitCode, note = "") => {
      settled || (settled = !0, live = void 0, clearTimeout(timer), ctx.signal.removeEventListener("abort", onAbort), resolve5({ output: truncate(buf) + (note ? `
${note}` : ""), exitCode, pid: child.pid }));
    }, onAbort = () => {
      closed || killTree(child.pid), finish(null, "(stopped by the user)");
    }, timer = setTimeout(() => {
      child.pid && background.set(child.pid, { command, child }), finish(
        null,
        `(still running in the background after ${timeoutMs / 1e3}s, pid ${child.pid}. It keeps running until stopped. Do not wait for it; continue with the task.)`
      );
    }, timeoutMs);
    child.on("error", (err) => {
      closed = !0, finish(1, `(failed to start: ${err.message})`);
    }), child.on("close", (code, sig) => {
      closed = !0, child.pid && background.delete(child.pid), finish(code ?? (sig ? 1 : 0));
    }), ctx.signal.aborted ? onAbort() : ctx.signal.addEventListener("abort", onAbort, { once: !0 });
  });
}
async function runInBackground(ctx, command, label) {
  let child = (0, import_child_process.spawn)(command, {
    cwd: ctx.root,
    shell: !0,
    windowsHide: !0,
    detached: process.platform !== "win32",
    env: { ...process.env, FORCE_COLOR: "0" }
  }), onChunk = (c2) => appendOutput(child.pid, c2.toString("utf8"));
  child.stdout?.on("data", onChunk), child.stderr?.on("data", onChunk);
  let spawnError;
  if (child.on("error", (e) => spawnError = e.message), child.pid && background.set(child.pid, { command, child, label }), child.on("close", () => {
    child.pid && background.delete(child.pid);
  }), await new Promise((r) => setTimeout(r, 2500)), spawnError) throw new Error(`Failed to start: ${spawnError}`);
  let so_far = (outputs.get(child.pid ?? -1) ?? "").slice(-4e3).trim(), exited = child.exitCode !== null;
  return `Started ${label ? `"${label}" ` : ""}in the background (pid ${child.pid}): ${command}
${exited ? `It already exited with code ${child.exitCode}.` : "It keeps running; use read_process_output / stop_process with the pid."}
Output so far:
${so_far || "(no output yet)"}`;
}
function listProcesses() {
  return background.size ? [...background.entries()].map(([pid, b]) => `pid ${pid}: ${b.command}${b.label ? ` [${b.label}]` : ""}${b.child.exitCode !== null ? " (exited)" : ""}`).join(`
`) : "No background processes.";
}
function readProcessOutput(pid) {
  let b = background.get(pid), out = outputs.get(pid);
  if (!b && out === void 0) throw new Error(`No background process with pid ${pid}.`);
  let latest = (out ?? "").slice(-2e4).trim();
  return `${b ? `Running: ${b.command}` : "Process has exited."}

Latest output:
${latest || "(no output yet)"}`;
}
function stopProcess(pid) {
  let b = background.get(pid);
  if (!b) throw new Error(`No background process with pid ${pid}.`);
  return killTree(pid), background.delete(pid), `Stopped pid ${pid} (${b.command}).`;
}
async function killPort(ctx, port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid port");
  if (process.platform === "win32") {
    let { output: output2 } = await runCommand(ctx, `netstat -ano -p tcp | findstr :${port}`, 15e3), pids2 = [
      ...new Set(
        output2.split(`
`).map((line) => {
          let cols = line.trim().split(/\s+/);
          if (!(cols.length < 5 || !cols[1].endsWith(`:${port}`) || cols[3] !== "LISTENING"))
            return cols[4];
        }).filter((p) => !!p && /^\d+$/.test(p) && p !== "0")
      )
    ];
    if (!pids2.length) return `Nothing is listening on port ${port}.`;
    for (let p of pids2) killTree(Number(p));
    return `Killed ${pids2.length} process(es) on port ${port}: ${pids2.join(", ")}.`;
  }
  let { output } = await runCommand(ctx, `lsof -ti tcp:${port} || true`, 15e3), pids = output.split(`
`).map((s) => s.trim()).filter((s) => /^\d+$/.test(s));
  if (!pids.length) return `Nothing is listening on port ${port}.`;
  for (let p of pids) killTree(Number(p));
  return `Killed ${pids.length} process(es) on port ${port}.`;
}
function wait(seconds, signal) {
  let ms = Math.min(30, Math.max(0, Number(seconds) || 0)) * 1e3;
  return signal.aborted ? Promise.resolve("Wait cancelled.") : new Promise((resolve5) => {
    let onAbort = () => {
      clearTimeout(t), resolve5("Wait cancelled.");
    }, t = setTimeout(() => {
      signal.removeEventListener("abort", onAbort), resolve5(`Waited ${ms / 1e3}s.`);
    }, ms);
    signal.addEventListener("abort", onAbort, { once: !0 });
  });
}
function git(root, args, stdin, timeoutMs = 6e4) {
  return new Promise((resolve5) => {
    let child = (0, import_child_process.spawn)("git", args, { cwd: root, windowsHide: !0, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } }), timer = setTimeout(() => {
      killTree(child.pid), resolve5({ code: 124, out: "", err: `git ${args[0]} timed out after ${timeoutMs / 1e3}s` });
    }, timeoutMs);
    child.on("close", () => clearTimeout(timer)), child.on("error", () => clearTimeout(timer));
    let out = "", err = "";
    child.stdout.on("data", (c2) => out += c2.toString("utf8")), child.stderr.on("data", (c2) => err += c2.toString("utf8")), child.on("error", () => resolve5({ code: 127, out, err: "git not found" })), child.on("close", (code) => resolve5({ code: code ?? 1, out: out.trim(), err: err.trim() })), stdin !== void 0 ? child.stdin.end(stdin) : child.stdin.end();
  });
}

// src/tools/fs.ts
var fs4 = __toESM(require("fs")), fsp = __toESM(require("fs/promises")), path5 = __toESM(require("path")), import_child_process2 = require("child_process");
var READ_CAP = 2e5, LIST_CAP = 400, SEARCH_FILE_CAP = 3e3, SEARCH_MATCH_CAP = 200, decoder = new TextDecoder("utf-8", { fatal: !0, ignoreBOM: !0 });
async function readText(abs) {
  let buf = await fsp.readFile(abs);
  if (buf.byteLength > 1e6 || buf.subarray(0, 4096).includes(0)) return null;
  try {
    return decoder.decode(buf);
  } catch {
    return null;
  }
}
async function listFiles(ctx, rel, recursive) {
  let start = resolveInside(ctx.root, rel), lines = [], walk = async (dir, depth) => {
    if (lines.length >= LIST_CAP) return;
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: !0 });
    } catch {
      throw new Error(`Folder not found: ${toRel(ctx.root, dir)}`);
    }
    entries.sort((a, b) => a.isDirectory() === b.isDirectory() ? a.name.localeCompare(b.name) : a.isDirectory() ? -1 : 1);
    for (let e of entries) {
      if (lines.length >= LIST_CAP) break;
      let isDir = e.isDirectory(), r = toRel(ctx.root, path5.join(dir, e.name));
      if (isDir && isSkippedDir(e.name)) {
        lines.push(`${r}/ (skipped)`);
        continue;
      }
      lines.push(isDir ? `${r}/` : r), isDir && recursive && depth < 6 && await walk(path5.join(dir, e.name), depth + 1);
    }
  };
  return await walk(start, 0), lines.length >= LIST_CAP && lines.push(`\u2026 (list capped at ${LIST_CAP} entries; use a narrower path)`), lines.join(`
`) || "(empty folder)";
}
async function readFile2(ctx, rel) {
  let abs = resolveInside(ctx.root, rel), text;
  try {
    text = await readText(abs);
  } catch {
    throw new Error(`File not found: ${toRel(ctx.root, abs)}`);
  }
  if (text === null) throw new Error("This file is binary or larger than 1 MB and cannot be read as text.");
  return text.length > READ_CAP ? `${text.slice(0, READ_CAP)}

\u2026 (truncated: file is ${text.length} characters)` : text;
}
async function readLines(ctx, rel, start, end) {
  let abs = resolveInside(ctx.root, rel), text = await readText(abs).catch(() => {
    throw new Error(`File not found: ${toRel(ctx.root, abs)}`);
  });
  if (text === null) throw new Error("This file is binary or too large.");
  let lines = text.split(/\r?\n/), s = Math.max(1, Math.floor(Number(start) || 1)), e = Math.min(lines.length, Math.floor(Number(end) || s + 200), s + 1e3);
  if (e < s) throw new Error("end must be >= start");
  let out = [];
  for (let i = s; i <= e; i++) out.push(`${i}: ${lines[i - 1]}`);
  return `${toRel(ctx.root, abs)} (lines ${s}-${e} of ${lines.length}):
${out.join(`
`)}`;
}
function globToRegExp(glob) {
  let g = glob.trim().replace(/\\/g, "/").replace(/^\.\//, "");
  g.includes("/") || (g = `**/${g}`);
  let re = "";
  for (let i = 0; i < g.length; i++) {
    let c2 = g[i];
    if (c2 === "*")
      g[i + 1] === "*" ? (i++, g[i + 1] === "/" ? (i++, re += "(?:.*/)?") : re += ".*") : re += "[^/]*";
    else if (c2 === "?") re += "[^/]";
    else if (c2 === "{") {
      let close = g.indexOf("}", i);
      close === -1 ? re += "\\{" : (re += `(?:${g.slice(i + 1, close).split(",").map((s) => s.replace(/[.+^$()|[\]\\]/g, "\\$&")).join("|")})`, i = close);
    } else re += c2.replace(/[.+^$()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`, process.platform === "win32" ? "i" : "");
}
async function* walkFiles(root, signal, cap = SEARCH_FILE_CAP) {
  let count = 0, stack = [root];
  for (; stack.length; ) {
    if (signal?.aborted || count >= cap) return;
    let dir = stack.pop(), entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: !0 });
    } catch {
      continue;
    }
    for (let e of entries) {
      let abs = path5.join(dir, e.name);
      if (e.isDirectory())
        isSkippedDir(e.name) || stack.push(abs);
      else if (e.isFile() && (count++, yield abs, count >= cap))
        return;
    }
  }
}
async function searchText(ctx, query, glob) {
  if (!query.trim()) throw new Error("query is empty");
  let matcher = glob?.trim() ? globToRegExp(glob) : void 0, needle = query.toLowerCase(), results = [];
  for await (let abs of walkFiles(ctx.root, ctx.signal)) {
    let rel = toRel(ctx.root, abs);
    if (matcher && !matcher.test(rel)) continue;
    let text = await readText(abs).catch(() => null);
    if (!text || !text.toLowerCase().includes(needle)) continue;
    let lines = text.split(`
`);
    for (let i = 0; i < lines.length && results.length < SEARCH_MATCH_CAP; i++)
      lines[i].toLowerCase().includes(needle) && results.push(`${rel}:${i + 1}: ${lines[i].trim().slice(0, 200)}`);
    if (results.length >= SEARCH_MATCH_CAP) {
      results.push(`\u2026 (capped at ${SEARCH_MATCH_CAP} matches; refine the query or glob)`);
      break;
    }
  }
  return results.length ? results.join(`
`) : `No matches for "${query}".`;
}
function findRipgrep() {
  let exe = process.platform === "win32" ? "rg.exe" : "rg", candidates = [];
  for (let dir of (process.env.PATH ?? "").split(path5.delimiter)) dir && candidates.push(path5.join(dir, exe));
  let vscodeRoots = [
    process.env.LOCALAPPDATA ? path5.join(process.env.LOCALAPPDATA, "Programs", "Microsoft VS Code", "resources", "app") : "",
    "C:\\Program Files\\Microsoft VS Code\\resources\\app",
    "/Applications/Visual Studio Code.app/Contents/Resources/app",
    "/usr/share/code/resources/app"
  ].filter(Boolean);
  for (let r of vscodeRoots)
    candidates.push(path5.join(r, "node_modules", "@vscode", "ripgrep", "bin", exe)), candidates.push(path5.join(r, "node_modules.asar.unpacked", "@vscode", "ripgrep", "bin", exe));
  return candidates.find((c2) => fs4.existsSync(c2));
}
async function grep(ctx, pattern, glob, caseSensitive = !1, max = 200) {
  if (!pattern.trim()) throw new Error("pattern is empty");
  let rg = findRipgrep();
  if (!rg) return grepFallback(ctx, pattern, glob, caseSensitive, max);
  let args = ["--line-number", "--no-heading", "--color", "never", "--max-columns", "300", "--max-count", "50", caseSensitive ? "--case-sensitive" : "--ignore-case"];
  for (let d of ["node_modules", ".git", "dist", "build", "out", ".next", ".turbo", "coverage"]) args.push("--glob", `!${d}/**`);
  return glob?.trim() && args.push("--glob", glob.trim()), args.push("-e", pattern, "."), new Promise((resolve5, reject) => {
    let child = (0, import_child_process2.spawn)(rg, args, { cwd: ctx.root, windowsHide: !0 }), out = "", err = "";
    child.stdout.on("data", (c2) => {
      out += c2.toString("utf8"), out.length > 4e5 && child.kill();
    }), child.stderr.on("data", (c2) => err += c2.toString("utf8")), child.on("error", reject), child.on("close", (code) => {
      if (code === 1 && !out) return resolve5(`No matches for /${pattern}/.`);
      if (code !== 0 && code !== 1 && !out) return reject(new Error(err.trim() || `ripgrep exited with ${code}`));
      let lines = out.split(`
`).filter(Boolean).map((l) => l.replace(/^\.[\\/]/, "").replace(/\\/g, "/")), shown2 = lines.slice(0, max);
      resolve5(shown2.join(`
`) + (lines.length > max ? `
\u2026 (${lines.length - max} more; narrow the pattern or glob)` : ""));
    });
    let onAbort = () => child.kill();
    ctx.signal.addEventListener("abort", onAbort, { once: !0 }), child.on("close", () => ctx.signal.removeEventListener("abort", onAbort));
  });
}
async function grepFallback(ctx, pattern, glob, caseSensitive, max) {
  let re = new RegExp(pattern, caseSensitive ? "" : "i"), matcher = glob?.trim() ? globToRegExp(glob) : void 0, results = [];
  for await (let abs of walkFiles(ctx.root, ctx.signal)) {
    if (results.length >= max) break;
    let rel = toRel(ctx.root, abs);
    if (matcher && !matcher.test(rel)) continue;
    let text = await readText(abs).catch(() => null);
    if (!text) continue;
    let lines = text.split(`
`);
    for (let i = 0; i < lines.length && results.length < max; i++) re.test(lines[i]) && results.push(`${rel}:${i + 1}: ${lines[i].trim().slice(0, 300)}`);
  }
  return results.length ? results.join(`
`) : `No matches for /${pattern}/.`;
}
async function prepareEdit(ctx, tool, args) {
  let rel = String(args.path ?? "");
  if (!rel.trim()) throw new Error("path is required");
  let abs = resolveInside(ctx.root, rel), relOut = toRel(ctx.root, abs), before = null, exists = !0;
  try {
    before = await readText(abs);
  } catch {
    exists = !1;
  }
  if (exists && before === null) throw new Error("This file is binary or too large to edit.");
  if (tool === "write_file") return { path: relOut, absolute: abs, before: before ?? "", after: String(args.content ?? ""), isNew: !exists };
  if (!exists) throw new Error(`File not found: ${relOut}. Use write_file to create a new file.`);
  let r = applyReplace(before ?? "", String(args.search ?? ""), String(args.replace ?? ""));
  if (!r.ok) throw new Error(`Could not apply the patch to ${relOut}: ${r.reason}.`);
  return { path: relOut, absolute: abs, before: before ?? "", after: r.content, isNew: !1 };
}
async function prepareMultiEdit(ctx, rel, edits) {
  if (!Array.isArray(edits) || !edits.length) throw new Error("edits must be a non-empty array");
  let abs = resolveInside(ctx.root, rel), before;
  try {
    let t = await readText(abs);
    if (t === null) throw new Error("binary");
    before = t;
  } catch {
    throw new Error(`File not found or not text: ${toRel(ctx.root, abs)}`);
  }
  let after = before;
  return edits.forEach((e, i) => {
    if (!e || typeof e != "object" || typeof e.search != "string" || typeof e.replace != "string")
      throw new Error(`Edit #${i + 1} is malformed: each edit needs string "search" and "replace" fields. No edits were applied.`);
    let r = applyReplace(after, String(e.search ?? ""), String(e.replace ?? ""));
    if (!r.ok) throw new Error(`Edit #${i + 1} failed: ${r.reason}. No edits were applied.`);
    after = r.content;
  }), { path: toRel(ctx.root, abs), absolute: abs, before, after, isNew: !1 };
}
async function writeEdit(edit) {
  await fsp.mkdir(path5.dirname(edit.absolute), { recursive: !0 }), await fsp.writeFile(edit.absolute, edit.after, "utf8");
}
async function globFiles(ctx, pattern, max = 200) {
  if (!pattern.trim()) throw new Error("pattern is empty");
  let re = globToRegExp(pattern), hits = [];
  for await (let abs of walkFiles(ctx.root, ctx.signal, 2e4)) {
    let rel = toRel(ctx.root, abs);
    if (!re.test(rel)) continue;
    let mtime = 0;
    try {
      mtime = (await fsp.stat(abs)).mtimeMs;
    } catch {
    }
    if (hits.push({ rel, mtime }), hits.length >= 5e3) break;
  }
  return hits.length ? (hits.sort((a, b) => b.mtime - a.mtime), hits.slice(0, max).map((h) => h.rel).join(`
`) + (hits.length > max ? `
\u2026 (${hits.length - max} more; narrow the pattern)` : "")) : `No files match ${pattern}.`;
}
var IMAGE_TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" };
async function readImage(ctx, rel) {
  let abs = resolveInside(ctx.root, rel), type = IMAGE_TYPES[path5.extname(abs).toLowerCase()];
  if (!type) throw new Error("Only png, jpg, jpeg, webp and gif images can be viewed.");
  let buf;
  try {
    buf = await fsp.readFile(abs);
  } catch {
    throw new Error(`File not found: ${toRel(ctx.root, abs)}`);
  }
  if (buf.byteLength > 5 * 1024 * 1024) throw new Error("Image is larger than 5 MB.");
  return `data:${type};base64,${buf.toString("base64")}`;
}
async function appendFile(ctx, rel, content) {
  if (!rel.trim()) throw new Error("path is required");
  let abs = resolveInside(ctx.root, rel), before = null, exists = !0;
  try {
    before = await readText(abs);
  } catch {
    exists = !1;
  }
  if (exists && before === null) throw new Error("This file is binary or too large to edit.");
  let base = before ?? "", sep4 = base.length && !base.endsWith(`
`) ? `
` : "";
  return { path: toRel(ctx.root, abs), absolute: abs, before: base, after: base + sep4 + content, isNew: !exists };
}
async function deleteFile(ctx, rel, snapshots) {
  let abs = resolveInside(ctx.root, rel);
  if (abs === ctx.root) throw new Error("Refusing to delete the workspace root.");
  let st = await fsp.stat(abs).catch(() => null);
  if (!st) throw new Error(`Not found: ${toRel(ctx.root, abs)}`);
  if (st.isDirectory())
    return await fsp.rmdir(abs), `Deleted folder ${toRel(ctx.root, abs)}/.`;
  let text = await readText(abs).catch(() => null);
  return await fsp.unlink(abs), text !== null && snapshots?.remember(abs, text), `Deleted ${toRel(ctx.root, abs)}.${text === null ? " (binary file; not restorable with /undo)" : ""}`;
}
async function moveFile(ctx, from, to, snapshots) {
  let a = resolveInside(ctx.root, from), b = resolveInside(ctx.root, to);
  if (fs4.existsSync(b)) throw new Error(`Target already exists: ${toRel(ctx.root, b)}`);
  let st = await fsp.stat(a).catch(() => null);
  if (!st) throw new Error(`Not found: ${toRel(ctx.root, a)}`);
  let text = st.isFile() ? await readText(a).catch(() => null) : null;
  return await fsp.mkdir(path5.dirname(b), { recursive: !0 }), await fsp.rename(a, b), st.isFile() && text !== null && (snapshots?.remember(a, text), snapshots?.remember(b, null)), `Moved ${toRel(ctx.root, a)} \u2192 ${toRel(ctx.root, b)}.`;
}
async function createDirectory(ctx, rel) {
  let abs = resolveInside(ctx.root, rel);
  return await fsp.mkdir(abs, { recursive: !0 }), `Created ${toRel(ctx.root, abs)}/`;
}
var Snapshots = class {
  originals = /* @__PURE__ */ new Map();
  remember(abs, original) {
    this.originals.has(abs) || this.originals.set(abs, original);
  }
  paths(root) {
    return [...this.originals.keys()].map((p) => toRel(root, p));
  }
  async revert(ctx, rel) {
    let abs = resolveInside(ctx.root, rel);
    if (!this.originals.has(abs)) throw new Error("This file was not changed in this task, so there is nothing to revert.");
    let original = this.originals.get(abs) ?? null;
    return this.originals.delete(abs), original === null ? (await fsp.rm(abs, { force: !0 }), `Removed ${toRel(ctx.root, abs)} (it did not exist before this task).`) : (await fsp.writeFile(abs, original, "utf8"), `Restored ${toRel(ctx.root, abs)} to its pre-task content.`);
  }
  async revertAll(ctx) {
    let out = [];
    for (let abs of [...this.originals.keys()])
      try {
        out.push(await this.revert(ctx, toRel(ctx.root, abs)));
      } catch (e) {
        out.push(`Could not revert ${toRel(ctx.root, abs)}: ${e instanceof Error ? e.message : String(e)}`);
      }
    return out.length ? out.join(`
`) : "Nothing to revert.";
  }
  clear() {
    this.originals.clear();
  }
};

// src/tools/gitops.ts
var fs5 = __toESM(require("fs")), path6 = __toESM(require("path")), import_child_process3 = require("child_process");
async function gitLog(ctx, count = 15, rel) {
  let n = Math.min(100, Math.max(1, Math.floor(count) || 15)), p = rel?.trim() ? ` -- "${rel.trim().replace(/"/g, "")}"` : "";
  return (await runCommand(ctx, `git log --oneline --decorate -n ${n}${p}`, 2e4)).output;
}
async function gitBranch(ctx, name) {
  if (!name?.trim()) return (await runCommand(ctx, "git branch --all --verbose", 2e4)).output;
  let b = name.trim();
  if (!/^[\w./-]+$/.test(b)) throw new Error("Invalid branch name");
  let exists = (await runCommand(ctx, `git rev-parse --verify --quiet ${b}`, 2e4)).exitCode === 0, { output, exitCode } = await runCommand(ctx, exists ? `git checkout ${b}` : `git checkout -b ${b}`, 3e4);
  if (exitCode !== 0) throw new Error(output);
  return `${exists ? "Switched to" : "Created and switched to"} ${b}.
${output}`;
}
async function gitStash(ctx, action) {
  let cmd = action === "pop" ? "git stash pop" : action === "list" ? "git stash list" : "git stash push --include-untracked -m iqson-coder", { output, exitCode } = await runCommand(ctx, cmd, 3e4);
  if (exitCode !== 0) throw new Error(output);
  return output || "Done.";
}
async function gitSimple(ctx, tool, args) {
  let cmd = tool === "git_status" ? "git status --short --branch" : tool === "git_diff" ? `git diff${args.staged ? " --staged" : ""}${args.path ? ` -- "${String(args.path).replace(/"/g, "")}"` : ""}` : `git add -A && git commit -m "${String(args.message ?? "Update").replace(/"/g, "'").slice(0, 200)}"`, { output, exitCode } = await runCommand(ctx, cmd);
  return `${cmd}
exit code ${exitCode}
${output}`;
}
async function gitPush(ctx, remote = "origin") {
  let r = remote.trim() || "origin";
  if (!/^[\w.-]+$/.test(r)) throw new Error("Invalid remote name");
  let branch = (await git(ctx.root, ["rev-parse", "--abbrev-ref", "HEAD"])).out;
  if (!branch || branch === "HEAD") throw new Error("Not on a branch (detached HEAD); create or switch to a branch first.");
  let cmd = (await git(ctx.root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"])).code === 0 ? `git push ${r}` : `git push -u ${r} ${branch}`, { output, exitCode } = await runCommand(ctx, cmd, 12e4);
  if (exitCode !== 0) throw new Error(`${cmd} failed (exit ${exitCode}):
${output}`);
  return `${cmd}
${output}`;
}
async function isRepo(root) {
  let r = await git(root, ["rev-parse", "--is-inside-work-tree"]);
  return r.code === 0 && r.out === "true";
}
async function createCheckpoint(root) {
  if (!await isRepo(root)) return;
  let env2 = { GIT_INDEX_FILE: ".git/iqson-checkpoint-index" }, run = (args) => new Promise((resolve5) => {
    let child = (0, import_child_process3.spawn)("git", args, { cwd: root, windowsHide: !0, env: { ...process.env, ...env2, GIT_TERMINAL_PROMPT: "0" } }), out = "";
    child.stdout.on("data", (c2) => out += c2.toString("utf8")), child.on("error", () => resolve5({ code: 127, out })), child.on("close", (code) => resolve5({ code: code ?? 1, out: out.trim() }));
  }), head = await git(root, ["rev-parse", "--verify", "HEAD"]);
  if ((await run(["read-tree", head.code === 0 ? "HEAD" : "--empty"])).code !== 0 || (await run(["add", "-A", "--", "."])).code !== 0) return;
  let tree = await run(["write-tree"]);
  if (tree.code !== 0 || !tree.out) return;
  let parent = head.code === 0 ? ["-p", head.out] : [], commit = await git(root, ["commit-tree", tree.out, ...parent, "-m", "IQ Son checkpoint"]);
  if (!(commit.code !== 0 || !commit.out))
    return commit.out;
}
async function restoreCheckpoint(root, sha) {
  let co = await git(root, ["checkout", sha, "--", "."]);
  if (co.code !== 0) throw new Error(`git checkout failed: ${co.err || co.out}`);
  let inTree = new Set((await git(root, ["ls-tree", "-r", "--name-only", sha])).out.split(`
`).filter(Boolean)), present = (await git(root, ["ls-files", "--others", "--exclude-standard", "--cached"])).out.split(`
`).filter(Boolean), removed = [];
  for (let f of present)
    inTree.has(f) || (await git(root, ["rm", "-q", "--force", "--cached", "--", f]).catch(() => {
    }), removed.push(f));
  for (let f of removed)
    try {
      fs5.rmSync(path6.join(root, f), { force: !0 });
    } catch {
    }
  return await git(root, ["reset", "-q"]), `Restored the workspace to the checkpoint taken at the start of this task${removed.length ? ` and removed ${removed.length} file(s) created since` : ""}.`;
}

// src/tools/net.ts
var import_child_process4 = require("child_process");
async function fetchUrl(ctx, url) {
  if (!/^https?:\/\//i.test(url)) throw new Error("Only http(s) URLs are allowed.");
  let ac = new AbortController(), timer = setTimeout(() => ac.abort(), 3e4), onAbort = () => ac.abort();
  ctx.signal.aborted ? onAbort() : ctx.signal.addEventListener("abort", onAbort, { once: !0 });
  let text, type;
  try {
    let res = await fetch(url, {
      signal: ac.signal,
      headers: { "User-Agent": "IQ Son/1.0", Accept: "text/html,application/json,text/plain,*/*" },
      redirect: "follow"
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    type = res.headers.get("content-type") ?? "";
    let reader = res.body?.getReader(), chunks = [], total = 0;
    if (reader)
      for (; ; ) {
        let { done, value } = await reader.read();
        if (done) break;
        if (chunks.push(value), total += value.byteLength, total > 2e6) {
          reader.cancel().catch(() => {
          });
          break;
        }
      }
    text = new TextDecoder().decode(Buffer.concat(chunks.map((c2) => Buffer.from(c2))));
  } catch (e) {
    throw ac.signal.aborted && !ctx.signal.aborted ? new Error(`Timed out fetching ${url} (30s).`) : e;
  } finally {
    clearTimeout(timer), ctx.signal.removeEventListener("abort", onAbort);
  }
  /html/i.test(type) && (text = text.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|<\/h\d>|<\/tr>/gi, `
`).replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/[ \t]+\n/g, `
`).replace(/\n{3,}/g, `

`).trim());
  let cap = 3e4;
  return text.length > cap ? `${text.slice(0, cap)}

\u2026 (truncated: ${text.length} characters)` : text;
}
async function httpRequest(ctx, method, url, headers, body) {
  if (!/^https?:\/\//i.test(url)) throw new Error("URL must start with http:// or https://");
  let m = (method || "GET").toUpperCase(), ac = new AbortController(), timer = setTimeout(() => ac.abort(), 3e4), onAbort = () => ac.abort();
  ctx.signal.aborted ? onAbort() : ctx.signal.addEventListener("abort", onAbort, { once: !0 });
  try {
    let res = await fetch(url, {
      method: m,
      headers: Object.fromEntries(Object.entries(headers ?? {}).map(([k, v]) => [k, String(v)])),
      body: m === "GET" || m === "HEAD" ? void 0 : body,
      signal: ac.signal,
      redirect: "manual"
    }), text = await res.text(), hs = [];
    return res.headers.forEach((v, k) => {
      hs.length < 20 && hs.push(`${k}: ${v.slice(0, 200)}`);
    }), `HTTP ${res.status} ${res.statusText}
${hs.join(`
`)}

${text.length > 2e4 ? `${text.slice(0, 2e4)}
\u2026 (truncated)` : text}`;
  } catch (e) {
    throw new Error(`Request failed: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    clearTimeout(timer), ctx.signal.removeEventListener("abort", onAbort);
  }
}
async function openInBrowser(url) {
  if (!/^https?:\/\//i.test(url)) throw new Error("URL must start with http:// or https://");
  let [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]], child = (0, import_child_process4.spawn)(cmd, args, { detached: !0, stdio: "ignore", windowsHide: !0 });
  return child.on("error", () => {
  }), child.unref(), `Opened ${url} in the user's browser.`;
}

// src/tools/project.ts
var fs6 = __toESM(require("fs")), os3 = __toESM(require("os")), path7 = __toESM(require("path"));
function readJson(p) {
  try {
    return JSON.parse(fs6.readFileSync(p, "utf8"));
  } catch {
    return;
  }
}
function detectProject(root) {
  let info = { languages: [], frameworks: [], scripts: {}, notes: [] }, has2 = (n) => fs6.existsSync(path7.join(root, n)), pkg = has2("package.json") ? readJson(path7.join(root, "package.json")) : void 0;
  if (pkg) {
    info.languages.push(has2("tsconfig.json") ? "TypeScript" : "JavaScript"), info.packageManager = has2("pnpm-lock.yaml") ? "pnpm" : has2("yarn.lock") ? "yarn" : has2("bun.lockb") || has2("bun.lock") ? "bun" : "npm";
    let scripts = pkg.scripts ?? {};
    info.scripts = scripts;
    let deps = { ...pkg.dependencies ?? {}, ...pkg.devDependencies ?? {} }, known = [
      ["next", "Next.js"],
      ["react", "React"],
      ["vue", "Vue"],
      ["svelte", "Svelte"],
      ["@angular/core", "Angular"],
      ["express", "Express"],
      ["fastify", "Fastify"],
      ["hono", "Hono"],
      ["@nestjs/core", "NestJS"],
      ["vite", "Vite"],
      ["electron", "Electron"],
      ["tailwindcss", "Tailwind"],
      ["prisma", "Prisma"],
      ["drizzle-orm", "Drizzle"],
      ["vitest", "Vitest"],
      ["jest", "Jest"],
      ["mocha", "Mocha"],
      ["playwright", "Playwright"],
      ["@playwright/test", "Playwright"]
    ];
    for (let [d, name] of known) deps[d] && !info.frameworks.includes(name) && info.frameworks.push(name);
    let run = (s) => info.packageManager === "npm" ? `npm run ${s}` : `${info.packageManager} ${s}`;
    scripts.test && !/no test specified/.test(scripts.test) ? info.testCommand = info.packageManager === "npm" ? "npm test" : `${info.packageManager} test` : deps.vitest ? info.testCommand = `${info.packageManager === "npm" ? "npx" : info.packageManager} vitest run` : deps.jest && (info.testCommand = `${info.packageManager === "npm" ? "npx" : info.packageManager} jest`);
    for (let s of ["dev", "start", "serve"]) if (scripts[s]) {
      info.devCommand = run(s);
      break;
    }
    (has2("pnpm-workspace.yaml") || pkg.workspaces) && info.notes.push("Monorepo with workspaces: run scripts with --filter / -w in the right package.");
  }
  return (has2("requirements.txt") || has2("pyproject.toml") || has2("setup.py")) && (info.languages.push("Python"), info.packageManager = info.packageManager ?? (has2("poetry.lock") ? "poetry" : has2("uv.lock") ? "uv" : "pip"), has2("manage.py") && info.frameworks.push("Django"), (has2("pytest.ini") || has2("conftest.py") || fs6.existsSync(path7.join(root, "tests"))) && (info.testCommand = info.testCommand ?? "python -m pytest -q"), has2(".venv") && info.notes.push("A .venv exists; activate it or use .venv/Scripts/python (Windows) / .venv/bin/python.")), has2("go.mod") && (info.languages.push("Go"), info.testCommand = info.testCommand ?? "go test ./..."), has2("Cargo.toml") && (info.languages.push("Rust"), info.testCommand = info.testCommand ?? "cargo test"), has2("composer.json") && (info.languages.push("PHP"), has2("artisan") && info.frameworks.push("Laravel")), has2("pom.xml") && (info.languages.push("Java (Maven)"), info.testCommand = info.testCommand ?? "mvn -q test"), (has2("build.gradle") || has2("build.gradle.kts")) && (info.languages.push("Java/Kotlin (Gradle)"), info.testCommand = info.testCommand ?? "gradle test"), has2("Dockerfile") && info.notes.push("Has a Dockerfile."), (has2("docker-compose.yml") || has2("compose.yml")) && info.notes.push("Has docker compose."), info.languages.length || info.notes.push("No recognised project manifest at the root; explore subfolders with list_files."), info;
}
function formatProject(p) {
  let lines = [
    `Languages: ${p.languages.join(", ") || "unknown"}`,
    `Package manager: ${p.packageManager ?? "n/a"}`,
    `Frameworks: ${p.frameworks.join(", ") || "none detected"}`,
    `Dev command: ${p.devCommand ?? "n/a"}`,
    `Test command: ${p.testCommand ?? "none detected"}`
  ], scripts = Object.entries(p.scripts).slice(0, 25);
  return scripts.length && lines.push(`npm scripts:
${scripts.map(([k, v]) => `  ${k}: ${v.slice(0, 100)}`).join(`
`)}`), p.notes.length && lines.push(`Notes:
${p.notes.map((n) => `  - ${n}`).join(`
`)}`), lines.join(`
`);
}
function testCommandFor(root, filter, override) {
  if (override?.trim()) return override.trim();
  let base = detectProject(root).testCommand;
  if (!base) throw new Error("Could not detect a test command. Pass `command` explicitly.");
  if (!filter?.trim()) return base;
  let f = filter.trim(), q = f.replace(/"/g, "");
  return /vitest/.test(base) || /(pnpm|yarn|bun) test$/.test(base) || base === "npm test" ? `${base}${base === "npm test" ? " -- " : " "}${/\.(test|spec)\.[jt]sx?$/.test(f) || f.includes("/") ? f : `-t "${q}"`}` : /jest/.test(base) ? `${base} ${f.includes("/") ? f : `-t "${q}"`}` : /pytest/.test(base) ? `${base} ${f.includes("/") ? f : `-k "${q}"`}` : /go test/.test(base) ? `go test ./... -run "${q}"` : /cargo test/.test(base) ? `cargo test ${f}` : `${base} ${f}`;
}
async function envInfo(ctx) {
  let lines = [
    `OS: ${os3.platform()} ${os3.release()} (${os3.arch()}), ${os3.cpus().length} CPUs, ${Math.round(os3.totalmem() / 1e9)} GB RAM`,
    `Shell: ${process.env.ComSpec ?? process.env.SHELL ?? "default"}`,
    `Workspace: ${ctx.root}`
  ], probes = [
    ["node", "node --version"],
    ["npm", "npm --version"],
    ["pnpm", "pnpm --version"],
    ["yarn", "yarn --version"],
    ["bun", "bun --version"],
    ["python", "python --version"],
    ["git", "git --version"],
    ["docker", "docker --version"],
    ["go", "go version"],
    ["cargo", "cargo --version"]
  ], found = await Promise.all(
    probes.map(async ([name, cmd]) => {
      let { output, exitCode } = await runCommand(ctx, cmd, 8e3);
      return exitCode === 0 ? `${name}: ${output.split(`
`)[0].trim()}` : null;
    })
  );
  return lines.push("Tools:", ...found.filter((x) => !!x).map((x) => `  ${x}`)), lines.join(`
`);
}
var NOTES_FILE = ".iqson.md";
async function remember(root, note) {
  let text = note.trim().replace(/\s+/g, " ").slice(0, 500);
  if (!text) throw new Error("note is empty");
  let file = path7.join(root, NOTES_FILE), content = "";
  try {
    content = fs6.readFileSync(file, "utf8");
  } catch {
    content = `# IQ Son project notes

Notes the agent saved about this project. Edit freely.
`;
  }
  return content.includes(text) ? "Already noted." : (fs6.writeFileSync(file, `${content.replace(/\s+$/, "")}
- ${text}
`, "utf8"), `Saved to ${NOTES_FILE}.`);
}
async function formatFile(ctx, rel) {
  let { output, exitCode } = await runCommand(ctx, `npx --no-install prettier --write "${rel.replace(/"/g, "")}"`, 6e4);
  if (exitCode !== 0) throw new Error(`Formatter failed (is Prettier installed in this project?):
${output}`);
  return `Formatted ${rel}.`;
}

// src/tools/diagnostics.ts
var fs7 = __toESM(require("fs")), path8 = __toESM(require("path"));
var CAP = 200;
function norm(root, file) {
  let abs = path8.isAbsolute(file) ? file : path8.join(root, file);
  return path8.relative(root, abs).split(path8.sep).join("/") || file;
}
function parseTsc(root, out) {
  let re = /^(.+?)\((\d+),(\d+)\): (error|warning) (TS\d+): (.*)$/, res = [];
  for (let line of out.split(/\r?\n/)) {
    let m = re.exec(line.trim());
    m && res.push({ file: norm(root, m[1]), line: +m[2], col: +m[3], severity: m[4], message: `${m[6]} (${m[5]})`, source: "tsc" });
  }
  return res;
}
function parseEslintJson(root, out) {
  let start = out.indexOf("[");
  if (start === -1) return [];
  let data;
  try {
    data = JSON.parse(out.slice(start));
  } catch {
    return [];
  }
  let res = [];
  for (let f of data)
    for (let m of f.messages ?? [])
      res.push({
        file: norm(root, f.filePath),
        line: m.line ?? 0,
        col: m.column ?? 0,
        severity: m.severity === 2 ? "error" : "warning",
        message: `${m.message}${m.ruleId ? ` (${m.ruleId})` : ""}`,
        source: "eslint"
      });
  return res;
}
function formatDiagnostics(list, filter) {
  let f = filter?.trim().replace(/\\/g, "/").replace(/^\.\//, ""), items = f ? list.filter((d) => d.file === f || d.file.startsWith(f.replace(/\/$/, "") + "/")) : list;
  if (!items.length) return "No errors or warnings reported.";
  let lines = items.slice(0, CAP).map((d) => `${d.file}:${d.line}:${d.col}: ${d.severity}: ${d.message.split(`
`)[0].slice(0, 300)} [${d.source}]`);
  items.length > CAP && lines.push(`\u2026 (capped at ${CAP} of ${items.length})`);
  let errors = items.filter((d) => d.severity === "error").length;
  return `${errors} error(s), ${items.length - errors} warning(s)
${lines.join(`
`)}`;
}
function has(root, f) {
  return fs7.existsSync(path8.join(root, f));
}
function pm(root) {
  return has(root, "pnpm-lock.yaml") ? "pnpm exec" : has(root, "yarn.lock") ? "yarn" : has(root, "bun.lockb") || has(root, "bun.lock") ? "bunx" : "npx --no-install";
}
async function collectDiagnostics(ctx, filter) {
  let root = ctx.root, runs = [], all = [], exec = pm(root);
  if (has(root, "tsconfig.json") && (has(root, "node_modules/typescript") || has(root, "node_modules/.bin/tsc"))) {
    let cmd = `${exec} tsc --noEmit --pretty false -p tsconfig.json`, { output, exitCode } = await runCommand(ctx, cmd, 5 * 60 * 1e3), parsed = parseTsc(root, output);
    all.push(...parsed), runs.push(`${cmd} \u2192 exit ${exitCode ?? "?"}, ${parsed.length} item(s)`), exitCode !== 0 && !parsed.length && runs.push(`  tsc output: ${output.split(`
`).slice(0, 5).join(" | ").slice(0, 400)}`);
  }
  if (["eslint.config.js", "eslint.config.mjs", "eslint.config.cjs", "eslint.config.ts", ".eslintrc", ".eslintrc.js", ".eslintrc.cjs", ".eslintrc.json", ".eslintrc.yml", ".eslintrc.yaml"].some((f) => has(root, f)) && has(root, "node_modules/eslint")) {
    let target = filter?.trim() ? `"${filter.trim().replace(/"/g, "")}"` : ".", cmd = `${exec} eslint -f json ${target}`, { output, exitCode } = await runCommand(ctx, cmd, 5 * 60 * 1e3), parsed = parseEslintJson(root, output);
    all.push(...parsed), runs.push(`${cmd} \u2192 exit ${exitCode ?? "?"}, ${parsed.length} item(s)`);
  }
  return runs.length ? `${runs.join(`
`)}

${formatDiagnostics(all, filter)}` : "No checker found: no tsconfig.json with typescript installed, and no ESLint config with eslint installed. Run the project's own build or lint command with run_command instead.";
}

// src/tools/lsp.ts
var fs8 = __toESM(require("fs")), path9 = __toESM(require("path"));
var cached;
function loadTypescript(root) {
  for (let c2 of [path9.join(root, "node_modules", "typescript"), "typescript"])
    try {
      return require(c2);
    } catch {
    }
  throw new Error("The `typescript` package is not installed in this project, so symbol tools are unavailable. Use grep/read_file, or run `npm i -D typescript`.");
}
function svc(root) {
  if (cached && cached.root === root) return cached;
  let ts = loadTypescript(root), configPath2 = ts.findConfigFile(root, ts.sys.fileExists, "tsconfig.json") ?? ts.findConfigFile(root, ts.sys.fileExists, "jsconfig.json"), fileNames = [], options = {
    allowJs: !0,
    checkJs: !1,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10
  };
  if (configPath2) {
    let cfg = ts.readConfigFile(configPath2, ts.sys.readFile), parsed = ts.parseJsonConfigFileContent(cfg.config ?? {}, ts.sys, path9.dirname(configPath2));
    fileNames = parsed.fileNames, options = { ...parsed.options, noEmit: !0 };
  }
  let extra = /* @__PURE__ */ new Set(), versions = /* @__PURE__ */ new Map(), host = {
    getScriptFileNames: () => [.../* @__PURE__ */ new Set([...fileNames, ...extra])],
    getScriptVersion: (f) => {
      try {
        return String(fs8.statSync(f).mtimeMs) + (versions.get(f) ?? 0);
      } catch {
        return "0";
      }
    },
    getScriptSnapshot: (f) => fs8.existsSync(f) ? ts.ScriptSnapshot.fromString(fs8.readFileSync(f, "utf8")) : void 0,
    getCurrentDirectory: () => root,
    getCompilationSettings: () => options,
    getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories
  };
  return cached = { root, ts, ls: ts.createLanguageService(host, ts.createDocumentRegistry()), extra }, cached;
}
function open(root, rel) {
  let abs = resolveInside(root, rel);
  if (!fs8.existsSync(abs)) throw new Error(`File not found: ${toRel(root, abs)}`);
  let s = svc(root);
  s.ls.getProgram()?.getSourceFile(abs) || s.extra.add(abs);
  let text = fs8.readFileSync(abs, "utf8");
  return { abs, relOut: toRel(root, abs), text, s };
}
function offset(text, line, column) {
  let lines = text.split(`
`), l = Math.max(1, Math.min(lines.length, Math.floor(line) || 1)), pos = 0;
  for (let i = 0; i < l - 1; i++) pos += lines[i].length + 1;
  return pos + Math.max(0, (Math.floor(column) || 1) - 1);
}
function lineCol(text, pos) {
  let before = text.slice(0, pos);
  return { line: before.split(`
`).length, col: pos - before.lastIndexOf(`
`) };
}
function outline(root, rel) {
  let { abs, relOut, text, s } = open(root, rel), tree = s.ls.getNavigationTree(abs), out = [], walk = (n, depth) => {
    if (!(out.length >= 300)) {
      if (depth > 0 && n.spans.length) {
        let span = n.spans[0];
        out.push(`${"  ".repeat(depth - 1)}${n.kind} ${n.text} (lines ${lineCol(text, span.start).line}-${lineCol(text, span.start + span.length).line})`);
      }
      for (let c2 of n.childItems ?? []) walk(c2, depth + 1);
    }
  };
  return walk(tree, 0), out.length ? `${relOut}:
${out.join(`
`)}` : `${relOut}: no symbols found.`;
}
function locations(root, items) {
  return items?.length ? items.slice(0, 100).map((d) => {
    let { line, col } = lineCol(fs8.readFileSync(d.fileName, "utf8"), d.textSpan.start);
    return `${toRel(root, d.fileName)}:${line}:${col}`;
  }).join(`
`) : "No results.";
}
function definition(root, rel, line, column) {
  let { abs, text, s } = open(root, rel);
  return locations(root, s.ls.getDefinitionAtPosition(abs, offset(text, line, column)));
}
function references(root, rel, line, column) {
  let { abs, text, s } = open(root, rel);
  return locations(root, s.ls.getReferencesAtPosition(abs, offset(text, line, column)));
}
function rename2(root, rel, line, column, newName) {
  if (!/^[\w$]+$/.test(newName)) throw new Error("newName must be an identifier");
  let { abs, text, s } = open(root, rel), pos = offset(text, line, column), info = s.ls.getRenameInfo(abs, pos, { allowRenameOfImportPath: !1 });
  if (!info.canRename) throw new Error(`Cannot rename here: ${info.localizedErrorMessage ?? "not a renameable symbol"}`);
  let locs = s.ls.findRenameLocations(abs, pos, !1, !1, { providePrefixAndSuffixTextForRename: !1 }) ?? [];
  if (!locs.length) throw new Error("No rename locations found.");
  let byFile = /* @__PURE__ */ new Map();
  for (let l of locs) {
    let file = path9.resolve(l.fileName);
    file.includes(`${path9.sep}node_modules${path9.sep}`) || path9.relative(root, file).startsWith("..") || byFile.set(file, [...byFile.get(file) ?? [], { start: l.textSpan.start, length: l.textSpan.length }]);
  }
  let originals = /* @__PURE__ */ new Map();
  for (let [file, spans] of byFile) {
    let before = fs8.readFileSync(file, "utf8");
    originals.set(file, before);
    let content = before;
    for (let sp of spans.sort((a, b) => b.start - a.start)) content = content.slice(0, sp.start) + newName + content.slice(sp.start + sp.length);
    fs8.writeFileSync(file, content, "utf8");
  }
  let files = [...byFile.keys()].map((f) => toRel(root, f));
  return { message: `Renamed to ${newName} in ${files.length} file(s), ${locs.length} location(s):
${files.join(`
`)}`, files, originals };
}

// src/session.ts
var PARALLEL_SAFE = new Set([...READ_ONLY_TOOLS].filter((t) => !["ask_user", "switch_mode", "task_complete", "wait", "browser_open", "browser_click", "browser_type", "browser_screenshot", "browser_close", "browser_console"].includes(t)));
function isNetworkDrop(err) {
  if (err?.name === "AbortError") return !1;
  if (err instanceof ApiError) return err.status === 0;
  let msg = String(err?.message ?? err ?? "").toLowerCase(), code = String(err?.code ?? err?.cause?.code ?? "");
  return /terminated|fetch failed|socket hang up|econnreset|network|aborted|premature close/.test(msg) || /ECONNRESET|ETIMEDOUT|UND_ERR|EPIPE/.test(code);
}
var HISTORY_CHAR_BUDGET = 35e4, SUMMARIZE_AT = 22e4, Session = class _Session {
  constructor(host) {
    this.host = host;
  }
  messages = [];
  mode = "code";
  id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  createdAt = Date.now();
  busy = !1;
  controller = null;
  approveAllEdits = !1;
  approveAllCommands = !1;
  totalCostUsd = 0;
  runCostUsd = 0;
  totalTokens = 0;
  failures = /* @__PURE__ */ new Map();
  snapshots = new Snapshots();
  browser = new Browser();
  pendingScreenshots = [];
  checkpoint;
  summarizing = !1;
  get costUsd() {
    return this.totalCostUsd;
  }
  get tokens() {
    return this.totalTokens;
  }
  get hasCheckpoint() {
    return !!this.checkpoint;
  }
  get hasHistory() {
    return this.messages.length > 0;
  }
  reset() {
    this.cancel(), stopAllBackground(), this.messages = [], this.approveAllEdits = !1, this.approveAllCommands = !1, this.totalCostUsd = 0, this.totalTokens = 0, this.failures.clear(), this.snapshots.clear(), this.checkpoint = void 0, this.browser.close();
  }
  load(messages, mode, cost = 0) {
    this.reset(), this.messages = messages.map((m) => ({ ...m })), this.mode = mode, this.totalCostUsd = cost;
  }
  exportMessages() {
    return this.messages.map((m) => ({ ...m }));
  }
  changedFiles() {
    return this.snapshots.paths(this.host.root);
  }
  cancel() {
    this.controller?.abort(), stopAllBackground();
  }
  async revertFile(rel) {
    return this.snapshots.revert({ root: this.host.root, signal: new AbortController().signal }, rel);
  }
  /** What /undo will do, so the UI can ask the right question. */
  undoPlan() {
    let files = this.changedFiles();
    return files.length ? { kind: "files", files } : this.checkpoint ? { kind: "checkpoint" } : { kind: "nothing" };
  }
  /**
   * Undo: per-file restore when the task's own edits are known (precise, never touches other files);
   * the git checkpoint is the fallback for changes made by commands (e.g. a generator or `npm init`).
   */
  async revertAll() {
    let ctx = { root: this.host.root, signal: new AbortController().signal }, plan = this.undoPlan();
    if (plan.kind === "files") {
      let msg = await this.snapshots.revertAll(ctx);
      return this.host.emit({ type: "changes", files: this.changedFiles() }), msg;
    }
    if (plan.kind === "checkpoint" && this.checkpoint) {
      let msg = await restoreCheckpoint(this.host.root, this.checkpoint);
      return this.snapshots.clear(), this.host.emit({ type: "changes", files: [] }), msg;
    }
    return "Nothing to undo.";
  }
  /** Explicit whole-workspace rollback to the checkpoint taken when the session started. */
  async restoreCheckpointNow() {
    if (!this.checkpoint) throw new Error("No git checkpoint for this session (not a git repo, or gitCheckpoints is off).");
    let msg = await restoreCheckpoint(this.host.root, this.checkpoint);
    return this.snapshots.clear(), this.host.emit({ type: "changes", files: [] }), msg;
  }
  async run(text, images = []) {
    if (this.busy) return;
    let key = await this.host.getKey();
    if (!key) {
      reportError({ level: "warn", code: "no_key", message: "A task was started without an API key", where: "signin.key" }), this.host.emit({ type: "error", message: "Add your IQ Son API key first (run /key).", status: 401 });
      return;
    }
    this.busy = !0, this.runCostUsd = 0, this.controller = new AbortController();
    let signal = this.controller.signal, ctx = { root: this.host.root, signal }, settings = this.host.settings();
    try {
      let tree = await listFiles(ctx, ".", !1).catch(() => "(could not list files)"), instructions = [settings.instructions, await this.host.projectInstructions().catch(() => "")].filter((s) => s.trim()).join(`

`), template = await this.host.prompt(key, signal).catch(() => DEFAULT_PROMPT);
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      let system = {
        role: "system",
        content: buildSystemPrompt(this.mode, this.host.workspaceName, tree, this.host.platform, instructions, template)
      };
      this.messages.length === 0 ? (this.messages.push(system), settings.gitCheckpoints && (this.checkpoint = await createCheckpoint(this.host.root).catch(() => {
      }))) : this.messages[0] = system;
      let content = images.length ? [{ type: "text", text }, ...images.map((url) => ({ type: "image_url", image_url: { url } }))] : text;
      this.messages.push({ role: "user", content }), this.trimHistory();
      let continuations = 0;
      for (let step = 0; step < settings.maxSteps; step++) {
        if (signal.aborted) throw new DOMException("Aborted", "AbortError");
        if (settings.maxCostPerTask > 0 && this.runCostUsd >= settings.maxCostPerTask) {
          reportError({ level: "warn", code: "cost_limit", message: "The task stopped at the user's cost limit", where: "agent.limit", context: { limit: settings.maxCostPerTask, step } }), this.host.emit({
            type: "error",
            message: `Cost limit reached (\u2248 $${this.totalCostUsd.toFixed(2)} of $${settings.maxCostPerTask}). Raise it with "/set maxCostPerTask 5" or send a message to continue.`
          }), this.host.emit({ type: "done", reason: "maxSteps" });
          return;
        }
        if (await this.summarizeIfNeeded(key, signal, settings), this.pendingScreenshots.length) {
          let shots = this.pendingScreenshots.splice(0);
          this.messages.push({
            role: "user",
            content: [{ type: "text", text: "(Image(s) you requested \u2014 screenshot or read_image:)" }, ...shots.map((url) => ({ type: "image_url", image_url: { url } }))]
          });
        }
        this.host.emit({ type: "progress", step: step + 1, maxSteps: settings.maxSteps, tokens: this.totalTokens, totalCostUsd: this.totalCostUsd });
        let tools = toolsForMode(this.mode), sys = this.messages[0];
        sys.role === "system" && (this.messages[0] = { role: "system", content: replaceModeLine(sys.content, this.mode) });
        let { text: reply, calls, finishReason } = await this.streamOnce(key, tools, signal, settings);
        calls.forEach((c2, i) => {
          c2.id || (c2.id = `call_${Date.now().toString(36)}_${step}_${i}`);
          try {
            JSON.parse(c2.function.arguments || "{}");
          } catch {
            c2.function.arguments = "{}", c2.__truncated = !0;
          }
        });
        let empty = !reply.trim() && !calls.length;
        if (empty || this.messages.push({ role: "assistant", content: reply || null, ...calls.length ? { tool_calls: calls } : {} }), !calls.length) {
          if (finishReason === "length" && continuations < 2) {
            continuations++, this.messages.push({
              role: "user",
              content: empty ? "(Your reply came back empty: the output limit was used up before you wrote anything. Think briefly and act now: call a tool or write the reply, in small steps.)" : "(Your reply was cut off by the output limit. Continue exactly where you stopped, without repeating.)"
            });
            continue;
          }
          this.host.emit({ type: "done", reason: "answered" });
          return;
        }
        let allParallel = calls.length > 1 && calls.every((c2) => PARALLEL_SAFE.has(c2.function.name)), outcomes = allParallel ? (await Promise.allSettled(calls.map((call) => this.executeTool(ctx, call, settings)))).map(
          (r) => r.status === "fulfilled" ? r.value : { content: `Error: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}` }
        ) : [];
        if (allParallel && signal.aborted) throw new DOMException("Aborted", "AbortError");
        for (let i = 0; i < calls.length; i++) {
          if (signal.aborted) throw new DOMException("Aborted", "AbortError");
          let call = calls[i], outcome = allParallel ? outcomes[i] : await this.executeTool(ctx, call, settings);
          if (this.messages.push({ role: "tool", tool_call_id: call.id, content: outcome.content }), this.trimHistory(), outcome.finished) {
            this.host.emit({ type: "done", reason: "complete", summary: outcome.summary });
            return;
          }
        }
      }
      reportError({ level: "warn", code: "max_steps", message: `The task stopped after ${settings.maxSteps} steps`, where: "agent.limit" }), this.host.emit({ type: "error", message: `Stopped after ${settings.maxSteps} steps. Send a follow-up message to continue.` }), this.host.emit({ type: "done", reason: "maxSteps" });
    } catch (err) {
      this.closeUnansweredToolCalls(), err?.name === "AbortError" ? (this.messages.push({ role: "user", content: "(The user stopped the task here.)" }), this.host.emit({ type: "done", reason: "stopped" })) : (reportException("agent.loop", err), this.host.emit({ type: "error", message: err instanceof Error ? err.message : String(err), status: err instanceof ApiError ? err.status : void 0 }), this.host.emit({ type: "done", reason: "error" }));
    } finally {
      this.busy = !1, this.controller = null;
    }
  }
  async streamOnce(key, tools, signal, s) {
    let text = "", calls = [], finishReason = null, started = !1, retries = 0, drops = 0;
    for (; ; ) {
      let continuation = drops > 0, before = text;
      try {
        for await (let ev of streamChat({
          key,
          messages: this.messages,
          tools,
          signal,
          maxTokens: s.maxOutputTokens,
          reasoning: s.reasoning,
          webSearch: s.webSearch,
          temperature: s.temperature
        }))
          if (ev.type === "text")
            started || (started = !0, this.host.emit({ type: "assistantStart" })), text += ev.delta, this.host.emit({ type: "assistantDelta", text: ev.delta });
          else if (ev.type === "tool_calls") calls = ev.calls;
          else if (ev.type === "done") finishReason = ev.finishReason;
          else if (ev.type === "usage") {
            let cost = estimateCostUsd(ev.usage);
            this.totalCostUsd += cost, this.runCostUsd += cost, this.totalTokens += ev.usage.prompt_tokens + ev.usage.completion_tokens, this.host.emit({ type: "usage", usage: ev.usage, costUsd: cost, totalCostUsd: this.totalCostUsd });
          }
        continuation && this.popContinuationScaffold();
        break;
      } catch (err) {
        if (signal.aborted)
          throw continuation && this.popContinuationScaffold(), err;
        if (err instanceof ApiError && err.status === 429 && retries < 3 && !started) {
          retries++, await new Promise((r) => setTimeout(r, 2e3 * retries));
          continue;
        }
        if (isNetworkDrop(err) && drops < 3) {
          drops++;
          let partial = text.slice(before.length);
          this.host.emit({ type: "info", message: `Connection dropped, reconnecting (${drops}/3)\u2026` }), await new Promise((r) => setTimeout(r, 1500 * drops)), continuation && this.popContinuationScaffold(), text && (this.messages.push({ role: "assistant", content: text }), this.messages.push({ role: "user", content: "(The connection dropped while you were replying. Continue exactly where you stopped, without repeating anything.)" })), calls = [];
          continue;
        }
        throw err;
      }
    }
    return started && this.host.emit({ type: "assistantEnd", text }), { text, calls, finishReason };
  }
  /** Remove the temporary assistant+user pair added for a reconnect; the caller records the full reply. */
  popContinuationScaffold() {
    let n = this.messages.length;
    if (n >= 2 && this.messages[n - 1].role === "user" && this.messages[n - 2].role === "assistant") {
      let u = this.messages[n - 1];
      typeof u.content == "string" && u.content.startsWith("(The connection dropped") && this.messages.splice(n - 2, 2);
    }
  }
  planOnly(tool) {
    throw this.host.emit({ type: "needCode", tool }), new Error("You are in PLAN mode, so this action was not performed. Call switch_mode('code') if the user asked you to do it, or tell them to type /code and say 'go'.");
  }
  async executeTool(ctx, call, s) {
    let name = call.function.name, args = {};
    try {
      if (call.__truncated) throw new Error("truncated");
      let parsed = call.function.arguments ? JSON.parse(call.function.arguments) : {};
      args = parsed && typeof parsed == "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return reportToolResult(name, { code: "truncated", message: "The tool call was cut off or its arguments are not valid JSON", detail: `arguments: ${call.function.arguments?.length ?? 0} chars` }), {
        content: "Error: the tool call was cut off before it was complete (the reply hit the output limit). Write large files in smaller pieces: create the file with write_file containing the first part, then extend it with apply_patch. Keep each call under a few hundred lines."
      };
    }
    if (name === "task_complete") return { content: "ok", finished: !0, summary: String(args.summary ?? "Done.") };
    let label = describeCall(name, args);
    this.host.emit({ type: "toolStart", id: call.id, name, label });
    let end = (summary = "", ok = !0) => this.host.emit({ type: "toolEnd", id: call.id, ok, summary }), lines = (t) => t.split(`
`).length;
    try {
      switch (name) {
        case "list_files": {
          let out = await listFiles(ctx, String(args.path ?? "."), args.recursive === !0);
          return end(`${lines(out)} entries`), { content: out };
        }
        case "read_file": {
          let out = await readFile2(ctx, String(args.path ?? ""));
          return end(`${lines(out)} lines`), { content: out };
        }
        case "read_lines": {
          let out = await readLines(ctx, String(args.path ?? ""), Number(args.start), Number(args.end));
          return end(), { content: out };
        }
        case "search": {
          let out = await searchText(ctx, String(args.query ?? ""), args.glob ? String(args.glob) : void 0);
          return end(out.startsWith("No matches") ? "no matches" : `${lines(out)} matches`), { content: out };
        }
        case "grep": {
          let out = await grep(ctx, String(args.pattern ?? ""), args.glob ? String(args.glob) : void 0, args.caseSensitive === !0, Math.min(500, Number(args.maxResults) || 200));
          return end(out.startsWith("No matches") ? "no matches" : `${lines(out)} lines`), { content: out };
        }
        case "detect_project":
          return end(), { content: formatProject(detectProject(ctx.root)) };
        case "write_file":
        case "apply_patch":
        case "multi_edit": {
          this.mode === "plan" && this.planOnly(name);
          let edit = name === "multi_edit" ? await prepareMultiEdit(ctx, String(args.path ?? ""), Array.isArray(args.edits) ? args.edits : []) : await prepareEdit(ctx, name, args), diff = compactDiff(lineDiff(edit.before, edit.after)), { added, removed } = diffStats(diff);
          end(edit.isNew ? "new file" : `+${added} \u2212${removed}`);
          let emitEdit = (status) => this.host.emit({ type: "edit", id: call.id, path: edit.path, isNew: edit.isNew, diff, added, removed, status });
          emitEdit("pending");
          let decision = "yes";
          if (!s.autoApproveEdits && !this.approveAllEdits) {
            if (decision = await this.host.askApproval("edit", call.id), ctx.signal.aborted) throw new DOMException("Aborted", "AbortError");
            decision === "all" && (this.approveAllEdits = !0);
          }
          return decision === "no" ? (emitEdit("rejected"), { content: `The user rejected this edit to ${edit.path}. Ask what they want instead or take a different approach.` }) : (await writeEdit(edit), this.snapshots.remember(edit.absolute, edit.isNew ? null : edit.before), emitEdit("applied"), this.host.emit({ type: "changes", files: this.changedFiles() }), { content: name === "multi_edit" ? `Applied ${args.edits.length} edit(s) to ${edit.path}.` : `${edit.isNew ? "Created" : "Updated"} ${edit.path}.` });
        }
        case "run_command": {
          this.mode === "plan" && this.planOnly(name);
          let command = String(args.command ?? "").trim();
          if (!command) throw new Error("command is empty");
          end(), this.host.emit({ type: "command", id: call.id, command, status: "pending" });
          let decision = "yes";
          if (!s.autoApproveCommands && !this.approveAllCommands) {
            if (decision = await this.host.askApproval("command", call.id), ctx.signal.aborted) throw new DOMException("Aborted", "AbortError");
            decision === "all" && (this.approveAllCommands = !0);
          }
          if (decision === "no")
            return this.host.emit({ type: "command", id: call.id, command, status: "skipped" }), { content: "The user declined to run this command. Continue without it or explain what it was needed for." };
          this.host.emit({ type: "command", id: call.id, command, status: "running" });
          let cwd = args.cwd ? resolveInside(ctx.root, String(args.cwd)) : ctx.root, timeoutMs = Math.min(600, Math.max(1, Number(args.timeoutSeconds) || 20)) * 1e3, { output, exitCode } = await runCommand({ ...ctx, root: cwd }, command, timeoutMs, (chunk) => this.host.emit({ type: "commandOutput", id: call.id, chunk }));
          this.host.emit({ type: "command", id: call.id, command, status: "ran", output, exitCode: exitCode ?? void 0 });
          let hint = "";
          if (exitCode !== null && exitCode !== 0) {
            reportToolResult(name, { code: `exit ${exitCode}`, message: `Command exited with code ${exitCode}`, detail: output, args });
            let n = (this.failures.get(command) ?? 0) + 1;
            this.failures.set(command, n), n >= 3 && (hint = `

This exact command has now failed 3 times. Stop retrying it. Explain the root cause to the user in plain words and ask how they want to proceed, then call task_complete.`);
          } else this.failures.delete(command);
          return { content: `${exitCode === null ? "still running" : `exit code ${exitCode}`}
${output}${hint}` };
        }
        case "run_in_background": {
          this.mode === "plan" && this.planOnly(name);
          let command = String(args.command ?? "").trim();
          if (!command) throw new Error("command is empty");
          this.host.emit({ type: "command", id: call.id, command, status: "pending" });
          let decision = "yes";
          if (!s.autoApproveCommands && !this.approveAllCommands) {
            if (decision = await this.host.askApproval("command", call.id), ctx.signal.aborted) throw new DOMException("Aborted", "AbortError");
            decision === "all" && (this.approveAllCommands = !0);
          }
          if (decision === "no")
            return this.host.emit({ type: "command", id: call.id, command, status: "skipped" }), { content: "The user declined to run this command." };
          let out = await runInBackground(ctx, command, args.name ? String(args.name).slice(0, 40) : void 0);
          return end("started"), { content: out };
        }
        case "run_tests": {
          this.mode === "plan" && this.planOnly(name);
          let command = testCommandFor(ctx.root, args.filter ? String(args.filter) : void 0, args.command ? String(args.command) : void 0);
          end(), this.host.emit({ type: "command", id: call.id, command, status: "running" });
          let { output, exitCode } = await runCommand(ctx, command, 10 * 60 * 1e3, (chunk) => this.host.emit({ type: "commandOutput", id: call.id, chunk }));
          return this.host.emit({ type: "command", id: call.id, command, status: "ran", output, exitCode: exitCode ?? void 0 }), exitCode !== null && exitCode !== 0 && reportToolResult(name, { code: `exit ${exitCode}`, message: `Tests exited with code ${exitCode}`, detail: output, args: { ...args, command } }), { content: `${command}
exit code ${exitCode ?? "(still running)"}
${output}` };
        }
        case "list_processes":
          return end(), { content: listProcesses() };
        case "read_process_output":
          return end(), { content: readProcessOutput(Number(args.pid)) };
        case "stop_process": {
          this.mode === "plan" && this.planOnly(name);
          let out = stopProcess(Number(args.pid));
          return end(), { content: out };
        }
        case "kill_port": {
          this.mode === "plan" && this.planOnly(name);
          let out = await killPort(ctx, Number(args.port));
          return end(), { content: out };
        }
        case "wait": {
          let out = await wait(Number(args.seconds), ctx.signal);
          return end(), { content: out };
        }
        case "env_info": {
          let out = await envInfo(ctx);
          return end(), { content: out };
        }
        case "fetch_url": {
          let out = await fetchUrl(ctx, String(args.url ?? ""));
          return end(`${out.length} chars`), { content: out };
        }
        case "http_request": {
          let out = await httpRequest(ctx, String(args.method ?? "GET"), String(args.url ?? ""), args.headers ?? void 0, args.body === void 0 ? void 0 : String(args.body));
          return end(), { content: out };
        }
        case "open_in_browser": {
          let out = await openInBrowser(String(args.url ?? ""));
          return end(), { content: out };
        }
        case "browser_open": {
          let out = await this.browser.open(String(args.url ?? ""));
          return end(), { content: out };
        }
        case "browser_screenshot": {
          let dataUrl = await this.browser.screenshot(args.fullPage === !0);
          return this.pendingScreenshots.push(dataUrl), this.host.emit({ type: "screenshot", id: call.id, dataUrl }), end(), { content: "Screenshot taken; you will see it in the next message." };
        }
        case "browser_click": {
          let out = await this.browser.click(String(args.selector ?? ""));
          return end(), { content: out };
        }
        case "browser_type": {
          let out = await this.browser.type(String(args.selector ?? ""), String(args.text ?? ""), args.enter === !0);
          return end(), { content: out };
        }
        case "browser_console":
          return end(), { content: this.browser.console() };
        case "browser_close": {
          let out = await this.browser.close();
          return end(), { content: out };
        }
        case "browser_evaluate": {
          let out = await this.browser.evaluate(String(args.expression ?? ""));
          return end(), { content: out };
        }
        case "browser_wait": {
          let out = await this.browser.wait(args.selector ? String(args.selector) : void 0, Number(args.seconds) || 10);
          return end(), { content: out };
        }
        case "glob": {
          let out = await globFiles(ctx, String(args.pattern ?? ""), Math.min(500, Number(args.maxResults) || 200));
          return end(out.startsWith("No files") ? "none" : `${out.split(`
`).length} files`), { content: out };
        }
        case "read_image": {
          let dataUrl = await readImage(ctx, String(args.path ?? ""));
          return this.pendingScreenshots.push(dataUrl), end("attached"), { content: "Image attached; you will see it in the next message." };
        }
        case "append_file": {
          this.mode === "plan" && this.planOnly(name);
          let edit = await appendFile(ctx, String(args.path ?? ""), String(args.content ?? "")), diff = compactDiff(lineDiff(edit.before, edit.after)), { added, removed } = diffStats(diff);
          end(edit.isNew ? "new file" : `+${added}`);
          let emitEdit = (status) => this.host.emit({ type: "edit", id: call.id, path: edit.path, isNew: edit.isNew, diff, added, removed, status });
          emitEdit("pending");
          let decision = "yes";
          if (!s.autoApproveEdits && !this.approveAllEdits) {
            if (decision = await this.host.askApproval("edit", call.id), ctx.signal.aborted) throw new DOMException("Aborted", "AbortError");
            decision === "all" && (this.approveAllEdits = !0);
          }
          return decision === "no" ? (emitEdit("rejected"), { content: `The user rejected this append to ${edit.path}.` }) : (await writeEdit(edit), this.snapshots.remember(edit.absolute, edit.isNew ? null : edit.before), emitEdit("applied"), this.host.emit({ type: "changes", files: this.changedFiles() }), { content: `Appended to ${edit.path}.` });
        }
        case "git_push": {
          this.mode === "plan" && this.planOnly(name), this.host.emit({ type: "command", id: call.id, command: `git push ${String(args.remote || "origin")}`, status: "pending" });
          let decision = "yes";
          if (!s.autoApproveCommands && !this.approveAllCommands) {
            if (decision = await this.host.askApproval("command", call.id), ctx.signal.aborted) throw new DOMException("Aborted", "AbortError");
            decision === "all" && (this.approveAllCommands = !0);
          }
          if (decision === "no")
            return this.host.emit({ type: "command", id: call.id, command: "git push", status: "skipped" }), { content: "The user declined to push." };
          let out = await gitPush(ctx, args.remote ? String(args.remote) : "origin");
          return end("pushed"), { content: out };
        }
        case "git_status":
        case "git_diff":
        case "git_commit": {
          if (name === "git_commit" && this.mode === "plan") throw new Error("Commits are disabled in Plan mode.");
          let out = await gitSimple(ctx, name, args);
          return end(), { content: out };
        }
        case "git_log": {
          let out = await gitLog(ctx, Number(args.count) || 15, args.path ? String(args.path) : void 0);
          return end(), { content: out };
        }
        case "git_branch": {
          args.name && this.mode === "plan" && this.planOnly(name);
          let out = await gitBranch(ctx, args.name ? String(args.name) : void 0);
          return end(), { content: out };
        }
        case "git_stash": {
          this.mode === "plan" && this.planOnly(name);
          let out = await gitStash(ctx, String(args.action ?? "list"));
          return end(), { content: out };
        }
        case "delete_file": {
          this.mode === "plan" && this.planOnly(name);
          let out = await deleteFile(ctx, String(args.path ?? ""), this.snapshots);
          return this.host.emit({ type: "changes", files: this.changedFiles() }), end(), { content: out };
        }
        case "move_file": {
          this.mode === "plan" && this.planOnly(name);
          let out = await moveFile(ctx, String(args.from ?? ""), String(args.to ?? ""), this.snapshots);
          return this.host.emit({ type: "changes", files: this.changedFiles() }), end(), { content: out };
        }
        case "create_directory": {
          this.mode === "plan" && this.planOnly(name);
          let out = await createDirectory(ctx, String(args.path ?? ""));
          return end(), { content: out };
        }
        case "format_file": {
          this.mode === "plan" && this.planOnly(name);
          let out = await formatFile(ctx, String(args.path ?? ""));
          return end(), { content: out };
        }
        case "get_diagnostics": {
          let out = await collectDiagnostics(ctx, args.path ? String(args.path) : void 0), first = out.split(`

`)[1]?.split(`
`)[0] ?? "";
          return end(first.startsWith("No errors") ? "clean" : first), { content: out };
        }
        case "outline": {
          let out = outline(ctx.root, String(args.path ?? ""));
          return end(`${out.split(`
`).length - 1} symbols`), { content: out };
        }
        case "go_to_definition": {
          let out = definition(ctx.root, String(args.path ?? ""), Number(args.line), Number(args.column));
          return end(), { content: out };
        }
        case "find_references": {
          let out = references(ctx.root, String(args.path ?? ""), Number(args.line), Number(args.column));
          return end(out === "No results." ? "none" : `${out.split(`
`).length} refs`), { content: out };
        }
        case "rename_symbol": {
          this.mode === "plan" && this.planOnly(name);
          let r = rename2(ctx.root, String(args.path ?? ""), Number(args.line), Number(args.column), String(args.newName ?? ""));
          for (let [abs, before] of r.originals) this.snapshots.remember(abs, before);
          return this.host.emit({ type: "changes", files: this.changedFiles() }), end(`${r.files.length} files`), { content: r.message };
        }
        case "revert_file": {
          this.mode === "plan" && this.planOnly(name);
          let out = await this.snapshots.revert(ctx, String(args.path ?? ""));
          return this.host.emit({ type: "changes", files: this.changedFiles() }), end(), { content: out };
        }
        case "remember": {
          let out = await remember(ctx.root, String(args.note ?? ""));
          return end(), { content: out };
        }
        case "ask_user": {
          let question = String(args.question ?? "").trim(), options = (Array.isArray(args.options) ? args.options : []).map((o) => String(o).trim()).filter(Boolean).slice(0, 4);
          if (!question) throw new Error("question is empty");
          end("waiting for the user"), this.host.emit({ type: "question", id: call.id, question, options });
          let answer = await this.host.askQuestion(call.id, question, options);
          return { content: answer ? `The user answered: ${answer}` : "The user did not answer. Choose the safest option yourself and continue." };
        }
        case "switch_mode": {
          let mode = args.mode === "plan" ? "plan" : "code";
          return this.mode = mode, this.host.emit({ type: "modeChanged", mode }), end(mode.toUpperCase()), { content: `Mode is now ${mode.toUpperCase()}. ${mode === "code" ? "You can edit files and run commands now; carry out the plan." : "Read-only from here."}` };
        }
        default:
          throw new Error(`Unknown tool ${name}`);
      }
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      reportToolFailure(name, err, args);
      let message = err instanceof Error ? err.message : String(err);
      return end(message, !1), { content: `Error: ${message}` };
    }
  }
  static size(content) {
    return content ? typeof content == "string" ? content.length : content.reduce((n, p) => n + (p.type === "text" ? p.text.length : 2e3), 0) : 0;
  }
  /** Size of a whole message, including tool-call arguments (write_file payloads live there). */
  static msgSize(m) {
    let n = _Session.size(m.content);
    if (m.role === "assistant" && m.tool_calls) for (let t of m.tool_calls) n += t.function.arguments.length;
    return n;
  }
  async summarizeIfNeeded(key, signal, s) {
    if (!(this.messages.reduce((n, m) => n + _Session.msgSize(m), 0) < SUMMARIZE_AT || this.summarizing || this.messages.length < 14)) {
      this.summarizing = !0;
      try {
        let cut = this.messages.length - 8;
        for (; cut > 1 && this.messages[cut].role === "tool"; ) cut--;
        let log = this.messages.slice(1, cut).map((m) => {
          let c2 = typeof m.content == "string" ? m.content : Array.isArray(m.content) ? m.content.map((p) => p.type === "text" ? p.text : "[image]").join(" ") : "", calls = m.role === "assistant" && m.tool_calls ? ` [calls: ${m.tool_calls.map((t) => `${t.function.name}(${t.function.arguments.slice(0, 120)})`).join("; ")}]` : "";
          return `${m.role.toUpperCase()}: ${c2}${calls}`.slice(0, 4e3);
        }).join(`
`), summary = "";
        for await (let ev of streamChat({
          key,
          signal,
          maxTokens: 1500,
          temperature: 0,
          messages: [
            {
              role: "system",
              content: "You compress an AI coding agent's work log. Output a concise structured summary with these headings: Task, Done so far (files changed + what), Findings (facts learned about the codebase), Open items / next steps, Decisions and user preferences. Keep exact file paths, commands and error messages. No preamble."
            },
            { role: "user", content: log.slice(-12e4) }
          ]
        }))
          ev.type === "text" && (summary += ev.delta);
        if (!summary.trim()) return;
        this.messages = [
          this.messages[0],
          { role: "user", content: `(Summary of the earlier part of this task; the detailed log was compressed to save context.)

${summary.trim()}` },
          { role: "assistant", content: "Understood. Continuing from the summary." },
          ...this.messages.slice(cut)
        ], this.host.emit({ type: "info", message: "Compressed earlier context to save tokens." }), this.host.emit({ type: "progress", step: 0, maxSteps: s.maxSteps, tokens: this.totalTokens, totalCostUsd: this.totalCostUsd });
      } catch {
      } finally {
        this.summarizing = !1;
      }
    }
  }
  closeUnansweredToolCalls() {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      let m = this.messages[i];
      if (m.role !== "assistant") continue;
      let answered = new Set(this.messages.slice(i + 1).filter((x) => x.role === "tool").map((x) => x.tool_call_id));
      for (let call of m.tool_calls ?? [])
        answered.has(call.id) || this.messages.splice(i + 1, 0, { role: "tool", tool_call_id: call.id, content: "(cancelled before it ran)" });
      break;
    }
  }
  trimHistory() {
    let lastUser = [...this.messages].reverse().find((m) => m.role === "user");
    for (let m of this.messages)
      m.role === "user" && m !== lastUser && Array.isArray(m.content) && (m.content = m.content.map((p) => p.type === "text" ? p.text : "[image was attached here]").join(`
`));
    let total = this.messages.reduce((n, m) => n + _Session.msgSize(m), 0);
    for (let i = 1; total > HISTORY_CHAR_BUDGET && i < this.messages.length - 2; i++) {
      let m = this.messages[i];
      if (m.role === "tool" && typeof m.content == "string" && m.content.length > 500)
        total -= m.content.length - 80, m.content = "(older tool output trimmed to save context; read the file again if needed)";
      else if (m.role === "assistant" && m.tool_calls) {
        for (let t of m.tool_calls)
          if (!(t.function.arguments.length <= 500))
            try {
              let a = JSON.parse(t.function.arguments), kept = { ...a, ...a.content !== void 0 ? { content: "(trimmed)" } : {}, ...a.edits !== void 0 ? { edits: "(trimmed)" } : {}, ...a.replace !== void 0 ? { replace: "(trimmed)" } : {} }, s = JSON.stringify(kept);
              total -= t.function.arguments.length - s.length, t.function.arguments = s;
            } catch {
            }
      }
    }
  }
};

// src/update.ts
var fs9 = __toESM(require("fs")), path10 = __toESM(require("path")), import_child_process5 = require("child_process");
var PACKAGE_NAME = brand.packageName, DOWNLOADS_URL = env("DOWNLOADS_URL")?.replace(/\/+$/, "") || `${HOME_URL}/downloads`, REGISTRY_URL = env("NPM_REGISTRY")?.replace(/\/+$/, "") || "https://registry.npmjs.org", MANIFEST = brand.manifest, CHECK_EVERY_MS = 24 * 60 * 60 * 1e3, STAMP = path10.join(CONFIG_DIR, "update-check.json");
function cmpSemver(a, b) {
  let pa = a.split(".").map((n) => parseInt(n, 10) || 0), pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}
async function getJson2(url, timeoutMs) {
  let ac = new AbortController(), t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    let res = await fetch(url, { signal: ac.signal, headers: { "Cache-Control": "no-cache", Accept: "application/json" } });
    return res.ok ? await res.json() : (reportError({ level: "warn", code: res.status, message: `Update check answered HTTP ${res.status}`, where: "update.check", context: { url } }), null);
  } catch (err) {
    return reportError({ level: "warn", code: err?.cause?.code || (ac.signal.aborted ? "timeout" : err?.name || "network"), message: ac.signal.aborted ? "Update check timed out" : `Update check failed: ${err?.message ?? err}`, where: "update.check", context: { url } }), null;
  } finally {
    clearTimeout(t);
  }
}
async function fromNpm(timeoutMs) {
  let j = await getJson2(`${REGISTRY_URL}/${PACKAGE_NAME}/latest`, timeoutMs);
  return typeof j?.version == "string" ? { version: j.version, source: "npm" } : null;
}
async function fromSite(timeoutMs) {
  let j = await getJson2(`${DOWNLOADS_URL}/${MANIFEST}`, timeoutMs);
  return typeof j?.version == "string" && typeof j?.file == "string" ? { version: j.version, source: "site", file: j.file } : null;
}
async function fetchManifest(timeoutMs = 5e3) {
  let [npm, site] = await Promise.all([fromNpm(timeoutMs), fromSite(timeoutMs)]);
  return npm && site ? cmpSemver(site.version, npm.version) > 0 ? site : npm : npm ?? site;
}
async function checkForUpdate(current, force = !1) {
  if (!force)
    try {
      let stamp = JSON.parse(fs9.readFileSync(STAMP, "utf8"));
      if (Date.now() - Number(stamp.at) < CHECK_EVERY_MS)
        return stamp.latest && cmpSemver(stamp.latest, current) > 0 ? { version: stamp.latest, source: stamp.source ?? "npm", file: stamp.file } : null;
    } catch {
    }
  let m = await fetchManifest();
  try {
    fs9.mkdirSync(CONFIG_DIR, { recursive: !0 }), fs9.writeFileSync(STAMP, JSON.stringify({ at: Date.now(), latest: m?.version ?? null, source: m?.source ?? null, file: m?.file ?? null }), "utf8");
  } catch {
  }
  return m && cmpSemver(m.version, current) > 0 ? m : null;
}
function installSpec(m) {
  if (m.source === "npm") return `${PACKAGE_NAME}@${m.version}`;
  let f = m.file ?? brand.tarball;
  return /^https?:\/\//i.test(f) ? f : `${DOWNLOADS_URL}/${f}`;
}
function selfUpdate(m, silent = !1) {
  let spec = installSpec(m), [cmd, args] = process.platform === "win32" ? [process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", `npm install -g ${spec}${silent ? " --no-fund --no-audit --loglevel=error" : ""}`]] : ["npm", ["install", "-g", spec, ...silent ? ["--no-fund", "--no-audit", "--loglevel=error"] : []]];
  return new Promise((resolve5) => {
    let child = (0, import_child_process5.spawn)(cmd, args, { stdio: silent ? "ignore" : "inherit", windowsHide: !0 });
    child.on("error", () => resolve5(127)), child.on("close", (code) => resolve5(code ?? 1));
  });
}
var AUTO_STAMP = path10.join(CONFIG_DIR, "auto-update.json");
function readStamp() {
  try {
    return JSON.parse(fs9.readFileSync(AUTO_STAMP, "utf8"));
  } catch {
    return;
  }
}
function writeStamp(s) {
  try {
    fs9.mkdirSync(CONFIG_DIR, { recursive: !0 }), fs9.writeFileSync(AUTO_STAMP, JSON.stringify(s), "utf8");
  } catch {
  }
}
function autoUpdateInBackground(current, m) {
  let stamp = readStamp();
  if (stamp?.version === m.version && Date.now() - stamp.at < CHECK_EVERY_MS) return "skipped";
  writeStamp({ version: m.version, at: Date.now(), from: current });
  let spec = installSpec(m), [cmd, args] = process.platform === "win32" ? [process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", `npm install -g ${spec} --no-fund --no-audit --loglevel=error`]] : ["npm", ["install", "-g", spec, "--no-fund", "--no-audit", "--loglevel=error"]];
  try {
    let child = (0, import_child_process5.spawn)(cmd, args, { stdio: "ignore", detached: !0, windowsHide: !0 });
    return child.on("error", () => {
    }), child.unref(), "started";
  } catch {
    return "skipped";
  }
}
function justUpdatedNotice(current) {
  let stamp = readStamp();
  return !stamp || stamp.announced || stamp.version !== current ? null : (writeStamp({ ...stamp, announced: !0 }), `Updated to ${current} (from ${stamp.from}) in the background.`);
}

// src/commands.ts
var fs10 = __toESM(require("fs")), path11 = __toESM(require("path"));
var COMMANDS = [
  { name: "help", hint: "show all commands", aliases: ["?"] },
  { name: "plan", hint: "PLAN mode: read-only, produces a numbered plan" },
  { name: "code", hint: "CODE mode: can edit files and run commands" },
  { name: "auto", args: "on|off", hint: "auto-approve edits and commands (saved)" },
  { name: "new", hint: "start a fresh task (previous one goes to /history)", aliases: ["clear"] },
  { name: "history", hint: "list recent tasks in this folder" },
  { name: "resume", args: "<n>", hint: "open a task from /history" },
  { name: "delete", args: "<n>", hint: "remove a task from /history" },
  { name: "changes", hint: "files changed in this task" },
  { name: "undo", args: "[all]", hint: "revert edited files; 'all' rolls back to the git checkpoint" },
  { name: "revert", args: "<file>", hint: "revert one file" },
  { name: "cost", hint: "tokens and estimated cost so far" },
  { name: "wallet", hint: "IQ Son wallet balance" },
  ...brand.fixedModel === null ? [{ name: "model", args: "[n]", hint: "list the models, or pick one" }] : [],
  { name: "key", hint: "set or replace the API key" },
  { name: "settings", hint: "list settings" },
  { name: "set", args: "<key> <value>", hint: "change a setting, e.g. /set reasoning high" },
  { name: "update", hint: "install the latest version now" },
  { name: "exit", hint: "quit", aliases: ["quit", "q"] }
];
function commandMenu(filter = "", color, dim) {
  let f = filter.replace(/^\//, "").toLowerCase(), rows = COMMANDS.filter((c2) => !f || c2.name.startsWith(f) || c2.aliases?.some((a) => a.startsWith(f)));
  if (!rows.length) return dim(`  no command matches /${f}`);
  let width2 = Math.max(...rows.map((c2) => c2.name.length + (c2.args ? c2.args.length + 1 : 0))) + 2;
  return rows.map((c2) => {
    let left = `/${c2.name}${c2.args ? ` ${c2.args}` : ""}`;
    return `  ${color(left.padEnd(width2))}${dim(c2.hint)}`;
  }).join(`
`);
}
function commandNames() {
  return COMMANDS.flatMap((c2) => [c2.name, ...c2.aliases ?? []]).map((n) => `/${n}`);
}
function completeFiles(root, partial, limit = 12) {
  let q = partial.replace(/\\/g, "/").replace(/^\.\//, ""), dir = q.includes("/") ? q.slice(0, q.lastIndexOf("/") + 1) : "", base = q.slice(dir.length).toLowerCase(), abs = path11.join(root, dir), entries;
  try {
    entries = fs10.readdirSync(abs, { withFileTypes: !0 });
  } catch {
    return [];
  }
  return entries.filter((e) => e.name.toLowerCase().startsWith(base) && !(e.isDirectory() && isSkippedDir(e.name))).sort((a, b) => a.isDirectory() === b.isDirectory() ? a.name.localeCompare(b.name) : a.isDirectory() ? -1 : 1).slice(0, limit).map((e) => `${dir}${e.name}${e.isDirectory() ? "/" : ""}`);
}
function makeCompleter(root) {
  return (line) => {
    if (line.startsWith("/") && !line.includes(" ")) {
      let hits = commandNames().filter((n) => n.startsWith(line.toLowerCase()));
      return [hits.length ? hits : commandNames(), line];
    }
    let m = /(?:^|\s)@([\w./\\-]*)$/.exec(line);
    if (m) {
      let partial = m[1];
      return [completeFiles(root, partial).map((p) => `@${p}`), `@${partial}`];
    }
    return [[], line];
  };
}

// src/rtl.ts
var FORMS = {
  1569: [65152],
  1570: [65153, 65154],
  1571: [65155, 65156],
  1572: [65157, 65158],
  1573: [65159, 65160],
  1574: [65161, 65162, 65163, 65164],
  1575: [65165, 65166],
  1576: [65167, 65168, 65169, 65170],
  1577: [65171, 65172],
  1578: [65173, 65174, 65175, 65176],
  1579: [65177, 65178, 65179, 65180],
  1580: [65181, 65182, 65183, 65184],
  1581: [65185, 65186, 65187, 65188],
  1582: [65189, 65190, 65191, 65192],
  1583: [65193, 65194],
  1584: [65195, 65196],
  1585: [65197, 65198],
  1586: [65199, 65200],
  1587: [65201, 65202, 65203, 65204],
  1588: [65205, 65206, 65207, 65208],
  1589: [65209, 65210, 65211, 65212],
  1590: [65213, 65214, 65215, 65216],
  1591: [65217, 65218, 65219, 65220],
  1592: [65221, 65222, 65223, 65224],
  1593: [65225, 65226, 65227, 65228],
  1594: [65229, 65230, 65231, 65232],
  1601: [65233, 65234, 65235, 65236],
  1602: [65237, 65238, 65239, 65240],
  1603: [65241, 65242, 65243, 65244],
  1604: [65245, 65246, 65247, 65248],
  1605: [65249, 65250, 65251, 65252],
  1606: [65253, 65254, 65255, 65256],
  1607: [65257, 65258, 65259, 65260],
  1608: [65261, 65262],
  1609: [65263, 65264],
  1610: [65265, 65266, 65267, 65268],
  1662: [64342, 64343, 64344, 64345],
  // پ
  1670: [64378, 64379, 64380, 64381],
  // چ
  1688: [64394, 64395],
  // ژ
  1705: [64398, 64399, 64400, 64401],
  // ک
  1711: [64402, 64403, 64404, 64405],
  // گ
  1740: [64508, 64509, 64510, 64511]
  // ی
}, isLetter = (cp) => cp in FORMS, joinsLeft = (cp) => (FORMS[cp]?.length ?? 0) === 4, isTransparent = (cp) => cp >= 1611 && cp <= 1631 || cp === 1648 || cp === 1600;
function hasArabic(s) {
  return /[؀-ۿݐ-ݿﭐ-﷿ﹰ-ﻼ]/.test(s);
}
var isRtlChar = (cp) => cp >= 1536 && cp <= 1791 || cp >= 1872 && cp <= 1919 || cp >= 64336 && cp <= 65023 || cp >= 65136 && cp <= 65276;
function shape(s) {
  let cps = Array.from(s, (ch) => ch.codePointAt(0)), out = [], neighbour = (i, dir) => {
    for (let j = i + dir; j >= 0 && j < cps.length; j += dir) if (!isTransparent(cps[j])) return cps[j];
  };
  for (let i = 0; i < cps.length; i++) {
    let cp = cps[i], forms = FORMS[cp];
    if (!forms) {
      out.push(cp);
      continue;
    }
    let prev = neighbour(i, -1), next = neighbour(i, 1), prevJoins = prev !== void 0 && joinsLeft(prev), nextJoins = next !== void 0 && isLetter(next), form;
    forms.length === 4 ? form = prevJoins && nextJoins ? forms[3] : prevJoins ? forms[1] : nextJoins ? forms[2] : forms[0] : forms.length === 2 ? form = prevJoins ? forms[1] : forms[0] : form = forms[0], out.push(form);
  }
  return String.fromCodePoint(...out);
}
var MIRROR = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<" };
function reorder(line) {
  let chars = Array.from(line), rtl = chars.map((ch) => isRtlChar(ch.codePointAt(0))), first = rtl.indexOf(!0);
  if (first === -1) return line;
  let last = rtl.lastIndexOf(!0), trailing = /[0-9\s.,:;!?()[\]{}"'«»،؛؟…-]/, end = last;
  for (let i2 = last + 1; i2 < chars.length && trailing.test(chars[i2]); i2++) /\s/.test(chars[i2]) || (end = i2);
  for (last = end; first > 0 && /[([{"'«]/.test(chars[first - 1]); ) first--;
  let head = chars.slice(0, first).join(""), tail = chars.slice(last + 1).join(""), mid = chars.slice(first, last + 1), tokens = [], i = 0;
  for (; i < mid.length; )
    if (/[A-Za-z0-9]/.test(mid[i])) {
      let j = i;
      for (; j < mid.length && /[A-Za-z0-9_./:@#%+-]/.test(mid[j]); ) j++;
      for (; j > i + 1 && /[.:/]/.test(mid[j - 1]); ) j--;
      tokens.push(mid.slice(i, j).join("")), i = j;
    } else
      tokens.push(MIRROR[mid[i]] ?? mid[i]), i++;
  return tokens.reverse(), head + tokens.join("") + tail;
}
var ANSI = /(\x1b\[[0-9;?]*[ -/]*[@-~])/;
function fixRtl(s, shapeOnly = !1) {
  if (!hasArabic(s)) return s;
  let fix = (chunk) => shapeOnly ? shape(chunk) : reorder(shape(chunk));
  return s.split(`
`).map(
    (line) => line.split(ANSI).map((chunk) => chunk.startsWith("\x1B") ? chunk : hasArabic(chunk) ? fix(chunk) : chunk).join("")
  ).join(`
`);
}
function rtlMode(setting) {
  return setting === "on" ? "full" : setting === "off" ? "off" : setting === "shape" ? "shape" : env("RTL") === "0" ? "off" : env("RTL") === "1" ? "full" : env("RTL") === "shape" ? "shape" : process.platform === "win32" || process.env.TERM_PROGRAM === "vscode" ? "full" : "off";
}

// src/library.ts
var fs11 = __toESM(require("fs")), os4 = __toESM(require("os")), path12 = __toESM(require("path")), import_child_process6 = require("child_process");

// src/mascot.ts
var COLORS = {
  Y: [255, 216, 74],
  // bulb
  g: [185, 137, 47],
  // bulb base
  H: [168, 161, 152],
  // hair
  h: [128, 121, 113],
  // hair, shaded
  S: [253, 196, 150],
  // skin
  s: [228, 160, 114],
  // skin, shaded
  C: [247, 162, 136],
  // cheek
  R: [205, 138, 92],
  // glasses: a faint round frame
  e: [140, 84, 44],
  // lash of a closed eye
  W: [255, 255, 255],
  // eye
  B: [38, 20, 8],
  // pupil
  M: [176, 76, 56],
  // smile
  N: [43, 63, 143],
  // robe
  n: [28, 41, 100],
  // robe, shaded
  L: [66, 92, 190],
  // robe, lit fold
  G: [228, 180, 66]
  // collar
}, ART = [
  "................",
  "..Y....hHHHH....",
  ".YYY..hHHHHHHh..",
  ".YYY.hHHHHHHHHh.",
  "..g..SSSSSSSSSs.",
  "..S.SSRRSSSRRSs.",
  "..S.SRWBRSRWBRs.",
  "..S.SRWBRRRWBRs.",
  ".sS.SSRRSSSRRSs.",
  ".sSSSCSSSSSSSCs.",
  ".sSS.SSMSSSMSs..",
  ".nNN.sSSMMMSs...",
  ".nNNN.sSSSSs....",
  ".nNNNNnGSSGnNN..",
  ".nNNLNNNGGNNNLN.",
  "..nNNLNNNNNNLNNn",
  "..nNNNLNNNNLNNNn",
  "...nnnnnnnnnnnn."
], MASCOT_WIDTH = ART[0].length, MASCOT_HEIGHT = ART.length, BULB = [2, 2], EYES = [[6, 6], [11, 6]], RAYS_PLUS = [[2, 0], [0, 2], [4, 2]], RAYS_CROSS = [[0, 0], [4, 0], [0, 4], [4, 4]], BULB_OFF = [84, 80, 72], BULB_CORE = [255, 248, 214], WARM = [255, 222, 130], mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)), clamp2 = (v) => Math.max(0, Math.min(1, v)), grain = (x, y) => {
  let v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
function drawMascot(pose) {
  let picture = ART.map(
    (row, y) => [...row].map((ch, x) => {
      let color = COLORS[ch] ?? null;
      if (!color) return null;
      if (ch === "Y")
        color = mix(BULB_OFF, COLORS.Y, pose.bulb), x === BULB[0] && y === BULB[1] && (color = mix(color, BULB_CORE, pose.bulb * pose.bulb));
      else {
        let distance = Math.hypot(x - BULB[0], y - BULB[1]), light = pose.bulb * clamp2(1 - distance / 9) * 0.22;
        light > 0 && (color = mix(color, WARM, light));
      }
      let order = (x + y) / (MASCOT_WIDTH + MASCOT_HEIGHT) * 0.65 + grain(x, y) * 0.35, arrived = clamp2((pose.reveal * 1.3 - order) / 0.3);
      return arrived < 0.08 ? null : arrived < 1 ? mix([0, 0, 0], color, arrived) : color;
    })
  );
  for (let [x, y] of EYES) {
    if (!picture[y][x]) continue;
    if (pose.eyes === "closed") {
      picture[y][x] = picture[y][x + 1] = COLORS.S, picture[y + 1][x] = picture[y + 1][x + 1] = COLORS.e;
      continue;
    }
    let [left, right] = pose.eyes === "left" ? [COLORS.B, COLORS.W] : [COLORS.W, COLORS.B];
    picture[y][x] = picture[y + 1][x] = left, picture[y][x + 1] = picture[y + 1][x + 1] = right;
  }
  if (pose.rays !== "none" && pose.reveal >= 1)
    for (let [x, y] of pose.rays === "plus" ? RAYS_PLUS : RAYS_CROSS) picture[y][x] || (picture[y][x] = mix([0, 0, 0], COLORS.Y, 0.55 + 0.35 * pose.bulb));
  return picture;
}
var MASCOT_STILL = { reveal: 1, bulb: 1, rays: "plus", eyes: "right" };
function mascotFilm() {
  let poses = [];
  for (let i = 1; i <= 8; i++) poses.push([{ reveal: i / 8, bulb: 0, rays: "none", eyes: "right" }, 42]);
  poses.push([{ reveal: 1, bulb: 0, rays: "none", eyes: "right" }, 90]);
  for (let [bulb, ms] of [[0.55, 50], [0.1, 60], [0.8, 50], [0.3, 50]]) poses.push([{ reveal: 1, bulb, rays: "none", eyes: "right" }, ms]);
  for (let rays of ["cross", "plus", "cross", "plus"]) poses.push([{ reveal: 1, bulb: 1, rays, eyes: "left" }, 85]);
  return poses.push([{ reveal: 1, bulb: 1, rays: "plus", eyes: "left" }, 140]), poses.push([{ reveal: 1, bulb: 1, rays: "plus", eyes: "closed" }, 100]), poses.push([{ reveal: 1, bulb: 1, rays: "plus", eyes: "right" }, 170]), poses.push([{ reveal: 1, bulb: 1, rays: "plus", eyes: "closed" }, 100]), poses.push([MASCOT_STILL, 0]), poses.map(([pose, ms], i) => ({ picture: drawMascot(pose), ms, shimmer: i / (poses.length - 1) }));
}
var BAND = [
  [167, 139, 250],
  // violet
  [232, 121, 220],
  // pink
  [86, 196, 240]
  // blue
];
function nameColor(index, length, shimmer = 0) {
  let at = (index / Math.max(1, length - 1) * 0.8 + shimmer * 2) % 1 * BAND.length, from = Math.floor(at) % BAND.length;
  return mix(BAND[from], BAND[(from + 1) % BAND.length], at - Math.floor(at));
}

// src/ui.ts
var useColor = !("NO_COLOR" in process.env) && (process.stdout.isTTY || process.env.FORCE_COLOR === "1"), wrap = (open2, close) => (s) => useColor ? `\x1B[${open2}m${s}\x1B[${close}m` : s, c = {
  bold: wrap(1, 22),
  dim: wrap(2, 22),
  italic: wrap(3, 23),
  underline: wrap(4, 24),
  red: wrap(31, 39),
  green: wrap(32, 39),
  yellow: wrap(33, 39),
  blue: wrap(34, 39),
  magenta: wrap(35, 39),
  cyan: wrap(36, 39),
  gray: wrap(90, 39),
  bgRed: wrap(41, 49),
  bgGreen: wrap(42, 49),
  /** Bone white (truecolor with 256-colour fallback handled by most terminals). */
  bone: (s) => useColor ? `\x1B[38;2;230;222;200m${s}\x1B[39m` : s,
  /** IQ Son orange accent. */
  ember: (s) => useColor ? `\x1B[38;2;235;120;60m${s}\x1B[39m` : s
}, BUILT_IN_LOGO = [
  "  \u2584\u2584\u2584\u2584\u2584\u2584  ",
  " \u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588 ",
  "\u2588\u2588 \u2588\u2588\u2588\u2588 \u2588\u2588",
  "\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588",
  " \u2588\u2588\u2580\u2588\u2588\u2580\u2588\u2588 ",
  "  \u2588\u2588\u2588\u2588\u2588\u2588  ",
  "  \u2588 \u2588\u2588 \u2588  ",
  "  \u2580 \u2580\u2580 \u2580  "
], MASCOT_PLAIN = [
  "                ",
  "     \u2584\u2588\u2588\u2588\u2588\u2584     ",
  "    \u2588\u2588\u2580  \u2580\u2588\u2588    ",
  "    \u2588\u2588    \u2588\u2588    ",
  "    \u2580\u2588\u2588\u2584\u2584\u2588\u2588\u2580    ",
  "      \u2588\u2588\u2588\u2588      ",
  "      \u2580\u2588\u2588\u2580      ",
  "                ",
  "                "
];
function pixelRows(picture) {
  let rows = [];
  for (let y = 0; y < picture.length; y += 2) {
    let line = "";
    for (let x = 0; x < picture[y].length; x++) {
      let top = picture[y][x], bottom = picture[y + 1]?.[x] ?? null;
      !top && !bottom ? line += " " : top && bottom ? line += `\x1B[38;2;${top.join(";")};48;2;${bottom.join(";")}m\u2580\x1B[39;49m` : top ? line += `\x1B[38;2;${top.join(";")}m\u2580\x1B[39m` : line += `\x1B[38;2;${bottom.join(";")}m\u2584\x1B[39m`;
    }
    rows.push(line);
  }
  return rows;
}
var BUILT_IN = brand.fixedModel !== null, LOGO = BUILT_IN ? BUILT_IN_LOGO.map((row) => c.bone(row)) : useColor ? pixelRows(drawMascot(MASCOT_STILL)) : MASCOT_PLAIN, LOGO_WIDTH = BUILT_IN ? BUILT_IN_LOGO[0].length : MASCOT_WIDTH;
function brandName(name, shimmer = 0) {
  if (BUILT_IN || !useColor) return c.bold(c.bone(name));
  let letters = Array.from(name);
  return c.bold(letters.map((ch, i) => `\x1B[38;2;${nameColor(i, letters.length, shimmer).join(";")}m${ch}`).join("") + "\x1B[39m");
}
function visibleLength(s) {
  return Array.from(s.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "")).length;
}
function clipVisible(s, max) {
  if (visibleLength(s) <= max) return s;
  let out = "", seen = 0, parts = s.split(/(\x1b\[[0-9;?]*[ -/]*[@-~])/);
  for (let p of parts) {
    if (p.startsWith("\x1B")) {
      out += p;
      continue;
    }
    for (let ch of Array.from(p)) {
      if (seen >= max - 1) return out + "\u2026" + (useColor ? "\x1B[0m" : "");
      out += ch, seen++;
    }
  }
  return out;
}
var narrowWelcome = () => width() < 2 + LOGO_WIDTH + 3 + 44;
async function playLogo(blockLines, name) {
  let out = process.stdout;
  if (BUILT_IN || !useColor || !out.isTTY || "CI" in process.env || (out.rows ?? 0) < blockLines + 4) return;
  let up = blockLines + 1, nameAt = name && !narrowWelcome() ? name : null;
  out.write("\x1B[?25l");
  try {
    for (let frame of mascotFilm()) {
      let rows = pixelRows(frame.picture), text = `\x1B[${up}A` + rows.map((row) => `\r\x1B[2C${row}\x1B[1B`).join("") + `\x1B[${up - rows.length}B\r`;
      nameAt && (text += `\x1B[${up - nameAt.line}A\r\x1B[${2 + LOGO_WIDTH + 3}C${brandName(nameAt.text, frame.shimmer)}\x1B[${up - nameAt.line}B\r`), out.write(text), frame.ms && await new Promise((done) => setTimeout(done, frame.ms));
    }
  } finally {
    out.write("\x1B[?25h");
  }
}
function welcomeBlock(lines) {
  let w = width(), logoW = LOGO_WIDTH, gutter = 2 + logoW + 3, content = lines.filter((l, i) => l || i > 0 && i < lines.length - 1);
  if (w < gutter + 44) {
    let top = LOGO.map((row) => `  ${row}`).join(`
`), body = content.filter((l) => l.trim()).map((l) => clipVisible(l, w - 2)).join(`
`);
    return `${top}

${body}`;
  }
  let rows = Math.max(LOGO.length, lines.length), out = [];
  for (let i = 0; i < rows; i++) {
    let logo = LOGO[i] ?? " ".repeat(logoW), text = clipVisible(lines[i] ?? "", w - gutter - 1);
    out.push(`  ${logo}   ${text}`);
  }
  return out.join(`
`);
}
function statusLine(parts) {
  let joined = parts.join("  \xB7  ");
  return visibleLength(joined) > width() - 1 ? parts.map((p) => clipVisible(p, width() - 1)).join(`
`) : c.gray(joined);
}
var isTTY = !!process.stdout.isTTY;
function width() {
  return Math.max(40, process.stdout.columns || 100);
}
function hr(char = "\u2500") {
  return c.gray(char.repeat(Math.min(width(), 100)));
}
var THINK_OPEN = /<(thinking|think|reasoning|reflection|analysis|scratchpad)>/i, THINK_CLOSE = /<\/(thinking|think|reasoning|reflection|analysis|scratchpad)>/i, THINK_BLOCK = /<(thinking|think|reasoning|reflection|analysis|scratchpad)>[\s\S]*?(<\/\1>|$)/gi;
function stripThinking(text) {
  return text.replace(THINK_BLOCK, "").replace(/\n{3,}/g, `

`).trim();
}
var MarkdownStream = class {
  buffer = "";
  inCode = !1;
  inThink = !1;
  thinkLines = 0;
  push(delta) {
    this.buffer += delta;
    let nl;
    for (; (nl = this.buffer.indexOf(`
`)) !== -1; ) {
      let line = this.buffer.slice(0, nl).replace(/\r$/, "");
      this.buffer = this.buffer.slice(nl + 1), this.emit(line);
    }
  }
  end() {
    this.buffer && (this.emit(this.buffer), this.buffer = ""), this.inThink && this.closeThink(), this.inCode = !1;
  }
  /** Splits a line around reasoning tags so text before/after them renders normally. */
  emit(line) {
    let rest = line;
    for (; ; ) {
      let m = this.inThink ? THINK_CLOSE.exec(rest) : THINK_OPEN.exec(rest);
      if (!m) break;
      let before = rest.slice(0, m.index);
      this.inThink ? (before.trim() && this.writeThink(before), this.closeThink()) : (before.trim() && process.stdout.write(this.renderLine(before) + `
`), this.openThink()), rest = rest.slice(m.index + m[0].length);
    }
    this.inThink ? rest.trim() && this.writeThink(rest) : (rest || !line.trim()) && (rest === line || rest.trim()) && process.stdout.write(this.renderLine(rest) + `
`);
  }
  openThink() {
    this.inThink = !0, this.thinkLines = 0, process.stdout.write(c.gray("\u2234 thinking") + `
`);
  }
  writeThink(text) {
    this.thinkLines++, process.stdout.write(c.gray(c.italic(`  ${truncateLine(text.trim(), width() - 4)}`)) + `
`);
  }
  closeThink() {
    this.inThink = !1, this.thinkLines && process.stdout.write(`
`);
  }
  renderLine(line) {
    if (line.startsWith("```")) {
      this.inCode = !this.inCode;
      let lang = line.slice(3).trim();
      return c.gray(this.inCode ? `\u250C\u2500 ${lang || "code"}` : "\u2514\u2500");
    }
    if (this.inCode) return c.gray("\u2502 ") + c.cyan(line);
    let h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) return c.bold(c.magenta(inline(h[2])));
    let li = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(line);
    return li ? `${li[1]}${c.cyan(li[2] === "-" || li[2] === "*" ? "\u2022" : li[2])} ${inline(li[3])}` : /^\s*>\s?/.test(line) ? c.gray("\u2503 ") + c.italic(inline(line.replace(/^\s*>\s?/, ""))) : inline(line);
  }
};
function inline(text) {
  return text.replace(/`([^`]+)`/g, (_, s) => c.cyan(s)).replace(/\*\*([^*]+)\*\*/g, (_, s) => c.bold(s)).replace(/(?<!\w)_([^_]+)_(?!\w)/g, (_, s) => c.italic(s));
}
function renderMarkdown(text) {
  let out = [], lines = stripThinking(text.replace(/\r\n/g, `
`)).split(`
`), inCode = !1;
  for (let line of lines) {
    if (line.startsWith("```")) {
      inCode = !inCode, out.push(c.gray(inCode ? `\u250C\u2500 ${line.slice(3).trim() || "code"}` : "\u2514\u2500"));
      continue;
    }
    if (inCode) {
      out.push(c.gray("\u2502 ") + c.cyan(line));
      continue;
    }
    let h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      out.push(c.bold(c.magenta(inline(h[2]))));
      continue;
    }
    let li = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(line);
    if (li) {
      out.push(`${li[1]}${c.cyan(li[2] === "-" || li[2] === "*" ? "\u2022" : li[2])} ${inline(li[3])}`);
      continue;
    }
    out.push(inline(line));
  }
  return out.join(`
`);
}
function renderDiff(path15, isNew, diff, added, removed) {
  let head = `${c.bold(path15)} ${isNew ? c.green("(new file)") : `${c.green(`+${added}`)} ${c.red(`\u2212${removed}`)}`}`, maxLines = 200, body = diff.slice(0, maxLines).map((l) => l.kind === "add" ? c.green(`+ ${l.text}`) : l.kind === "del" ? c.red(`- ${l.text}`) : c.gray(`  ${l.text}`));
  return diff.length > maxLines && body.push(c.gray(`  \u2026 (${diff.length - maxLines} more lines)`)), [head, ...body].join(`
`);
}
var Spinner = class {
  frames = ["\u280B", "\u2819", "\u2839", "\u2838", "\u283C", "\u2834", "\u2826", "\u2827", "\u2807", "\u280F"];
  i = 0;
  timer;
  text = "";
  start(text) {
    if (this.text = text, !isTTY) {
      process.stdout.write(c.gray(`\u2026 ${text}
`));
      return;
    }
    this.stop(), this.timer = setInterval(() => {
      process.stdout.write(`\r\x1B[2K${c.cyan(this.frames[this.i++ % this.frames.length])} ${c.gray(this.text)}`);
    }, 80);
  }
  update(text) {
    this.text = text;
  }
  stop(finalLine) {
    this.timer && (clearInterval(this.timer), this.timer = void 0, process.stdout.write("\r\x1B[2K")), finalLine && process.stdout.write(finalLine + `
`);
  }
};
function formatCost(usd) {
  return model.currency && model.currency !== "USD" ? `${usd >= 100 ? Math.round(usd).toLocaleString("en-US") : usd.toFixed(2)} ${model.currency}` : `$${usd.toFixed(usd < 0.1 ? 4 : 2)}`;
}
function truncateLine(s, n = width() - 6) {
  let one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n - 1)}\u2026` : one;
}

// src/library.ts
var CODER_BASE = (env("CODER_BASE") || brand.libraryBase).replace(/\/+$/, ""), LIBRARY_API = `${CODER_BASE}/api/library/v1`, LIBRARY_MCP_URL = `${CODER_BASE}/api/library/mcp`, CONNECT_URL = `${CODER_BASE}/pro/library/connect`, SERVER_NAME = "iqson-library", LibraryError = class extends Error {
};
function tokenOrThrow() {
  let token = getLibraryToken();
  if (!token) throw new LibraryError(`No library token. Open ${CONNECT_URL}, create a token, then run: iqson library connect <token>`);
  return token;
}
async function libraryRequest(pathname, params = {}, token = tokenOrThrow()) {
  let query = new URLSearchParams();
  for (let [key, value] of Object.entries(params)) value != null && value !== "" && query.set(key, String(value));
  let url = `${LIBRARY_API}${pathname}${query.size ? "?" + query : ""}`, res;
  try {
    res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(6e4) });
  } catch (error) {
    throw new LibraryError(`Could not reach the IQ Son library (${error?.message || error}).`);
  }
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      let body = await res.json();
      body?.error && (message = String(body.error));
    } catch {
    }
    throw res.status === 401 && (message += ` Run: iqson library connect <token> (create one at ${CONNECT_URL}).`), new LibraryError(message);
  }
  return res.json();
}
async function downloadBinary(url, token) {
  let res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(12e4) });
  if (!res.ok) throw new LibraryError(`Download failed (${res.status}) for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}
function safeDestination(root, destination) {
  let parts = destination.replace(/\\/g, "/").replace(/^\/+/, "").split("/").filter(Boolean);
  if (!parts.length || parts.some((part) => part === "..") || parts[0] === ".iqson") throw new LibraryError("Destination must be a relative folder inside the project.");
  return path12.join(root, ...parts);
}
async function copyBundle(root, id, destination) {
  let token = tokenOrThrow(), bundle = await libraryRequest("/bundle", { id }, token), target = safeDestination(root, destination || bundle.suggestedDestination), written = [], skipped = [];
  for (let file of bundle.files) {
    let parts = file.path.replace(/\\/g, "/").split("/").filter(Boolean);
    if (parts.some((part) => part === "..")) continue;
    let absolute = path12.join(target, ...parts), rel = path12.relative(root, absolute).replace(/\\/g, "/");
    if (fs11.existsSync(absolute)) {
      skipped.push(rel);
      continue;
    }
    fs11.mkdirSync(path12.dirname(absolute), { recursive: !0 }), fs11.writeFileSync(absolute, file.encoding === "utf8" ? file.content : await downloadBinary(file.url, token)), written.push(rel);
  }
  let relTarget = path12.relative(root, target).replace(/\\/g, "/");
  return {
    id,
    destination: relTarget,
    primaryFile: `${relTarget}/${bundle.item.primaryFile}`,
    framework: bundle.item.framework,
    styling: bundle.item.styling,
    tailwindMajor: bundle.item.tailwindMajor,
    dependencies: bundle.item.dependencies,
    written,
    skipped,
    notes: bundle.notes,
    next: "Import the primary file where you need it, install the dependencies your package.json lacks, then adapt props and design tokens to this project. Copying alone is not integration."
  };
}
var EDITORS = ["claude", "codex", "vscode", "cursor"];
function onPath(binary) {
  return (0, import_child_process6.spawnSync)(process.platform === "win32" ? "where" : "which", [binary], { stdio: "ignore", shell: !1 }).status === 0;
}
function readJson2(file) {
  try {
    return JSON.parse(fs11.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}
function writeJson(file, value) {
  fs11.mkdirSync(path12.dirname(file), { recursive: !0 }), fs11.writeFileSync(file, JSON.stringify(value, null, 2) + `
`, "utf8");
}
var stdioCommand = { command: "iqson", args: ["library", "mcp"] };
function registerEditor(editor, root) {
  switch (editor) {
    case "claude": {
      let result = (0, import_child_process6.spawnSync)("claude", ["mcp", "add", "-s", "user", SERVER_NAME, "--", "iqson", "library", "mcp"], { encoding: "utf8", shell: process.platform === "win32" });
      if (result.status !== 0) {
        let detail = (result.stderr || result.stdout || "").trim();
        if (/already exists/i.test(detail)) return "Claude Code: already registered (user scope).";
        throw new LibraryError(`claude mcp add failed: ${detail || result.error?.message || "unknown error"}`);
      }
      return "Claude Code: registered as " + SERVER_NAME + " (user scope). Run `claude mcp list` to check.";
    }
    case "codex": {
      let file = path12.join(process.env.CODEX_HOME || path12.join(os4.homedir(), ".codex"), "config.toml"), current = "";
      try {
        current = fs11.readFileSync(file, "utf8");
      } catch {
      }
      let header = `[mcp_servers.${SERVER_NAME}]`;
      if (current.includes(header)) return `Codex: already present in ${file}.`;
      let block = `
${header}
command = "iqson"
args = ["library", "mcp"]
`;
      return fs11.mkdirSync(path12.dirname(file), { recursive: !0 }), fs11.writeFileSync(file, (current.endsWith(`
`) || !current ? current : current + `
`) + block, "utf8"), `Codex: added ${SERVER_NAME} to ${file}.`;
    }
    case "vscode": {
      let file = path12.join(root, ".vscode", "mcp.json"), json = readJson2(file);
      return json.servers = { ...json.servers || {}, [SERVER_NAME]: { type: "stdio", ...stdioCommand } }, writeJson(file, json), `VS Code: wrote ${path12.relative(root, file) || file} (Copilot agent mode picks it up; or use "MCP: Add Server" for your user profile).`;
    }
    case "cursor": {
      let file = path12.join(os4.homedir(), ".cursor", "mcp.json"), json = readJson2(file);
      return json.mcpServers = { ...json.mcpServers || {}, [SERVER_NAME]: stdioCommand }, writeJson(file, json), `Cursor: added ${SERVER_NAME} to ${file}.`;
    }
  }
}
function manualInstructions() {
  return [
    c.bold("Manual setup (any MCP client, HTTP transport, no iqson needed):"),
    `  URL     ${LIBRARY_MCP_URL}`,
    "  Header  Authorization: Bearer <your library token>",
    `  Claude Code:  claude mcp add --transport http -s user ${SERVER_NAME} ${LIBRARY_MCP_URL} --header "Authorization: Bearer <token>"`,
    "  Codex (~/.codex/config.toml):",
    `    [mcp_servers.${SERVER_NAME}]`,
    `    url = "${LIBRARY_MCP_URL}"`,
    '    http_headers = { Authorization = "Bearer <token>" }',
    `  REST:  curl "${LIBRARY_API}/search?query=pricing" -H "Authorization: Bearer <token>"`
  ].join(`
`);
}
var MCP_TOOLS = [
  {
    name: "search_ui_library",
    description: "Search the IQ Son design library (components, sections, templates, HTML snippets). Returns ids with framework, styling and dependencies. Filter by framework (react, vue, svelte, html, angular, agnostic), styling (tailwind, css, bootstrap), kind, or category (hero, pricing, dashboard, navigation, card, form, button, footer). Queries in English work best.",
    inputSchema: { type: "object", properties: { query: { type: "string" }, framework: { type: "string" }, styling: { type: "string" }, kind: { type: "string" }, category: { type: "string" }, live: { type: "boolean" }, limit: { type: "integer", minimum: 1, maximum: 24 }, offset: { type: "integer", minimum: 0 } }, required: ["query"] }
  },
  {
    name: "read_ui_component",
    description: "Read a library item's source (primary file by default, or one of its files). Paginate with offset / nextOffset.",
    inputSchema: { type: "object", properties: { id: { type: "string" }, file: { type: "string" }, offset: { type: "integer", minimum: 0 }, length: { type: "integer", minimum: 1, maximum: 24e3 } }, required: ["id"] }
  },
  {
    name: "copy_ui_component",
    description: "Download a copyable library item into the current project (default folder vendor/iqson-ui/<id>) and return the written paths, dependencies and integration notes. Existing files are never overwritten.",
    inputSchema: { type: "object", properties: { id: { type: "string" }, destination: { type: "string", description: "Relative folder inside the project" } }, required: ["id"] }
  },
  { name: "ui_library_status", description: "Catalog size and revision.", inputSchema: { type: "object", properties: {} } }
];
async function callTool(root, name, args) {
  switch (name) {
    case "search_ui_library":
      return libraryRequest("/search", { ...args, live: args.live === !0 ? "true" : void 0 });
    case "read_ui_component":
      return libraryRequest("/item", { id: args.id, file: args.file, offset: args.offset, length: args.length });
    case "copy_ui_component":
      return copyBundle(root, String(args.id || ""), args.destination ? String(args.destination) : void 0);
    case "ui_library_status":
      return libraryRequest("/status");
    default:
      throw new LibraryError(`Unknown tool: ${name}`);
  }
}
async function handleRpc(root, message) {
  if (!message || message.jsonrpc !== "2.0" || typeof message.method != "string") return { jsonrpc: "2.0", id: message?.id ?? null, error: { code: -32600, message: "Invalid request" } };
  let { id, method, params } = message;
  if (id === void 0) return null;
  switch (method) {
    case "initialize":
      return { jsonrpc: "2.0", id, result: { protocolVersion: typeof params?.protocolVersion == "string" ? params.protocolVersion : "2025-03-26", capabilities: { tools: { listChanged: !1 } }, serverInfo: { name: SERVER_NAME, version: "1.0.0" }, instructions: "IQ Son design library. search_ui_library -> read_ui_component -> copy_ui_component writes the files into this project; then import and adapt them." } };
    case "ping":
      return { jsonrpc: "2.0", id, result: {} };
    case "tools/list":
      return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
    case "tools/call":
      try {
        let result = await callTool(root, String(params?.name || ""), params?.arguments && typeof params.arguments == "object" ? params.arguments : {});
        return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result } };
      } catch (error) {
        return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: String(error?.message || error) }], isError: !0 } };
      }
    case "resources/list":
      return { jsonrpc: "2.0", id, result: { resources: [] } };
    case "prompts/list":
      return { jsonrpc: "2.0", id, result: { prompts: [] } };
    default:
      return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
}
function serveStdio(root) {
  return new Promise((resolve5) => {
    let buffer = "", send = (message) => process.stdout.write(JSON.stringify(message) + `
`);
    process.stdin.setEncoding("utf8"), process.stdin.on("data", (chunk) => {
      buffer += chunk;
      let index;
      for (; (index = buffer.indexOf(`
`)) >= 0; ) {
        let line = buffer.slice(0, index).trim();
        if (buffer = buffer.slice(index + 1), !line) continue;
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
          continue;
        }
        handleRpc(root, message).then((answer) => {
          answer && send(answer);
        });
      }
    }), process.stdin.on("end", resolve5);
  });
}
async function runLibraryCommand(argv, root) {
  let [sub, ...rest] = argv, out = (text) => process.stdout.write(text + `
`);
  switch (sub) {
    case "connect": {
      let wanted = new Set(rest.filter((a) => EDITORS.includes(a.replace(/^--/, ""))).map((a) => a.replace(/^--/, ""))), token = rest.find((a) => !a.startsWith("--")) || env("LIBRARY_TOKEN") || getLibraryToken();
      if (!token)
        return out(`Create a token at ${CONNECT_URL} then run:
  iqson library connect <token>`), 2;
      let me = await libraryRequest("/me", {}, token);
      setLibraryToken(token), out(`${c.green("\u2713")} Library token saved to ${configPath()} (${me.library.items.toLocaleString()} design resources available).`);
      let editors = wanted.size ? [...wanted] : EDITORS.filter((editor) => editor === "claude" ? onPath("claude") : editor === "codex" ? onPath("codex") : editor === "cursor" ? fs11.existsSync(path12.join(os4.homedir(), ".cursor")) : !1);
      editors.length || out(c.gray("No Claude Code / Codex / Cursor found on this machine. Add --claude, --codex, --vscode or --cursor to write a config anyway."));
      for (let editor of editors)
        try {
          out(`${c.green("\u2713")} ${registerEditor(editor, root)}`);
        } catch (error) {
          out(`${c.red("\u2717")} ${editor}: ${error?.message || error}`);
        }
      return out(""), out(manualInstructions()), 0;
    }
    case "mcp":
      return await serveStdio(root), 0;
    case "status": {
      let me = await libraryRequest("/me");
      return out(`Connected as token ${me.tokenPrefix}\u2026 \xB7 ${me.library.items.toLocaleString()} design resources \xB7 revision ${me.library.revision || "n/a"}
API ${LIBRARY_API}
MCP ${LIBRARY_MCP_URL}`), 0;
    }
    case "disconnect":
      return setLibraryToken(void 0), out("Library token removed (editor configs were left in place; they will get 401 until you connect again)."), 0;
    case "search": {
      let query = rest.filter((a) => !a.startsWith("--")).join(" "), framework = rest.find((a) => a.startsWith("--framework="))?.slice(12);
      if (!query)
        return out("Usage: iqson library search <query> [--framework=react]"), 2;
      let result = await libraryRequest("/search", { query, framework, limit: 12 });
      out(c.gray(`${result.total.toLocaleString()} results`));
      for (let item of result.results) out(`${c.bold(item.id)}
  ${item.name} \xB7 ${item.framework}/${item.styling}${item.copyable ? "" : c.gray(" \xB7 reference only")}
  ${c.gray(String(item.description || "").slice(0, 140))}`);
      return 0;
    }
    case "get": {
      let [id, destination] = rest;
      if (!id)
        return out("Usage: iqson library get <id> [folder]"), 2;
      let copied = await copyBundle(root, id, destination);
      return out(`${c.green("\u2713")} ${copied.written.length} files written to ${copied.destination}${copied.skipped.length ? c.gray(` (${copied.skipped.length} existing files kept)`) : ""}`), copied.dependencies?.length && out(`  dependencies: ${copied.dependencies.join(", ")}`), out(`  primary file: ${copied.primaryFile}`), 0;
    }
    default:
      return out(`${c.bold("iqson library")} \u2014 the free IQ Son design library in your editor
  iqson library connect <token> [--claude --codex --vscode --cursor]   save the token and register the MCP server
  iqson library search <query> [--framework=react]                    search from the shell
  iqson library get <id> [folder]                                     copy an item into this project
  iqson library status | disconnect
  iqson library mcp                                                   stdio MCP server (editors run this)
Create a token at ${CONNECT_URL}`), sub ? 2 : 0;
  }
}

// src/acp.ts
var fs12 = __toESM(require("fs")), os5 = __toESM(require("os")), path13 = __toESM(require("path")), readline = __toESM(require("readline")), import_url = require("url");
var PROTOCOL_VERSION = 1, PARSE_ERROR = -32700, INVALID_REQUEST = -32600, METHOD_NOT_FOUND = -32601, INVALID_PARAMS = -32602, INTERNAL_ERROR = -32603, AUTH_REQUIRED = -32e3, NOT_FOUND = -32002, RpcError = class extends Error {
  constructor(code, message, data) {
    super(message);
    this.code = code;
    this.data = data;
  }
}, MODES = [
  { id: "auto", name: "Auto", description: "Edits files and runs commands without asking" },
  { id: "ask", name: "Ask", description: "Asks before each edit and each command" },
  { id: "plan", name: "Plan", description: "Read-only: looks at the project and writes a plan" }
], ENDS_LATER = /* @__PURE__ */ new Set(["write_file", "apply_patch", "multi_edit", "append_file", "run_command", "run_tests", "ask_user"]), KINDS = {
  read_file: "read",
  read_lines: "read",
  read_image: "read",
  list_files: "read",
  outline: "read",
  get_diagnostics: "read",
  git_status: "read",
  git_diff: "read",
  git_log: "read",
  list_processes: "read",
  read_process_output: "read",
  env_info: "read",
  detect_project: "read",
  search: "search",
  grep: "search",
  glob: "search",
  find_references: "search",
  go_to_definition: "search",
  write_file: "edit",
  apply_patch: "edit",
  multi_edit: "edit",
  append_file: "edit",
  format_file: "edit",
  rename_symbol: "edit",
  revert_file: "edit",
  create_directory: "edit",
  delete_file: "delete",
  move_file: "move",
  run_command: "execute",
  run_in_background: "execute",
  run_tests: "execute",
  stop_process: "execute",
  kill_port: "execute",
  git_commit: "execute",
  git_push: "execute",
  git_branch: "execute",
  git_stash: "execute",
  fetch_url: "fetch",
  http_request: "fetch",
  open_in_browser: "fetch",
  browser_open: "fetch",
  browser_screenshot: "fetch",
  browser_click: "fetch",
  browser_type: "fetch",
  browser_console: "fetch",
  browser_close: "fetch",
  browser_evaluate: "fetch",
  browser_wait: "fetch",
  switch_mode: "switch_mode"
}, OUTPUT_CAP2 = 3e4;
function titleOf(name, args, label) {
  return (name === "run_command" || name === "run_in_background" ? String(args.command ?? "").trim() : "") || label;
}
function textContent(text) {
  return [{ type: "content", content: { type: "text", text } }];
}
function fenced(text, lang = "") {
  let longest = (text.match(/`+/g) ?? []).reduce((n, run) => Math.max(n, run.length), 0), fence = "`".repeat(Math.max(3, longest + 1));
  return `${fence}${lang}
${text.replace(/\n+$/, "")}
${fence}`;
}
var Connection = class {
  constructor(send) {
    this.send = send;
  }
  nextId = 1;
  waiting = /* @__PURE__ */ new Map();
  sessions = /* @__PURE__ */ new Map();
  initialized = !1;
  clientCapabilities = {};
  models = [];
  notify(method, params) {
    this.send({ jsonrpc: "2.0", method, params });
  }
  request(method, params) {
    let id = this.nextId++;
    return new Promise((resolve5, reject) => {
      this.waiting.set(id, { resolve: resolve5, reject }), this.send({ jsonrpc: "2.0", id, method, params });
    });
  }
  /** One line from the client. */
  receive(line) {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      this.send({ jsonrpc: "2.0", id: null, error: { code: PARSE_ERROR, message: "Parse error" } });
      return;
    }
    if (!msg || typeof msg != "object" || Array.isArray(msg)) {
      this.send({ jsonrpc: "2.0", id: null, error: { code: INVALID_REQUEST, message: "Invalid request" } });
      return;
    }
    if (typeof msg.method == "string") {
      if (msg.id === void 0 || msg.id === null) {
        this.onNotification(msg.method, msg.params ?? {}).catch((err) => reportException("acp.notification", err, "warn"));
        return;
      }
      this.onRequest(msg.method, msg.params ?? {}).then(
        (result) => this.send({ jsonrpc: "2.0", id: msg.id, result: result ?? {} }),
        (err) => {
          err instanceof RpcError || reportException("acp.request", err);
          let error = err instanceof RpcError ? { code: err.code, message: err.message, ...err.data !== void 0 ? { data: err.data } : {} } : { code: INTERNAL_ERROR, message: err instanceof Error ? err.message : String(err) };
          this.send({ jsonrpc: "2.0", id: msg.id, error });
        }
      );
      return;
    }
    let pending2 = this.waiting.get(msg.id);
    pending2 && (this.waiting.delete(msg.id), msg.error ? pending2.reject(new Error(String(msg.error?.message ?? "request failed"))) : pending2.resolve(msg.result));
  }
  async onNotification(method, params) {
    method === "session/cancel" && this.sessions.get(String(params.sessionId))?.cancel();
  }
  async onRequest(method, params) {
    if (method === "initialize") return this.initialize(params);
    if (!this.initialized) throw new RpcError(INVALID_REQUEST, "The connection is not initialized yet");
    switch (method) {
      case "authenticate":
        if (!getApiKey()) throw new RpcError(AUTH_REQUIRED, `No API key yet. Run \`iqson\` once in a terminal and type /key, or set IQSON_API_KEY. Keys are made at ${brand.keysUrl}.`);
        return {};
      case "session/new":
        return this.newSession(params);
      case "session/load":
        return this.loadSession(params);
      case "session/list":
        return this.listSessions(params);
      case "session/prompt":
        return this.session(params).prompt(params.prompt);
      case "session/set_mode": {
        let s = this.session(params);
        if (!MODES.some((m) => m.id === params.modeId)) throw new RpcError(INVALID_PARAMS, `Unknown mode: ${String(params.modeId)}`);
        return s.setMode(params.modeId, !0), {};
      }
      case "session/set_config_option": {
        let s = this.session(params);
        if (params.configId === "mode") {
          if (!MODES.some((m) => m.id === params.value)) throw new RpcError(INVALID_PARAMS, `Unknown mode: ${String(params.value)}`);
          s.setMode(params.value, !0);
        } else if (params.configId === "model" && this.models.length > 1) {
          let picked = this.models.find((m) => m.id === params.value);
          if (!picked) throw new RpcError(INVALID_PARAMS, `Unknown model: ${String(params.value)}`);
          setModelChoice(picked.id), useModel(this.models, picked.id);
        } else throw new RpcError(INVALID_PARAMS, `Unknown option: ${String(params.configId)}`);
        return { configOptions: s.configOptions() };
      }
      default:
        throw new RpcError(METHOD_NOT_FOUND, `Method not found: ${method}`);
    }
  }
  initialize(params) {
    return this.clientCapabilities = params?.clientCapabilities ?? {}, this.initialized = !0, {
      protocolVersion: PROTOCOL_VERSION,
      agentCapabilities: {
        loadSession: !0,
        promptCapabilities: { image: !1, audio: !1, embeddedContext: !0 },
        sessionCapabilities: { list: {} }
      },
      agentInfo: { name: brand.packageName, title: "IQ Son", version: VERSION },
      authMethods: [
        ...this.clientCapabilities?.auth?.terminal === !0 ? [{ id: "terminal-login", name: "Sign in with an API key", description: `Paste the key you made at ${brand.keysUrl}`, type: "terminal", args: ["--login"] }] : [],
        { id: "saved-key", name: "Use the saved API key", description: "Run `iqson` once in a terminal and type /key (or set IQSON_API_KEY), then try again." }
      ]
    };
  }
  session(params) {
    let id = String(params?.sessionId ?? ""), s = this.sessions.get(id);
    if (!s) throw new RpcError(NOT_FOUND, "Session not found", { sessionId: id });
    return s;
  }
  root(cwd) {
    if (typeof cwd != "string" || !path13.isAbsolute(cwd)) throw new RpcError(INVALID_PARAMS, "cwd must be an absolute path");
    try {
      if (!fs12.statSync(cwd).isDirectory()) throw new Error("not a folder");
      return fs12.realpathSync(cwd);
    } catch {
      throw new RpcError(INVALID_PARAMS, `Not a folder: ${cwd}`);
    }
  }
  key() {
    let key = getApiKey();
    if (!key) throw new RpcError(AUTH_REQUIRED, "Authentication required");
    return key;
  }
  /**
   * Where the account has its own list of models: reads it once and makes the saved pick (or the first model) the
   * one requests go to, as the terminal does. A rejected key asks the client to sign in again.
   */
  async ensureModel() {
    if (!(brand.fixedModel !== null || model.id && this.models.length)) {
      try {
        this.models = await getModels(this.key());
      } catch (err) {
        throw err instanceof RpcError ? err : err?.status === 401 ? new RpcError(AUTH_REQUIRED, err.message) : new RpcError(INTERNAL_ERROR, err instanceof Error ? err.message : String(err));
      }
      if (!useModel(this.models, getModelChoice())) throw new RpcError(INTERNAL_ERROR, "No model is available for coding on this account right now.");
    }
  }
  async newSession(params) {
    let root = this.root(params?.cwd);
    this.key(), await this.ensureModel();
    let s = new AcpSession(this, root);
    return this.sessions.set(s.id, s), { sessionId: s.id, modes: s.modes(), configOptions: s.configOptions() };
  }
  async loadSession(params) {
    let root = this.root(params?.cwd), id = String(params?.sessionId ?? ""), entry = getHistory(id);
    if (!entry) throw new RpcError(NOT_FOUND, "Session not found", { sessionId: id });
    this.key(), await this.ensureModel();
    let s = new AcpSession(this, root);
    return s.session.load(entry.messages, entry.mode, entry.totalCostUsd), s.session.id = entry.id, s.session.createdAt = entry.createdAt, entry.mode === "plan" && (s.modeId = "plan"), this.sessions.set(s.id, s), s.replay(entry.messages), { modes: s.modes(), configOptions: s.configOptions() };
  }
  listSessions(params) {
    let workspace;
    if (typeof params?.cwd == "string" && params.cwd)
      try {
        workspace = fs12.realpathSync(params.cwd);
      } catch {
        workspace = params.cwd;
      }
    return {
      sessions: listHistory(workspace).map((h) => ({ sessionId: h.id, cwd: h.workspace, title: h.title, updatedAt: new Date(h.updatedAt).toISOString() }))
    };
  }
  shutdown() {
    for (let s of this.sessions.values()) s.cancel();
    for (let w of this.waiting.values()) w.reject(new Error("connection closed"));
    this.waiting.clear(), stopAllBackground();
  }
}, AcpSession = class {
  constructor(conn, root) {
    this.conn = conn;
    this.root = root;
    let s = getSettings();
    this.approve = s.autoApproveEdits && s.autoApproveCommands, this.modeId = this.approve ? "auto" : "ask", this.session = new Session(this.host());
  }
  session;
  modeId;
  /** What "code" mode does with edits and commands (kept while the session is in plan mode). */
  approve;
  tools = /* @__PURE__ */ new Map();
  lastError;
  done;
  cancelAsks = /* @__PURE__ */ new Set();
  promptCache;
  /** The title last told to the client. */
  title = "";
  get id() {
    return this.session.id;
  }
  host() {
    return {
      root: this.root,
      workspaceName: path13.basename(this.root),
      platform: `${os5.platform()} ${os5.release()}, shell ${process.env.ComSpec ?? process.env.SHELL ?? "default"}`,
      getKey: async () => getApiKey(),
      emit: (e) => {
        try {
          this.onEvent(e);
        } catch (err) {
          reportException("acp.event", err, "warn");
        }
      },
      askApproval: (kind, id) => this.askApproval(kind, id),
      askQuestion: (id, question, options) => this.askQuestion(id, question, options),
      settings: () => ({ ...getSettings(), autoApproveEdits: this.approve, autoApproveCommands: this.approve }),
      prompt: async (key, signal) => {
        if (!brand.serverPrompt) return DEFAULT_PROMPT;
        if (this.promptCache && Date.now() - this.promptCache.at < 3e5) return this.promptCache.prompt;
        try {
          let ac = new AbortController(), t = setTimeout(() => ac.abort(), 8e3);
          signal?.addEventListener("abort", () => ac.abort(), { once: !0 });
          let p = (await getCoderPrompt(key, ac.signal).finally(() => clearTimeout(t))).trim() || DEFAULT_PROMPT;
          return this.promptCache = { at: Date.now(), prompt: p }, p;
        } catch {
          return this.promptCache?.prompt ?? DEFAULT_PROMPT;
        }
      },
      projectInstructions: async () => {
        let out = [];
        for (let f of ["AGENTS.md", ".iqson.md", ".iqson-coder.md"])
          try {
            let t = fs12.readFileSync(path13.join(this.root, f), "utf8").trim();
            t && out.push(t.slice(0, 2e4));
          } catch {
          }
        return out.join(`

`);
      }
    };
  }
  // ---------- modes and options ----------
  modes() {
    return { currentModeId: this.modeId, availableModes: MODES };
  }
  configOptions() {
    let options = [
      {
        id: "mode",
        name: "Mode",
        description: "What the agent may do without asking",
        category: "mode",
        type: "select",
        currentValue: this.modeId,
        options: MODES.map((m) => ({ value: m.id, name: m.name, description: m.description }))
      }
    ];
    return this.conn.models.length > 1 && options.push({
      id: "model",
      name: "Model",
      category: "model",
      type: "select",
      currentValue: model.id,
      options: this.conn.models.map((m) => ({ value: m.id, name: m.name }))
    }), options;
  }
  setMode(id, fromClient) {
    this.modeId = id, id === "plan" ? this.session.mode = "plan" : (this.session.mode = "code", this.approve = id === "auto"), fromClient || this.update({ sessionUpdate: "current_mode_update", currentModeId: id }), this.update({ sessionUpdate: "config_option_update", configOptions: this.configOptions() });
  }
  // ---------- a turn ----------
  async prompt(blocks) {
    if (this.session.busy) throw new RpcError(INVALID_REQUEST, "This session is still working on the previous message");
    if (!getApiKey()) throw new RpcError(AUTH_REQUIRED, "Authentication required");
    await this.conn.ensureModel();
    let text = this.promptText(Array.isArray(blocks) ? blocks : []);
    if (!text.trim()) throw new RpcError(INVALID_PARAMS, "The message is empty");
    this.done = void 0, this.lastError = void 0, this.tools.clear(), await this.session.run(text), this.flushOutputs(), this.persist();
    let reason = this.done ? this.done.reason : "error", error = this.lastError;
    if (reason === "stopped") return { stopReason: "cancelled" };
    if (error?.status === 401) throw new RpcError(AUTH_REQUIRED, error.message);
    return error && this.say(`

**${error.message}**
`), reason === "maxSteps" ? { stopReason: "max_turn_requests" } : { stopReason: "end_turn" };
  }
  cancel() {
    this.session.cancel();
    for (let cancel of [...this.cancelAsks]) cancel();
  }
  /** The user's message as plain text; mentioned files are attached the way `@file` is in the terminal. */
  promptText(blocks) {
    let parts = [], attached = [], attach = (name, text2) => attached.push(`Contents of @${name}:
${fenced(text2.length > 6e4 ? `${text2.slice(0, 6e4)}
\u2026 (truncated)` : text2)}`), nameOf = (uri) => {
      try {
        if (uri.startsWith("file:")) {
          let abs = (0, import_url.fileURLToPath)(uri), rel = path13.relative(this.root, abs);
          return rel && !rel.startsWith("..") && !path13.isAbsolute(rel) ? rel.replace(/\\/g, "/") : abs;
        }
      } catch {
      }
      return uri;
    };
    for (let b of blocks)
      if (!(!b || typeof b != "object"))
        if (b.type === "text" && typeof b.text == "string") parts.push(b.text);
        else if (b.type === "resource_link" && typeof b.uri == "string") {
          let name = nameOf(b.uri);
          parts.push(`@${name}`);
          try {
            if (!b.uri.startsWith("file:")) continue;
            let buf = fs12.readFileSync((0, import_url.fileURLToPath)(b.uri));
            buf.byteLength <= 3e5 && !buf.subarray(0, 4096).includes(0) && attach(name, buf.toString("utf8"));
          } catch {
          }
        } else if (b.type === "resource" && b.resource && typeof b.resource.uri == "string") {
          let name = nameOf(b.resource.uri);
          parts.push(`@${name}`), typeof b.resource.text == "string" && attach(name, b.resource.text);
        } else (b.type === "image" || b.type === "audio") && parts.push(`(an attached ${b.type} was left out: this agent takes text only)`);
    let text = parts.join(`
`).trim();
    return attached.length ? `${text}

${attached.join(`

`)}` : text;
  }
  persist() {
    try {
      let messages = this.session.exportMessages();
      if (!messages.some((m) => m.role === "user")) return;
      let title = titleFor(messages.map((m) => m.role === "user" && typeof m.content == "string" ? { ...m, content: m.content.split(`

Contents of @`)[0] } : m));
      title !== this.title && (this.title = title, this.update({ sessionUpdate: "session_info_update", title })), saveHistory({
        id: this.session.id,
        title,
        createdAt: this.session.createdAt,
        updatedAt: Date.now(),
        mode: this.session.mode,
        workspace: this.root,
        messages,
        totalCostUsd: this.session.costUsd
      });
    } catch (err) {
      reportException("acp.persist", err, "warn");
    }
  }
  /** Shows a saved task again: the user's messages, the replies and the names of the steps that ran. */
  replay(messages) {
    for (let m of messages)
      if (m.role === "user") {
        let text = typeof m.content == "string" ? m.content : "";
        if (!text || text.startsWith("(")) continue;
        this.update({ sessionUpdate: "user_message_chunk", content: { type: "text", text: text.split(`

Contents of @`)[0] } });
      } else if (m.role === "assistant") {
        m.content && this.say(m.content);
        for (let call of m.tool_calls ?? []) {
          let args = {};
          try {
            let parsed = JSON.parse(call.function.arguments || "{}");
            parsed && typeof parsed == "object" && !Array.isArray(parsed) && (args = parsed);
          } catch {
          }
          let name = call.function.name;
          if (name === "task_complete") {
            args.summary && this.say(String(args.summary));
            continue;
          }
          this.update({ sessionUpdate: "tool_call", toolCallId: call.id, title: titleOf(name, args, describeCall(name, args)), kind: KINDS[name] ?? "other", status: "completed" });
        }
      }
  }
  // ---------- Session events → ACP updates ----------
  update(update) {
    this.conn.notify("session/update", { sessionId: this.id, update });
  }
  say(text) {
    this.update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text } });
  }
  tool(id, fields) {
    this.update({ sessionUpdate: "tool_call_update", toolCallId: id, ...fields });
  }
  /** The arguments of a tool call, read from the model's own message (the event carries only a label). */
  argsOf(id) {
    for (let i = this.session.messages.length - 1; i >= 0; i--) {
      let m = this.session.messages[i];
      if (m.role !== "assistant" || !m.tool_calls) continue;
      let call = m.tool_calls.find((c2) => c2.id === id);
      if (call)
        try {
          let parsed = JSON.parse(call.function.arguments || "{}");
          return parsed && typeof parsed == "object" && !Array.isArray(parsed) ? parsed : {};
        } catch {
          return {};
        }
    }
    return {};
  }
  absolute(file) {
    return path13.resolve(this.root, file);
  }
  onEvent(e) {
    switch (e.type) {
      case "assistantDelta":
        e.text && this.say(e.text);
        return;
      case "toolStart": {
        let args = this.argsOf(e.id), title = titleOf(e.name, args, e.label);
        this.tools.set(e.id, { name: e.name, title, output: "" });
        let file = typeof args.path == "string" && args.path ? args.path : typeof args.from == "string" && args.from ? args.from : "", line = e.name === "read_lines" ? Number(args.start) : Number(args.line);
        this.update({
          sessionUpdate: "tool_call",
          toolCallId: e.id,
          title,
          kind: KINDS[e.name] ?? "other",
          status: "in_progress",
          rawInput: args,
          ...file ? { locations: [{ path: this.absolute(file), ...Number.isInteger(line) && line > 0 ? { line } : {} }] } : {}
        });
        return;
      }
      case "toolEnd": {
        let t = this.tools.get(e.id);
        if (!e.ok) {
          this.finishTool(e.id, "failed", e.summary ? textContent(e.summary) : void 0);
          return;
        }
        if (t && ENDS_LATER.has(t.name)) return;
        this.finishTool(e.id, "completed");
        return;
      }
      case "edit": {
        let t = this.tools.get(e.id), absolute = this.absolute(e.path);
        if (e.status === "pending") {
          let before = null;
          if (!e.isNew)
            try {
              before = fs12.readFileSync(absolute, "utf8");
            } catch {
              before = null;
            }
          let preview = fenced(e.diff.map((l) => l.kind === "add" ? `+${l.text}` : l.kind === "del" ? `-${l.text}` : ` ${l.text}`).join(`
`), "diff");
          t && (t.file = { absolute, before }, t.preview = preview), this.tool(e.id, { content: textContent(preview), locations: [{ path: absolute }] });
        } else if (e.status === "applied") {
          let content;
          try {
            content = [{ type: "diff", path: absolute, oldText: t?.file?.before ?? null, newText: fs12.readFileSync(absolute, "utf8") }];
          } catch {
            content = void 0;
          }
          this.finishTool(e.id, "completed", content);
        } else this.finishTool(e.id, "failed", textContent(`Not applied: you rejected this edit.

${t?.preview ?? ""}`.trim()));
        return;
      }
      case "command": {
        if (e.status === "running") this.tool(e.id, { status: "in_progress" });
        else if (e.status === "ran") {
          let t = this.tools.get(e.id);
          t?.timer && clearTimeout(t.timer);
          let output = (e.output ?? t?.output ?? "").slice(-OUTPUT_CAP2), tail = e.exitCode === void 0 ? "still running in the background" : `exit code ${e.exitCode}`;
          this.finishTool(e.id, e.exitCode === void 0 || e.exitCode === 0 ? "completed" : "failed", textContent(`${output.trim() ? `${fenced(output)}

` : ""}${tail}`));
        } else e.status === "skipped" && this.finishTool(e.id, "failed", textContent("Not run: you declined this command."));
        return;
      }
      case "commandOutput": {
        let t = this.tools.get(e.id);
        if (!t) return;
        t.output = (t.output + e.chunk).slice(-OUTPUT_CAP2), t.timer || (t.timer = setTimeout(() => {
          t.timer = void 0, this.tools.has(e.id) && this.tool(e.id, { content: textContent(fenced(t.output)) });
        }, 250));
        return;
      }
      case "screenshot": {
        let m = /^data:([^;,]+);base64,(.*)$/s.exec(e.dataUrl);
        m && this.tool(e.id, { content: [{ type: "content", content: { type: "image", mimeType: m[1], data: m[2] } }] });
        return;
      }
      case "modeChanged": {
        let next = e.mode === "plan" ? "plan" : this.approve ? "auto" : "ask";
        next !== this.modeId && this.setMode(next, !1);
        return;
      }
      case "info":
        this.update({ sessionUpdate: "agent_thought_chunk", content: { type: "text", text: `${e.message}
` } });
        return;
      case "error":
        this.lastError = { message: e.message, status: e.status };
        return;
      case "done":
        this.done = e, e.reason === "complete" && e.summary && this.say(`

${e.summary}
`);
        return;
      default:
        return;
    }
  }
  finishTool(id, status, content) {
    let t = this.tools.get(id);
    t?.timer && clearTimeout(t.timer), this.tools.delete(id), this.tool(id, { status, ...content ? { content } : {} });
  }
  flushOutputs() {
    for (let t of this.tools.values()) t.timer && clearTimeout(t.timer);
    this.tools.clear();
  }
  // ---------- questions to the user ----------
  /** Asks the client to let the user choose one of `options`; "" when the turn was cancelled or the client failed. */
  async choose(toolCall, options) {
    let cancel, cancelled = new Promise((resolve5) => {
      cancel = () => resolve5("");
    });
    this.cancelAsks.add(cancel);
    try {
      let answer = this.conn.request("session/request_permission", { sessionId: this.id, toolCall, options }).then((result) => result?.outcome?.outcome === "selected" ? String(result.outcome.optionId ?? "") : "").catch(() => "");
      return await Promise.race([answer, cancelled]);
    } finally {
      this.cancelAsks.delete(cancel);
    }
  }
  async askApproval(kind, id) {
    let t = this.tools.get(id);
    this.tool(id, { status: "pending" });
    let picked = await this.choose(
      { toolCallId: id, ...t ? { title: t.title, kind: KINDS[t.name] ?? "other" } : {}, status: "pending", ...t?.preview ? { content: textContent(t.preview) } : {} },
      [
        { optionId: "allow", name: "Allow", kind: "allow_once" },
        { optionId: "allow_all", name: kind === "edit" ? "Allow all edits in this task" : "Allow all commands in this task", kind: "allow_always" },
        { optionId: "reject", name: "Reject", kind: "reject_once" }
      ]
    );
    return (picked === "allow" || picked === "allow_all") && this.tool(id, { status: "in_progress" }), picked === "allow" ? "yes" : picked === "allow_all" ? "all" : "no";
  }
  async askQuestion(id, question, options) {
    if (!options.length)
      return this.say(`

**${question}**
`), this.finishTool(id, "completed"), "";
    this.tool(id, { title: question, status: "pending" });
    let picked = await this.choose(
      { toolCallId: id, title: question, kind: "other", status: "pending" },
      options.map((name, i) => ({ optionId: `option_${i}`, name, kind: "allow_once" }))
    ), answer = picked.startsWith("option_") ? options[Number(picked.slice(7))] ?? "" : "";
    return this.finishTool(id, "completed", answer ? textContent(answer) : void 0), answer;
  }
};
async function login() {
  let rl = readline.createInterface({ input: process.stdin, output: process.stdout }), ask = (q) => new Promise((resolve5) => rl.question(q, resolve5));
  try {
    for (process.stdout.write(`Get your API key at ${brand.keysUrl} (it starts with ${brand.keyPrefix}).
`); ; ) {
      let key = (await ask("API key (empty to cancel): ")).trim();
      if (!key) return 1;
      if (!key.startsWith(brand.keyPrefix) || key.length < 20) {
        process.stdout.write(`${brand.badKey}
`);
        continue;
      }
      try {
        return await verifyKey(key), setApiKey(key), process.stdout.write(`Key saved. You can go back to your editor.
`), 0;
      } catch (err) {
        process.stdout.write(`${err instanceof Error ? err.message : String(err)}
`);
      }
    }
  } finally {
    rl.close();
  }
}
async function runAcp(argv) {
  if (argv.includes("--login")) return login();
  let out = process.stdout.write.bind(process.stdout);
  process.stdout.write = (chunk, ...rest) => process.stderr.write(chunk, ...rest);
  let conn = new Connection((message) => out(`${JSON.stringify(message)}
`));
  return new Promise((resolve5) => {
    let buffer = "", closed = !1, close = () => {
      closed || (closed = !0, conn.shutdown(), flushErrorReports(1200).finally(() => resolve5(0)), setTimeout(() => process.exit(0), 3e3).unref());
    };
    process.stdin.setEncoding("utf8"), process.stdin.on("data", (chunk) => {
      buffer += chunk;
      let at;
      for (; (at = buffer.indexOf(`
`)) !== -1; ) {
        let line = buffer.slice(0, at).trim();
        buffer = buffer.slice(at + 1), line && conn.receive(line);
      }
    }), process.stdin.on("end", close), process.stdin.on("close", close), process.stdin.on("error", close);
  });
}

// src/cli.ts
function shown(where, e) {
  return reportShown(where, e), e instanceof Error ? e.message : String(e);
}
function installRtlOutput(shapeOnly) {
  let write = process.stdout.write.bind(process.stdout);
  process.stdout.write = (chunk, ...rest) => (typeof chunk == "string" && hasArabic(chunk) && (chunk = fixRtl(chunk, shapeOnly)), write(chunk, ...rest));
}
var VERSION2 = "1.0.12";
function parseArgs(argv) {
  let a = { print: !1, plan: !1, yes: !1, ask: !1, cwd: process.cwd(), continue: !1, help: !1, version: !1, update: !1 }, rest = [];
  for (let i = 0; i < argv.length; i++) {
    let x = argv[i], next = () => argv[++i];
    i === 0 && x === "update" || x === "--update" ? a.update = !0 : x === "-p" || x === "--print" ? a.print = !0 : x === "--plan" ? a.plan = !0 : x === "-y" || x === "--yes" || x === "--auto" ? a.yes = !0 : x === "--ask" ? a.ask = !0 : x === "-c" || x === "--continue" ? a.continue = !0 : x === "-r" || x === "--resume" ? a.resume = next() : x === "--cwd" || x === "-C" ? a.cwd = path14.resolve(next() ?? ".") : x === "--key" ? a.key = next() : x === "-h" || x === "--help" ? a.help = !0 : x === "-v" || x === "--version" ? a.version = !0 : x === "--" ? (rest.push(...argv.slice(i + 1)), i = argv.length) : rest.push(x);
  }
  return rest.length && (a.prompt = rest.join(" ")), a;
}
var HELP = `${c.bold("IQ Son")} ${c.gray(`v${VERSION2}`)} \u2014 AI coding agent for your terminal

${c.bold("Usage")}
  iqson                      interactive session in the current folder
  iqson "add a /health route" run one task interactively
  iqson -p "explain src/"    print mode: non-interactive, auto-approves, exits when done
  iqson -c                   continue the last task in this folder
  iqson -r <id>              resume a task from /history
  iqson update               update to the latest version from iqson.ai
  iqson acp                  run inside an editor that speaks the Agent Client Protocol (Zed and others)
  iqson library connect <token>   connect the free IQ Son design library to Claude Code / Codex / VS Code
  iqson library search <query>    search designs;  iqson library get <id>  copies one into this project

${c.bold("Options")}
  -p, --print        non-interactive; approve everything, print result, exit (for scripts/CI)
  -y, --yes          auto-approve edits and commands (this is the default)
      --ask          confirm each edit and command before it happens
      --plan         start in PLAN mode (read-only)
  -C, --cwd <dir>    project folder (default: current directory)
      --key <key>    use this API key (or set IQSON_API_KEY)
  -c, --continue     continue the most recent task in this folder
  -r, --resume <id>  resume a specific task
  -v, --version      print version
  -h, --help         this help

${c.bold("In the session")}
  /help              show commands
  /plan  /code       switch mode (plan = read-only analysis, code = can edit and run)
  /auto on|off       auto-approve edits and commands (saved; default on)
  /key               set or replace your IQ Son API key
  /wallet            show wallet balance${brand.fixedModel === null ? `
  /model [n]         list the models, or pick one` : ""}
  /changes           files changed in this task
  /undo              revert the files this session edited;  /undo all = full git checkpoint rollback
  /revert <file>     revert one file
  /history           list recent tasks;  /resume <n> to open one;  /delete <n>
  /new               start a fresh task
  /set <key> <value> change a setting;  /settings to list them
  /cost              tokens and estimated cost so far
  /update            check for a new version and install it now
                     (new versions also install themselves in the background; /set autoUpdate false to stop that)
  /exit              quit (Ctrl+C twice also quits)

  @path/to/file      attach a file's contents to your message
  !command           run a shell command directly
  End a line with \\  to keep typing on the next line.

Instructions files ${c.gray("AGENTS.md")} and ${c.gray(".iqson.md")} in the project root are sent with every task.
Config: ${c.gray(configPath())}
`, Terminal = class {
  constructor(root, autoApprove, printMode) {
    this.printMode = printMode;
    this.root = root, this.autoApprove = autoApprove;
    let interactive = isTTY && !printMode, mode = rtlMode(getSettings().rtl);
    this.rtl = mode !== "off", this.rtl && installRtlOutput(mode === "shape"), this.rl = readline2.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: interactive,
      completer: makeCompleter(root)
    }), this.rl.on("SIGINT", () => this.onSigint()), this.session = new Session(this.makeHost()), interactive && this.installSlashMenu();
  }
  rl;
  session;
  spinner = new Spinner();
  md;
  root;
  /** Session override: true/false forces it, null uses the saved settings (default: on). */
  autoApprove;
  lastSigint = 0;
  steps = 0;
  pendingLines = [];
  closed = !1;
  promptCache;
  asking = !1;
  cmdOutputLines = 0;
  rtl = !1;
  /**
   * Claude-Code-style command menu: as soon as the line is just "/" (or "/" plus a few letters),
   * print the matching commands under the input and redraw the prompt with the text preserved.
   */
  installSlashMenu() {
    readline2.emitKeypressEvents(process.stdin, this.rl);
    let lastShown = "";
    process.stdin.on("keypress", (_ch, key) => {
      this.asking || this.session.busy || this.closed || key?.ctrl || key?.name === "return" || key?.name === "enter" || key?.name === "tab" || setImmediate(() => {
        if (this.closed || this.inputClosed || this.asking || this.session.busy) return;
        let line = this.rl.line ?? "";
        if (this.rtl && hasArabic(line))
          try {
            this.rl._refreshLine?.();
          } catch {
          }
        let show = line.startsWith("/") && !line.includes(" ") && line.length <= 12;
        if (!show || line === lastShown) {
          show || (lastShown = "");
          return;
        }
        lastShown = line, process.stdout.write(`
${commandMenu(line, c.bone, c.gray)}
`), this.rl.prompt(!0);
      });
    });
  }
  makeHost() {
    return {
      root: this.root,
      workspaceName: path14.basename(this.root),
      platform: `${os6.platform()} ${os6.release()}, shell ${process.env.ComSpec ?? process.env.SHELL ?? "default"}`,
      getKey: async () => getApiKey(),
      emit: (e) => this.onEvent(e),
      askApproval: (kind, id) => this.askApproval(kind, id),
      askQuestion: (_id, question, options) => this.askQuestion(question, options),
      settings: () => {
        let s = getSettings();
        return this.autoApprove !== null ? { ...s, autoApproveEdits: this.autoApprove, autoApproveCommands: this.autoApprove } : s;
      },
      prompt: async (key, signal) => {
        if (this.promptCache && Date.now() - this.promptCache.at < 3e5) return this.promptCache.prompt;
        try {
          let ac = new AbortController(), t = setTimeout(() => ac.abort(), 8e3);
          if (signal?.addEventListener("abort", () => ac.abort(), { once: !0 }), !brand.serverPrompt) return DEFAULT_PROMPT;
          let p = (await getCoderPrompt(key, ac.signal).finally(() => clearTimeout(t))).trim() || DEFAULT_PROMPT;
          return this.promptCache = { at: Date.now(), prompt: p }, p;
        } catch {
          return this.promptCache?.prompt ?? DEFAULT_PROMPT;
        }
      },
      projectInstructions: async () => {
        let out = [];
        for (let f of ["AGENTS.md", ".iqson.md", ".iqson-coder.md"])
          try {
            let t = fs13.readFileSync(path14.join(this.root, f), "utf8").trim();
            t && out.push(t.slice(0, 2e4));
          } catch {
          }
        return out.join(`

`);
      }
    };
  }
  // ---------- event rendering ----------
  onEvent(e) {
    switch (e.type) {
      case "assistantStart":
        this.spinner.stop(), process.stdout.write(`
`), this.md = new MarkdownStream();
        return;
      case "assistantDelta":
        this.md?.push(e.text);
        return;
      case "assistantEnd":
        this.md?.end(), this.md = void 0;
        return;
      case "toolStart":
        this.labels.set(e.id, e.label), this.spinner.start(e.label);
        return;
      case "toolEnd": {
        let label = this.labels.get(e.id) ?? "";
        this.labels.delete(e.id), this.spinner.stop(`${e.ok ? c.green("\u25CF") : c.red("\u25CF")} ${label}${e.summary ? c.gray(` \xB7 ${truncateLine(e.summary, 80)}`) : ""}`);
        return;
      }
      case "edit":
        e.status === "pending" ? process.stdout.write(renderDiff(e.path, e.isNew, e.diff, e.added, e.removed) + `
`) : e.status === "applied" ? process.stdout.write(c.green(`  \u2713 ${e.isNew ? "created" : "updated"} ${e.path}`) + `
`) : process.stdout.write(c.yellow(`  \u2717 edit to ${e.path} rejected`) + `
`);
        return;
      case "command":
        if (e.status === "pending")
          this.spinner.stop(), this.shownCommands.add(e.id), process.stdout.write(`${c.bold("$")} ${e.command}
`);
        else if (e.status === "running")
          this.spinner.stop(), this.cmdOutputLines = 0, this.shownCommands.has(e.id) || process.stdout.write(`${c.bold("$")} ${e.command}
`), this.shownCommands.delete(e.id);
        else if (e.status === "ran") {
          let code = e.exitCode;
          process.stdout.write(code === void 0 ? c.gray(`  \u21B3 still running in background
`) : code === 0 ? c.gray(`  \u21B3 exit 0
`) : c.red(`  \u21B3 exit ${code}
`));
        } else process.stdout.write(c.yellow(`  \u2717 skipped
`));
        return;
      case "commandOutput": {
        let lines = e.chunk.replace(/\r\n?/g, `
`).split(`
`).filter((l) => l.length);
        for (let l of lines)
          this.cmdOutputLines++ < 60 ? process.stdout.write(c.gray(`  ${truncateLine(l)}`) + `
`) : this.cmdOutputLines === 61 && process.stdout.write(c.gray("  \u2026") + `
`);
        return;
      }
      case "question":
        this.spinner.stop();
        return;
      case "screenshot":
        process.stdout.write(c.gray(`  (screenshot captured and sent to the model)
`));
        return;
      case "modeChanged":
        process.stdout.write(c.magenta(`  mode \u2192 ${e.mode.toUpperCase()}
`));
        return;
      case "needCode":
        process.stdout.write(c.yellow(`  (${e.tool} blocked in PLAN mode \u2014 type /code and say "go" to execute)
`));
        return;
      case "changes":
        return;
      case "usage":
        return;
      case "progress":
        this.steps = e.step;
        return;
      case "info":
        this.spinner.stop(), process.stdout.write(c.gray(`  ${e.message}
`));
        return;
      case "error":
        this.spinner.stop(), process.stdout.write(`
${c.red("\u2717")} ${e.message}
`), e.status === 401 && !this.printMode && process.stdout.write(c.gray(`  Run /key to set a new key.
`));
        return;
      case "done":
        this.spinner.stop(), this.md?.end(), this.md = void 0, e.reason === "complete" && e.summary ? process.stdout.write(`
${c.green("\u2713")} ${renderMarkdown(e.summary).replace(/\n/g, `
  `)}
`) : e.reason === "stopped" && process.stdout.write(`
${c.yellow("\u25A0")} ${c.bold("Stopped.")} ${c.gray("Type a follow-up to continue, /undo to revert, or /new to start over.")}
`), this.printFooter();
        return;
    }
  }
  labels = /* @__PURE__ */ new Map();
  shownCommands = /* @__PURE__ */ new Set();
  printFooter() {
    let s = this.session, changed = s.changedFiles(), parts = [`${this.steps} step${this.steps === 1 ? "" : "s"}`, `${Math.round(s.tokens / 1e3)}k tokens`, `\u2248 ${formatCost(s.costUsd)}`];
    changed.length && parts.push(`${changed.length} file${changed.length === 1 ? "" : "s"} changed`), process.stdout.write(c.gray(`  ${parts.join(" \xB7 ")}
`));
  }
  // ---------- prompts ----------
  cancelQuestion;
  question(prompt) {
    return this.inputClosed || this.closed ? Promise.resolve("") : (this.asking = !0, new Promise((resolve5) => {
      let settled = !1, finish = (answer) => {
        settled || (settled = !0, this.asking = !1, this.cancelQuestion = void 0, resolve5(answer));
      };
      this.cancelQuestion = () => {
        process.stdout.write(`
`), finish("");
      };
      try {
        this.rl.question(prompt, (answer) => finish(answer));
      } catch (e) {
        finish("");
      }
    }));
  }
  async askApproval(kind, _id) {
    if (this.printMode || this.autoApprove === !0) return "yes";
    this.spinner.stop();
    let what = kind === "edit" ? "Apply this edit?" : "Run this command?";
    for (; ; ) {
      let a = (await this.question(`${c.cyan("?")} ${what} ${c.gray("[y]es / [n]o / [a]ll for this task")} `)).trim().toLowerCase();
      if (a === "" || a === "y" || a === "yes") return "yes";
      if (a === "n" || a === "no") return "no";
      if (a === "a" || a === "all") return "all";
    }
  }
  async askQuestion(question, options) {
    if (this.spinner.stop(), process.stdout.write(`
${c.cyan("?")} ${c.bold(question)}
`), options.forEach((o, i) => process.stdout.write(`  ${c.cyan(String(i + 1))}. ${o}
`)), this.printMode) return "";
    let a = (await this.question(c.gray("  number or free text \u203A "))).trim(), n = Number(a);
    return Number.isInteger(n) && n >= 1 && n <= options.length ? options[n - 1] : a;
  }
  shellAbort;
  onSigint() {
    let now = Date.now();
    if (this.shellAbort) {
      this.shellAbort.abort();
      return;
    }
    if (this.session.busy) {
      if (now - this.lastSigint < 2e3) return this.exit(130);
      this.lastSigint = now, this.session.cancel(), this.asking ? this.cancelQuestion?.() : process.stdout.write(c.gray(`
(stopping\u2026 press Ctrl+C again to force quit)
`));
      return;
    }
    if (this.asking) {
      this.cancelQuestion?.();
      return;
    }
    if (now - this.lastSigint < 2e3) return this.exit();
    this.lastSigint = now, process.stdout.write(c.gray(`
(press Ctrl+C again to exit, or type /exit)
`)), this.showPrompt();
  }
  // ---------- main loop ----------
  /** After an internal error: stop whatever was running and give the prompt back. */
  recover() {
    try {
      this.spinner.stop(), this.md?.end(), this.md = void 0, this.session.busy && this.session.cancel(), this.asking = !1, this.printMode ? this.exit(1) : this.showPrompt();
    } catch {
    }
  }
  effectiveAuto() {
    if (this.autoApprove !== null) return this.autoApprove;
    let s = getSettings();
    return s.autoApproveEdits && s.autoApproveCommands;
  }
  async banner() {
    let key = getApiKey(), auto = this.effectiveAuto(), s = getSettings(), folder = this.root.length > 60 ? `\u2026${this.root.slice(-59)}` : this.root, info = [
      "",
      `${brandName("IQ Son")} ${c.gray(`v${VERSION2}`)}`,
      c.gray(`${model.name || model.id || "model: /model"} \xB7 ${s.reasoning === "high" ? "high" : "low"} effort \xB7 ${this.session.mode === "plan" ? "PLAN mode" : "CODE mode"}`),
      c.gray(folder),
      "",
      key ? `${c.ember("Type a task")} ${c.gray('like "add a /health route and a test", or /help.')}` : c.yellow(`No API key yet. Type /key to add one (get it at ${brand.keysUrl}).`),
      c.gray(`Switch anytime with ${c.bone("/plan")}${c.gray(" or ")}${c.bone("/code")}${c.gray("; undo everything with ")}${c.bone("/undo")}${c.gray(".")}`)
    ], block = welcomeBlock(info);
    process.stdout.write(`
${block}

`), await playLogo(block.split(`
`).length, { text: "IQ Son", line: 1 }), process.stdout.write(
      statusLine([
        auto ? `${c.ember("\u25B6\u25B6 auto mode on")} ${c.gray("(/auto off to confirm each step)")}` : `${c.yellow("\u25A0 asks before each edit and command")} ${c.gray("(/auto on to stop asking)")}`,
        `${c.bone("/help")} ${c.gray("for commands")}`
      ]) + `

`
    );
    let landed = justUpdatedNotice(VERSION2);
    landed && process.stdout.write(c.green(`\u2713 ${landed}
`)), checkForUpdate(VERSION2).then((m) => {
      if (m) {
        if (!getSettings().autoUpdate) {
          process.stdout.write(c.yellow(`\u2191 IQ Son ${m.version} is available (you have ${VERSION2}). Run /update or "iqson update".
`));
          return;
        }
        autoUpdateInBackground(VERSION2, m) === "started" && process.stdout.write(c.gray(`\u2191 Installing IQ Son ${m.version} in the background; it will be used next time you start iqson.
`));
      }
    });
  }
  async update() {
    this.spinner.start("checking for updates");
    let m = await fetchManifest();
    if (!m) {
      reportShown("update.check", "Could not reach the update server (npm and the site mirror)", "unreachable"), this.spinner.stop(c.red("Could not reach the update server."));
      return;
    }
    if (m.version === VERSION2) {
      this.spinner.stop(c.green(`\u2713 already on the latest version (${VERSION2})`));
      return;
    }
    this.spinner.stop(`${c.bold(`${VERSION2} \u2192 ${m.version}`)} ${c.gray(installSpec(m))}`);
    let code = await selfUpdate(m);
    code !== 0 && reportShown("update.install", `npm install of ${m.version} failed with exit ${code}`, `exit ${code}`), process.stdout.write(code === 0 ? c.green(`\u2713 updated to ${m.version}. Restart to use it.
`) : c.red(`\u2717 npm install failed (exit ${code}). Try manually: npm install -g ${installSpec(m)}
`));
  }
  inputClosed = !1;
  showPrompt() {
    this.closed || this.inputClosed || (this.rl.setPrompt(`${this.session.mode === "plan" ? c.magenta("plan \u276F") : c.ember("\u276F")} `), this.rl.prompt(!0));
  }
  async interactive(initial) {
    await this.ensureModel(!1), await this.banner(), getApiKey() || await this.setKeyInteractive(), initial && await this.handleInput(initial), this.showPrompt();
    let queue = Promise.resolve();
    this.rl.on("line", (line) => {
      this.asking || (queue = queue.then(() => this.onLine(line)).catch((err) => process.stdout.write(`${c.red("\u2717")} ${shown("cli.input", err)}
`)));
    }), this.rl.on("close", () => {
      this.inputClosed = !0, queue.then(() => this.exit());
    });
  }
  async onLine(raw) {
    if (raw.endsWith("\\")) {
      this.pendingLines.push(raw.slice(0, -1)), this.rl.setPrompt(c.gray("\u2026 ")), this.rl.prompt(!0);
      return;
    }
    let text = [...this.pendingLines, raw].join(`
`).trim();
    if (this.pendingLines = [], !text) return this.showPrompt();
    await this.handleInput(text), this.showPrompt();
  }
  async handleInput(text) {
    if (this.session.busy) {
      process.stdout.write(c.yellow(`Still working. Press Ctrl+C to stop the current task first.
`));
      return;
    }
    if (text.startsWith("/")) return this.slash(text);
    if (text.startsWith("!")) {
      let cmd = text.slice(1).trim();
      if (!cmd) return;
      this.shellAbort = new AbortController();
      try {
        let { output, exitCode } = await runCommand({ root: this.root, signal: this.shellAbort.signal }, cmd, 6e5, (chunk) => process.stdout.write(c.gray(chunk)));
        output.endsWith(`
`) || process.stdout.write(`
`), process.stdout.write(c.gray(`  \u21B3 ${this.shellAbort.signal.aborted ? "stopped" : `exit ${exitCode ?? "?"}`}
`));
      } finally {
        this.shellAbort = void 0;
      }
      return;
    }
    await this.runTask(text);
  }
  /** The account's models, as last read (only where there is a list to pick from). */
  models = [];
  /**
   * Where the account has its own list of models: reads it once and makes the saved pick (or the first model) the
   * one requests go to. False when no model can be used; `report` prints why.
   */
  async ensureModel(report = !0) {
    if (brand.fixedModel !== null || model.id) return !0;
    let key = getApiKey();
    if (!key) return !0;
    try {
      this.models = await getModels(key);
    } catch (e) {
      let text = shown("models.load", e);
      return report && process.stdout.write(c.red(text + `
`)), !1;
    }
    return useModel(this.models, getModelChoice()) ? !0 : (reportShown("models.load", "The account's model list has no model that can be used for coding", "no_models"), report && process.stdout.write(c.red(`No model is available for coding on this account right now.
`)), !1);
  }
  async runTask(text) {
    if (!await this.ensureModel()) return;
    let expanded = this.expandMentions(text);
    await this.session.run(expanded), this.persist();
  }
  expandMentions(text) {
    let names = [...new Set((text.match(/(?:^|\s)@([\w./\\-]+)/g) ?? []).map((m) => m.trim().slice(1).replace(/[.,;:!?]+$/, "")))].filter(Boolean).slice(0, 8);
    if (!names.length) return text;
    let blocks = [];
    for (let n of names)
      try {
        let abs = resolveInside(this.root, n), buf = fs13.readFileSync(abs);
        if (buf.byteLength > 3e5 || buf.subarray(0, 4096).includes(0)) continue;
        let t = buf.toString("utf8");
        blocks.push(`Contents of @${n}:
\`\`\`
${t.length > 6e4 ? `${t.slice(0, 6e4)}
\u2026 (truncated)` : t}
\`\`\``);
      } catch {
      }
    return blocks.length ? `${text}

${blocks.join(`

`)}` : text;
  }
  persist() {
    try {
      this.persistUnsafe();
    } catch (e) {
      crashLog("persist", e), process.stdout.write(c.yellow(`  (could not save history: ${e instanceof Error ? e.message : String(e)})
`));
    }
  }
  persistUnsafe() {
    let msgs = this.session.exportMessages();
    msgs.some((m) => m.role === "user") && saveHistory({
      id: this.session.id,
      title: titleFor(msgs),
      createdAt: this.session.createdAt,
      updatedAt: Date.now(),
      mode: this.session.mode,
      workspace: this.root,
      messages: msgs,
      totalCostUsd: this.session.costUsd
    });
  }
  // ---------- slash commands ----------
  async slash(input) {
    let [cmd, ...restParts] = input.slice(1).trim().split(/\s+/), rest = restParts.join(" "), w = (s) => process.stdout.write(s + `
`);
    switch (cmd.toLowerCase()) {
      case "":
        w(commandMenu("", c.bone, c.gray));
        return;
      case "help":
      case "?":
        w(HELP);
        return;
      case "exit":
      case "quit":
      case "q":
        return this.exit();
      case "plan":
        this.session.mode = "plan", w(c.magenta("PLAN mode: read-only analysis. Say 'go' after a plan to execute it."));
        return;
      case "code":
        this.session.mode = "code", w(c.cyan("CODE mode: can edit files and run commands."));
        return;
      case "mode":
        w(`mode: ${this.session.mode.toUpperCase()}`);
        return;
      case "auto": {
        let v = rest.trim().toLowerCase();
        v === "on" || v === "off" ? this.autoApprove = v === "on" : this.autoApprove = !this.effectiveAuto(), updateSettings({ autoApproveEdits: this.autoApprove, autoApproveCommands: this.autoApprove }), w(this.autoApprove ? c.yellow("auto-approve ON: edits and commands run without asking (saved)") : c.green("auto-approve OFF: you will confirm each edit and command (saved)"));
        return;
      }
      case "key":
        await this.setKeyInteractive(!0);
        return;
      case "wallet": {
        let key = getApiKey();
        if (!key) return w(c.yellow("No API key. Run /key first."));
        try {
          let wlt = await getWallet(key);
          if (w(`balance: ${c.bold(`${wlt.balance} ${wlt.asset}`)}${wlt.minimumBalance !== void 0 ? c.gray(`  (minimum ${wlt.minimumBalance})`) : ""}`), wlt.allowance) for (let line of allowanceLines(wlt.allowance)) w(line);
          w(c.gray(`deposit: ${wlt.depositUrl || WALLET_URL}`));
        } catch (e) {
          w(c.red(shown("wallet.load", e)));
        }
        return;
      }
      case "changes": {
        let files = this.session.changedFiles();
        if (!files.length) return w(c.gray(this.session.hasCheckpoint ? "No files edited by tools yet (a git checkpoint exists; /undo restores it)." : "No changes in this task."));
        w(files.map((f) => `  ${f}`).join(`
`));
        return;
      }
      case "undo": {
        let plan = this.session.undoPlan(), checkpointMode = rest.trim() === "all";
        if (plan.kind === "nothing" && !checkpointMode) return w(c.gray("Nothing to undo."));
        let msg;
        if (checkpointMode || plan.kind === "checkpoint") {
          if (!this.session.hasCheckpoint) return w(c.yellow("No git checkpoint for this session (not a git repo, or gitCheckpoints is off)."));
          msg = "Roll the WHOLE workspace back to the git checkpoint taken when this session started? Every file changed since then, including by commands or other tools, is reset, and new untracked files are deleted.";
        } else
          msg = `Undo this session's edits to ${plan.kind === "files" ? plan.files.length : 0} file(s)?${this.session.hasCheckpoint ? c.gray("  (use /undo all for a full git checkpoint rollback)") : ""}`;
        let a = (await this.question(`${c.yellow("!")} ${msg} ${c.gray("[y/N]")} `)).trim().toLowerCase();
        if (a !== "y" && a !== "yes") return w(c.gray("cancelled"));
        try {
          w(checkpointMode ? await this.session.restoreCheckpointNow() : await this.session.revertAll());
        } catch (e) {
          w(c.red(shown("cli.undo", e)));
        }
        return;
      }
      case "revert": {
        if (!rest.trim()) return w("usage: /revert <file>");
        try {
          w(await this.session.revertFile(rest.trim()));
        } catch (e) {
          w(c.red(shown("cli.revert", e)));
        }
        return;
      }
      case "new":
      case "clear":
        this.persist(), this.session.reset(), this.session = new Session(this.makeHost()), this.steps = 0, w(c.gray("New task. Previous one is in /history."));
        return;
      case "history": {
        let entries = listHistory(this.root);
        if (!entries.length) return w(c.gray("No history for this folder yet."));
        entries.slice(0, 20).forEach((h, i) => {
          w(`  ${c.cyan(String(i + 1).padStart(2))}. ${h.title}  ${c.gray(`${new Date(h.updatedAt).toLocaleString()} \xB7 ${h.mode} \xB7 ${formatCost(h.totalCostUsd)}`)}`);
        }), w(c.gray("  /resume <n> to open one, /delete <n> to remove it"));
        return;
      }
      case "resume": {
        let entries = listHistory(this.root), n = Number(rest), entry = Number.isInteger(n) && n >= 1 ? getHistory(entries[n - 1]?.id ?? "") : getHistory(rest.trim());
        if (!entry) return w(c.yellow("Not found. Use /history to list tasks."));
        this.loadEntry(entry.id);
        return;
      }
      case "delete": {
        let entries = listHistory(this.root), n = Number(rest), id = Number.isInteger(n) && n >= 1 ? entries[n - 1]?.id : rest.trim();
        if (!id) return w(c.yellow("Not found."));
        removeHistory(id), w(c.gray("deleted"));
        return;
      }
      case "settings": {
        let s = getSettings();
        for (let k of SETTING_KEYS) w(`  ${c.cyan(k.padEnd(20))} ${JSON.stringify(s[k])}`);
        w(c.gray(`  file: ${configPath()}   change with /set <key> <value>`));
        return;
      }
      case "set": {
        let [k, ...v] = restParts;
        if (!k || !v.length) return w("usage: /set <key> <value>   (see /settings)");
        try {
          updateSettings(parseSetting(k, v.join(" "))), w(c.green(`${k} = ${v.join(" ")}`));
        } catch (e) {
          w(c.red(shown("cli.set", e)));
        }
        return;
      }
      case "cost":
        this.printFooter();
        return;
      case "model": {
        if (brand.fixedModel !== null) return w(c.gray(`This service has one model: ${model.name || model.id}.`));
        let key = getApiKey();
        if (!key) return w(c.yellow("No API key. Run /key first."));
        try {
          this.models = await getModels(key);
        } catch (e) {
          return w(c.red(shown("models.load", e)));
        }
        if (!this.models.length)
          return reportShown("models.load", "The account's model list has no model that can be used for coding", "no_models"), w(c.red("No model is available for coding on this account right now."));
        let want = restParts.join(" ").trim();
        if (!want)
          return this.models.some((m) => m.id === model.id) || useModel(this.models, getModelChoice()), this.models.forEach((m, i) => {
            let price = m.currency ? c.gray(`  ${m.priceIn.toLocaleString("en-US")} in / ${m.priceOut.toLocaleString("en-US")} out ${m.currency} per 1M tokens`) : "";
            w(`  ${m.id === model.id ? c.green("\u25CF") : " "} ${c.cyan(String(i + 1).padStart(2))}. ${m.name}${m.name === m.id ? "" : c.gray(` (${m.id})`)}${price}`);
          }), w(c.gray("Pick one with /model <number>."));
        let picked = /^\d+$/.test(want) ? this.models[Number(want) - 1] : this.models.find((m) => m.id === want || m.name.toLowerCase() === want.toLowerCase());
        return picked ? (setModelChoice(picked.id), useModel(this.models, picked.id), w(c.green(`\u2713 model: ${picked.name}`))) : (reportShown("models.pick", `No such model: ${want.slice(0, 80)}`, "no_such_model"), w(c.red(`No such model: ${want}. Run /model to see the list.`)));
      }
      case "update":
        await this.update();
        return;
      default:
        w(c.yellow(`Unknown command /${cmd}. Did you mean:`)), w(commandMenu(cmd.slice(0, 2), c.bone, c.gray));
    }
  }
  loadEntry(id) {
    let entry = getHistory(id);
    if (!entry) return !1;
    this.persist(), this.session.reset(), this.session = new Session(this.makeHost()), this.session.load(entry.messages, entry.mode, entry.totalCostUsd), this.session.id = entry.id, this.session.createdAt = entry.createdAt, process.stdout.write(c.gray(`Resumed: ${entry.title}
`));
    let replay = entry.messages.filter((m) => m.role === "user" && typeof m.content == "string" && !m.content.startsWith("(") || m.role === "assistant" && m.content);
    for (let m of replay.slice(-6)) {
      let text = typeof m.content == "string" ? m.content : "";
      m.role === "user" ? process.stdout.write(`${c.cyan("\u276F")} ${truncateLine(text.split(`

Contents of @`)[0], 200)}
`) : process.stdout.write(`${renderMarkdown(text.slice(0, 1500))}
`);
    }
    return process.stdout.write(hr() + `
`), !0;
  }
  async setKeyInteractive(force = !1) {
    if (!(!force && getApiKey()))
      for (process.stdout.write(`Get your API key at ${c.underline(brand.keysUrl)} (it starts with ${brand.keyPrefix}).
`); ; ) {
        let key = (await this.question(`${c.cyan("?")} API key ${c.gray("(empty to skip)")}: `)).trim();
        if (!key) return;
        if (!key.startsWith(brand.keyPrefix) || key.length < 20) {
          reportShown("signin.key", `The pasted key was refused: ${key.startsWith(brand.keyPrefix) ? "too short" : "wrong prefix"} (${key.length} chars)`, "bad_key_format"), process.stdout.write(c.red(brand.badKey + `
`));
          continue;
        }
        this.spinner.start("checking key");
        try {
          await verifyKey(key), setApiKey(key), this.spinner.stop(c.green("\u2713 key saved")), model.id = brand.fixedModel ?? "", await this.ensureModel(!1);
          return;
        } catch (e) {
          this.spinner.stop(c.red(shown("signin.key", e)));
        }
      }
  }
  exit(code = 0) {
    if (!this.closed) {
      this.closed = !0, this.persist(), this.session.cancel(), stopAllBackground();
      let wasOpen = !this.inputClosed;
      this.inputClosed = !0, process.exitCode = code, wasOpen && this.rl.close(), process.stdin.pause(), flushErrorReports(1200), setTimeout(() => process.exit(code), 1500).unref();
    }
  }
};
async function main() {
  if (process.argv[2] === "library") {
    try {
      process.exitCode = await runLibraryCommand(process.argv.slice(3), process.cwd());
    } catch (err) {
      process.stderr.write(`${c.red("\u2717")} ${shown("library", err)}
`), process.exitCode = 1;
    }
    return;
  }
  if (process.argv[2] === "acp") {
    process.exitCode = await runAcp(process.argv.slice(3));
    return;
  }
  let args = parseArgs(process.argv.slice(2));
  if (args.help) return void process.stdout.write(HELP);
  if (args.version) return void process.stdout.write(`${VERSION2}
`);
  if (args.update) {
    let term2 = new Terminal(process.cwd(), null, !0);
    await term2.update(), term2.exit(0);
    return;
  }
  args.key && (process.env.IQSON_API_KEY = args.key), (!fs13.existsSync(args.cwd) || !fs13.statSync(args.cwd).isDirectory()) && (process.stderr.write(`Not a folder: ${args.cwd}
`), process.exit(2));
  let root = fs13.realpathSync(args.cwd), printPrompt = "";
  args.print && (printPrompt = args.prompt ?? (process.stdin.isTTY ? "" : fs13.readFileSync(0, "utf8").trim()), printPrompt || (process.stderr.write(`Print mode needs a prompt: iqson -p "your task"
`), process.exit(2)), getApiKey() || (reportShown("signin.key", "Print mode was started without an API key", "no_key"), process.stderr.write("No API key. Set IQSON_API_KEY or run `iqson` once interactively and use /key.\n"), await flushErrorReports(2e3), process.exit(1)));
  let term = new Terminal(root, args.yes || args.print ? !0 : args.ask ? !1 : null, args.print);
  if (activeTerminal = term, args.plan && (term.session.mode = "plan"), args.continue || args.resume) {
    let id = args.resume ?? listHistory(root)[0]?.id;
    (!id || !term.loadEntry(id)) && (process.stderr.write(`No task to resume in this folder.
`), process.exit(1));
  }
  if (args.print) {
    let prompt = printPrompt, failed = !1, origEmit = term.session.host.emit;
    term.session.host.emit = (e) => {
      e.type === "done" && e.reason === "error" && (failed = !0), origEmit(e);
    }, await term.runTask(prompt), term.exit(failed ? 1 : 0);
    return;
  }
  await term.interactive(args.prompt);
}
process.on("exit", () => stopAllBackground());
configureErrorReport({ key: getApiKey });
var activeTerminal;
function crashLog(kind, err) {
  try {
    let dir = path14.dirname(configPath());
    fs13.mkdirSync(dir, { recursive: !0 });
    let line = `${(/* @__PURE__ */ new Date()).toISOString()} ${kind}: ${err instanceof Error ? err.stack ?? err.message : String(err)}
`;
    fs13.appendFileSync(path14.join(dir, "errors.log"), line, "utf8");
  } catch {
  }
}
function onFatal(kind, err) {
  let code = err?.code;
  if (code === "EPIPE" || code === "ERR_STREAM_DESTROYED" || err?.name === "AbortError") return;
  crashLog(kind, err), reportException(kind, err);
  let msg = err instanceof Error ? err.message : String(err);
  try {
    process.stdout.write(`
${c.red("\u2717")} Internal error: ${msg}
${c.gray(`  details in ${path14.join(path14.dirname(configPath()), "errors.log")}`)}
`), activeTerminal && activeTerminal.recover();
  } catch {
  }
}
process.on("uncaughtException", (err) => onFatal("uncaughtException", err));
process.on("unhandledRejection", (err) => onFatal("unhandledRejection", err));
process.stdout.on("error", (err) => {
  err?.code !== "EPIPE" && onFatal("stdout", err);
});
main().catch((err) => {
  let msg = err instanceof ApiError || err instanceof Error ? err.message : String(err);
  process.stderr.write(`${c.red("\u2717")} ${msg}
`), reportException("startup", err), flushErrorReports(2e3).then(() => process.exit(1));
});
