import { Outlet } from 'react-router';
import Header from './components/Header'; // Your global header

export default function Layout() {
  return (
    <div className="app-container">
      <Header title="LOAProtect" />
      <main className="content-area">
        <Outlet /> 
      </main>
    </div>
  );
}
