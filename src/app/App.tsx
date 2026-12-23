import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { CustomerDisplay } from '../features/customer-display/CustomerDisplay'
import { OrdersPage } from '../features/orders/OrdersPage'
import { ReportsPage } from '../features/reports/ReportsPage'
import { SellPage } from '../features/sell/SellPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { CloseShiftPage } from '../features/shift/CloseShiftPage'
import { LeadOnly } from './LeadOnly'
import { StaffApp } from './StaffApp'

// networkMode "always": danh mục lưu trên máy nên vẫn đọc được khi mất mạng
const queryClient = new QueryClient({
  defaultOptions: { queries: { networkMode: 'always', staleTime: 30_000 } },
})

const router = createBrowserRouter([
  { path: '/customer', element: <CustomerDisplay /> },
  {
    path: '/',
    element: <StaffApp />,
    children: [
      { index: true, element: <Navigate to="/sell" replace /> },
      { path: 'sell', element: <SellPage /> },
      {
        element: <LeadOnly />,
        children: [
          { path: 'orders', element: <OrdersPage /> },
          { path: 'reports', element: <ReportsPage /> },
        ],
      },
      { path: 'close', element: <CloseShiftPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <Navigate to="/sell" replace /> },
    ],
  },
])

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
