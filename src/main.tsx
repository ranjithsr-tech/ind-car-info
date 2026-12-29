import React from 'react'
import ReactDOM from 'react-dom/client'
import { COMING_SOON } from '@/constants/brand'
import { resolvePreviewAccess } from '@/utils/previewAccess'
import ComingSoon from '@/pages/ComingSoon'
import './index.css'

const root = ReactDOM.createRoot(document.getElementById('root')!)

if (COMING_SOON && !resolvePreviewAccess(window.location.search)) {
  // Visitors only download this small page: not the app, the router or any product text.
  root.render(<React.StrictMode><ComingSoon /></React.StrictMode>)
} else {
  Promise.all([import('./App'), import('react-router-dom')]).then(([{ default: App }, { BrowserRouter }]) => {
    root.render(
      <React.StrictMode>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
          <App />
        </BrowserRouter>
      </React.StrictMode>,
    )
  })
}