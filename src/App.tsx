import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Journey from './pages/Journey'
import Gallery from './pages/Gallery'
import Fanbook from './pages/Fanbook'
import Login from './pages/Login'
import CreatorLogin from './pages/CreatorLogin'
import Dashboard from './pages/Dashboard'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="journey" element={<Journey />} />
        <Route path="gallery" element={<Gallery />} />
        <Route path="fanbook" element={<Fanbook />} />
        <Route path="login" element={<Login />} />
        <Route path="creator-login" element={<CreatorLogin />} />
        <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="*" element={<p className="p-8">Page not found.</p>} />
      </Route>
    </Routes>
  )
}
