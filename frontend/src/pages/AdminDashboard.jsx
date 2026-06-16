import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext';
import { api } from '../services/api';
import { CHAMBERS } from '../data/mockData';

const STATUS_OPTIONS = ['WhatsApp Pending', 'Confirmed', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

// Arabic-capable text field with toggle
function ArabicInputField({ label, arabicLabel, placeholder, arabicPlaceholder, multiline = false, value, onChange }) {
  const [isArabic, setIsArabic] = useState(false);

  const inputStyle = {
    width: '100%',
    background: 'var(--obsidian-2)',
    border: '1px solid var(--border)',
    color: 'var(--text-primary)',
    padding: '12px 16px',
    outline: 'none',
    fontSize: isArabic ? 18 : 14,
    fontFamily: isArabic ? "'Amiri', 'Cairo', serif" : "'Cairo', sans-serif",
    direction: isArabic ? 'rtl' : 'ltr',
    textAlign: isArabic ? 'right' : 'left',
    resize: multiline ? 'vertical' : 'none',
    transition: 'font-family 0.2s, direction 0.2s',
    lineHeight: isArabic ? 2 : 1.5,
  };

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <label style={{
          fontFamily: "'Cairo', sans-serif",
          fontSize: 12,
          color: 'var(--text-secondary)',
          letterSpacing: '0.05em',
        }}>
          {label}
          {arabicLabel && (
            <span style={{ fontFamily: "'Amiri', serif", fontSize: 14, color: 'var(--gold)', opacity: 0.7, marginRight: 8 }}>
              {arabicLabel}
            </span>
          )}
        </label>
        <button
          type="button"
          className={`arabic-toggle-btn ${isArabic ? 'active' : ''}`}
          onClick={() => setIsArabic(!isArabic)}
          title={isArabic ? 'Switch to English' : 'الكتابة بالعربية'}
        >
          {isArabic ? 'EN' : 'ع'}
        </button>
      </div>
      {multiline ? (
        <textarea
          rows={4}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={isArabic ? arabicPlaceholder : placeholder}
          style={inputStyle}
          dir={isArabic ? 'rtl' : 'ltr'}
          lang={isArabic ? 'ar' : 'en'}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={isArabic ? arabicPlaceholder : placeholder}
          style={inputStyle}
          dir={isArabic ? 'rtl' : 'ltr'}
          lang={isArabic ? 'ar' : 'en'}
        />
      )}
    </div>
  );
}

// Add / Edit product modal
function ProductFormModal({ product, onClose, onSave }) {
  const [form, setForm] = useState({
    id: product?.id || null,
    name: product?.name || '',
    arabicName: product?.arabicName || '',
    subtitle: product?.subtitle || '',
    chamber: product?.chamber || 'oud',
    description: product?.description || '',
    arabicStory: product?.arabicStory || '',
    perfumersChronicle: product?.perfumersChronicle || '',
    price: product?.price || '',
    mrp: product?.mrp || '',
    stock: product?.stock !== undefined ? product.stock : 10,
    is_active: product?.is_active !== undefined ? product.is_active : true,
    heritageYear: product?.heritageYear || '743 AH',
    originRegion: product?.originRegion || '',
    concentration: product?.concentration || 'Pure Attar',
    artifactCode: product?.artifactCode || '',
    isLimited: product?.isLimited ? 'true' : 'false',
    topNotes: Array.isArray(product?.topNotes) ? product.topNotes.join(', ') : '',
    heartNotes: Array.isArray(product?.heartNotes) ? product.heartNotes.join(', ') : '',
    baseNotes: Array.isArray(product?.baseNotes) ? product.baseNotes.join(', ') : '',
    image: product?.image || '',
    collection_id: product?.collection_id || '',
    scent_family: product?.scent_family || '',
    folder_name: product?.folder_name || '',
  });

  const [collections, setCollections] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    async function loadCollections() {
      try {
        const data = await api.getCollections();
        if (data && data.success && Array.isArray(data.collections)) {
          setCollections(data.collections);
        }
      } catch (err) {
        console.error('Failed to load collections for modal dropdown:', err);
      }
    }
    loadCollections();
  }, []);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const sigData = await api.signCloudinary();
      if (!sigData.success) {
        throw new Error(sigData.message || 'Signature creation failed.');
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sigData.apiKey);
      formData.append('timestamp', sigData.timestamp);
      formData.append('signature', sigData.signature);
      formData.append('upload_preset', sigData.uploadPreset);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`, {
        method: 'POST',
        body: formData
      });

      const resData = await res.json();
      if (resData.error) {
        throw new Error(resData.error.message || 'Cloudinary error.');
      }

      setForm(prev => ({ ...prev, image: resData.secure_url }));
      alert('Artifact image secured successfully!');
    } catch (err) {
      console.error(err);
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.chamber || !form.artifactCode) {
      alert('Please enter Name, Chamber, and Artifact Code');
      return;
    }

    const actionText = product ? 'update' : 'register';
    if (!window.confirm(`Are you sure you want to ${actionText} this artifact?`)) {
      return;
    }

    try {
      const topNotesArr = form.topNotes.split(',').map(n => n.trim()).filter(Boolean);
      const heartNotesArr = form.heartNotes.split(',').map(n => n.trim()).filter(Boolean);
      const baseNotesArr = form.baseNotes.split(',').map(n => n.trim()).filter(Boolean);

      const basePrice = parseInt(form.price) || 0;
      const baseMrp = parseInt(form.mrp) || basePrice;
      const stockVal = parseInt(form.stock) !== undefined ? parseInt(form.stock) : 10;

      // Rebuild sizes JSON structure incorporating both MRP and Sale Price
      const sizesArr = [
        { ml: 15, mrp: Math.round(baseMrp * 0.45), price: Math.round(basePrice * 0.45) },
        { ml: 30, mrp: baseMrp, price: basePrice },
        { ml: 50, mrp: Math.round(baseMrp * 1.5), price: Math.round(basePrice * 1.5) }
      ];

      const payload = {
        ...form,
        price: basePrice,
        mrp: baseMrp,
        stock: stockVal,
        sizes: sizesArr,
        isLimited: form.isLimited === 'true',
        topNotes: topNotesArr,
        heartNotes: heartNotesArr,
        baseNotes: baseNotesArr,
      };

      const result = await api.saveProduct(payload);
      if (result.success) {
        alert(product ? 'Artifact updated successfully!' : 'Artifact registered successfully!');
        onSave();
      } else {
        alert('Failed to save artifact: ' + result.message);
      }
    } catch (err) {
      console.error(err);
      alert('Error saving artifact: ' + err.message);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(8,6,4,0.92)',
      backdropFilter: 'blur(8px)', zIndex: 2000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24,
    }}>
      <div style={{
        background: 'var(--obsidian-3)',
        border: '1px solid var(--border-bright)',
        width: '100%', maxWidth: 720,
        maxHeight: '90vh', overflowY: 'auto',
        direction: 'ltr',
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 32px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 18, color: 'var(--gold)', letterSpacing: '0.1em' }}>
              {product ? 'Edit Artifact' : 'Register New Artifact'}
            </h2>
            <p style={{ fontFamily: "'Amiri', serif", fontSize: 14, color: 'var(--text-muted)', marginTop: 4, direction: 'rtl' }}>
              {product ? 'تعديل قطعة أثرية' : 'تسجيل قطعة أثرية جديدة'}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20 }}
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form style={{ padding: '32px' }} onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 8 }}>
            <ArabicInputField
              label="English Name"
              arabicLabel="الاسم"
              placeholder="e.g. Oud Al Muluk"
              arabicPlaceholder="مثال: عود الملوك"
              value={form.name}
              onChange={val => setForm({ ...form, name: val })}
            />
            <ArabicInputField
              label="Arabic Name"
              arabicLabel="الاسم العربي"
              placeholder="Arabic name..."
              arabicPlaceholder="الاسم بالعربية..."
              value={form.arabicName}
              onChange={val => setForm({ ...form, arabicName: val })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <ArabicInputField
              label="Subtitle"
              arabicLabel="العنوان الفرعي"
              placeholder="e.g. Oud of Kings"
              value={form.subtitle}
              onChange={val => setForm({ ...form, subtitle: val })}
            />
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                Chamber Assignment
              </label>
              <select
                value={form.chamber}
                onChange={e => setForm({ ...form, chamber: e.target.value })}
                style={{
                  width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)',
                  color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13,
                  padding: '12px 16px', outline: 'none'
                }}
              >
                {CHAMBERS.map(c => (
                  <option key={c.id} value={c.id}>{c.name} — {c.arabic}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <ArabicInputField
            label="English Description"
            placeholder="Describe the artifact..."
            multiline
            value={form.description}
            onChange={val => setForm({ ...form, description: val })}
          />

          <ArabicInputField
            label="Arabic Description"
            placeholder="Arabic story details..."
            multiline
            value={form.arabicStory}
            onChange={val => setForm({ ...form, arabicStory: val })}
          />

          <ArabicInputField
            label="Perfumer's Chronicle"
            placeholder="Historical chronicle..."
            multiline
            value={form.perfumersChronicle}
            onChange={val => setForm({ ...form, perfumersChronicle: val })}
          />

          {/* Pricing & Stock */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 15, marginBottom: 8 }}>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>MRP (₹)</label>
              <input
                type="number"
                value={form.mrp}
                placeholder="List price"
                onChange={e => setForm({ ...form, mrp: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Sale Price (₹)</label>
              <input
                type="number"
                value={form.price}
                placeholder="Sale price"
                onChange={e => setForm({ ...form, price: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Stock Count</label>
              <input
                type="number"
                value={form.stock}
                placeholder="Quantity"
                onChange={e => setForm({ ...form, stock: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Visibility</label>
              <select
                value={form.is_active ? 'true' : 'false'}
                onChange={e => setForm({ ...form, is_active: e.target.value === 'true' })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              >
                <option value="true">Active (Visible)</option>
                <option value="false">Hidden (Archived)</option>
              </select>
            </div>
          </div>

          {/* Region & Concentration */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Heritage Year</label>
              <input
                type="text"
                placeholder="743 AH"
                value={form.heritageYear}
                onChange={e => setForm({ ...form, heritageYear: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Origin Region</label>
              <input
                type="text"
                placeholder="Borneo"
                value={form.originRegion}
                onChange={e => setForm({ ...form, originRegion: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Concentration</label>
              <input
                type="text"
                placeholder="Pure Attar"
                value={form.concentration}
                onChange={e => setForm({ ...form, concentration: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              />
            </div>
          </div>

          {/* Notes */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, marginTop: 12 }}>
            <ArabicInputField label="Top Notes" placeholder="Oud, Smoke" value={form.topNotes} onChange={val => setForm({ ...form, topNotes: val })} />
            <ArabicInputField label="Heart Notes" placeholder="Musk, Amber" value={form.heartNotes} onChange={val => setForm({ ...form, heartNotes: val })} />
            <ArabicInputField label="Base Notes" placeholder="Incense" value={form.baseNotes} onChange={val => setForm({ ...form, baseNotes: val })} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Artifact Code</label>
              <input
                type="text"
                placeholder="ALF-OUD-001"
                value={form.artifactCode}
                onChange={e => setForm({ ...form, artifactCode: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px 16px', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Limited Edition?</label>
              <select
                value={form.isLimited}
                onChange={e => setForm({ ...form, isLimited: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px 16px', outline: 'none' }}
              >
                <option value="false">No</option>
                <option value="true">Yes — Limited</option>
              </select>
            </div>
          </div>

          {/* Collection, Folder Name & Scent Family Assignments */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, marginTop: 16, marginBottom: 8 }}>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                Assign Collection
              </label>
              <select
                value={form.collection_id}
                onChange={e => setForm({ ...form, collection_id: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px 16px', outline: 'none' }}
              >
                <option value="">No Collection</option>
                {collections.map(c => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                Folder Name
              </label>
              <input
                type="text"
                value={form.folder_name}
                placeholder="e.g. royal-oud"
                onChange={e => setForm({ ...form, folder_name: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                Scent Family
              </label>
              <input
                type="text"
                value={form.scent_family}
                placeholder="e.g. Oud, Woody"
                onChange={e => setForm({ ...form, scent_family: e.target.value })}
                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
              />
            </div>
          </div>

          {/* Secure Cloudinary Image Upload */}
          <div style={{ marginBottom: 24, marginTop: 16 }}>
            <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
              Artifact Image
            </label>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploading}
                style={{ display: 'none' }}
                id="cloudinary-upload-file"
              />
              <label
                htmlFor="cloudinary-upload-file"
                style={{
                  background: 'var(--gold)', color: 'var(--obsidian)',
                  padding: '12px 20px', fontFamily: "'Cairo', sans-serif",
                  fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  opacity: uploading ? 0.7 : 1
                }}
              >
                {uploading ? 'Securing Image…' : 'Upload Secure Image'}
              </label>
              {form.image && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: 350 }}>
                  ✓ {form.image}
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} className="btn-seal btn-seal-ghost" style={{ padding: '12px 28px' }}>
              Cancel
            </button>
            <button type="submit" className="btn-seal btn-seal-dark" style={{ padding: '12px 28px' }}>
              {product ? 'Save Artifact' : 'Register Artifact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { products, reloadProducts } = useProducts();
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [stats, setStats] = useState([]);
  
  // Dashboard lists
  const [recentOrders, setRecentOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);

  // Search/Filters states
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [couponSearch, setCouponSearch] = useState('');

  // Coupon Form state
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: '',
    min_cart_amount: '0',
    expiry_date: '',
    usage_limit: '',
    is_active: true
  });

  // Modal handlers
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const reloadDashboardStats = () => {
    api.getAdminDashboard()
      .then(result => { 
        setStats(result.stats); 
        setRecentOrders(result.recentOrders); 
      })
      .catch(() => {});
  };

  const reloadAllOrdersList = () => {
    api.getAdminOrders(orderSearch, orderStatusFilter)
      .then(result => setAllOrders(result.orders))
      .catch(() => {});
  };

  const reloadCouponsList = () => {
    api.getCoupons()
      .then(result => setCoupons(result.coupons))
      .catch(() => {});
  };

  useEffect(() => {
    const stored = localStorage.getItem('alfaras-user');
    if (stored) {
      const u = JSON.parse(stored);
      if (u.isAdmin) {
        setIsAuthorized(true);
        reloadDashboardStats();
      } else {
        navigate('/');
      }
    } else {
      navigate('/login');
    }
  }, [navigate]);

  useEffect(() => {
    if (isAuthorized) {
      if (activeTab === 'orders') reloadAllOrdersList();
      if (activeTab === 'seals') reloadCouponsList();
      if (activeTab === 'dashboard') reloadDashboardStats();
    }
  }, [activeTab, orderSearch, orderStatusFilter, isAuthorized]);

  if (!isAuthorized) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--obsidian)', direction: 'ltr' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 48, color: 'var(--gold)', opacity: 0.3 }}>الفرس</p>
          <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 12, letterSpacing: '0.3em', color: 'var(--text-muted)', marginTop: 16 }}>LOADING THE ROYAL ATELIER...</p>
        </div>
      </div>
    );
  }

  // Handle coupon creation
  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm.code || !couponForm.discount_value) {
      alert('Please fill out Coupon Code and Discount Value.');
      return;
    }
    try {
      await api.createCoupon({
        ...couponForm,
        discount_value: parseFloat(couponForm.discount_value),
        min_cart_amount: parseFloat(couponForm.min_cart_amount)
      });
      alert('Coupon created successfully!');
      setCouponForm({ code: '', discount_type: 'percentage', discount_value: '', min_cart_amount: '0', expiry_date: '', usage_limit: '', is_active: true });
      reloadCouponsList();
    } catch (err) {
      alert('Failed to register coupon: ' + err.message);
    }
  };

  // Status updates
  const handleUpdateStatus = async (orderCode, newStatus) => {
    if (!window.confirm(`Are you sure you want to change order #${orderCode} status to ${newStatus}?`)) {
      return;
    }
    try {
      await api.updateOrderStatus(orderCode, newStatus);
      alert('Status updated successfully.');
      reloadAllOrdersList();
      reloadDashboardStats();
    } catch (err) {
      alert('Update failed: ' + err.message);
    }
  };

  const filteredProducts = products.filter(p => {
    const q = productSearch.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.artifactCode.toLowerCase().includes(q) || p.chamber.toLowerCase().includes(q);
  });

  const filteredCoupons = coupons.filter(c => {
    return c.code.toLowerCase().includes(couponSearch.toLowerCase());
  });

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: '◈' },
    { id: 'artifacts', label: 'Artifacts', icon: '⚱️' },
    { id: 'orders', label: 'Orders', icon: '📜' },
    { id: 'seals', label: 'Coupons', icon: '◎' },
    { id: 'analytics', label: 'Support Analytics', icon: '📊' },
    { id: 'settings', label: 'Admin Settings', icon: '⚙️' },
  ];

  return (
    <div className="admin-wrap" style={{ minHeight: '100vh', background: 'var(--obsidian)' }}>
      {showProductForm && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => { setShowProductForm(false); setEditingProduct(null); }}
          onSave={() => { setShowProductForm(false); setEditingProduct(null); reloadProducts(); reloadDashboardStats(); }}
        />
      )}

      {/* Sidebar */}
      <div className="admin-sidebar">
        <div style={{ padding: '0 24px 32px', borderBottom: '1px solid var(--border)' }}>
          <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 16, fontWeight: 700, letterSpacing: '0.3em', color: 'var(--gold)', marginBottom: 4 }}>
            ALFARAS
          </p>
          <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 18, color: 'var(--parchment)', opacity: 0.4, direction: 'rtl' }}>
            الفرس
          </p>
          <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '8px', letterSpacing: '0.3em', color: 'var(--gold)', textTransform: 'uppercase', marginTop: 8 }}>
            Royal Atelier · Admin
          </p>
        </div>

        <div style={{ padding: '16px 0', flex: 1 }}>
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`admin-nav-item ${activeTab === item.id ? 'active' : ''}`}
            >
              <span style={{ width: 24, textAlign: 'center', fontSize: 16 }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ padding: '0 24px 24px' }}>
          <button
            onClick={() => navigate('/')}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: "'Cairo', sans-serif", fontSize: 12,
              color: 'var(--text-muted)',
              display: 'flex', alignItems: 'center', gap: 8,
              transition: 'color 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--gold)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            ← Return to the Palace
          </button>
        </div>
      </div>

      {/* Main area */}
      <div className="admin-content-area" style={{ direction: 'ltr' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40 }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 28, color: 'var(--parchment)', letterSpacing: '0.1em', fontWeight: 500 }}>
              {activeTab === 'dashboard' ? 'Royal Dashboard' :
               activeTab === 'artifacts' ? 'The Treasury — Artifact Registry' :
               activeTab === 'seals' ? 'Royal Seals & Coupons' :
               activeTab === 'analytics' ? 'Support Analytics' :
               activeTab === 'settings' ? 'Admin Settings' : 'Order Scrolls'}
            </h1>
            <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 14, color: 'var(--text-muted)', marginTop: 4, direction: 'rtl', textAlign: 'left' }}>
              {activeTab === 'dashboard' ? 'لوحة التحكم الملكية' :
               activeTab === 'artifacts' ? 'سجل القطع الأثرية' :
               activeTab === 'orders' ? 'طلبات المشترين' :
               activeTab === 'analytics' ? 'تحليلات الدعم' :
               activeTab === 'settings' ? 'إعدادات الإدارة' : 'قسائم الخصم الملكية'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)' }}>Royal Administrator</span>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'radial-gradient(circle, var(--gold-dim), var(--gold-dark))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-arabic)', fontSize: 18, color: 'var(--parchment)',
              border: '1px solid var(--border-bright)',
            }}>
              ف
            </div>
          </div>
        </div>

        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <>
            {/* Responsive grid stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 20, marginBottom: 40 }}>
              {stats.map((stat, i) => (
                <div key={i} style={{
                  background: 'var(--obsidian-3)', border: '1px solid var(--border)',
                  padding: '24px 20px', position: 'relative', overflow: 'hidden'
                }}>
                  <div style={{
                    position: 'absolute', top: 0, left: 0, width: '100%', height: 2,
                    background: 'linear-gradient(90deg, var(--gold-dark), var(--gold), var(--gold-dark))',
                  }} />
                  <p style={{ fontFamily: "'Cairo', sans-serif", fontSize: 10, letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>
                    {stat.label}
                  </p>
                  <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 28, color: 'var(--gold)', fontWeight: 500 }}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Recent Orders */}
            <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)' }}>
              <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 16, color: 'var(--parchment)', letterSpacing: '0.1em' }}>Recent Order Scrolls</h2>
                  <span style={{ fontFamily: "'Amiri', serif", fontSize: 14, color: 'var(--text-muted)', direction: 'rtl' }}>أحدث الطلبات</span>
                </div>
                <button
                  onClick={() => setActiveTab('orders')}
                  style={{ background: 'none', border: 'none', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--gold)', cursor: 'pointer', letterSpacing: '0.1em' }}
                >
                  View All →
                </button>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--obsidian-2)' }}>
                      {['Order ID', 'Patron', 'Amount', 'Status', 'Date'].map(h => (
                        <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontFamily: "'Cairo', sans-serif", fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '16px 20px', fontFamily: 'var(--font-cinzel)', fontSize: 11, color: 'var(--gold)', letterSpacing: '0.1em' }}>#{order.id}</td>
                        <td style={{ padding: '16px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-primary)' }}>{order.customer}</td>
                        <td style={{ padding: '16px 20px', fontFamily: 'var(--font-cinzel)', fontSize: 13, color: 'var(--parchment)', fontWeight: 600 }}>₹{parseInt(order.amount).toLocaleString()}</td>
                        <td style={{ padding: '16px 20px' }}>
                          <span style={{
                            padding: '4px 12px', fontSize: 10,
                            fontFamily: "'Cairo', sans-serif", letterSpacing: '0.05em',
                            background: order.status === 'WhatsApp Pending' ? 'rgba(196,155,58,0.1)' : 'rgba(16,185,129,0.1)',
                            color: order.status === 'WhatsApp Pending' ? 'var(--gold)' : '#10B981',
                            border: `1px solid ${order.status === 'WhatsApp Pending' ? 'rgba(196,155,58,0.2)' : 'rgba(16,185,129,0.2)'}`
                          }}>{order.status}</span>
                        </td>
                        <td style={{ padding: '16px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)' }}>{order.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ARTIFACTS TAB */}
        {activeTab === 'artifacts' && (
          <div>
            {/* Search filter bar */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
              <input
                type="text"
                placeholder="Search products by code, name, or chamber…"
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                style={{ flex: 1, padding: '12px 16px', background: 'var(--obsidian-3)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none', fontFamily: "'Cairo', sans-serif" }}
              />
              <button
                className="btn-seal btn-seal-dark"
                style={{ padding: '12px 24px' }}
                onClick={() => { setEditingProduct(null); setShowProductForm(true); }}
              >
                + Register New Artifact
              </button>
            </div>

            <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--obsidian-2)' }}>
                      {['Artifact', 'Chamber', 'Code', 'Stock', 'Sale Price', 'MRP', 'Status', 'Actions'].map(h => (
                        <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontFamily: "'Cairo', sans-serif", fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => {
                      const isLowStock = product.stock <= 5;
                      const isOos = product.stock === 0;

                      return (
                        <tr key={product.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '14px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <img src={product.image} alt={product.name} style={{ width: 40, height: 48, objectFit: 'cover', opacity: 0.8, filter: 'sepia(20%)' }} onError={e => { e.target.onerror = null; e.target.src = '/pink-bottle.png'; }} />
                              <div>
                                <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 12, color: 'var(--parchment)', letterSpacing: '0.08em', display: 'block' }}>{product.name}</span>
                                <span style={{ fontFamily: "'Amiri', serif", fontSize: 12, color: 'var(--gold)', opacity: 0.7 }}>{product.arabicName}</span>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '14px 20px', fontFamily: 'var(--font-cinzel)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{product.chamber}</td>
                          <td style={{ padding: '14px 20px', fontFamily: 'var(--font-cinzel)', fontSize: 10, color: 'var(--gold)', letterSpacing: '0.1em' }}>{product.artifactCode}</td>
                          <td style={{ padding: '14px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 13 }}>
                            <span style={{ color: isOos ? '#EF4444' : isLowStock ? 'var(--gold)' : 'var(--text-primary)', fontWeight: isLowStock ? 600 : 400 }}>
                              {product.stock}
                            </span>
                            {isOos ? (
                              <span style={{ marginLeft: 8, fontSize: 9, background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)', padding: '2px 6px', textTransform: 'uppercase' }}>Out Of Stock</span>
                            ) : isLowStock ? (
                              <span style={{ marginLeft: 8, fontSize: 9, background: 'rgba(196,155,58,0.1)', color: 'var(--gold)', border: '1px solid rgba(196,155,58,0.2)', padding: '2px 6px', textTransform: 'uppercase' }}>Low Stock</span>
                            ) : null}
                          </td>
                          <td style={{ padding: '14px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--gold)', fontWeight: 600 }}>₹{product.price?.toLocaleString()}</td>
                          <td style={{ padding: '14px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-muted)', textDecoration: 'line-through' }}>₹{product.mrp?.toLocaleString()}</td>
                          <td style={{ padding: '14px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 11 }}>
                            <span style={{ color: product.is_active ? '#2ECC71' : 'var(--text-muted)' }}>
                              {product.is_active ? 'Active' : 'Hidden'}
                            </span>
                          </td>
                          <td style={{ padding: '14px 20px' }}>
                            <button
                              onClick={() => { setEditingProduct(product); setShowProductForm(true); }}
                              style={{ background: 'none', border: 'none', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--gold)', cursor: 'pointer', marginRight: 12 }}
                            >
                              Edit
                            </button>
                            {product.is_active ? (
                              <button
                                onClick={async () => {
                                  if (window.confirm(`Are you sure you want to hide (soft-delete) ${product.name} from the Treasury?`)) {
                                    try {
                                      await api.deleteProduct(product.id);
                                      reloadProducts();
                                      reloadDashboardStats();
                                    } catch (err) {
                                      alert('Failed to hide: ' + err.message);
                                    }
                                  }
                                }}
                                style={{ background: 'none', border: 'none', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: '#E74C3C', cursor: 'pointer' }}
                              >
                                Hide
                              </button>
                            ) : (
                              <button
                                onClick={async () => {
                                  if (window.confirm(`Are you sure you want to restore ${product.name} back to the Treasury?`)) {
                                    try {
                                      await api.restoreProduct(product.id);
                                      reloadProducts();
                                      reloadDashboardStats();
                                    } catch (err) {
                                      alert('Failed to restore: ' + err.message);
                                    }
                                  }
                                }}
                                style={{ background: 'none', border: 'none', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: '#2ECC71', cursor: 'pointer' }}
                              >
                                Restore
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div>
            {/* Search/filter boxes */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
              <input
                type="text"
                placeholder="Search orders by ID, Customer Name, Phone…"
                value={orderSearch}
                onChange={e => setOrderSearch(e.target.value)}
                style={{ flex: 2, padding: '12px 16px', background: 'var(--obsidian-3)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
              />
              <select
                value={orderStatusFilter}
                onChange={e => setOrderStatusFilter(e.target.value)}
                style={{ flex: 1, padding: '12px', background: 'var(--obsidian-3)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>

            <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: '24px 0' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--obsidian-2)' }}>
                      {['Order ID', 'Patron Info', 'Shipping Address', 'Cart Items', 'Summary', 'Status Control'].map(h => (
                        <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontFamily: "'Cairo', sans-serif", fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allOrders.map((order) => (
                      <tr key={order.id} style={{ borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>
                        {/* ID */}
                        <td style={{ padding: '20px', fontFamily: 'var(--font-cinzel)', fontSize: 11, color: 'var(--gold)', fontWeight: 600 }}>
                          #{order.order_code}
                        </td>
                        
                        {/* Patron */}
                        <td style={{ padding: '20px', fontFamily: "'Cairo', sans-serif" }}>
                          <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 600 }}>{order.customer_name}</p>
                          <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 4 }}>📞 {order.phone}</p>
                        </td>

                        {/* Shipping */}
                        <td style={{ padding: '20px', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, maxWidth: 200 }}>
                          {order.address}, {order.city}, {order.state} - {order.pincode}
                        </td>

                        {/* Items */}
                        <td style={{ padding: '20px', fontSize: 12, color: 'var(--text-primary)' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {order.items && order.items.map((item, idx) => (
                              <div key={idx} style={{ borderBottom: idx < order.items.length - 1 ? '1px dashed var(--border)' : 'none', paddingBottom: 4 }}>
                                <span>{item.product_name} ({item.size_ml}ml) x {item.quantity}</span>
                                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: 10 }}>Unit price: ₹{item.price}</span>
                              </div>
                            ))}
                          </div>
                        </td>

                        {/* Pricing summary */}
                        <td style={{ padding: '20px', fontFamily: "'Cairo', sans-serif", fontSize: 12 }}>
                          <p style={{ color: 'var(--text-secondary)' }}>Subtotal: ₹{parseInt(order.subtotal).toLocaleString()}</p>
                          {order.coupon_code && (
                            <p style={{ color: '#10B981', fontSize: 11 }}>Coupon: {order.coupon_code} (-₹{order.coupon_discount})</p>
                          )}
                          <p style={{ color: 'var(--text-secondary)' }}>Shipping: ₹{order.shipping}</p>
                          <p style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 700, marginTop: 4 }}>Total: ₹{parseInt(order.total).toLocaleString()}</p>
                        </td>

                        {/* Status Control */}
                        <td style={{ padding: '20px' }}>
                          <select
                            value={order.status}
                            onChange={e => handleUpdateStatus(order.order_code, e.target.value)}
                            style={{
                              padding: '8px 12px', background: 'var(--obsidian-2)', border: '1px solid var(--border)',
                              color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 11, outline: 'none'
                            }}
                          >
                            {STATUS_OPTIONS.map(st => <option key={st} value={st}>{st}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                    {allOrders.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No orders found in search filter.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* COUPONS TAB */}
        {activeTab === 'seals' && (
          <div style={{ display: 'flex', flexDirection: 'column', lg: 'row', gap: 32 }} className="details-layout-flex">
            {/* Left — List */}
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
                <input
                  type="text"
                  placeholder="Search coupons by code…"
                  value={couponSearch}
                  onChange={e => setCouponSearch(e.target.value)}
                  style={{ flex: 1, padding: '12px 16px', background: 'var(--obsidian-3)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                />
              </div>

              <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: 'var(--obsidian-2)' }}>
                        {['Code', 'Discount Type', 'Value', 'Min Cart', 'Expiry', 'Usage Limit', 'Status', 'Actions'].map(h => (
                          <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontFamily: "'Cairo', sans-serif", fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCoupons.map((coupon) => (
                        <tr key={coupon.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '14px 16px', fontFamily: 'var(--font-cinzel)', fontSize: 12, color: 'var(--gold)', fontWeight: 600 }}>{coupon.code}</td>
                          <td style={{ padding: '14px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--text-muted)' }}>{coupon.discount_type}</td>
                          <td style={{ padding: '14px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-primary)' }}>{coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`}</td>
                          <td style={{ padding: '14px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-primary)' }}>₹{parseInt(coupon.min_cart_amount)}</td>
                          <td style={{ padding: '14px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)' }}>{coupon.expiry_date || 'No Expiry'}</td>
                          <td style={{ padding: '14px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)' }}>
                            {coupon.usage_limit ? `${coupon.used_count} / ${coupon.usage_limit}` : `${coupon.used_count} / ∞`}
                          </td>
                          <td style={{ padding: '14px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 11 }}>
                            <span style={{ color: coupon.is_active ? '#2ECC71' : 'var(--text-muted)' }}>{coupon.is_active ? 'Active' : 'Inactive'}</span>
                          </td>
                          <td style={{ padding: '14px 16px' }}>
                            <button
                              onClick={async () => {
                                if (window.confirm(`Are you sure you want to permanently delete coupon ${coupon.code}?`)) {
                                  try {
                                    await api.deleteCoupon(coupon.id);
                                    reloadCouponsList();
                                  } catch (err) {
                                    alert('Failed: ' + err.message);
                                  }
                                }
                              }}
                              style={{ background: 'none', border: 'none', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: '#E74C3C', cursor: 'pointer' }}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right — Add Form */}
            <div style={{ width: '100%', maxWidth: 320, background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 24 }} className="coupon-form-wrap">
              <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 15, color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: 20 }}>Create New Coupon</h2>
              <form onSubmit={handleCreateCoupon}>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>Coupon Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MULTAZAM25"
                    value={couponForm.code}
                    onChange={e => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                    style={{ width: '100%', padding: 10, background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>Discount Type</label>
                  <select
                    value={couponForm.discount_type}
                    onChange={e => setCouponForm({ ...couponForm, discount_type: e.target.value })}
                    style={{ width: '100%', padding: 10, background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>Discount Value</label>
                  <input
                    type="number"
                    required
                    placeholder="Value (e.g. 15)"
                    value={couponForm.discount_value}
                    onChange={e => setCouponForm({ ...couponForm, discount_value: e.target.value })}
                    style={{ width: '100%', padding: 10, background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>Min Cart Total (₹)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={couponForm.min_cart_amount}
                    onChange={e => setCouponForm({ ...couponForm, min_cart_amount: e.target.value })}
                    style={{ width: '100%', padding: 10, background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>Expiry Date</label>
                  <input
                    type="date"
                    value={couponForm.expiry_date}
                    onChange={e => setCouponForm({ ...couponForm, expiry_date: e.target.value })}
                    style={{ width: '100%', padding: 10, background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>Usage Limit (Optional)</label>
                  <input
                    type="number"
                    placeholder="Unlimited if empty"
                    value={couponForm.usage_limit}
                    onChange={e => setCouponForm({ ...couponForm, usage_limit: e.target.value })}
                    style={{ width: '100%', padding: 10, background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>Is Active</label>
                  <select
                    value={couponForm.is_active ? 'true' : 'false'}
                    onChange={e => setCouponForm({ ...couponForm, is_active: e.target.value === 'true' })}
                    style={{ width: '100%', padding: 10, background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="btn-seal btn-seal-dark"
                  style={{ width: '100%', padding: 12 }}
                >
                  Register Coupon
                </button>
              </form>
            </div>
          </div>
        )}

        {/* SUPPORT ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <SupportAnalyticsTab />
        )}

        {/* ADMIN SETTINGS TAB */}
        {activeTab === 'settings' && (
          <AdminSettingsTab />
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SUPPORT ANALYTICS TAB
───────────────────────────────────────────── */
function SupportAnalyticsTab() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const API_BASE = '/api';

  const loadLogs = async () => {
    setLoading(true);
    try {
      const csrf = localStorage.getItem('alfaras-csrf-token') || '';
      const res = await fetch(`${API_BASE}/admin.php?action=support_analytics`, {
        headers: { 'X-CSRF-Token': csrf }
      });
      const data = await res.json();
      setLogs(data.logs || []);
    } catch {}
    setLoading(false);
  };

  const deleteLog = async (id) => {
    if (!window.confirm('Archive this log to CSV and delete it?')) return;
    try {
      const csrf = localStorage.getItem('alfaras-csrf-token') || '';
      await fetch(`${API_BASE}/admin.php?action=delete_verification_log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({ id }),
      });
      setMsg('Log archived to CSV and deleted.');
      loadLogs();
    } catch { setMsg('Failed to delete log.'); }
  };

  const clearAll = async () => {
    if (!window.confirm('Archive ALL logs to CSV and clear them? This cannot be undone.')) return;
    try {
      const csrf = localStorage.getItem('alfaras-csrf-token') || '';
      await fetch(`${API_BASE}/admin.php?action=clear_all_verification_logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({}),
      });
      setMsg('All logs archived and cleared.');
      loadLogs();
    } catch { setMsg('Failed to clear logs.'); }
  };

  useEffect(() => { loadLogs(); }, []);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 18, color: 'var(--parchment)', letterSpacing: '0.1em' }}>Verification Logs</h2>
          <p style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Deleted logs are automatically archived to CSV before removal</p>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <a
            href="/api/export.php?type=deleted_audit_logs"
            target="_blank"
            rel="noreferrer"
            style={{
              fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--gold)',
              border: '1px solid rgba(196,155,58,0.3)', padding: '8px 16px',
              textDecoration: 'none', transition: 'all 0.2s',
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}
          >
            ⬇ Download Archived CSV
          </a>
          <button
            onClick={clearAll}
            style={{
              fontFamily: "'Cairo', sans-serif", fontSize: 11, color: '#EF4444',
              border: '1px solid rgba(239,68,68,0.3)', background: 'none',
              padding: '8px 16px', cursor: 'pointer', transition: 'all 0.2s',
            }}
          >
            Clear All Logs
          </button>
        </div>
      </div>

      {msg && (
        <div style={{ background: 'rgba(196,155,58,0.08)', border: '1px solid rgba(196,155,58,0.2)', padding: '10px 16px', marginBottom: 20, fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--gold)' }}>
          {msg}
        </div>
      )}

      {loading ? (
        <p style={{ fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-muted)' }}>Loading logs…</p>
      ) : logs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--obsidian-3)', border: '1px solid var(--border)' }}>
          <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 14, color: 'var(--text-muted)', letterSpacing: '0.1em' }}>No verification logs found</p>
          <p style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>All clear — no pending verifications</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', background: 'var(--obsidian-3)', border: '1px solid var(--border)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--obsidian-2)' }}>
                {['Order Code', 'Verified', 'Differences', 'Date', 'Action'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontFamily: "'Cairo', sans-serif", fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--gold)' }}>{log.order_code}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: 9, padding: '3px 8px', border: `1px solid ${log.is_verified ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`, color: log.is_verified ? '#10B981' : '#EF4444', fontFamily: "'Cairo', sans-serif", letterSpacing: '0.1em' }}>
                      {log.is_verified ? 'VERIFIED' : 'FAILED'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--text-secondary)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.differences || '—'}</td>
                  <td style={{ padding: '12px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--text-muted)' }}>{log.created_at?.slice(0, 10)}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      onClick={() => deleteLog(log.id)}
                      style={{ background: 'none', border: '1px solid rgba(239,68,68,0.3)', color: '#EF4444', fontFamily: "'Cairo', sans-serif", fontSize: 10, padding: '4px 10px', cursor: 'pointer', letterSpacing: '0.05em' }}
                    >
                      Archive & Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   ADMIN SETTINGS TAB
───────────────────────────────────────────── */
function AdminSettingsTab() {
  const [settings, setSettings] = useState({});
  const [saved, setSaved] = useState('');
  const [loading, setLoading] = useState(true);
  const API_BASE = '/api';

  useEffect(() => {
    const csrf = localStorage.getItem('alfaras-csrf-token') || '';
    fetch(`${API_BASE}/settings.php`, { headers: { 'X-CSRF-Token': csrf } })
      .then(r => r.json())
      .then(d => { setSettings(d.settings || {}); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const save = async (section, data) => {
    try {
      const csrf = localStorage.getItem('alfaras-csrf-token') || '';
      const res = await fetch(`${API_BASE}/settings.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({ section, ...data }),
      });
      const result = await res.json();
      setSaved(result.message || 'Settings saved.');
      setTimeout(() => setSaved(''), 3000);
    } catch { setSaved('Failed to save settings.'); }
  };

  const SettingSection = ({ title, arabicTitle, children }) => (
    <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', marginBottom: 20, overflow: 'hidden' }}>
      <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', background: 'var(--obsidian-2)' }}>
        <h3 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 13, color: 'var(--parchment)', letterSpacing: '0.15em', fontWeight: 500 }}>{title}</h3>
        {arabicTitle && <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 13, color: 'var(--gold)', opacity: 0.6, direction: 'rtl', marginTop: 2 }}>{arabicTitle}</p>}
      </div>
      <div style={{ padding: '20px 24px' }}>{children}</div>
    </div>
  );

  const Field = ({ label, name, type = 'text', placeholder }) => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        value={settings[name] || ''}
        onChange={e => setSettings(s => ({ ...s, [name]: e.target.value }))}
        style={{ width: '100%', padding: '10px 14px', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none', fontFamily: "'Cairo', sans-serif", fontSize: 13 }}
      />
    </div>
  );

  if (loading) return <p style={{ fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-muted)' }}>Loading settings…</p>;

  return (
    <div style={{ maxWidth: 720 }}>
      {saved && (
        <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', padding: '10px 16px', marginBottom: 20, fontFamily: "'Cairo', sans-serif", fontSize: 12, color: '#10B981' }}>
          ✓ {saved}
        </div>
      )}

      {/* Store Information */}
      <SettingSection title="Store Information" arabicTitle="معلومات المتجر">
        <Field label="Store Name" name="store_name" placeholder="ALFARAS" />
        <Field label="Store Email" name="store_email" type="email" placeholder="contact@alfaras.com" />
        <Field label="Store Phone" name="store_phone" type="tel" placeholder="+91 98765 43210" />
        <Field label="Store Address" name="store_address" placeholder="Mumbai, India" />
        <Field label="WhatsApp Number" name="whatsapp_number" type="tel" placeholder="+91 98765 43210" />
        <button
          onClick={() => save('store', { store_name: settings.store_name, store_email: settings.store_email, store_phone: settings.store_phone, store_address: settings.store_address, whatsapp_number: settings.whatsapp_number })}
          className="btn-seal btn-seal-dark"
          style={{ padding: '10px 24px', marginTop: 4 }}
        >
          Save Store Info
        </button>
      </SettingSection>

      {/* Order Settings */}
      <SettingSection title="Order Settings" arabicTitle="إعدادات الطلبات">
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Default Order Channel</label>
          <select
            value={settings.default_channel || 'online'}
            onChange={e => setSettings(s => ({ ...s, default_channel: e.target.value }))}
            style={{ width: '100%', padding: '10px 14px', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none', fontFamily: "'Cairo', sans-serif", fontSize: 13 }}
          >
            <option value="online">Online</option>
            <option value="offline">Offline / Walk-in</option>
          </select>
        </div>
        <Field label="Free Shipping Threshold (₹)" name="free_shipping_threshold" type="number" placeholder="2000" />
        <Field label="Shipping Fee (₹)" name="shipping_fee" type="number" placeholder="150" />
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.cod_enabled === 'true' || settings.cod_enabled === true}
              onChange={e => setSettings(s => ({ ...s, cod_enabled: e.target.checked }))}
              style={{ width: 16, height: 16, accentColor: 'var(--gold)' }}
            />
            <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-primary)' }}>Enable Cash on Delivery (COD)</span>
          </label>
        </div>
        <button
          onClick={() => save('orders', { default_channel: settings.default_channel, free_shipping_threshold: settings.free_shipping_threshold, shipping_fee: settings.shipping_fee, cod_enabled: settings.cod_enabled })}
          className="btn-seal btn-seal-dark"
          style={{ padding: '10px 24px', marginTop: 4 }}
        >
          Save Order Settings
        </button>
      </SettingSection>

      {/* Notification Settings */}
      <SettingSection title="Email Notifications" arabicTitle="إشعارات البريد الإلكتروني">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
          {[
            { key: 'notify_new_order', label: 'New Order Received' },
            { key: 'notify_order_shipped', label: 'Order Shipped (to customer)' },
            { key: 'notify_low_stock', label: 'Low Stock Alert' },
            { key: 'notify_contact_form', label: 'Contact Form Submission' },
          ].map(({ key, label }) => (
            <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings[key] === 'true' || settings[key] === true}
                onChange={e => setSettings(s => ({ ...s, [key]: e.target.checked }))}
                style={{ width: 16, height: 16, accentColor: 'var(--gold)' }}
              />
              <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-primary)' }}>{label}</span>
            </label>
          ))}
        </div>
        <button
          onClick={() => save('notifications', { notify_new_order: settings.notify_new_order, notify_order_shipped: settings.notify_order_shipped, notify_low_stock: settings.notify_low_stock, notify_contact_form: settings.notify_contact_form })}
          className="btn-seal btn-seal-dark"
          style={{ padding: '10px 24px' }}
        >
          Save Notification Settings
        </button>
      </SettingSection>

      {/* Danger Zone */}
      <SettingSection title="Danger Zone" arabicTitle="منطقة الخطر">
        <p style={{ fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>
          Destructive actions that cannot be undone. Use with caution.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            onClick={() => { if (window.confirm('Clear all verification logs? They will be archived to CSV first.')) { const csrf = localStorage.getItem('alfaras-csrf-token') || ''; fetch('/api/admin.php?action=clear_all_verification_logs', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({}) }).then(() => alert('Logs archived and cleared.')); } }}
            style={{ background: 'none', border: '1px solid rgba(239,68,68,0.4)', color: '#EF4444', fontFamily: "'Cairo', sans-serif", fontSize: 11, padding: '8px 16px', cursor: 'pointer' }}
          >
            Clear All Verification Logs
          </button>
        </div>
      </SettingSection>
    </div>
  );
}
