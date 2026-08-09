import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import TestCaseGenerator from './pages/TestCaseGenerator'
import FewShotsPage from './pages/FewShotsPage'
import CatalogPage from './pages/CatalogPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/gen-tc" element={<TestCaseGenerator />} />
        <Route path="/few-shots" element={<FewShotsPage />} />
        <Route path="/test-cases" element={<CatalogPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
