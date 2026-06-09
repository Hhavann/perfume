import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/mockData';
import { useProducts } from '../context/ProductsContext';
import { api } from '../services/api';

const STATUS_COLORS = {
  'WhatsApp Pending': { bg: 'rgba(196,155,58,0.1)', text: 'var(--gold)', border: 'rgba(196,155,58,0.2)' },
  'Confirmed': { bg: 'rgba(100,149,237,0.1)', text: '#6495ED', border: 'rgba(100,149,237,0.2)' },
  'Paid': { bg: 'rgba(16,185,129,0.1)', text: '#10B981', border: 'rgba(16,185,129,0.2)' },
  'Processing': { bg: 'rgba(59,130,246,0.1)', text: '#3B82F6', border: 'rgba(59,130,246,0.2)' },
  'Shipped': { bg: 'rgba(155,89,182,0.1)', text: '#9B59B6', border: 'rgba(155,89,182,0.2)' },
  'Delivered': { bg: 'rgba(46,204,113,0.1)', text: '#2ECC71', border: 'rgba(46,204,113,0.2)' },
  'Cancelled': { bg: 'rgba(231,76,60,0.1)', text: '#E74C3C', border: 'rgba(231,76,60,0.2)' }
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const { wishlist } = useCart();
  const { products } = useProducts();
  const [activeTab, setActiveTab] = useState('orders');
  const [user, setUser] = useState(null);
  const [pageReady, setPageReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [orders, setOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('alfaras-user');
    if (!stored || stored === 'undefined') {
      localStorage.removeItem('alfaras-user');
      navigate('/login');
      return;
    }

    try {
      const u = JSON.parse(stored);
      if (!u || !u.email) {
        throw new Error('Invalid user data');
      }
      setUser(u);
      setForm({ name: u.name || '', email: u.email || '', phone: u.phone || '' });
      setPageReady(true);
      if (u.id) {
        api.getOrders(u.id)
          .then(result => setOrders(result.orders || []))
          .catch(() => setOrders([]));
      }
    } catch (error) {
      localStorage.removeItem('alfaras-user');
      navigate('/login');
    }
  }, [navigate]);

  // Show loading until user data is confirmed from localStorage
  if (!pageReady) {
    return (
      <main className="section-pad" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 11, letterSpacing: '0.3em', color: 'var(--gold)', textTransform: 'uppercase' }}>Loading your profile…</p>
        </div>
      </main>
    );
  }

  const wishlistProducts = (products || []).filter(p => p && p.is_active && Array.isArray(wishlist) && wishlist.includes(p.id));

  const handleSave = async () => {
    try {
      setError('');
      const result = user.id ? await api.updateProfile({ id: user.id, ...form }) : { user: { ...user, ...form } };
      setUser(result.user);
      localStorage.setItem('alfaras-user', JSON.stringify(result.user));
      setEditing(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('alfaras-user');
    window.dispatchEvent(new Event('alfaras-auth'));
    navigate('/login');
  };

  const toggleExpandOrder = (id) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
  };

  return (
    <main className="section-pad">
      <div className="container max-w-5xl">
        {/* Universal Back Button */}
        <div className="mb-6">
          <button 
            onClick={() => navigate(-1)} 
            className="btn-seal btn-seal-ghost" 
            style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
          >
            ← Back
          </button>
        </div>
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div className="flex items-center gap-5">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center font-display font-semibold text-2xl flex-shrink-0"
              style={{ background: 'var(--gold)', color: '#0A0A0A' }}
            >
              {user.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <h1 className="font-display font-semibold" style={{ fontSize: '32px', color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
                {user.name}
              </h1>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{user.email}</p>
              {user.isAdmin && (
                <Link
                  to="/admin"
                  style={{
                    display: 'inline-block',
                    marginTop: 10,
                    fontSize: 11,
                    fontFamily: 'var(--font-cinzel)',
                    color: 'var(--gold)',
                    border: '1px solid var(--gold)',
                    padding: '6px 14px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.15em',
                    textDecoration: 'none',
                    background: 'rgba(196,155,58,0.05)'
                  }}
                >
                  Royal Dashboard →
                </Link>
              )}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs font-semibold tracking-widest uppercase transition-opacity hover:opacity-70"
            style={{ color: 'var(--text-muted)' }}
          >
            Sign Out
          </button>
        </div>

        {/* Tabs */}
        <div className="tab-list mb-8">
          {[
            { value: 'orders', label: 'Order History' },
            !user.isAdmin && { value: 'wishlist', label: `Wishlist (${wishlistProducts.length})` },
            { value: 'profile', label: 'Edit Profile' },
          ].filter(Boolean).map(tab => (
            <button
              key={tab.value}
              id={`profile-tab-${tab.value}`}
              className={`tab-button ${activeTab === tab.value ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders */}
        {activeTab === 'orders' && (
          <div className="flex flex-col gap-4">
            {Array.isArray(orders) && orders.map(order => {
              const s = STATUS_COLORS[order.status] || STATUS_COLORS['WhatsApp Pending'];
              const isExpanded = expandedOrderId === order.id;
              return (
                <div 
                  key={order.id} 
                  className="rounded-2xl p-5 flex flex-col gap-4" 
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono font-semibold text-sm" style={{ color: 'var(--text-primary)', letterSpacing: '0.08em' }}>#{order.order_code}</p>
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{order.date} · {order.items} item{order.items > 1 ? 's' : ''}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span
                        className="px-3 py-1.5 rounded-full text-xs font-semibold"
                        style={{ background: s.bg, color: s.text, border: `1px solid ${s.border}` }}
                      >
                        {order.status}
                      </span>
                      <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{formatPrice(order.total)}</p>
                      <button 
                        onClick={() => toggleExpandOrder(order.id)} 
                        className="btn-seal btn-seal-ghost" 
                        style={{ padding: '8px 16px', fontSize: '10px' }}
                      >
                        {isExpanded ? 'Hide' : 'View'}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Items & Info View */}
                  {isExpanded && (
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 4 }}>
                      <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 11, letterSpacing: '0.1em', color: 'var(--gold)', marginBottom: 12 }}>Items Purchased</p>
                      <div className="flex flex-col gap-3 mb-5">
                        {Array.isArray(order.items_list) && order.items_list.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-sm">
                            <span style={{ color: 'var(--text-primary)' }}>{item?.product_name} ({item?.size_ml}ml) x {item?.quantity}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{formatPrice((item?.price || 0) * (item?.quantity || 0))}</span>
                          </div>
                        ))}
                        {/* Fallback to detailed query items if array mapping */}
                        {!order.items_list && Array.isArray(order.items) && order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-sm">
                            <span style={{ color: 'var(--text-primary)' }}>{item?.product_name} ({item?.size_ml}ml) x {item?.quantity}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{formatPrice((item?.price || 0) * (item?.quantity || 0))}</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                        <span>Method: {order.payment_method}</span>
                        <span>Total: <strong style={{ color: 'var(--text-primary)' }}>{formatPrice(order.total)}</strong></span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {(!orders || orders.length === 0) && (
              <div className="text-center py-16" style={{ color: 'var(--text-muted)' }}>
                <p className="font-display text-xl mb-3">No orders yet</p>
                {!user.isAdmin && <Link to="/shop" className="btn-seal btn-seal-dark">Start Shopping</Link>}
              </div>
            )}
          </div>
        )}

        {/* Wishlist */}
        {activeTab === 'wishlist' && (
          <div>
            {wishlistProducts.length === 0 ? (
              <div className="text-center py-16" style={{ color: 'var(--text-muted)' }}>
                <p className="font-display text-xl mb-3">Your wishlist is empty</p>
                <Link to="/shop" className="btn-seal btn-seal-dark">Discover Fragrances</Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {Array.isArray(wishlistProducts) && wishlistProducts.map(p => (
                  <div key={p.id} onClick={() => navigate(`/product/${p.id}`)} className="cursor-pointer">
                    <div className="product-card">
                      <div className="relative" style={{ aspectRatio: '3/4' }}>
                        <img src={p.image} alt={p.name} className="product-card-img" />
                      </div>
                      <div className="p-4">
                        <p className="brand-tag">{p.brand}</p>
                        <p className="font-display font-medium mt-1" style={{ fontSize: '15px', color: 'var(--text-primary)' }}>{p.name}</p>
                        <p className="font-semibold mt-2 text-sm" style={{ color: 'var(--text-primary)' }}>{formatPrice(p.price)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Profile edit */}
        {activeTab === 'profile' && (
          <div className="max-w-md">
            <div className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="flex flex-col gap-4">
                {[
                  { id: 'profile-name', label: 'Full Name', name: 'name', placeholder: 'Your name' },
                  { id: 'profile-email', label: 'Email', name: 'email', placeholder: 'email@example.com', type: 'email' },
                  { id: 'profile-phone', label: 'Phone', name: 'phone', placeholder: '9876543210', type: 'tel' },
                ].map(field => (
                  <div key={field.name}>
                    <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>{field.label}</label>
                    <input
                      id={field.id}
                      type={field.type || 'text'}
                      value={form[field.name]}
                      onChange={e => setForm(f => ({ ...f, [field.name]: e.target.value }))}
                      disabled={!editing}
                      placeholder={field.placeholder}
                      className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                      style={{
                        background: editing ? 'var(--bg-secondary)' : 'var(--bg-primary)',
                        border: '1px solid var(--border)',
                        color: 'var(--text-primary)',
                        fontFamily: 'DM Sans, sans-serif',
                        opacity: editing ? 1 : 0.7,
                      }}
                    />
                  </div>
                ))}

                {error && <p className="text-sm" style={{ color: '#EF4444' }}>{error}</p>}

                <div className="flex gap-3 mt-2">
                  {editing ? (
                    <>
                      <button id="save-profile-btn" onClick={handleSave} className="btn-seal btn-seal-dark flex-1" style={{ padding: '12px' }}>Save Changes</button>
                      <button onClick={() => setEditing(false)} className="btn-seal btn-seal-ghost flex-1" style={{ padding: '12px' }}>Cancel</button>
                    </>
                  ) : (
                    <button id="edit-profile-btn" onClick={() => setEditing(true)} className="btn-seal btn-seal-ghost flex-1" style={{ padding: '12px' }}>Edit Profile</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
