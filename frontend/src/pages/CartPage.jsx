import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatPrice, FREE_SHIPPING_THRESHOLD, computeShipping } from '../data/mockData';
import { api } from '../services/api';

export default function CartPage() {
  const { cartItems, removeFromCart, updateQuantity, cartTotal } = useCart();
  const navigate = useNavigate();
  const [coupon, setCoupon] = useState('');
  const [couponApplied, setCouponApplied] = useState(null);
  const [couponDiscountVal, setCouponDiscountVal] = useState(0);
  const [couponDiscountType, setCouponDiscountType] = useState('percentage');
  const [couponError, setCouponError] = useState('');
  const [validating, setValidating] = useState(false);

  // Load applied coupon on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('alfaras-applied-coupon');
      if (saved) {
        const parsed = JSON.parse(saved);
        setCouponApplied(parsed.code);
        setCouponDiscountVal(parsed.discountVal);
        setCouponDiscountType(parsed.discountType);
      }
    } catch (e) {
      localStorage.removeItem('alfaras-applied-coupon');
    }
  }, []);

  const SHIPPING_THRESHOLD = FREE_SHIPPING_THRESHOLD;
  const SHIPPING = computeShipping(cartTotal);

  // Compute discount amount dynamically
  const discount = couponApplied
    ? (couponDiscountType === 'percentage'
        ? Math.floor(cartTotal * (couponDiscountVal / 100))
        : couponDiscountVal)
    : 0;

  const total = Math.max(0, cartTotal - discount + SHIPPING);

  const applyCoupon = async () => {
    const code = coupon.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    setValidating(true);
    setCouponError('');
    try {
      const result = await api.validateCoupon({ code, subtotal: cartTotal });
      if (result.success) {
        setCouponApplied(result.coupon.code);
        setCouponDiscountVal(result.coupon.discount_value);
        setCouponDiscountType(result.coupon.discount_type);
        localStorage.setItem('alfaras-applied-coupon', JSON.stringify({
          code: result.coupon.code,
          discountVal: result.coupon.discount_value,
          discountType: result.coupon.discount_type
        }));
        setCoupon('');
      }
    } catch (err) {
      setCouponError(err.message || 'Invalid coupon code');
      setCouponApplied(null);
      localStorage.removeItem('alfaras-applied-coupon');
    } finally {
      setValidating(false);
    }
  };

  const removeCoupon = () => {
    setCouponApplied(null);
    setCouponDiscountVal(0);
    setCouponError('');
    localStorage.removeItem('alfaras-applied-coupon');
  };

  const handleImageError = (e) => {
    e.target.src = 'https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?w=600&h=800&fit=crop';
  };

  if (cartItems.length === 0) {
    return (
      <main className="section-pad" style={{ minHeight: '80vh' }}>
        <div className="container flex flex-col items-center justify-center text-center" style={{ minHeight: '60vh' }}>
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="mb-6" style={{ opacity: 0.25, color: 'var(--text-primary)' }}>
            <path d="M8 8h10l8 32h26l8-22H18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="28" cy="54" r="3" fill="currentColor"/>
            <circle cx="48" cy="54" r="3" fill="currentColor"/>
          </svg>
          <h1 className="font-display text-4xl mb-3" style={{ color: 'var(--text-primary)' }}>Your cart is empty</h1>
          <p className="mb-8" style={{ color: 'var(--text-muted)' }}>Discover exquisite fragrances from the world's finest houses.</p>
          <Link to="/shop" className="btn-seal btn-seal-dark">Start Shopping</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="section-pad">
      <div className="container">
        <div className="mb-6">
          <button 
            onClick={() => navigate(-1)} 
            className="btn-seal btn-seal-ghost" 
            style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
          >
            ← Back
          </button>
        </div>
        <h1 className="font-display font-semibold mb-10" style={{ fontSize: '48px', color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
          Your Cart
        </h1>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Items */}
          <div className="flex-1">
            <div className="flex flex-col gap-4">
              {cartItems.map(item => (
                <div
                  key={item.key}
                  className="flex gap-5 p-5 rounded-2xl"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    onError={handleImageError}
                    className="w-28 h-36 object-cover rounded-xl flex-shrink-0 cursor-pointer"
                    onClick={() => navigate(`/product/${item.product.id}`)}
                  />
                  <div className="flex-1 min-w-0">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                      <div>
                        <p className="brand-tag">{item.product.brand}</p>
                        <h3
                          className="font-display font-medium mt-1 cursor-pointer hover:opacity-70 transition-opacity"
                          style={{ fontSize: '20px', color: 'var(--text-primary)', letterSpacing: '0.02em' }}
                          onClick={() => navigate(`/product/${item.product.id}`)}
                        >
                          {item.product.name}
                        </h3>
                      </div>
                      {item.product.stock <= 5 && (
                        <span style={{
                          fontSize: 10,
                          fontFamily: 'var(--font-cinzel)',
                          color: '#EF4444',
                          border: '1px solid #EF4444',
                          padding: '2px 8px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.1em'
                        }}>
                          {item.product.stock === 0 ? 'Out of Stock' : 'Low Stock'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                      {item.size.ml}ml · {item.product.concentration} · {formatPrice(item.size.price)} each
                    </p>

                    <div className="flex items-center justify-between mt-5">
                      {/* Quantity */}
                      <div
                        className="flex items-center rounded-xl overflow-hidden"
                        style={{ border: '1px solid var(--border)' }}
                      >
                        <button
                          onClick={() => updateQuantity(item.key, -1)}
                          className="w-10 h-10 flex items-center justify-center text-lg transition-colors hover:bg-opacity-50"
                          style={{ color: 'var(--text-secondary)' }}
                          aria-label="Decrease"
                        >−</button>
                        <span className="w-10 text-center font-medium" style={{ color: 'var(--text-primary)' }}>{item.quantity}</span>
                        <button
                          onClick={() => {
                            if (item.quantity >= item.product.stock) {
                              alert(`Cannot exceed available stock of ${item.product.stock} flacons.`);
                              return;
                            }
                            updateQuantity(item.key, 1);
                          }}
                          className="w-10 h-10 flex items-center justify-center text-lg transition-colors"
                          style={{ color: 'var(--text-secondary)' }}
                          aria-label="Increase"
                        >+</button>
                      </div>

                      <div className="flex items-center gap-4">
                        <p className="font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>
                          {formatPrice(item.size.price * item.quantity)}
                        </p>
                        <button
                          onClick={() => removeFromCart(item.key)}
                          className="text-xs tracking-widest uppercase hover:opacity-70 transition-opacity"
                          style={{ color: 'var(--text-muted)' }}
                          aria-label="Remove"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Link
              to="/shop"
              className="inline-flex items-center gap-2 mt-8 text-sm transition-opacity hover:opacity-70"
              style={{ color: 'var(--text-muted)' }}
            >
              ← Continue Shopping
            </Link>
          </div>

          {/* Order Summary */}
          <div className="lg:w-96 flex-shrink-0">
            <div
              className="rounded-2xl p-6 sticky top-24"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
              <h2 className="font-display font-semibold text-xl mb-6" style={{ color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
                Order Summary
              </h2>

              <div className="flex flex-col gap-3 mb-5">
                <div className="flex justify-between text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <span>Subtotal ({cartItems.reduce((s, i) => s + i.quantity, 0)} items)</span>
                  <span>{formatPrice(cartTotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sm" style={{ color: '#10B981' }}>
                    <span className="flex items-center gap-1">
                      Coupon ({couponApplied})
                      <button onClick={removeCoupon} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: 11 }} title="Remove Coupon">✕</button>
                    </span>
                    <span>−{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <span>Shipping</span>
                  <span style={{ color: SHIPPING === 0 ? '#10B981' : 'var(--text-secondary)' }}>
                    {SHIPPING === 0 ? 'FREE' : formatPrice(SHIPPING)}
                  </span>
                </div>
                {cartTotal < SHIPPING_THRESHOLD && (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Add {formatPrice(SHIPPING_THRESHOLD - cartTotal)} more for free shipping
                  </p>
                )}
              </div>

              <div
                className="flex justify-between font-semibold text-lg py-4 mb-5"
                style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', color: 'var(--text-primary)' }}
              >
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>

              {/* Coupon */}
              <div className="mb-5">
                <p className="text-xs font-semibold tracking-widest uppercase mb-2" style={{ color: 'var(--text-muted)' }}>Coupon Code</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    id="coupon-input"
                    placeholder="Enter code"
                    value={coupon}
                    onChange={e => { setCoupon(e.target.value); setCouponError(''); }}
                    className="flex-1 px-3 py-2.5 text-sm rounded-lg outline-none"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: `1px solid ${couponError ? '#EF4444' : 'var(--border)'}`,
                      color: 'var(--text-primary)',
                      fontFamily: 'DM Sans, sans-serif',
                    }}
                  />
                  <button
                    id="apply-coupon-btn"
                    onClick={applyCoupon}
                    disabled={validating}
                    className="px-4 py-2.5 text-xs font-semibold tracking-widest uppercase rounded-lg transition-all duration-200"
                    style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', opacity: validating ? 0.7 : 1 }}
                  >
                    {validating ? 'Checking…' : 'Apply'}
                  </button>
                </div>
                {couponError && <p className="text-xs mt-1.5" style={{ color: '#EF4444' }}>{couponError}</p>}
                {couponApplied && <p className="text-xs mt-1.5" style={{ color: '#10B981' }}>✓ Coupon applied! You save {formatPrice(discount)}</p>}
              </div>

              <button
                onClick={() => navigate('/checkout')}
                id="checkout-btn"
                className="btn-seal btn-seal-dark w-full block text-center"
                style={{ padding: '16px', border: 'none', cursor: 'pointer' }}
              >
                Proceed to Checkout
              </button>

              <div className="flex items-center justify-center gap-3 mt-5">
                {['✦ Secure', '✦ Authentic', '✦ Fast delivery'].map(tag => (
                  <span key={tag} className="text-xs" style={{ color: 'var(--text-muted)' }}>{tag}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
