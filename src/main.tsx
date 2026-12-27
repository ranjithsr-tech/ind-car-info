import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { COMING_SOON } from '@/constants'
import { resolvePreviewAccess } from '@/utils/previewAccess'
import ComingSoon from '@/pages/ComingSoon'
import './index.css'

const root = ReactDOM.createRoot(document.getElementById('root')!)

if (COMING_SOON && !resolvePreviewAccess(window.location.search)) {
  // Visitors only download this small page, not the app or its data.
  root.render(<React.StrictMode><ComingSoon /></React.StrictMode>)
} else {
  import('./App').then(({ default: App }) => {
    root.render(
      <React.StrictMode>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
          <App />
        </BrowserRouter>
      </React.StrictMode>,
    )
  })
}
