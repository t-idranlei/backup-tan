import sharp from "sharp";
import { isSignatory, isOrganization } from "../utils/names.js";
import { currentStats, timeStage } from "../utils/timing.js";

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.VERTEX_MODEL || "gemini-3.5-flash";
const ENDPOINT =
  process.env.VERTEX_ENDPOINT ||
  "https://aiplatform.googleapis.com/v1/publishers/google/models";

// GEMINI FALLBACK (kung sakaling hindi gumana yung VERTEX API)
// const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
// const ENDPOINT = process.env.GEMINI_ENDPOINT || "https://generativelanguage.googleapis.com/v1beta/models";

export const PAGE_KINDS = ["SOA", "LOE", "CHARGE_SLIP", "RECEIPT", "OTHER"];
const PATIENT_TYPES = ["IP", "OP"];
const BILL_TYPES = ["HB", "PF", "HB_PF"];

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

const CLASSIFY_PROMPT = (
  n,
  from = 1,
  to = n,
) => `You are reviewing a scanned claims packet that a Philippine hospital sent to an HMO.
The packet has ${n} page(s)${from !== 1 || to !== n ? `; these images are pages ${from} to ${to} of it` : ""}. Each image is preceded by its page label ("Page 1", "Page 2", ...).

1. For EVERY page return:
   - kind, exactly one of:
     - SOA: a Statement of Account / billing statement addressed to the HMO (the "Customer"), with a Bill / SOA / Statement No., that lists CLAIMS in a table: a patient-name column and one row per patient (or per claim), with amount columns. An SOA table can continue across several pages ("Page 1 of 2"). An SOA with only one patient row is still an SOA.
     - LOE: an HMO Letter of Authorization / Letter of Eligibility / reservation claim / approval, including its member conforme / consent page.
     - CHARGE_SLIP: a document about ONE patient's bill: itemized charges, a statement of charges, or a hospital bill summary. This INCLUDES pages titled "Summary of Statement of Account", "Detailed Patient Statement of Account", "Patient Statement of Account" or "Statement of Charges" that show ONE patient's name, admission details, a "Registry Tracking No.", itemized particulars (room, pharmacy, laboratory...), or a guarantor table ("Guarantor Name / Hospital Bill / Professional Fee / Guaranteed Total Amount"). These are NOT SOA pages, even though the title says "Statement of Account".
     - RECEIPT: an official receipt, collection receipt or acknowledgement.
     - OTHER: anything else.
     The words "Statement of Account" in a title do NOT make a page an SOA. Only a claims table for the HMO with a Bill / SOA No. does.
     A single page can show both an SOA table and a receipt; classify it as SOA.
   - soaNumber: for SOA pages only, the printed statement number on that page ("Bill No.", "SOA No.", "Statement No."), else null. Never a "Registry Tracking No.", "Admission No.", OR number or handwritten note.
   - patientName: the ONE patient (member) the page is about (LOE / CHARGE_SLIP / RECEIPT pages), else null. Take it only from a patient / member / name-of-patient field. If the page shows no patient field (e.g. the last page of a bill summary with only totals and signatures), use null.
   - signatories: AT MOST 3 names of people who SIGN or certify the page as hospital / HMO staff: the name next to "Certified Correct", "Prepared by", "Noted by", "Approved by", "Approved and Released By", "Issued By", "Cashier", "Authorized Representative", "Credit & Collection". NOT doctors listed in a table or in instructions, NOT names in item descriptions, NOT the patient or the member who signs a conforme. Empty list if none.
   - pageNumber / pageTotal: the page's own printed "Page X of Y" (e.g. "Page : 3 of 8" → 3 and 8), else null.
   - newDocument: true if this page starts a new document, false if it continues the document on the previous page (e.g. page 2 of the same LOE, the next "Page X of Y" of the same statement, or the totals/signature page that ends the previous page's bill summary).

   The patient is never a signatory: a hospital's credit & collection officer or cashier signs the documents of every patient.

2. A packet can hold more than one statement (for example a Hospital Bill SOA and a separate Professional Fee SOA, each with its own bill number). Return one entry in "statements" per distinct SOA bill number, and NO statement if no page is an SOA (a packet may contain only a patient's LOE, bill summary and charge slips):
   - soaNumber: the printed statement number ("Bill No.", "SOA No.", "Statement No."). Never a handwritten note, never a "Registry Tracking No.".
   - controlNumber: a handwritten or stamped control/batch number written on the SOA (e.g. "0925-R738884"), else null.
   - provider: the hospital or clinic that issued the SOA.
   - payorHmo: the customer / HMO billed (e.g. "MAXICARE HEALTHCARE CORPORATION").
   - soaDate: the printed statement or server date.
   - receivedStamp: the date of a "received" date stamp on the SOA, else null.
   - title: the statement title as printed (e.g. "Statement of Account (Outpatient)").
   - patientType: "IP" if the statement is for inpatients (title says Inpatient / admissions with discharge dates), "OP" if outpatient, null if it cannot be told.
   - billType: "HB" if the amounts are hospital charges only, "PF" if they are professional (doctors') fees only, "HB_PF" if the table has separate hospital bill AND professional fee amount columns.
   - grandTotal: the statement's printed Grand Total of the final amount column (the amount the HMO pays). If there is only one total, use it.
   - grandTotalPage: the page number where that grand total is printed.

Dates as YYYY-MM-DD. Numbers without commas or currency symbols. Use null when a value is absent or unreadable. Never guess.`;

const LINES_PROMPT = (
  pageNo,
  hint,
  signatories = [],
) => `This image is page ${pageNo} of a hospital Statement of Account (SOA) billed to an HMO.
Extract every patient/claim row of the SOA table on THIS page.

Rules:
- One entry per table row, top to bottom, in printed order. A patient name that wraps onto a second text line is still ONE row.
- Skip column headers, "Sub Total" and "Grand Total" rows, and everything outside the SOA table (stamps, receipts, signatures, handwritten notes).
- patientName: ONLY from the table's patient-name column ("Patient Name", "Name of Patient", "Member"). Never a name printed outside the table: not the person next to "Certified Correct", "Prepared by", "Noted by", "Cashier", "Credit & Collection", "Authorized Representative" or under a signature line; not a doctor; not the HMO / guarantor / hospital.${signatories.length ? `\n  These people sign the packet's documents and are NEVER patients: ${signatories.join("; ")}.` : ""}
- If the page has no table with a patient-name column (for example a single patient's bill summary or a "Guarantor Name / Hospital Bill / Professional Fee / Guaranteed Total Amount" box), return "lines": [] — do not make up a row.
- columns: the headers of every MONEY column of the table, left to right, exactly as printed (e.g. ["Exam /Proc /Others", "Total Supplies", "Total Medicines", "Post Adjustment", "PFAmount", "Net Guaranteed Amount"]).
- charges: for each row, one { label, amount } per money column, using the same labels as "columns", including zero amounts.
- amountDue: the row's final amount, from the rightmost total column ("Total", "Net Guaranteed Amount", "Amount Due", "Net Amount").
- hospBill: the row's hospital-bill amount if the table has a hospital bill column ("Hosp Bill", "Hospital Bill", "HB"), else null.
- pfBill: the row's professional-fee amount if the table has a PF column ("PF Bill", "PF Amount", "Professional Fee"), else null.
- doctorName: the doctor of the row if the table has a doctor column and it is filled, else null.
- admissionDate: the admission, registry or service date of the row. dischargeDate only if the table has a discharge column.
- registryNo: the registry / admission / case number column. invoiceNo: a separate invoice / OR / reference number column, if any.
- Copy text and numbers exactly as printed. Numbers without commas or currency symbols; negative numbers keep their minus sign. Dates as YYYY-MM-DD.
- Use null when a field is absent or unreadable. Never guess or invent rows.
- box_2d: the bounding box of the WHOLE row (from the left edge of the patient name to the right edge of the amount, covering wrapped lines) as [ymin, xmin, ymax, xmax] normalized to 0-1000.

Also return pageSubtotal and grandTotal (final amount column) if they are printed on this page, else null.${hint ? `\n\n${hint}` : ""}`;

const DOC_PROMPTS = {
  LOE: `These page(s) are ONE HMO Letter of Authorization / Letter of Eligibility / reservation claim (e.g. Maxicare).
- patientName: the member / patient name.
- refNo: the approval number (e.g. "Reservation Claim No.", "Manual Approval", "LOA No.", "LOE No.", "Approval Code").
- amount: the issued limit / approved amount / total net bill covered by the HMO.
- policyNo, provider, coverage ("IP" or "OP" if stated), admissionDate / dischargeDate or effectivity date if shown, docDate (date issued).
- items: leave empty.`,
  CHARGE_SLIP: `These page(s) are ONE itemized charge slip / statement of charges / hospital bill summary for one patient.
- patientName: the patient name.
- refNo: the charge slip, invoice, bill or registry tracking number.
- items: every charge line, top to bottom: { date, description, qty, amount }. Do not include subtotal, total, deduction or payment lines as items.
- grossAmount: the total of all charges BEFORE deductions (PhilHealth, discounts, HMO), e.g. "Total Hospital Charges", "Gross Amount".
- hmoAmount: the amount covered / guaranteed by the HMO, e.g. "Guaranteed Total Amount", "Amount covered by Maxicare". hmoHospitalBill / hmoProfessionalFee: its hospital-bill and professional-fee parts if printed separately.
- Do NOT use "Total Amount Still Due", "Balance" or "Net Refund" for any amount.
- admissionDate / dischargeDate if shown, docDate (printed date).`,
  RECEIPT: `These page(s) are ONE official receipt / collection receipt.
- refNo: the receipt (OR) number.
- amount: the total amount received.
- patientName: only if a patient is named, else null.
- docDate: the receipt date.
- items: leave empty.`,
  OTHER: `Read these page(s) of a hospital claims packet.
- patientName: the patient named, if any.
- refNo: the main reference number printed, if any.
- amount: the main total amount printed, if any.
- items: leave empty.`,
};

const DOC_PROMPT = (
  docType,
  signatories = [],
) => `${DOC_PROMPTS[docType] || DOC_PROMPTS.OTHER}

patientName comes only from a patient / member / name-of-patient field. It is never a signatory or staff member (next to "Certified Correct", "Prepared by", "Noted by", "Approved and Released By", "Issued By", "Cashier", "Authorized Representative", or under a signature line), never a doctor, never the HMO or hospital.${signatories.length ? ` These people sign the packet's documents and are NEVER the patient: ${signatories.join("; ")}.` : ""}

Dates as YYYY-MM-DD. Numbers without commas or currency symbols. Copy names and numbers exactly as printed. Use null when a value is absent or unreadable. Never guess.`;

// ---------------------------------------------------------------------------
// Response schemas (Gemini structured output)
// ---------------------------------------------------------------------------

const str = { type: "STRING", nullable: true };
const num = { type: "NUMBER", nullable: true };
const oneOf = (values) => ({ type: "STRING", enum: values, nullable: true });

const CLASSIFY_SCHEMA = {
  type: "OBJECT",
  properties: {
    pages: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          pageNo: { type: "INTEGER" },
          kind: { type: "STRING", enum: PAGE_KINDS },
          soaNumber: str,
          patientName: str,
          signatories: { type: "ARRAY", items: { type: "STRING" }, maxItems: 3 },
          pageNumber: { type: "INTEGER", nullable: true },
          pageTotal: { type: "INTEGER", nullable: true },
          newDocument: { type: "BOOLEAN", nullable: true },
        },
        required: ["pageNo", "kind"],
      },
    },
    statements: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          soaNumber: str,
          controlNumber: str,
          provider: str,
          payorHmo: str,
          soaDate: str,
          receivedStamp: str,
          title: str,
          patientType: oneOf(PATIENT_TYPES),
          billType: oneOf(BILL_TYPES),
          grandTotal: num,
          grandTotalPage: { type: "INTEGER", nullable: true },
        },
      },
    },
  },
  required: ["pages", "statements"],
};

const LINES_SCHEMA = {
  type: "OBJECT",
  properties: {
    columns: { type: "ARRAY", items: { type: "STRING" } },
    lines: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          rowNo: { type: "INTEGER", nullable: true },
          patientName: str,
          registryNo: str,
          invoiceNo: str,
          admissionDate: str,
          dischargeDate: str,
          department: str,
          doctorName: str,
          hospBill: num,
          pfBill: num,
          amountDue: num,
          charges: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: { label: { type: "STRING" }, amount: num },
              required: ["label"],
            },
          },
          box_2d: { type: "ARRAY", items: { type: "INTEGER" } },
        },
        required: ["patientName", "amountDue", "box_2d"],
      },
    },
    pageSubtotal: num,
    grandTotal: num,
  },
  required: ["lines"],
};

const DOC_SCHEMA = {
  type: "OBJECT",
  properties: {
    patientName: str,
    refNo: str,
    amount: num,
    grossAmount: num,
    hmoAmount: num,
    hmoHospitalBill: num,
    hmoProfessionalFee: num,
    docDate: str,
    admissionDate: str,
    dischargeDate: str,
    policyNo: str,
    provider: str,
    coverage: oneOf(PATIENT_TYPES),
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { date: str, description: str, qty: num, amount: num },
      },
    },
  },
};

// ---------------------------------------------------------------------------
// Gemini call
// ---------------------------------------------------------------------------

async function toJpegBase64(pagePath, width) {
  const buf = await sharp(pagePath)
    .resize({ width, withoutEnlargement: true })
    .jpeg({ quality: 88 })
    .toBuffer();
  return buf.toString("base64");
}

function cleanJson(text) {
  const stripped = text.replace(/```json\s*/gi, "").replace(/```/g, "");
  return stripped.match(/\{[\s\S]*\}/)?.[0] || stripped;
}

// Ilang Gemini requests ang sabay-sabay sa buong server (iwas 429 "Resource exhausted")
const MAX_CONCURRENT = Number(process.env.GEMINI_CONCURRENCY) || 3;
const MAX_ATTEMPTS = 5;
let inFlight = 0;
const waiting = [];

async function withSlot(fn) {
  if (inFlight >= MAX_CONCURRENT)
    await new Promise((resolve) => waiting.push(resolve));
  inFlight++;
  try {
    return await fn();
  } finally {
    inFlight--;
    waiting.shift()?.();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 5s, 10s, 20s, 40s (+ konting random para hindi sabay-sabay ang retry)
const backoff = (attempt, retryAfter) =>
  (retryAfter
    ? retryAfter * 1000
    : Math.min(60_000, 5000 * 2 ** (attempt - 1))) +
  Math.random() * 1000;

// Kapag hindi tinanggap ng model ang thinkingConfig (hal. ibang model version), tatanggalin na lang ito
let useThinkingConfig = true;

/**
 * opts.maxOutputTokens   — limit ng sagot (maliit para sa classify para mabilis maputol ang "loop")
 * opts.maxTimeoutRetries — ilang beses uulitin kapag timeout; pagkatapos, error na may code "GEMINI_TIMEOUT"
 *                          para ang caller ang magdesisyon (hal. hatiin ang request imbes na ulitin)
 */
async function callGemini(parts, schema, opts = {}, attempt = 1) {
  if (!KEY) throw new Error("GEMINI_API_KEY is not set");
  const { maxOutputTokens = 16384, maxTimeoutRetries = MAX_ATTEMPTS - 1 } = opts;
  const timeoutsSoFar = opts._timeouts || 0;

  const images = parts.filter((p) => p.inline_data).length;
  // Timeout ayon sa laki ng request: 1 image = 55s, 2 = 65s, 12 = 165s (max 4 min).
  // Normal na 3–25s lang; ang lampas diyan ay hang sa Vertex, kaya mas mabuting mag-retry agad.
  const timeoutMs = Math.min(240_000, 45_000 + images * 10_000);
  const stats = currentStats();
  let started = 0;
  let res;
  try {
    res = await withSlot(() => {
      started = Date.now(); // oras ng mismong request, hindi kasama ang paghihintay ng slot
      return fetch(`${ENDPOINT}/${MODEL}:generateContent?key=${KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: schema,
            maxOutputTokens,
            ...(useThinkingConfig && { thinkingConfig: { thinkingLevel: "low" } }), // <-- ITO YUNG MAGIC LINE
          },
        }),
      });
    });
  } catch (err) {
    const timedOut = err.name === "TimeoutError";
    if (stats) {
      stats.geminiMs += started ? Date.now() - started : 0;
      if (timedOut) stats.timeouts++;
    }
    // Timeout: hanggang maxTimeoutRetries lang, tapos ibalik sa caller
    if (timedOut && timeoutsSoFar >= maxTimeoutRetries) {
      throw Object.assign(new Error(`Gemini timed out after ${timeoutsSoFar + 1} attempt(s) (${images} image(s))`), { code: "GEMINI_TIMEOUT" });
    }
    // Timeout o network error: subukan ulit
    if (attempt < MAX_ATTEMPTS) {
      if (stats) stats.retries++;
      console.warn(
        `⏳ Gemini ${timedOut ? "timed out" : `error (${err.message})`} after ${started ? ((Date.now() - started) / 1000).toFixed(0) : 0}s (${images} image(s), limit ${timeoutMs / 1000}s), retry ${attempt}/${MAX_ATTEMPTS - 1}...`,
      );
      await sleep(backoff(attempt));
      return callGemini(parts, schema, { ...opts, _timeouts: timeoutsSoFar + (timedOut ? 1 : 0) }, attempt + 1);
    }
    throw Object.assign(
      new Error(`Gemini ${timedOut ? "timed out" : err.message} after ${MAX_ATTEMPTS} attempts`),
      { code: timedOut ? "GEMINI_TIMEOUT" : "GEMINI_NETWORK" },
    );
  }

  if (!res.ok) {
    const body = await res.text();
    if (res.status === 400 && useThinkingConfig && /thinking/i.test(body)) {
      console.warn("⚠️ Model does not accept thinkingConfig — retrying without it");
      useThinkingConfig = false;
      return callGemini(parts, schema, opts, attempt);
    }
    // Retry kapag rate limit o server error
    if (attempt < MAX_ATTEMPTS && (res.status === 429 || res.status >= 500)) {
      if (stats) {
        stats.retries++;
        if (res.status === 429) stats.rateLimited++;
      }
      const retryAfter = Number(res.headers.get("retry-after")) || 0;
      console.warn(
        `⏳ Gemini ${res.status}, retry ${attempt}/${MAX_ATTEMPTS - 1}...`,
      );
      await sleep(backoff(attempt, retryAfter));
      return callGemini(parts, schema, opts, attempt + 1);
    }
    throw new Error(`Gemini ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = await res.json();
  const usage = json?.usageMetadata || {};
  if (stats) {
    stats.calls++;
    stats.geminiMs += Date.now() - started;
    stats.thinking += usage.thoughtsTokenCount ?? 0;
    stats.output += usage.candidatesTokenCount ?? 0;
  }
  // Para makita sa console kung alin ang mabagal at kung "thinking" ang kumakain ng oras
  console.log(
    `🕒 Gemini ${((Date.now() - started) / 1000).toFixed(1)}s · ${images} image(s) · thinking ${usage.thoughtsTokenCount ?? 0} · output ${usage.candidatesTokenCount ?? 0} tokens`,
  );
  const candidate = json?.candidates?.[0];
  const text =
    candidate?.content?.parts?.map((p) => p.text || "").join("") || "";
  if (candidate?.finishReason === "MAX_TOKENS") {
    // Naputol ang sagot (sobrang haba) — walang saysay ulitin nang pareho
    throw Object.assign(new Error("Gemini reply was cut off (too long for one request)"), { code: "GEMINI_CUT_OFF" });
  }
  try {
    return JSON.parse(cleanJson(text));
  } catch (e) {
    if (attempt < MAX_ATTEMPTS) {
      if (stats) stats.retries++;
      return callGemini(parts, schema, opts, attempt + 1);
    }
    throw new Error(`Gemini returned invalid JSON: ${e.message}`);
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function toNumber(val) {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  const s = String(val).trim();
  const negative = /^\(.*\)$/.test(s) || s.startsWith("-");
  const n = parseFloat(s.replace(/[^0-9.]+/g, ""));
  if (Number.isNaN(n)) return null;
  return negative ? -n : n;
}

export const round2 = (n) => Math.round(n * 100) / 100;

const clean = (s) =>
  typeof s === "string" ? s.replace(/\s+/g, " ").trim() || null : null;
const pick = (v, allowed) => (allowed.includes(v) ? v : null);
const sameBill = (a, b) =>
  (a || "").replace(/\W/g, "").toUpperCase() ===
  (b || "").replace(/\W/g, "").toUpperCase();

// box_2d [ymin, xmin, ymax, xmax] (0-1000) -> { x, y, w, h } as fractions of the page
function toBox(box) {
  if (
    !Array.isArray(box) ||
    box.length !== 4 ||
    box.some((v) => typeof v !== "number")
  )
    return null;
  let [y1, x1, y2, x2] = box.map((v) => Math.min(1000, Math.max(0, v)) / 1000);
  if (y2 < y1) [y1, y2] = [y2, y1];
  if (x2 < x1) [x1, x2] = [x2, x1];
  if (y2 - y1 <= 0 || x2 - x1 <= 0) return null;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

function sumRows(rows) {
  return round2(rows.reduce((s, r) => s + (r.amountDue ?? 0), 0));
}

// Patakbuhin ang fn sa items, hanggang `limit` nang sabay (para hindi ma-rate limit)
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i], i);
      }
    },
  );
  await Promise.all(workers);
  return results;
}

// ---------------------------------------------------------------------------
// Step 1 — classify every page, find the statements
// ---------------------------------------------------------------------------

const CLASSIFY_CHUNK = 6; // pages bawat classify request (mas magaan, at isang chunk lang ang apektado kapag may problemang page)
const CLASSIFY_MAX_OUTPUT = 4096; // normal na ~250–1,000 tokens lang; kapag nag-"loop" ang model, mabilis itong mapuputol

/**
 * Classify ang isang chunk ng pages. Kapag nag-timeout o naputol ang sagot, hatiin sa dalawa
 * (6 → 3 → 1) imbes na ulitin ang parehong request. Ang isang page na ayaw talagang mabasa = OTHER.
 */
async function classifyChunk(chunk, total) {
  const first = chunk[0].pageNo;
  const last = chunk[chunk.length - 1].pageNo;
  const parts = [{ text: CLASSIFY_PROMPT(total, first, last) }];
  for (const p of chunk) {
    parts.push({ text: `Page ${p.pageNo}` });
    parts.push({
      inline_data: {
        mime_type: "image/jpeg",
        data: await toJpegBase64(p.path, 800),
      },
    });
  }

  try {
    const data = await callGemini(parts, CLASSIFY_SCHEMA, {
      maxOutputTokens: CLASSIFY_MAX_OUTPUT,
      maxTimeoutRetries: 1,
    });
    return { pages: data.pages || [], statements: data.statements || [] };
  } catch (err) {
    if (err.code !== "GEMINI_TIMEOUT" && err.code !== "GEMINI_CUT_OFF") throw err;
    const why = err.code === "GEMINI_TIMEOUT" ? "timed out" : "reply too long";
    if (chunk.length > 1) {
      const mid = Math.ceil(chunk.length / 2);
      const a = chunk.slice(0, mid);
      const b = chunk.slice(mid);
      console.warn(
        `✂️ Classify p.${first}–${last} ${why} — splitting into p.${a[0].pageNo}–${a[a.length - 1].pageNo} and p.${b[0].pageNo}–${b[b.length - 1].pageNo}`,
      );
      const [ra, rb] = await Promise.all([classifyChunk(a, total), classifyChunk(b, total)]);
      return { pages: [...ra.pages, ...rb.pages], statements: [...ra.statements, ...rb.statements] };
    }
    console.warn(`⚠️ Page ${first} could not be classified (${why}) — marked OTHER`);
    return { pages: [{ pageNo: first, kind: "OTHER", unreadable: true }], statements: [] };
  }
}

/** Pagsamahin ang statements na galing sa iba't ibang chunks (parehong bill number = iisa). */
function mergeStatements(list) {
  const merged = [];
  for (const s of list) {
    const same = merged.find((m) => sameBill(m.soaNumber, s.soaNumber));
    if (!same) {
      merged.push({ ...s });
      continue;
    }
    for (const [k, v] of Object.entries(s)) {
      if (k === "grandTotal" || k === "grandTotalPage") continue;
      if ((same[k] === null || same[k] === undefined) && v !== null && v !== undefined) same[k] = v;
    }
    // Grand total: ang nasa pinakahuling page ang pinal
    if (s.grandTotal !== null && s.grandTotal !== undefined && (same.grandTotal === null || same.grandTotal === undefined || (s.grandTotalPage ?? 0) >= (same.grandTotalPage ?? 0))) {
      same.grandTotal = s.grandTotal;
      same.grandTotalPage = s.grandTotalPage;
    }
  }
  return merged;
}

export async function classifyPages(pages) {
  // Pantay na chunks: 13 pages → 5 + 5 + 3, 12 → 6 + 6
  const size = Math.ceil(pages.length / Math.ceil(pages.length / CLASSIFY_CHUNK));
  const chunks = [];
  for (let i = 0; i < pages.length; i += size) chunks.push(pages.slice(i, i + size));
  const results = await mapLimit(chunks, 3, (c) => classifyChunk(c, pages.length));
  const rawPages = results.flatMap((r) => r.pages);
  const rawStatements = results.flatMap((r) => r.statements);

  const byNo = new Map(rawPages.map((p) => [p.pageNo, p]));

  // Lahat ng signatories sa packet (Certified correct, Prepared by, Cashier...) — hindi sila pasyente. Max 3 bawat page.
  const signatories = [
    ...new Set(
      rawPages.flatMap((p) =>
        (p.signatories || []).slice(0, 3).map(clean).filter(Boolean),
      ),
    ),
  ];

  const pageKinds = pages.map((p) => {
    const r = byNo.get(p.pageNo) || {};
    const kind = PAGE_KINDS.includes(r.kind) ? r.kind : "OTHER";
    const patientName = clean(r.patientName);
    const pageTotal = Number.isInteger(r.pageTotal) && r.pageTotal > 0 && r.pageTotal <= 50 ? r.pageTotal : null;
    const pageNumber = pageTotal && Number.isInteger(r.pageNumber) && r.pageNumber >= 1 && r.pageNumber <= pageTotal ? r.pageNumber : null;
    return {
      pageNo: p.pageNo,
      kind,
      soaNumber: kind === "SOA" ? clean(r.soaNumber) : null,
      // Kapag signatory o kompanya ang nabasang "pasyente", wala talagang patient field ang page
      patientName:
        patientName &&
        !isSignatory(patientName, signatories) &&
        !isOrganization(patientName)
          ? patientName
          : null,
      pageNumber, // printed "Page X of Y"
      pageTotal,
      newDocument: r.newDocument !== false,
      unreadable: !!r.unreadable,
    };
  });

  const statements = mergeStatements(
    rawStatements.map((s) => ({
      soaNumber: clean(s.soaNumber),
      controlNumber: clean(s.controlNumber),
      provider: clean(s.provider),
      payorHmo: clean(s.payorHmo),
      soaDate: s.soaDate || null,
      receivedStamp: s.receivedStamp || null,
      title: clean(s.title),
      patientType: pick(s.patientType, PATIENT_TYPES),
      billType: pick(s.billType, BILL_TYPES),
      grandTotal: toNumber(s.grandTotal),
      grandTotalPage: Number.isInteger(s.grandTotalPage) ? s.grandTotalPage : null,
    })),
  );

  return { pageKinds, statements, signatories };
}

// Which SOA pages belong to which statement. Pages without a readable bill number
// follow the statement of the SOA page before them.
function assignSoaPages(pageKinds, statements) {
  const groups = statements.map((s) => ({ statement: s, pageNos: [] }));
  let current = null;
  for (const p of pageKinds) {
    if (p.kind !== "SOA") continue;
    const match = p.soaNumber
      ? groups.find((g) => sameBill(g.statement.soaNumber, p.soaNumber))
      : null;
    if (match) current = match;
    else if (p.soaNumber) {
      current = { statement: { soaNumber: p.soaNumber }, pageNos: [] };
      groups.push(current);
    } else if (!current) {
      current = groups[0] || { statement: { soaNumber: null }, pageNos: [] };
      if (!groups.includes(current)) groups.push(current);
    }
    current.pageNos.push(p.pageNo);
  }
  return groups.filter((g) => g.pageNos.length);
}

// ---------------------------------------------------------------------------
// Step 2 — read the SOA table rows
// ---------------------------------------------------------------------------

async function extractPageRows(page, hint, signatories = []) {
  const data = await callGemini(
    [
      { text: LINES_PROMPT(page.pageNo, hint, signatories) },
      {
        inline_data: {
          mime_type: "image/jpeg",
          data: await toJpegBase64(page.path, 2000),
        },
      },
    ],
    LINES_SCHEMA,
  );

  const rows = (data.lines || [])
    .map((l) => ({
      pageNo: page.pageNo,
      patientName: clean(l.patientName),
      registryNo: clean(l.registryNo),
      invoiceNo: clean(l.invoiceNo),
      admissionDate: l.admissionDate || null,
      dischargeDate: l.dischargeDate || null,
      department: clean(l.department),
      doctorName: clean(l.doctorName),
      hospBill: toNumber(l.hospBill),
      pfBill: toNumber(l.pfBill),
      amountDue: toNumber(l.amountDue),
      charges: (l.charges || [])
        .map((c) => ({ label: clean(c.label), amount: toNumber(c.amount) }))
        .filter((c) => c.label),
      bbox: toBox(l.box_2d),
    }))
    // Tanggalin yung mga "Sub Total"/"Grand Total" na nakalusot
    .filter(
      (r) => !/^(sub\s*total|grand\s*total|total)\b/i.test(r.patientName || ""),
    )
    // Signatory (hal. "Certified Correct: TONGOL, ROMMEL ROMAN") o HMO/ospital na nabasang pasyente = hindi claim row
    .filter((r) => {
      const bad = isSignatory(r.patientName, signatories)
        ? "signatory"
        : isOrganization(r.patientName)
          ? "organization"
          : null;
      if (bad)
        console.warn(
          `🚫 Page ${page.pageNo}: dropped row "${r.patientName}" (${bad}, not a patient)`,
        );
      return !bad;
    });

  return {
    columns: (data.columns || []).map(clean).filter(Boolean),
    rows,
    grandTotal: toNumber(data.grandTotal),
  };
}

async function extractStatementRows(soaPages, hint, signatories) {
  const results = await mapLimit(soaPages, 3, (p) =>
    extractPageRows(p, hint, signatories),
  );
  return {
    rows: results.flatMap((r) => r.rows),
    columns: results.find((r) => r.columns.length)?.columns || [],
    grandTotal:
      results
        .map((r) => r.grandTotal)
        .filter((v) => v !== null)
        .pop() ?? null,
  };
}

async function readStatement(group, pages, signatories) {
  const soaPages = pages.filter((p) => group.pageNos.includes(p.pageNo));
  let { rows, columns, grandTotal } = await extractStatementRows(
    soaPages,
    null,
    signatories,
  );
  const soaTotal = group.statement.grandTotal ?? grandTotal;

  // Self-check: kapag hindi tugma sa Grand Total, basahin ulit nang isang beses
  let attempts = 1;
  if (soaTotal !== null && Math.abs(sumRows(rows) - soaTotal) >= 0.01) {
    console.log(
      `🔁 SOA ${group.statement.soaNumber}: rows total ${sumRows(rows)} ≠ ${soaTotal}. Re-reading...`,
    );
    attempts = 2;
    const retry = await extractStatementRows(
      soaPages,
      `Careful: a previous reading of this SOA found ${rows.length} rows summing to ${sumRows(rows)}, but the printed grand total is ${soaTotal}. Re-read every row and amount carefully; do not skip wrapped rows and do not include total rows.`,
      signatories,
    );
    const diff = (rs) => Math.abs(sumRows(rs) - soaTotal);
    if (diff(retry.rows) < diff(rows))
      ({ rows, columns } = {
        rows: retry.rows,
        columns: retry.columns.length ? retry.columns : columns,
      });
  }

  rows.forEach((r, i) => (r.rowNo = i + 1));
  return {
    ...group.statement,
    soaTotal,
    columns,
    rows,
    pageNos: group.pageNos,
    attempts,
  };
}

// ---------------------------------------------------------------------------
// Step 3 — group and read the supporting documents (LOE, charge slips, receipts)
// ---------------------------------------------------------------------------

const nameKey = (s) =>
  (s || "")
    .toUpperCase()
    .replace(/[^A-Z ]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1)
    .sort()
    .join(" ");

/** Consecutive non-SOA pages of the same kind and patient = one document. */
export function groupDocuments(pageKinds) {
  const docs = [];
  let cur = null;
  for (const p of pageKinds) {
    if (p.kind === "SOA") {
      cur = null;
      continue;
    }
    const samePatient =
      !p.patientName ||
      !cur?.patientName ||
      nameKey(p.patientName) === nameKey(cur.patientName);
    // Page na walang patient field (hal. huling page ng bill summary: totals + "Certified Correct") = karugtong ng nauna
    const continuation =
      !p.patientName && p.kind !== "OTHER" && p.kind !== "RECEIPT";
    // Printed "Page X of Y": mas mataas na page ng parehong "of Y" = karugtong (kahit nasa ibang classify chunk)
    const lastNumber = cur?.pageNumbers[cur.pageNumbers.length - 1];
    const pageOfContinues =
      p.pageNumber && cur?.pageTotal === p.pageTotal && lastNumber && p.pageNumber > lastNumber;
    // "Page 1 of Y" = laging bagong document
    const pageOfStartsNew = p.pageNumber === 1 && cur?.pageNumbers.length > 0;
    if (
      cur &&
      cur.docType === p.kind &&
      samePatient &&
      !pageOfStartsNew &&
      (!p.newDocument || continuation || pageOfContinues)
    ) {
      cur.pageNos.push(p.pageNo);
      cur.patientName ||= p.patientName;
      if (p.pageNumber) cur.pageNumbers.push(p.pageNumber);
      cur.pageTotal ||= p.pageTotal;
    } else {
      cur = {
        docType: p.kind,
        pageNos: [p.pageNo],
        patientName: p.patientName,
        pageNumbers: p.pageNumber ? [p.pageNumber] : [],
        pageTotal: p.pageTotal,
      };
      docs.push(cur);
    }
  }
  // Completeness: "Page X of Y" na kulang (hal. walang page 5 of 8)
  for (const d of docs) {
    d.missingPages = d.pageTotal && d.pageNumbers.length
      ? Array.from({ length: d.pageTotal }, (_, i) => i + 1).filter((n) => !d.pageNumbers.includes(n))
      : [];
    if (d.missingPages.length) {
      console.warn(`📄 ${d.docType} p.${d.pageNos.join(",")} is incomplete: page ${d.missingPages.join(", ")} of ${d.pageTotal} missing`);
    }
  }
  return docs;
}

const CHUNK_PAGES = 2; // mahahabang charge slips: 2 pages bawat request para hindi maputol ang sagot

async function readPages(docType, docPages, note, signatories) {
  const parts = [
    { text: DOC_PROMPT(docType, signatories) + (note ? `\n\n${note}` : "") },
  ];
  for (const p of docPages) {
    parts.push({ text: `Page ${p.pageNo}` });
    parts.push({
      inline_data: {
        mime_type: "image/jpeg",
        data: await toJpegBase64(p.path, 1600),
      },
    });
  }
  const d = await callGemini(parts, DOC_SCHEMA);
  return {
    patientName: clean(d.patientName),
    refNo: clean(d.refNo),
    amount: toNumber(d.amount),
    grossAmount: toNumber(d.grossAmount),
    hmoAmount: toNumber(d.hmoAmount),
    hmoHospitalBill: toNumber(d.hmoHospitalBill),
    hmoProfessionalFee: toNumber(d.hmoProfessionalFee),
    docDate: d.docDate || null,
    admissionDate: d.admissionDate || null,
    dischargeDate: d.dischargeDate || null,
    policyNo: clean(d.policyNo),
    provider: clean(d.provider),
    coverage: pick(d.coverage, PATIENT_TYPES),
    items: (d.items || [])
      .map((i) => ({
        date: i.date || null,
        description: clean(i.description),
        qty: toNumber(i.qty),
        amount: toNumber(i.amount),
      }))
      .filter((i) => i.description || i.amount !== null),
  };
}

export async function readDocument(doc, pages, signatories = []) {
  const docPages = pages.filter((p) => doc.pageNos.includes(p.pageNo));

  // Charge slip: ang "amount" na gagamitin sa matching = sakop ng HMO; kung wala, ang gross total.
  // Pangalan: kapag signatory / kompanya ang nabasa, gamitin ang galing sa classifier (o wala).
  const finish = (d) => {
    const ok = (n) => n && !isSignatory(n, signatories) && !isOrganization(n);
    const patientName = ok(d.patientName)
      ? d.patientName
      : ok(doc.patientName)
        ? doc.patientName
        : null;
    if (d.patientName && !ok(d.patientName))
      console.warn(
        `🚫 ${doc.docType} p.${doc.pageNos.join(",")}: "${d.patientName}" is a signatory/organization, not the patient`,
      );
    return {
      ...d,
      patientName,
      amount:
        d.docType === "CHARGE_SLIP"
          ? (d.hmoAmount ?? d.grossAmount ?? null)
          : d.amount,
    };
  };

  if (doc.docType !== "CHARGE_SLIP" || docPages.length <= CHUNK_PAGES) {
    const d = await readPages(doc.docType, docPages, null, signatories);
    return finish({ ...doc, ...d });
  }

  // Chunked: items from every chunk; header from the first chunk that has it; totals from the last chunk that prints them
  const chunks = [];
  for (let i = 0; i < docPages.length; i += CHUNK_PAGES)
    chunks.push(docPages.slice(i, i + CHUNK_PAGES));
  const parts = await mapLimit(chunks, 3, (c, i) =>
    readPages(
      "CHARGE_SLIP",
      c,
      `These are pages ${i * CHUNK_PAGES + 1}-${i * CHUNK_PAGES + c.length} of a ${docPages.length}-page charge slip. Read only the items and totals printed on these pages.`,
      signatories,
    ),
  );
  const first = (key) =>
    parts.map((p) => p[key]).find((v) => v !== null && v !== undefined) ?? null;
  const last = (key) =>
    parts
      .map((p) => p[key])
      .filter((v) => v !== null && v !== undefined)
      .pop() ?? null;
  return finish({
    ...doc,
    patientName:
      parts
        .map((p) => p.patientName)
        .find((n) => n && !isSignatory(n, signatories) && !isOrganization(n)) ??
      null,
    refNo: first("refNo"),
    grossAmount: last("grossAmount"),
    hmoAmount: last("hmoAmount"),
    hmoHospitalBill: last("hmoHospitalBill"),
    hmoProfessionalFee: last("hmoProfessionalFee"),
    docDate: first("docDate"),
    admissionDate: first("admissionDate"),
    dischargeDate: first("dischargeDate"),
    policyNo: first("policyNo"),
    provider: first("provider"),
    coverage: first("coverage"),
    items: parts.flatMap((p) => p.items),
  });
}

export async function readDocuments(docs, pages, signatories = []) {
  return mapLimit(docs, 3, async (doc) => {
    try {
      return await readDocument(doc, pages, signatories);
    } catch (err) {
      console.error(
        `⚠️ Could not read ${doc.docType} p.${doc.pageNos.join(",")}:`,
        err.message,
      );
      return { ...doc, error: err.message };
    }
  });
}

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------

/**
 * pages: [{ pageNo, path }] — mga JPG galing sa rasterizeDocument().
 * Returns every page's kind, every SOA statement in the scan (with its table rows),
 * and the supporting documents found in the other pages.
 */
export async function analyzePacket(pages, { readSoa = true } = {}) {
  const started = Date.now();
  console.log(`🤖 Classifying ${pages.length} page(s)...`);
  const {
    pageKinds,
    statements: found,
    signatories,
  } = await timeStage("classify", () => classifyPages(pages));
  if (signatories.length)
    console.log(`✍️ Signatories (never patients): ${signatories.join("; ")}`);

  // SOA page na hindi pala SOA (o nasa supporting upload): may isang pasyente = bill summary / charge slip, wala = other
  const notAnSoa = (p) =>
    Object.assign(p, {
      kind: p.patientName ? "CHARGE_SLIP" : "OTHER",
      soaNumber: null,
    });

  if (!readSoa) pageKinds.filter((p) => p.kind === "SOA").forEach(notAnSoa);

  // Walang "page 1 = SOA" fallback: kapag walang SOA table, supporting documents lang ang laman ng scan
  const groups = readSoa ? assignSoaPages(pageKinds, found) : [];
  console.log(
    `📄 ${groups.length} SOA statement(s): ${groups.map((g) => `${g.statement.soaNumber ?? "?"} (p.${g.pageNos.join(",")})`).join("; ") || "none"}`,
  );

  // Documents sa non-SOA pages: sabay basahin habang binabasa ang SOA tables
  const [read, firstDocs] = await Promise.all([
    timeStage("soa", () => Promise.all(groups.map((g) => readStatement(g, pages, signatories)))),
    timeStage("documents", () => readDocuments(groupDocuments(pageKinds), pages, signatories)),
  ]);

  // "SOA" na walang claim rows (hal. "Summary of Statement of Account" ng isang pasyente) = document, hindi SOA
  const statements = [];
  const reclassified = [];
  for (const st of read) {
    if (st.rows.length) {
      statements.push(st);
      continue;
    }
    console.warn(
      `🚫 "SOA" ${st.soaNumber ?? "?"} (p.${st.pageNos.join(",")}) has no claim rows — reading it as a document instead`,
    );
    for (const p of pageKinds)
      if (st.pageNos.includes(p.pageNo)) reclassified.push(notAnSoa(p));
  }
  const moreDocs = reclassified.length
    ? await timeStage("documents", () => readDocuments(groupDocuments(reclassified), pages, signatories))
    : [];
  const documents = [...firstDocs, ...moreDocs].sort(
    (a, b) => a.pageNos[0] - b.pageNos[0],
  );

  // Lagyan ng bill number ang bawat SOA page para sa viewer
  for (const st of statements) {
    for (const p of pageKinds)
      if (st.pageNos.includes(p.pageNo)) p.soaNumber = st.soaNumber;
  }

  console.log(
    `✅ ${statements.map((s) => `SOA ${s.soaNumber}: ${s.rows.length} row(s), ${sumRows(s.rows)} vs ${s.soaTotal}`).join("; ") || "no SOA"}` +
      ` · ${documents.length} document(s) (${((Date.now() - started) / 1000).toFixed(1)}s)`,
  );
  return { pageKinds, statements, documents, signatories };
}
