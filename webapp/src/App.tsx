import { Routes, Route } from 'react-router-dom'
import MapPage from '@/pages/MapPage'
import PlaceRatingPage from '@/pages/PlaceRatingPage'
import VisitedListPage from '@/pages/VisitedListPage'
import WantToGoPage from '@/pages/WantToGoPage'

export default function App() {
  return (
    <main className="main-content">
      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/rate" element={<PlaceRatingPage />} />
        <Route path="/visited" element={<VisitedListPage />} />
        <Route path="/want-to-go" element={<WantToGoPage />} />
      </Routes>
    </main>
  )
}
