import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Categories from './pages/Categories';
import ProductDetails from './pages/ProductDetails';
import Settings from './pages/Settings';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import Users from './pages/Users';
import Analytics from './pages/Analytics';
import CustomCursor from './components/CustomCursor';
import GlobalToast from './components/GlobalToast';
import ProductCustomizer3D from './components/ProductCustomizer3D';
function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <CustomCursor />
        <GlobalToast />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute publicRoute={true} />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/products/:id" element={<ProductDetails />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/cart" element={<Cart />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/settings" element={<Settings />} />
            </Route>

            <Route element={<ProtectedRoute superAdminOnly={true} />}>
              <Route path="/users" element={<Users />} />
            </Route>

            <Route element={<ProtectedRoute adminOnly={true} />}>
              <Route path="/analytics" element={<Analytics />} />
              {/* /customize always requires a product ID — bare path redirects to catalog */}
              <Route path="/customize" element={<Navigate to="/categories" replace />} />
              <Route path="/customize/:id" element={<ProductCustomizer3D />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
