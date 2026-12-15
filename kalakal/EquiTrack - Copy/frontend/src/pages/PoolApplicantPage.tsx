import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listMrfs } from "../api/mrfs";
import {
  searchApplicants,
  poolApplicant,
  parseCv,
  type ParsedCvResult,
} from "../api/applicants";
import { type Mrf } from "../types/mrf";
import { type Applicant } from "../types/application";
import { Info, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";
import { FileDrop } from "../components/FileDrop";

const CV_EXTENSIONS = [".pdf", ".doc", ".docx"];
const CV_MAX_BYTES = 10 * 1024 * 1024;

// CHANGED: added indeed + linkedin (Import prereq, i-sync sa model)
const SOURCES = [
  { value: "walk_in", label: "Walk-in" },
  { value: "jobstreet", label: "JobStreet" },
  { value: "indeed", label: "Indeed" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "facebook_jobs", label: "Facebook Jobs" },
  { value: "employee_referral", label: "Employee referral" },
  { value: "re_pooled", label: "Re-pooled from another MRF" },
];

export function PoolApplicantPage() {
  const navigate = useNavigate();
  const [mrfs, setMrfs] = useState<Mrf[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Applicant[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(
    null,
  );
  const [isSomeoneElse, setIsSomeoneElse] = useState(false);

  const [form, setForm] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    mobile: "",
    email: "",
    city: "",
    source: "walk_in",
    mrf_id: "",
    start_at_stage: "pooled",
  });

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [aiResult, setAiResult] = useState<ParsedCvResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // CHANGED: dedupe dialog state
  const [dedupeMatch, setDedupeMatch] = useState<{
    id: string;
    applicant_number: string;
    first_name: string;
    last_name: string;
    cv_file_path: string | null;
  } | null>(null);
  const [dedupeResolve, setDedupeResolve] = useState<
    ((v: boolean) => void) | null
  >(null);

  useEffect(() => {
    listMrfs().then(setMrfs).catch(console.error);
  }, []);

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchApplicants(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSelectSamePerson = (app: Applicant) => {
    setSelectedApplicant(app);
    setIsSomeoneElse(false);
    setSearchResults([]);
  };

  const handleSomeoneElse = () => {
    setSelectedApplicant(null);
    setIsSomeoneElse(true);
    setSearchResults([]);
  };

  // CHANGED: helper to open dedupe dialog and wait for user choice
  const promptDedupe = (match: {
    id: string;
    applicant_number: string;
    first_name: string;
    last_name: string;
    cv_file_path: string | null;
  }): Promise<boolean> => {
    return new Promise((resolve) => {
      setDedupeMatch(match);
      setDedupeResolve(() => resolve);
    });
  };

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let digits = e.target.value.replace(/\D/g, "");
    if (digits.startsWith("639") && digits.length >= 10) {
      digits = "0" + digits.substring(2);
    } else if (digits.startsWith("63") && digits.length >= 9) {
      digits = "0" + digits.substring(2);
    } else if (digits.startsWith("9") && digits.length === 10) {
      digits = "0" + digits;
    }
    setForm({ ...form, mobile: digits.slice(0, 11) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload: any = {
        mrf_id: form.mrf_id,
        source: form.source,
        start_at_stage: form.start_at_stage,
      };

      let resolvedApplicantId: string | null = null;

      if (selectedApplicant && !isSomeoneElse) {
        resolvedApplicantId = selectedApplicant.id;
        payload.applicant_id = selectedApplicant.id;
      } else {
        // CHANGED: declare exact sa labas
        let exact: Applicant | undefined = undefined;

        // Dedupe check bago mag-submit (mobile OR email)
        const orQuery = form.mobile || form.email;
        if (orQuery) {
          const matches = await searchApplicants(orQuery);
          exact = matches.find(
            (m) =>
              m.mobile === form.mobile ||
              (form.email && m.email === form.email),
          );
          if (exact) {
            const confirmed = await promptDedupe(exact as any);
            if (!confirmed) {
              setLoading(false);
              return; // skip
            }
            resolvedApplicantId = exact.id;
            payload.applicant_id = exact.id;
            payload.confirm_existing = true;
          }
        }

        // CHANGED: required CV — kung new applicant (walang match) o existing na walang CV
        const existingHasCv = exact?.cv_file_path;
        if (!cvFile && !existingHasCv) {
          setError("CV is required");
          setLoading(false);
          return;
        }

        if (!resolvedApplicantId) {
          // New applicant
          payload.first_name = form.first_name;
          payload.middle_name = form.middle_name;
          payload.last_name = form.last_name;
          payload.mobile = form.mobile;
          payload.email = form.email;
          payload.city = form.city;
        }
      }

      const res = await poolApplicant(payload, cvFile);
      navigate(`/applications/${res.application.id}`);
    } catch (err: any) {
      // CHANGED: handle backend 409
      if (
        err.response?.status === 409 &&
        err.response.data?.code === "EXISTING_APPLICANT"
      ) {
        const backendMatch = err.response.data.applicant;
        const confirmed = await promptDedupe(backendMatch);
        if (confirmed) {
          // Retry with confirm_existing
          try {
            const retryPayload: any = {
              mrf_id: form.mrf_id,
              source: form.source,
              start_at_stage: form.start_at_stage,
              applicant_id: backendMatch.id,
              confirm_existing: true,
            };
            const retryRes = await poolApplicant(retryPayload, cvFile);
            navigate(`/applications/${retryRes.application.id}`);
            return;
          } catch (retryErr: any) {
            setError(retryErr.response?.data?.error || retryErr.message);
            return;
          }
        }
        setLoading(false);
        return;
      }
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectedMrf = mrfs.find((m) => m.id === form.mrf_id);

  // CHANGED: CV required sa canSubmit
  const cvOk =
    !!cvFile || (selectedApplicant && !!selectedApplicant.cv_file_path); // existing na may CV
  const mobileOk = /^09\d{9}$/.test(form.mobile);
  const canSubmit =
    form.mrf_id &&
    (selectedApplicant
      ? true
      : form.first_name && form.last_name && mobileOk) &&
    cvOk;

  const handleParseCv = async () => {
    if (!cvFile) return;
    setIsParsing(true);
    setAiError(null);

    try {
      const result = await parseCv(cvFile);
      setAiResult(result);

      // Mobile formatting logic: +63 or 639 to 09
      let cleanMobile = result.mobile ? result.mobile.replace(/\D/g, "") : "";
      if (cleanMobile.startsWith("639") && cleanMobile.length === 12) {
        cleanMobile = "0" + cleanMobile.substring(2);
      } else if (cleanMobile.startsWith("63") && cleanMobile.length === 11) {
        cleanMobile = "0" + cleanMobile.substring(2);
      }
      cleanMobile = cleanMobile.slice(0, 11);

      // Auto-fill yung form fields
      setForm((prev) => ({
        ...prev,
        first_name: result.first_name || prev.first_name,
        middle_name: result.middle_name || prev.middle_name,
        last_name: result.last_name || prev.last_name,
        mobile: cleanMobile || prev.mobile,
        email: result.email || prev.email,
        city: result.city || prev.city,
      }));

      // TINANGGAL NA NATIN YUNG AUTO-SELECT MRF DITO
    } catch (err: any) {
      setAiError(err.response?.data?.error || "Failed to parse CV.");
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: 800, margin: "0 auto" }}>
      <form onSubmit={handleSubmit}>
        {/* ── STEP 1: SEARCH ── */}
        <div className="card mb-4">
          <h2 className="card-title-text mb-4">1 · Already on file?</h2>
          <div className="form-group">
            <label className="form-label">Name, mobile or email</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search existing applicant..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (isSomeoneElse) setIsSomeoneElse(false);
              }}
            />
          </div>

          {searchResults.length > 0 && !selectedApplicant && (
            <div
              style={{
                marginTop: 12,
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                overflow: "hidden",
              }}
            >
              {searchResults.map((app) => (
                <div
                  key={app.id}
                  style={{
                    padding: 16,
                    borderBottom: "1px solid #e2e8f0",
                    background: "#f8fafc",
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {app.first_name} {app.last_name}{" "}
                    <span
                      className="text-muted"
                      style={{ fontSize: 12, marginLeft: 8 }}
                    >
                      APP-{app.applicant_number}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    {app.mobile} · {app.email || "no email"} · {app.city}
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn-primary btn-xs"
                      onClick={() => handleSelectSamePerson(app)}
                    >
                      Same person
                    </button>
                    <button
                      type="button"
                      className="btn-outline btn-xs"
                      onClick={handleSomeoneElse}
                    >
                      Someone else
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedApplicant && !isSomeoneElse && (
            <div
              style={{
                marginTop: 16,
                padding: 16,
                border: "2px solid #2b4fc7",
                borderRadius: 8,
                background: "#eff6ff",
              }}
            >
              <div style={{ fontWeight: 600, fontSize: 14 }}>
                {selectedApplicant.first_name} {selectedApplicant.last_name}
                <span className="badge badge-blue" style={{ marginLeft: 8 }}>
                  APP-{selectedApplicant.applicant_number}
                </span>
              </div>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                {selectedApplicant.mobile} · on file since{" "}
                {selectedApplicant.on_file_since}
              </div>
              <button
                type="button"
                className="btn-outline btn-xs"
                style={{ marginTop: 12 }}
                onClick={() => setSelectedApplicant(null)}
              >
                Remove selection
              </button>
            </div>
          )}
        </div>

        {/* ── STEP 2: PERSON DETAILS ── */}
        <div className="card mb-4">
          <h2 className="card-title-text mb-4">2 · Person</h2>

          {selectedApplicant && !isSomeoneElse ? (
            <div
              className="info-banner"
              style={{
                background: "#eff6ff",
                padding: 16,
                borderRadius: 8,
                display: "flex",
                gap: 12,
                fontSize: 13,
                color: "#334155",
              }}
            >
              <Info size={20} color="#2b4fc7" />
              <div>
                Using {selectedApplicant.first_name}'s existing record. Her
                details, 201 documents and interview history stay as they are,
                so nothing is typed twice.
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
              }}
            >
              <div className="form-group">
                <label className="form-label">First name *</label>
                <input
                  type="text"
                  name="first_name"
                  className="form-input"
                  value={form.first_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Middle name</label>
                <input
                  type="text"
                  name="middle_name"
                  className="form-input"
                  value={form.middle_name}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last name *</label>
                <input
                  type="text"
                  name="last_name"
                  className="form-input"
                  value={form.last_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Mobile *</label>
                <input
                  type="tel"
                  name="mobile"
                  className="form-input"
                  placeholder="09XXXXXXXXX"
                  value={form.mobile}
                  onChange={handleMobileChange}
                  required
                  pattern="09[0-9]{9}"
                  title="Format: 09XXXXXXXXX (11 digits, starts with 09)"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  name="email"
                  className="form-input"
                  value={form.email}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input
                  type="text"
                  name="city"
                  className="form-input"
                  value={form.city}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}
        </div>

        {/* ── STEP 3: POOL AGAINST ── */}
        <div className="card mb-4">
          <h2 className="card-title-text mb-4">3 · Pool against</h2>

          <div className="form-group mb-4">
            <label className="form-label">MRF</label>
            <select
              name="mrf_id"
              className="form-input"
              value={form.mrf_id}
              onChange={handleChange}
              required
            >
              <option value="">Select MRF...</option>
              {mrfs.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.mrf_number} · {m.position_name} · {m.passed_final_count} of{" "}
                  {m.requested_headcount} passed
                </option>
              ))}
            </select>
            <p className="text-sm text-muted mt-1">
              Every approved, open MRF is listed, including ones that already
              met or passed their request.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 16,
            }}
          >
            <div className="form-group">
              <label className="form-label">Site</label>
              <input
                type="text"
                className="form-input"
                disabled
                value={selectedMrf?.site?.name || ""}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Source</label>
              <select
                name="source"
                className="form-input"
                value={form.source}
                onChange={handleChange}
              >
                {SOURCES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Start at stage</label>
              <select
                name="start_at_stage"
                className="form-input"
                value={form.start_at_stage}
                onChange={handleChange}
              >
                <option value="pooled">Pooled (needs initial interview)</option>
                <option value="final_interview">Final interview</option>
              </select>
            </div>
          </div>

          {form.start_at_stage === "final_interview" && (
            <div
              className="info-banner"
              style={{
                background: "#f0fdf4",
                padding: 12,
                borderRadius: 6,
                fontSize: 12,
                color: "#166534",
                marginTop: 16,
              }}
            >
              They passed Recruitment's initial interview, so they can start at
              the final interview. Operations still interviews them.
            </div>
          )}

          <div className="mt-4">
            <FileDrop
              label={
                selectedApplicant?.cv_file_path
                  ? "CV (optional — existing CV on file)"
                  : "CV *"
              }
              extensions={CV_EXTENSIONS}
              maxBytes={CV_MAX_BYTES}
              hint={
                selectedApplicant?.cv_file_path
                  ? `Existing CV: ${selectedApplicant.cv_original_name || "on file"} — upload to replace`
                  : "PDF or Word, up to 10 MB. Required."
              }
              file={cvFile}
              onChange={(file) => {
                setCvFile(file);
                setAiResult(null); // Reset AI result kung magpapalit ng file
                setAiError(null);
              }}
              disabled={loading || isParsing}
            />
            {selectedApplicant?.cv_file_path && !cvFile && (
              <p className="text-sm text-muted mt-1">
                Using existing CV on file. Upload a new one only if replacing.
              </p>
            )}

            {/* AI Parse Button & Result */}
            {cvFile && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={handleParseCv}
                  disabled={isParsing}
                  className="btn-primary"
                  style={{ display: "flex", alignItems: "center", gap: 6 }} // Tinanggal yung custom purple color para maging standard button
                >
                  <Sparkles
                    size={16}
                    className={isParsing ? "animate-pulse" : ""}
                  />
                  {isParsing ? "Parsing with AI..." : "Parse CV with AI"}
                </button>

                {aiError && (
                  <p
                    className="text-sm mt-2"
                    style={{ color: "var(--color-danger, red)" }}
                  >
                    {aiError}
                  </p>
                )}

                {aiResult && (
                  <div
                    className="info-banner mt-3"
                    style={{
                      background: "#f5f3ff",
                      border: "1px solid #ddd6fe",
                      padding: 12,
                      borderRadius: 8,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontWeight: 600,
                        color: "#5b21b6",
                        marginBottom: 4,
                      }}
                    >
                      <CheckCircle2 size={18} /> AI Extraction Complete
                    </div>
                    <div style={{ fontSize: 13, color: "#4c1d95" }}>
                      Suggested Position:{" "}
                      <strong>
                        {aiResult.suggested_position || "No matching open MRF"}
                      </strong>
                      <div
                        style={{
                          fontSize: 12,
                          color: "#6b7280",
                          marginTop: 4,
                          marginBottom: 8,
                        }}
                      >
                        {aiResult.reasoning}
                      </div>
                      {/* BAGONG BUTTON: Apply Suggestion */}
                      {(() => {
                        // Empty suggestion = no fit; includes("") would match every MRF.
                        if (!aiResult.suggested_position) return null;
                        // Hanapin kung anong MRF ang tumutugma sa suggestion
                        const matchedMrf = mrfs.find(
                          (m) =>
                            m.position_name
                              ?.toLowerCase()
                              .includes(
                                aiResult.suggested_position.toLowerCase(),
                              ) ||
                            aiResult.suggested_position
                              .toLowerCase()
                              .includes(m.position_name?.toLowerCase() || ""),
                        );

                        if (matchedMrf && form.mrf_id !== matchedMrf.id) {
                          return (
                            <button
                              type="button"
                              className="btn-outline"
                              style={{
                                fontSize: 12,
                                padding: "4px 8px",
                                color: "#5b21b6",
                                borderColor: "#c4b5fd",
                              }}
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  mrf_id: matchedMrf.id,
                                }))
                              }
                            >
                              Use {matchedMrf.mrf_number} (
                              {matchedMrf.position_name})
                            </button>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="error-msg mb-4" style={{ display: "flex", gap: 8 }}>
            <AlertCircle size={18} /> {error}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
          <button
            type="button"
            className="btn-outline"
            onClick={() => navigate("/mrfs")}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={loading || !canSubmit}
          >
            {loading
              ? "Pooling..."
              : `Pool to ${selectedMrf?.mrf_number || "MRF"}`}
          </button>
        </div>
      </form>

      {/* CHANGED: dedupe dialog */}
      {dedupeMatch && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
          onClick={() => {
            dedupeResolve?.(false);
            setDedupeMatch(null);
            setDedupeResolve(null);
          }}
        >
          <div
            className="card"
            style={{ maxWidth: 480, width: "90%", padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="card-title-text mb-4">Existing applicant found</h3>
            <p style={{ fontSize: 14, color: "#475569", marginBottom: 16 }}>
              <strong>
                {dedupeMatch.first_name} {dedupeMatch.last_name}
              </strong>{" "}
              ({dedupeMatch.applicant_number}) is already on file. Pool this
              applicant, or skip?
            </p>
            <div
              style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}
            >
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  dedupeResolve?.(false);
                  setDedupeMatch(null);
                  setDedupeResolve(null);
                }}
              >
                Skip
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  dedupeResolve?.(true);
                  setDedupeMatch(null);
                  setDedupeResolve(null);
                }}
              >
                Pool this applicant
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
