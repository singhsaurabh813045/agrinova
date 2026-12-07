import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Recommend from './pages/Recommend'
import Results from './pages/Results'
import Advisory from './pages/Advisory'
import CropLibrary from './pages/CropLibrary'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="recommend" element={<Recommend />} />
        <Route path="results" element={<Results />} />
        <Route path="advisory/:cropId" element={<Advisory />} />
        <Route path="crops" element={<CropLibrary />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
