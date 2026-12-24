import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import './index.css'

const root = document.getElementById('root')
const baked = document.getElementById('content')
const app = (
  <StrictMode>
    <BrowserRouter>
      <App initial={baked ? JSON.parse(baked.textContent) : null} />
    </BrowserRouter>
  </StrictMode>
)
// 404.html is served for any unknown address, but still matches what the router renders there.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
