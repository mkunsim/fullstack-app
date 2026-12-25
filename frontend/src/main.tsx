import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import type { SafariCar, Tour } from './types'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root element')

const initialCatalogElement = document.getElementById('initial-catalog')
const initialCatalog = initialCatalogElement?.textContent
  ? JSON.parse(initialCatalogElement.textContent) as { tours: Tour[]; cars: SafariCar[] }
  : undefined
const app = (
  <React.StrictMode>
    <BrowserRouter>
      <App initialCatalog={initialCatalog} />
    </BrowserRouter>
  </React.StrictMode>
)

if (root.dataset.ssr === 'true') hydrateRoot(root, app)
else createRoot(root).render(app)
