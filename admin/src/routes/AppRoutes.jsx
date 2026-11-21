import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import CarouselManager from '../pages/CarouselManager';
import Categories from '../pages/Categories';
import Products from '../pages/Products';
import ProductForm from '../pages/ProductForm';
import Orders from '../pages/Orders';
import OrderDetail from '../pages/OrderDetail';
import Payments from '../pages/Payments';
import Returns from '../pages/Returns';
import PaymentSettings from '../pages/PaymentSettings';
import ExclusiveManager from '../pages/ExclusiveManager';

const guard = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={guard(<Dashboard />)} />
      <Route path="/carousel" element={guard(<CarouselManager />)} />
      <Route path="/categories" element={guard(<Categories />)} />
      <Route path="/products" element={guard(<Products />)} />
      <Route path="/products/new" element={guard(<ProductForm />)} />
      <Route path="/products/:id/edit" element={guard(<ProductForm />)} />
      <Route path="/orders" element={guard(<Orders />)} />
      <Route path="/orders/:id" element={guard(<OrderDetail />)} />
      <Route path="/payments" element={guard(<Payments />)} />
      <Route path="/returns" element={guard(<Returns />)} />
      <Route path="/payment-settings" element={guard(<PaymentSettings />)} />
      <Route path="/exclusive" element={guard(<ExclusiveManager />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
