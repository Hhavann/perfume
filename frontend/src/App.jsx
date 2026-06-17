import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { ProductsProvider } from './context/ProductsContext';
import { ThemeProvider } from './context/ThemeContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import SkeletonLoader from './components/SkeletonLoader';
import TawkChat from './components/TawkChat';

// Resilient lazy loader helper to handle dynamic chunk load failures automatically
const lazyWithRetry = (componentImport) => React.lazy(async () => {
  try {
    return await componentImport();
  } catch (error) {
    console.error("Chunk load failed, reloading page to fetch latest bundles...", error);
    window.location.reload();
    return { default: () => null };
  }
});

// Lazy-loaded pages for performance and code-splitting
const HomePage = lazyWithRetry(() => import('./pages/HomePage'));
const ShopPage = lazyWithRetry(() => import('./pages/ShopPage'));
const ProductDetailPage = lazyWithRetry(() => import('./pages/ProductDetailPage'));
const QuizPage = lazyWithRetry(() => import('./pages/QuizPage'));
const CartPage = lazyWithRetry(() => import('./pages/CartPage'));
const CheckoutPage = lazyWithRetry(() => import('./pages/CheckoutPage'));
const AuthPage = lazyWithRetry(() => import('./pages/AuthPage'));
const ProfilePage = lazyWithRetry(() => import('./pages/ProfilePage'));
const AdminDashboard = lazyWithRetry(() => import('./pages/AdminDashboard'));
const ContactPage = lazyWithRetry(() => import('./pages/ContactPage'));
const NotFoundPage = lazyWithRetry(() => import('./pages/NotFoundPage'));
const CollectionPage = lazyWithRetry(() => import('./pages/CollectionPage'));
const OrderConfirmationPage = lazyWithRetry(() => import('./pages/OrderConfirmationPage'));
const PaymentSuccessPage = lazyWithRetry(() => import('./pages/PaymentSuccessPage'));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const element = document.querySelector(hash);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      } else {
        // Wait a bit for lazy-loaded content to render
        setTimeout(() => {
          const el = document.querySelector(hash);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

function DefaultLayout({ children }) {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  if (isAdmin) return <>{children}</>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <div style={{ flex: 1 }}>{children}</div>
      <Footer />
      <CartDrawer />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <CartProvider>
        <ProductsProvider>
          <BrowserRouter>
            <ScrollToTop />
            <TawkChat />
            <DefaultLayout>
              <Suspense fallback={<SkeletonLoader />}>
                <Routes>
                <Route path="/"                     element={<HomePage />} />
                {/* The Treasury — main shop */}
                <Route path="/treasury"             element={<ShopPage />} />
                <Route path="/shop"                 element={<ShopPage />} />
                <Route path="/luxe"                 element={<ShopPage />} />
                <Route path="/mid"                  element={<ShopPage />} />
                
                {/* Product / Artifact detail */}
                <Route path="/product/:productId"   element={<ProductDetailPage />} />
                
                {/* Collection View */}
                <Route path="/collection/:collectionId" element={<CollectionPage />} />
                
                {/* Royal Atelier — Quiz */}
                <Route path="/quiz"                 element={<QuizPage />} />
                
                {/* Purchase flow */}
                <Route path="/cart"                 element={<CartPage />} />
                <Route path="/checkout"             element={<CheckoutPage />} />
                <Route path="/order-confirmation"   element={<OrderConfirmationPage />} />
                <Route path="/payment-success"      element={<PaymentSuccessPage />} />
                
                {/* Auth */}
                <Route path="/login"                element={<AuthPage mode="login" />} />
                <Route path="/register"             element={<AuthPage mode="register" />} />
                <Route path="/profile"              element={<ProfilePage />} />
                
                {/* House pages */}
                <Route path="/contact"              element={<ContactPage />} />
                <Route path="/heritage"             element={<ContactPage />} />
                
                {/* Admin */}
                <Route path="/admin"                element={<AdminDashboard />} />
                <Route path="/admin/login"          element={<AuthPage mode="admin-login" />} />

                {/* Catch-all 404 Route */}
                <Route path="*"                     element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            </DefaultLayout>
          </BrowserRouter>
        </ProductsProvider>
      </CartProvider>
    </ThemeProvider>
  );
}

export default App;
