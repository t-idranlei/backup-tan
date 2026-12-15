/** "2026-10-07" (o "2026-10-07T…") galing sa AI → Date sa UTC midnight; null kapag wala o hindi valid */
export function toDate(s) {
  if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return null;
  const d = new Date(`${s.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}
