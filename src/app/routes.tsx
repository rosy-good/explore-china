import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Link } from 'react-router-dom'
import HomePage from '@/pages/HomePage'
import { PageShell } from '@/components/layout/PageShell'

const ChinaExplorePage = lazy(() => import('@/pages/ChinaExplorePage'))
const CityExplorePage = lazy(() => import('@/pages/CityExplorePage'))
const ProvinceExplorePage = lazy(() => import('@/pages/ProvinceExplorePage'))
const AttractionDetailPage = lazy(() => import('@/pages/AttractionDetailPage'))
const TravelPlanPage = lazy(() => import('@/pages/TravelPlanPage'))

function RouteLoading() {
  return <PageShell><main className="content-wrap py-16" aria-busy="true">
    <p className="eyebrow">EXPLORE CHINA</p>
    <p role="status">正在准备下一段旅程…</p>
  </main></PageShell>
}

function RouteError() {
  return <PageShell><main className="content-wrap py-16">
    <h1>页面暂时无法打开</h1>
    <p className="muted">请检查网络连接，再重新加载。</p>
    <div className="button-row mt-6">
      <button type="button" className="action" onClick={() => window.location.reload()}>重新加载</button>
      <Link className="action secondary" to="/">返回首页</Link>
    </div>
  </main></PageShell>
}

const deferred = (page: ReactNode) => <Suspense fallback={<RouteLoading />}>{page}</Suspense>

export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  { path: '/explore', element: deferred(<ChinaExplorePage />) },
  { path: '/city/:cityId', element: deferred(<CityExplorePage />) },
  { path: '/province/:provinceId', element: deferred(<ProvinceExplorePage />) },
  { path: '/attraction/:attractionId', element: deferred(<AttractionDetailPage />) },
  { path: '/plans', element: deferred(<TravelPlanPage />) },
  { path: '*', element: deferred(<ChinaExplorePage />) },
].map(route => ({ ...route, errorElement: <RouteError /> })))
