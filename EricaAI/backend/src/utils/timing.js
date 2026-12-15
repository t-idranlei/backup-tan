import { AsyncLocalStorage } from "node:async_hooks";

// Oras at Gemini stats PER UPLOAD (gumagana kahit sabay-sabay ang uploads)
const store = new AsyncLocalStorage();

export const currentStats = () => store.getStore();

/** Patakbuhin ang fn na may sariling stats; returns { result, stats, totalMs } */
export async function withUploadStats(fn) {
  const stats = {
    started: Date.now(),
    stages: {}, // name -> ms
    calls: 0,
    geminiMs: 0,
    retries: 0,
    timeouts: 0,
    rateLimited: 0,
    thinking: 0,
    output: 0,
  };
  const result = await store.run(stats, fn);
  return { result, stats, totalMs: Date.now() - stats.started };
}

/** Sukatin ang isang stage (hal. "classify"); nagdadagdag kapag paulit-ulit */
export async function timeStage(name, fn) {
  const started = Date.now();
  try {
    return await fn();
  } finally {
    const stats = currentStats();
    if (stats) stats.stages[name] = (stats.stages[name] || 0) + (Date.now() - started);
  }
}

/** Simulan ang stage ngayon; tawagin ang ibinalik na function kapag tapos na */
export function startStage(name) {
  const stats = currentStats();
  const started = Date.now();
  let done = false;
  return () => {
    if (done || !stats) return;
    done = true;
    stats.stages[name] = (stats.stages[name] || 0) + (Date.now() - started);
  };
}

export function formatMs(ms) {
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}

const STAGE_LABEL = {
  pages: "split pages",
  classify: "classify",
  soa: "SOA tables",
  documents: "documents",
  save: "save & match",
};

/** Isang buod sa console pagkatapos ng bawat file */
export function logUploadSummary(fileName, { stats, totalMs }, outcome) {
  const stages = Object.entries(stats.stages)
    .map(([k, ms]) => `${STAGE_LABEL[k] || k} ${formatMs(ms)}`)
    .join(" · ");
  const retryParts = [stats.timeouts && `${stats.timeouts} timeout(s)`, stats.rateLimited && `${stats.rateLimited} rate-limited`].filter(Boolean);
  console.log(
    [
      `⏱️ ${fileName} — ${formatMs(totalMs)} total (${outcome})`,
      stages && `   ${stages}`,
      `   Gemini: ${stats.calls} call(s) (${formatMs(stats.geminiMs)}), ${stats.retries} retr${stats.retries === 1 ? "y" : "ies"}${retryParts.length ? ` (${retryParts.join(", ")})` : ""}, thinking ${stats.thinking.toLocaleString()} · output ${stats.output.toLocaleString()} tokens`,
    ]
      .filter(Boolean)
      .join("\n")
  );
}
