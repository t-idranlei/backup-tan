import { useEffect } from "react";

const APP_NAME = "EricaAI";

/** Browser tab title per page, e.g. "SOA review · EricaAI" */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}
