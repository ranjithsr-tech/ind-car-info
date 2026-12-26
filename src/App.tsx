import { Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import PageLayout from '@/layouts/PageLayout'
import Skeleton from '@/components/common/Skeleton'
import { ComparisonBar } from '@/components/comparison/ComparisonBar'

// Lazy-loaded pages for code splitting
const Home            = lazy(() => import('@/pages/Home'))
const Cars            = lazy(() => import('@/pages/Cars'))
const CarDetails      = lazy(() => import('@/pages/CarDetails'))
const Brands          = lazy(() => import('@/pages/Brands'))
const BrandDetail     = lazy(() => import('@/pages/Brands/BrandDetail'))
const Compare         = lazy(() => import('@/pages/Compare'))
const Recommendations = lazy(() => import('@/pages/Recommendations'))
const BudgetRecs      = lazy(() => import('@/pages/Recommendations/BudgetRecommendations'))
const FamilyRecs      = lazy(() => import('@/pages/Recommendations/FamilyRecommendations'))
const UpcomingCars    = lazy(() => import('@/pages/UpcomingCars'))
const Favourites      = lazy(() => import('@/pages/Favourites'))
const NotFound        = lazy(() => import('@/pages/NotFound'))
const DataSources     = lazy(() => import('@/pages/About/DataSources'))

function PageFallback() {
  return (
    <div className="max-w-container mx-auto px-4 py-16 space-y-6">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-72 rounded-card" />
        ))}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <>
      <PageLayout>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/"                            element={<Home />} />
            <Route path="/cars"                        element={<Cars />} />
            <Route path="/cars/:brandSlug/:modelSlug"  element={<CarDetails />} />
            <Route path="/brands"                      element={<Brands />} />
            <Route path="/brands/:brandSlug"           element={<BrandDetail />} />
            <Route path="/compare"                     element={<Compare />} />
            <Route path="/recommendations"             element={<Recommendations />} />
            <Route path="/recommendations/budget"      element={<BudgetRecs />} />
            <Route path="/recommendations/family"      element={<FamilyRecs />} />
            <Route path="/upcoming"                    element={<UpcomingCars />} />
            <Route path="/favourites"                  element={<Favourites />} />
            <Route path="/about/data"                  element={<DataSources />} />
            <Route path="*"                            element={<NotFound />} />
          </Routes>
        </Suspense>
      </PageLayout>
      <ComparisonBar />
    </>
  )
}
