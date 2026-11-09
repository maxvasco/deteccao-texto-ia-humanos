import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Dashboard } from './pages/Dashboard'
import { Models } from './pages/Models'
import { ModelDetail } from './pages/ModelDetail'
import { Compare } from './pages/Compare'
import { Datasets } from './pages/Datasets'
import { DownloadDatasets } from './pages/DownloadDatasets'
import { Classifier } from './pages/Classifier'
import { Notebooks } from './pages/Notebooks'
import { NotebookDetail } from './pages/NotebookDetail'
import { Documentation } from './pages/Documentation'
import { PresentationPage } from './pages/Presentation'
import { About } from './pages/About'
import { NotFound } from './pages/NotFound'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="modelos" element={<Models />} />
          <Route path="modelos/:id" element={<ModelDetail />} />
          <Route path="comparar" element={<Compare />} />
          <Route path="dados" element={<Datasets />} />
          <Route path="descarregar" element={<DownloadDatasets />} />
          <Route path="classificador" element={<Classifier />} />
          <Route path="notebooks" element={<Notebooks />} />
          <Route path="notebooks/:id" element={<NotebookDetail />} />
          <Route path="documentacao" element={<Documentation />} />
          <Route path="apresentacao" element={<PresentationPage />} />
          <Route path="sobre" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  )
}
