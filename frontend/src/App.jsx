import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import Layout from './components/Layout'
import { ContentProvider } from './lib/content'
import About from './pages/About'
import Contact from './pages/Contact'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import Pricing from './pages/Pricing'
import ServiceDetail from './pages/ServiceDetail'
import Services from './pages/Services'

const Admin = lazy(() => import('./admin/Admin')) // visitors never download it

export default function App({ initial }) {
  return (
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={<p className="p-8" role="status">Loading…</p>}><Admin /></Suspense>} />
      <Route element={<ContentProvider initial={initial}><Layout /></ContentProvider>}>
        <Route index element={<Home />} />
        <Route path="services" element={<Services />} />
        <Route path="services/:slug" element={<ServiceDetail />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
