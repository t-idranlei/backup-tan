import { createContext, useContext, useState, type ReactNode } from "react";
import {
  FloatingRemarksPanel,
  type RemarksTarget,
} from "../components/FloatingRemarksPanel";

type RemarksPanelContextValue = {
  openRemarks: (target: RemarksTarget) => void;
};

const RemarksPanelContext = createContext<RemarksPanelContextValue | null>(null);

// One floating panel for the whole app. It lives in AppShell, so it stays open
// while the recruiter moves between the Kanban board and applicant records.
export function RemarksPanelProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<RemarksTarget | null>(null);

  return (
    <RemarksPanelContext.Provider value={{ openRemarks: setTarget }}>
      {children}
      {target && (
        <FloatingRemarksPanel
          key={target.interviewId}
          target={target}
          onClose={() => setTarget(null)}
        />
      )}
    </RemarksPanelContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export function useRemarksPanel() {
  const ctx = useContext(RemarksPanelContext);
  if (!ctx) throw new Error("useRemarksPanel must be used inside RemarksPanelProvider");
  return ctx;
}
