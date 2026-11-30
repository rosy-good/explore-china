import { createBrowserRouter } from 'react-router-dom'
import HomePage from '@/pages/HomePage'
import ChinaExplorePage from '@/pages/ChinaExplorePage'
import CityExplorePage from '@/pages/CityExplorePage'
import AttractionDetailPage from '@/pages/AttractionDetailPage'

export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  { path: '/explore', element: <ChinaExplorePage /> },
  { path: '/city/:cityId', element: <CityExplorePage /> },
  { path: '/attraction/:attractionId', element: <AttractionDetailPage /> },
])
