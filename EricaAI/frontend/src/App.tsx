import { Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import ScanBatches from './pages/ScanBatches'
import SoaReview from './pages/SoaReview'
import SoaDetail from './pages/SoaDetail'

export default function App() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/scan-batches" replace />} />
          <Route path="/scan-batches" element={<ScanBatches />} />
          <Route path="/soa-review" element={<SoaReview />} />
          <Route path="/soa/:id" element={<SoaDetail />} />
        </Routes>
      </main>
    </div>
  )
}