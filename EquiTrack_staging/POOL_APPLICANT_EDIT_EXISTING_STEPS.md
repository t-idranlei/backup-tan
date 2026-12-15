# Pool Applicant step 2: edit an existing applicant's missing details

> Written Dec 7, 2026. Checked on a copy of your current code: `tsc` shows **0 errors**, lint shows no new problems (only the old `any` ones), and the backend validation was unit-tested on 8 cases.

## What changes
**Before:** when you picked an existing applicant, step 2 showed only a banner. Their details couldn't be edited, and the backend ignored any fields anyway.

**After:**
- Step 2 always shows the inputs. For an existing applicant they're **prefilled from their record**.
- Empty fields show an amber **MISSING** tag and a dashed amber border. Fields you changed show a blue **EDITED** tag, so you can see what will be saved.
- When you pool, **only the changed fields** are sent and saved to that applicant's record, inside the same transaction as the pool. If pooling fails, nothing is saved.
- **Parse CV with AI** on an existing applicant **only fills empty fields**. It never overwrites what's on file. For a new applicant it still fills everything, like before.
- The backend checks every edit:
  - names and mobile can't be blank;
  - mobile must be `09XXXXXXXXX` and not already used by another applicant ("Mobile … already belongs to APP-…");
  - email must look valid.
- The audit log entry `pool_applicant` gets an `edited_fields` entry with the old and new value of each field.
- Picking **Change** or **Add as new applicant** clears the prefilled fields, so another person's data never ends up in a new record.

## Steps (4 files, no rebuild)
Save each file; nodemon and Vite reload on their own. **Work bottom-up in Step 4** so the line numbers stay correct. The numbers match your file as it is now, including the commented-out old search code.

---

### Step 1: `frontend/src/types/application.ts`
In `interface Applicant`, under `first_name: string;`, add:
```ts
  middle_name?: string | null;
```

### Step 2: `frontend/src/App.css`
Paste at the **end**:
```css
/* ── Pool Applicant step 2: editing an existing record ───── */
.person-note {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--blue-50);
  border: 1px solid var(--blue-100);
  color: var(--gray-700);
  font-size: 13px;
  line-height: 1.5;
}
.person-note > svg {
  color: var(--accent);
  margin-top: 1px;
}
.person-note--warning {
  background: var(--warning-bg);
  border-color: var(--warning-border);
  color: var(--warning-fg);
}
.person-note--warning > svg {
  color: var(--warning-fg);
}

/* "Missing" / "Edited" next to a field label */
.field-tag {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  vertical-align: 1px;
}
.field-tag--missing {
  background: var(--tone-amber-bg);
  color: var(--tone-amber-fg);
}
.field-tag--edited {
  background: var(--tone-blue-bg);
  color: var(--tone-blue-fg);
}

/* Empty field on an existing record: dashed amber border until it's filled */
.form-input.is-missing {
  border-style: dashed;
  border-color: #e0a54a;
  background: #fffdf7;
}
```

### Step 3: `backend/src/controllers/applicantController.js`
**3a.** Paste this right **above** the line `// 2. Pool Endpoint (Para sa Step 3)`. `Applicant` and `Op` are already imported at the top of the file.
```js
// Fields a recruiter may fill in or correct on an existing applicant while pooling them
// (e.g. imported from CSV without email or city). Only fields sent in the request are touched.
const EDITABLE_FIELDS = ["first_name", "middle_name", "last_name", "mobile", "email", "city"];
const REQUIRED_FIELDS = ["first_name", "last_name", "mobile"];

// Applies the sent fields to `applicant` (not saved yet) and returns { field: { from, to } }.
// Throws an Error with .status 400/409 when a value isn't allowed.
async function applyEdits(applicant, body, transaction) {
  const edits = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] === undefined) continue;
    const to = String(body[field]).trim() || null;
    const from = applicant[field] || null;
    if (to === from) continue;

    const fail = (status, message) => Object.assign(new Error(message), { status });
    if (!to && REQUIRED_FIELDS.includes(field)) throw fail(400, `${field.replace("_", " ")} can't be empty`);
    if (field === "mobile") {
      if (!/^09\d{9}$/.test(to)) throw fail(400, "Mobile must be 09XXXXXXXXX (11 digits)");
      const owner = await Applicant.findOne({
        where: { mobile: to, id: { [Op.ne]: applicant.id } },
        transaction,
      });
      if (owner) {
        throw fail(409, `Mobile ${to} already belongs to ${owner.applicant_number} (${owner.first_name} ${owner.last_name}).`);
      }
    }
    if (field === "email" && to && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      throw fail(400, "Email doesn't look valid");
    }
    edits[field] = { from, to };
    applicant[field] = to;
  }
  return edits;
}
```

**3b.** In `async function pool`, under `let applicant;`, add:
```js
    let edits = {};
```

**3c.** A few lines below, find:
```js
      applicant = await Applicant.findByPk(applicant_id, { transaction });
      if (!applicant) {
        await transaction.rollback();
        return res.status(404).json({ error: "Applicant not found" });
      }
```
and paste this **right after it**, still inside the `if (applicant_id) {` block:
```js

      // Save whatever the recruiter filled in or corrected in step 2.
      try {
        edits = await applyEdits(applicant, req.body, transaction);
      } catch (editErr) {
        await transaction.rollback();
        return res.status(editErr.status || 400).json({ error: editErr.message });
      }
      if (Object.keys(edits).length) await applicant.save({ transaction });
```

**3d.** Near the end, in `auditService.log(...)` → `newValue`, under `confirmed_existing: !!confirm_existing,` add:
```js
        edited_fields: Object.keys(edits).length ? edits : undefined,
```

Check the syntax:
```bash
cd /var/www/html/EquiTrack/backend && node --check src/controllers/applicantController.js && echo OK
```

### Step 4: `frontend/src/pages/PoolApplicantPage.tsx` (bottom-up)

**4a. Replace lines 344–469** (from `{/* ── STEP 2: PERSON DETAILS ── */}` to the `</div>` that closes that card, just before the blank line and `{/* ── STEP 3: POOL AGAINST ── */}`) with:
```tsx
        {/* ── STEP 2: PERSON DETAILS ── */}
        <div className="card mb-4">
          <h2 className="card-title-text mb-4">2 · Person</h2>

          {selectedApplicant && !isSomeoneElse && (
            <div className="person-note">
              <Info size={18} aria-hidden style={{ flexShrink: 0 }} />
              <div>
                Using {selectedApplicant.first_name}'s existing record (
                {selectedApplicant.applicant_number}). Fill in anything marked{" "}
                <span className="field-tag field-tag--missing">Missing</span> or
                fix what's wrong. Changes are saved to their record when you pool
                them; 201 documents and interview history stay as they are.
              </div>
            </div>
          )}

          {selectedApplicant && !isSomeoneElse && !selectedApplicant.cv_file_path && (
            <div className="person-note person-note--warning">
              <AlertCircle size={18} aria-hidden style={{ flexShrink: 0 }} />
              <div>
                <strong>This applicant was imported without a CV.</strong> Upload
                one in step 3. <em>Parse CV with AI</em> then fills in the missing
                fields without changing what's already on file.
              </div>
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 16,
            }}
          >
            <div className="form-group">
              <label className="form-label">First name * {fieldTag("first_name")}</label>
              <input
                type="text"
                name="first_name"
                className={inputClass("first_name")}
                value={form.first_name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Middle name {fieldTag("middle_name")}</label>
              <input
                type="text"
                name="middle_name"
                className={inputClass("middle_name")}
                value={form.middle_name}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last name * {fieldTag("last_name")}</label>
              <input
                type="text"
                name="last_name"
                className={inputClass("last_name")}
                value={form.last_name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Mobile * {fieldTag("mobile")}</label>
              <input
                type="tel"
                name="mobile"
                className={inputClass("mobile")}
                placeholder="09XXXXXXXXX"
                value={form.mobile}
                onChange={handleMobileChange}
                required
                pattern="09[0-9]{9}"
                title="Format: 09XXXXXXXXX (11 digits, starts with 09)"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email {fieldTag("email")}</label>
              <input
                type="email"
                name="email"
                className={inputClass("email")}
                value={form.email}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">City {fieldTag("city")}</label>
              <input
                type="text"
                name="city"
                className={inputClass("city")}
                value={form.city}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
```

**4b. Replace lines 326–341** (`<ApplicantCombobox` … `/>`) with:
```tsx
          <ApplicantCombobox
            selected={isSomeoneElse ? null : selectedApplicant}
            isNew={isSomeoneElse}
            onSelect={(app) => {
              setSelectedApplicant(app);
              setIsSomeoneElse(false);
              fillPerson(app);
            }}
            onNewApplicant={() => {
              if (selectedApplicant) fillPerson(null);
              setSelectedApplicant(null);
              setIsSomeoneElse(true);
            }}
            onClear={() => {
              if (selectedApplicant) fillPerson(null);
              setSelectedApplicant(null);
              setIsSomeoneElse(false);
            }}
          />
```

**4c. Replace lines 301–310** (from `// Auto-fill yung form fields` to `}));`, inside `handleParseCv`) with:
```tsx
      // New applicant: the CV's values win. Existing record: only fill empty fields,
      // never overwrite what's already on file.
      const existing = !!selectedApplicant && !isSomeoneElse;
      const merge = (current: string, parsed: string) =>
        existing ? current || parsed : parsed || current;

      // Auto-fill yung form fields
      setForm((prev) => ({
        ...prev,
        first_name: merge(prev.first_name, result.first_name),
        middle_name: merge(prev.middle_name, result.middle_name),
        last_name: merge(prev.last_name, result.last_name),
        mobile: merge(prev.mobile, cleanMobile),
        email: merge(prev.email, result.email),
        city: merge(prev.city, result.city),
      }));
```

**4d. Replace lines 276–281** (`const canSubmit =` … `cvOk;`) with:
```tsx
  const canSubmit =
    form.mrf_id && form.first_name.trim() && form.last_name.trim() && mobileOk && cvOk;
```
Existing applicants now need a first name, last name and valid mobile too, since those fields can be edited.

**4e. Replace lines 180–183:**
```tsx
      if (selectedApplicant && !isSomeoneElse) {
        resolvedApplicantId = selectedApplicant.id;
        payload.applicant_id = selectedApplicant.id;
      } else {
```
with:
```tsx
      if (selectedApplicant && !isSomeoneElse) {
        resolvedApplicantId = selectedApplicant.id;
        payload.applicant_id = selectedApplicant.id;
        // Send only the fields the recruiter changed; the backend saves them to the record.
        for (const f of PERSON_FIELDS) {
          const value = form[f].trim();
          if (value !== (selectedApplicant[f] ?? "")) payload[f] = value;
        }
      } else {
```

**4f. On the empty line 128** (right after the `};` that closes `handleChange`), paste:
```tsx
  // Put an existing applicant's details in the form, or clear them (null).
  const fillPerson = (app: Applicant | null) => {
    setForm((prev) => {
      const next = { ...prev };
      for (const f of PERSON_FIELDS) next[f] = app?.[f] ?? "";
      return next;
    });
  };

  // For an existing applicant: "Missing" on empty fields, "Edited" on changed ones.
  const fieldStatus = (field: PersonField): "missing" | "edited" | null => {
    if (!selectedApplicant || isSomeoneElse) return null;
    const value = form[field].trim();
    if (!value) return "missing";
    return value !== (selectedApplicant[field] ?? "") ? "edited" : null;
  };
  const fieldTag = (field: PersonField) => {
    const status = fieldStatus(field);
    if (status === "missing") return <span className="field-tag field-tag--missing">Missing</span>;
    if (status === "edited") return <span className="field-tag field-tag--edited">Edited</span>;
    return null;
  };
  const inputClass = (field: PersonField) =>
    fieldStatus(field) === "missing" ? "form-input is-missing" : "form-input";
```

**4g. Right after line 28** (the `];` that closes `SOURCES`), paste:
```tsx
// Person fields shown in step 2. For an existing applicant they're prefilled from the
// record, and whatever the recruiter changes is saved back to it on pool.
const PERSON_FIELDS = [
  "first_name",
  "middle_name",
  "last_name",
  "mobile",
  "email",
  "city",
] as const;
type PersonField = (typeof PERSON_FIELDS)[number];
```

Check that it compiles. You should get **no errors** now that you've fixed the old 3.
```bash
cd /var/www/html/EquiTrack/frontend && npx tsc -p tsconfig.app.json --noEmit
```

---

## Test (http://10.11.1.135:5227 → Pool Applicant)
1. Pick an applicant **with no email or city** (most CSV imports). Step 2 shows their name and mobile, with **Email** and **City** dashed amber and tagged **MISSING**.
2. Type an email: its tag turns into **EDITED**.
3. Upload their CV and click **Parse CV with AI**. Only the empty fields get filled; the name and mobile stay as they were.
4. Pick an MRF and pool them. Open the applicant again (Change, then search them): the new email and city are saved.
5. Try changing the mobile to another applicant's number and pool: you get "Mobile … already belongs to APP-…" and **nothing** is saved.
6. Click **Change**, then **Add as new applicant**: step 2 is empty again.

## Notes
- **Middle name** also shows MISSING when empty, because CSV imports often skip it. Leaving it empty is fine; nothing blocks pooling.
- The dedupe path, where you type a new person and the system finds a match and asks "same person?", still **doesn't** update the existing record. That's on purpose: in that case the typed data might be the wrong person's.
- "APP-APP-…": if you still see the doubled prefix in the dropdown, the 2-line fix from earlier (remove `APP-` before `{selected.applicant_number}` and `{app.applicant_number}` in `ApplicationComboBox.tsx`) isn't applied yet. The new step 2 note uses the number as it is.
