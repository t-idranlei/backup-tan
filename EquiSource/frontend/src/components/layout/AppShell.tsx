import { type ReactNode } from 'react';
import { TopBar } from './Topbar';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="app-shell">
      <TopBar />
      <div className="app-body">
        <Sidebar />
        <main className="app-main" id="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}