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
  const [form, setForm] = useState({ name: '', email: '', phone: '', currentPassword: '', newPassword: '', confirmPassword: '' });
  const [orders, setOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [error, setError] = useState('');
  // Review state
  const [reviewModal, setReviewModal] = useState(null); // { productId, productName, orderId }
  const [reviewForm, setReviewForm] = useState({ rating: 5, text: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState({ type: '', text: '' });
  const [reviewedItems, setReviewedItems] = useState(new Set()); // set of productIds already reviewed this session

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
      setForm({ name: u.name || '', email: u.email || '', phone: u.phone || '', currentPassword: '', newPassword: '', confirmPassword: '' });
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
      if (editing && form.newPassword) {
        if (form.newPassword !== form.confirmPassword) {
          setError('New passwords do not match');
          return;
        }
      }
      const payload = {
        id: user.id,
        name: form.name,
        email: form.email,
        phone: form.phone,
        currentPassword: form.currentPassword || '',
        newPassword: form.newPassword || ''
      };
      const result = await api.updateProfile(payload);
      setUser(result.user);
      localStorage.setItem('alfaras-user', JSON.stringify(result.user));
      setEditing(false);
      setForm(f => ({ ...f, currentPassword: '', newPassword: '', confirmPassword: '' }));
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

  const openReviewModal = (productId, productName) => {
    setReviewModal({ productId, productName });
    setReviewForm({ rating: 5, text: '' });
    setReviewMsg({ type: '', text: '' });
  };

  const handleSubmitReview = async () => {
    if (!user || !reviewModal) return;
    if (!reviewForm.text.trim()) {
      setReviewMsg({ type: 'error', text: 'Please write something about the product.' });
      return;
    }
    setSubmittingReview(true);
    setReviewMsg({ type: '', text: '' });
    try {
      const res = await api.createReview({
        productId: reviewModal.productId,
        userId: user.id,
        customerName: user.name,
        rating: reviewForm.rating,
        text: reviewForm.text.trim(),
      });
      if (res.success) {
        setReviewMsg({ type: 'success', text: 'Review submitted! Thank you.' });
        setReviewedItems(prev => new Set([...prev, reviewModal.productId]));
        setTimeout(() => {
          setReviewModal(null);
          setReviewMsg({ type: '', text: '' });
        }, 2000);
      }
    } catch (err) {
      setReviewMsg({ type: 'error', text: err.message || 'Failed to submit review.' });
    } finally {
      setSubmittingReview(false);
    }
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
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }} className="text-sm">
                            <span style={{ color: 'var(--text-primary)', flex: 1 }}>{item?.product_name} ({item?.size_ml}ml) × {item?.quantity}</span>
                            <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{formatPrice((item?.price || 0) * (item?.quantity || 0))}</span>
                            {order.status === 'Delivered' && item?.product_id && !reviewedItems.has(item.product_id) && (
                              <button
                                onClick={() => openReviewModal(item.product_id, item.product_name)}
                                style={{
                                  background: 'rgba(196,155,58,0.08)',
                                  border: '1px solid rgba(196,155,58,0.3)',
                                  color: 'var(--gold)',
                                  fontFamily: 'var(--font-cinzel)',
                                  fontSize: '8px',
                                  letterSpacing: '0.18em',
                                  padding: '5px 12px',
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap',
                                  transition: 'all 0.2s',
                                  textTransform: 'uppercase',
                                }}
                                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(196,155,58,0.18)'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(196,155,58,0.08)'; }}
                              >
                                ✦ Write Review
                              </button>
                            )}
                            {order.status === 'Delivered' && item?.product_id && reviewedItems.has(item.product_id) && (
                              <span style={{ fontSize: 10, color: '#2ECC71', fontFamily: 'var(--font-cinzel)', letterSpacing: '0.1em' }}>✓ Reviewed</span>
                            )}
                          </div>
                        ))}
                        {!order.items_list && Array.isArray(order.items) && order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-sm">
                            <span style={{ color: 'var(--text-primary)' }}>{item?.product_name} ({item?.size_ml}ml) × {item?.quantity}</span>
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

                {editing && (
                  <>
                    <div style={{ borderTop: '1px solid var(--border)', marginTop: 12, paddingTop: 16 }}>
                      <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 11, letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: 12, textTransform: 'uppercase' }}>Change Password</p>
                    </div>
                    <div>
                      <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>Current Password</label>
                      <input
                        id="profile-current-pw"
                        type="password"
                        value={form.currentPassword || ''}
                        onChange={e => setForm(f => ({ ...f, currentPassword: e.target.value }))}
                        placeholder="••••••••"
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                        style={{
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-primary)',
                          fontFamily: 'DM Sans, sans-serif'
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>New Password</label>
                      <input
                        id="profile-new-pw"
                        type="password"
                        value={form.newPassword || ''}
                        onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))}
                        placeholder="••••••••"
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                        style={{
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-primary)',
                          fontFamily: 'DM Sans, sans-serif'
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>Confirm New Password</label>
                      <input
                        id="profile-confirm-pw"
                        type="password"
                        value={form.confirmPassword || ''}
                        onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                        placeholder="••••••••"
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                        style={{
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-primary)',
                          fontFamily: 'DM Sans, sans-serif'
                        }}
                      />
                    </div>
                  </>
                )}

                {error && <p className="text-sm" style={{ color: '#EF4444' }}>{error}</p>}

                <div className="flex gap-3 mt-2">
                  {editing ? (
                    <>
                      <button id="save-profile-btn" onClick={handleSave} className="btn-seal btn-seal-dark flex-1" style={{ padding: '12px' }}>Save Changes</button>
                      <button 
                        onClick={() => {
                          setEditing(false);
                          setError('');
                          setForm({
                            name: user.name || '',
                            email: user.email || '',
                            phone: user.phone || '',
                            currentPassword: '',
                            newPassword: '',
                            confirmPassword: ''
                          });
                        }} 
                        className="btn-seal btn-seal-ghost flex-1" 
                        style={{ padding: '12px' }}
                      >
                        Cancel
                      </button>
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

      {/* ── Review Modal ── */}
      {reviewModal && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(8,6,4,0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '24px',
          }}
          onClick={e => { if (e.target === e.currentTarget) setReviewModal(null); }}
        >
          <div style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-bright)',
            padding: '36px', width: '100%', maxWidth: 500, position: 'relative',
            boxShadow: '0 40px 100px rgba(0,0,0,0.6)',
          }}>
            {/* Close */}
            <button
              onClick={() => setReviewModal(null)}
              style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20 }}
            >✕</button>

            {/* Title */}
            <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '8px', letterSpacing: '0.5em', color: 'var(--gold)', textTransform: 'uppercase', marginBottom: 8 }}>Artifact Review</p>
            <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 18, color: 'var(--parchment)', letterSpacing: '0.1em', marginBottom: 24 }}>{reviewModal.productName}</h2>

            {/* Star Rating */}
            <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.25em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 12 }}>Your Rating</p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  onClick={() => setReviewForm(f => ({ ...f, rating: star }))}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: 28, lineHeight: 1,
                    color: star <= reviewForm.rating ? 'var(--gold)' : 'rgba(196,155,58,0.2)',
                    transition: 'color 0.15s, transform 0.15s',
                    transform: star <= reviewForm.rating ? 'scale(1.1)' : 'scale(1)',
                  }}
                >★</button>
              ))}
              <span style={{ marginLeft: 8, fontFamily: 'var(--font-cinzel)', fontSize: 11, color: 'var(--gold)', alignSelf: 'center' }}>
                {['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][reviewForm.rating]}
              </span>
            </div>

            {/* Review Text */}
            <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.25em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Your Experience</p>
            <textarea
              value={reviewForm.text}
              onChange={e => setReviewForm(f => ({ ...f, text: e.target.value }))}
              placeholder="Share your thoughts on this fragrance — its character, longevity, sillage..."
              rows={5}
              style={{
                width: '100%', background: 'var(--obsidian-2)',
                border: '1px solid var(--border)', color: 'var(--text-primary)',
                padding: '14px 16px', resize: 'vertical', outline: 'none',
                fontFamily: 'var(--font-display)', fontSize: 15, fontStyle: 'italic',
                lineHeight: 1.7, marginBottom: 8, boxSizing: 'border-box',
              }}
            />
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 20, fontFamily: 'Cairo, sans-serif' }}>
              {reviewForm.text.length}/500 characters · Only customers with a delivered order can review
            </p>

            {/* Status msg */}
            {reviewMsg.text && (
              <p style={{
                fontSize: 13, padding: '10px 16px', marginBottom: 16, borderRadius: 4,
                color: reviewMsg.type === 'error' ? '#EF4444' : '#22C55E',
                background: reviewMsg.type === 'error' ? 'rgba(239,68,68,0.08)' : 'rgba(34,197,94,0.08)',
                border: `1px solid ${reviewMsg.type === 'error' ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}`,
                fontFamily: 'Cairo, sans-serif',
              }}>{reviewMsg.text}</p>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmitReview}
              disabled={submittingReview || !reviewForm.text.trim()}
              className="btn-seal btn-seal-dark"
              style={{ width: '100%', padding: '14px', opacity: (submittingReview || !reviewForm.text.trim()) ? 0.6 : 1 }}
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
