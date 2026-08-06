import {
  Navigate,
  Route,
  Routes,
} from 'react-router'
import ProtectedRoute from './components/ProtectedRoute'
import PortalLayout from './layouts/PortalLayout'
import AllInvoicesPage from './pages/AllInvoicesPage'
import CancelledInvoicesPage from './pages/CancelledInvoicesPage'
import CustomerCreatePage from './pages/CustomerCreatePage'
import CustomerEditPage from './pages/CustomerEditPage'
import CustomersPage from './pages/CustomersPage'
import DashboardPage from './pages/DashboardPage'
import DraftInvoicesPage from './pages/DraftInvoicesPage'
import InvoiceCreatePage from './pages/InvoiceCreatePage'
import InvoiceDetailPage from './pages/InvoiceDetailPage'
import InvoiceEditPage from './pages/InvoiceEditPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import RegisterPage from './pages/RegisterPage'

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Navigate
            to="/login"
            replace
          />
        }
      />

      <Route
        path="/login"
        element={<LoginPage />}
      />

      <Route
        path="/register"
        element={<RegisterPage />}
      />

      <Route
        element={
          <ProtectedRoute>
            <PortalLayout />
          </ProtectedRoute>
        }
      >
        <Route
          path="dashboard"
          element={<DashboardPage />}
        />

        <Route
          path="customers"
          element={<CustomersPage />}
        />

        <Route
          path="customers/new"
          element={<CustomerCreatePage />}
        />

        <Route
          path="customers/:id/edit"
          element={<CustomerEditPage />}
        />

        <Route
          path="invoices"
          element={<AllInvoicesPage />}
        />

        <Route
          path="invoices/new"
          element={<InvoiceCreatePage />}
        />

        <Route
          path="invoices/drafts"
          element={<DraftInvoicesPage />}
        />

        <Route
          path="invoices/cancelled"
          element={<CancelledInvoicesPage />}
        />

        <Route
          path="invoices/:id/edit"
          element={<InvoiceEditPage />}
        />

        <Route
          path="invoices/:id"
          element={<InvoiceDetailPage />}
        />
      </Route>

      <Route
        path="*"
        element={<NotFoundPage />}
      />
    </Routes>
  )
}

export default App