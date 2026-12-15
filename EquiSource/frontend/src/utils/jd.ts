export const IMMEDIATE_SUPERVISOR = 'Immediate Supervisor';

/**
 * "Reports to" and "Endorsed by" are the same person on a JD.
 * `endorser` holds the Reports-to choice: "Immediate Supervisor", "<Name> (Dept. Head)"
 * or "Department Head"; `immediate_supervisor` holds the typed name for the first case.
 */
export function reportsToLabel(
  endorser?: string | null,
  immediateSupervisor?: string | null
): string {
  if (endorser === IMMEDIATE_SUPERVISOR) {
    return immediateSupervisor ? `${immediateSupervisor} (${IMMEDIATE_SUPERVISOR})` : endorser;
  }
  return endorser || '';
}
