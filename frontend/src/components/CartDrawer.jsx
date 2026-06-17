import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { formatPrice, FREE_SHIPPING_THRESHOLD, computeShipping } from '../data/mockData';

export default function CartDrawer({ open, onClose }) {
  const { cartItems, removeFromCart, updateQuantity, cartTotal } = useCart();
  const SHIPPING_THRESHOLD = FREE_SHIPPING_THRESHOLD;
  const shipping = computeShipping(cartTotal);

  return (
    <>
      <div
        className={`mobile-menu-overlay ${open ? 'open' : ''}`}
        onClick={onClose}
        style={{ zIndex: 199 }}
      />
      <div className={`cart-drawer ${open ? 'open' : ''}`} style={{ zIndex: 200 }}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--border)' }}>
          <div>
            <h2 className="font-display text-xl font-semibold" style={{ color: 'var(--text-primary)', letterSpacing: '0.08em' }}>
              Your Cart
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{cartItems.length} item{cartItems.length !== 1 ? 's' : ''}</p>
          </div>
          <button className="nav-icon-btn" onClick={onClose} aria-label="Close cart">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <line x1="2" y1="2" x2="16" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <line x1="16" y1="2" x2="2" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* Free shipping bar */}
        {cartTotal < SHIPPING_THRESHOLD && (
          <div className="px-6 py-3" style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Add {formatPrice(SHIPPING_THRESHOLD - cartTotal)} more for <strong style={{ color: 'var(--gold)' }}>free shipping</strong>
            </p>
            <div className="progress-bar mt-2">
              <div className="progress-bar-fill" style={{ width: `${Math.min((cartTotal / SHIPPING_THRESHOLD) * 100, 100)}%` }} />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4">
          {cartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ color: 'var(--text-muted)' }}>
                <path d="M4 4h6l6 24h20l5-16H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="20" cy="40" r="2.5" fill="currentColor"/>
                <circle cx="36" cy="40" r="2.5" fill="currentColor"/>
              </svg>
              <div className="text-center">
                <p className="font-display text-xl" style={{ color: 'var(--text-primary)' }}>Your cart is empty</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Add some exquisite fragrances</p>
              </div>
              <button className="btn-seal btn-seal-dark" onClick={onClose}>Continue Shopping</button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {cartItems.map(item => (
                <div key={item.key} className="flex gap-4 p-3 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-20 h-24 object-cover rounded-lg flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="brand-tag">{item.product.brand}</p>
                    <p className="font-medium text-sm mt-0.5 truncate" style={{ color: 'var(--text-primary)' }}>{item.product.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{item.size.ml}ml · {item.product.concentration}</p>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2 rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                        <button
                          onClick={() => updateQuantity(item.key, -1)}
                          className="w-7 h-7 flex items-center justify-center text-sm transition-colors"
                          style={{ color: 'var(--text-secondary)' }}
                          aria-label="Decrease quantity"
                        >−</button>
                        <span className="w-6 text-center text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.key, 1)}
                          className="w-7 h-7 flex items-center justify-center text-sm transition-colors"
                          style={{ color: 'var(--text-secondary)' }}
                          aria-label="Increase quantity"
                        >+</button>
                      </div>
                      <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                        {formatPrice(item.size.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.key)}
                    className="self-start nav-icon-btn"
                    style={{ width: 28, height: 28 }}
                    aria-label="Remove item"
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <line x1="1" y1="1" x2="11" y2="11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      <line x1="11" y1="1" x2="1" y2="11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer summary */}
        {cartItems.length > 0 && (
          <div className="p-6 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="flex justify-between text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
              <span>Subtotal</span><span>{formatPrice(cartTotal)}</span>
            </div>
            <div className="flex justify-between text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
              <span>Shipping</span>
              <span style={{ color: shipping === 0 ? '#10B981' : 'var(--text-secondary)' }}>
                {shipping === 0 ? 'FREE' : formatPrice(shipping)}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-base mb-5" style={{ color: 'var(--text-primary)', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <span>Total</span><span>{formatPrice(cartTotal + shipping)}</span>
            </div>
            <Link to="/cart" onClick={onClose} className="btn-seal btn-seal-dark w-full block text-center">
              Proceed to Checkout
            </Link>
            <Link to="/cart" onClick={onClose} className="btn-seal btn-seal-ghost w-full block text-center mt-3">
              View Full Cart
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
