import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext';
import { api } from '../services/api';
import { CHAMBERS } from '../data/mockData';
import ThemeToggle from '../components/ThemeToggle';

const STATUS_OPTIONS = ['WhatsApp Pending', 'Confirmed', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const REPORT_TODAY = new Date().toISOString().slice(0, 10);
const REPORT_STARTS = Object.fromEntries([7, 30, 90].map(days => [days, new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10)]));

// Text field with optional Arabic styling — no language toggle
function FormField({ label, arabicLabel, placeholder, multiline = false, value, onChange, isArabic = false }) {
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
    lineHeight: isArabic ? 2 : 1.5,
  };

  return (
    <div style={{ marginBottom: 20 }}>
      <label style={{
        fontFamily: "'Cairo', sans-serif",
        fontSize: 12,
        color: 'var(--text-secondary)',
        letterSpacing: '0.05em',
        display: 'block',
        marginBottom: 8,
      }}>
        {label}
        {arabicLabel && (
          <span style={{ fontFamily: "'Amiri', serif", fontSize: 14, color: 'var(--gold)', opacity: 0.7, marginRight: 8 }}>
            {arabicLabel}
          </span>
        )}
      </label>
      {multiline ? (
        <textarea
          rows={4}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={inputStyle}
          dir={isArabic ? 'rtl' : 'ltr'}
          lang={isArabic ? 'ar' : 'en'}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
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
    price: product?.price ? product.price / 1000 : '',
    mrp: product?.mrp ? product.mrp / 1000 : '',
    stock: product?.stock !== undefined ? product.stock : '',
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
    gallery: Array.isArray(product?.gallery) ? product.gallery : [],
  });

  const [sizes, setSizes] = useState(
    product?.sizes ? product.sizes.map(s => ({
      ml: s.ml || '',
      mrp: s.mrp !== undefined ? s.mrp / 1000 : '',
      price: s.price !== undefined ? s.price / 1000 : '',
      stock: s.stock !== undefined ? s.stock : '',
      outOfStock: !!s.outOfStock
    })) : [
      { ml: '', mrp: '', price: '', stock: '', outOfStock: false }
    ]
  );

  const [collections, setCollections] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);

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
      const resData = await api.uploadImage(file);
      setForm(prev => ({ ...prev, image: resData.url }));
      alert('Artifact image secured successfully!');
    } catch (err) {
      console.error(err);
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    setGalleryUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const resData = await api.uploadImage(file);
        uploadedUrls.push(resData.url);
      }
      setForm(prev => ({
        ...prev,
        gallery: [...(prev.gallery || []), ...uploadedUrls]
      }));
      alert('Gallery images uploaded successfully!');
    } catch (err) {
      console.error(err);
      alert('Gallery upload failed: ' + err.message);
    } finally {
      setGalleryUploading(false);
    }
  };

  const removeGalleryImage = (indexToRemove) => {
    setForm(prev => ({
      ...prev,
      gallery: (prev.gallery || []).filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const saveProductData = async (isDraft = false) => {
    let name = form.name;
    let chamber = form.chamber;
    let artifactCode = form.artifactCode;
    let is_active = isDraft ? false : form.is_active;

    if (isDraft) {
      const ts = Date.now();
      if (!name) name = `Draft Perfume - ${new Date().toLocaleDateString()}`;
      if (!chamber) chamber = 'oud';
      if (!artifactCode) artifactCode = `DRAFT-${ts}`;
    } else {
      if (!name || !chamber || !artifactCode) {
        alert('Please enter Name, Chamber, and Artifact Code');
        return;
      }
    }

    const actionText = product ? 'update' : 'register';
    if (!window.confirm(`Are you sure you want to ${isDraft ? 'save draft of' : actionText} this artifact?`)) {
      return;
    }

    try {
      const topNotesArr = form.topNotes.split(',').map(n => n.trim()).filter(Boolean);
      const heartNotesArr = form.heartNotes.split(',').map(n => n.trim()).filter(Boolean);
      const baseNotesArr = form.baseNotes.split(',').map(n => n.trim()).filter(Boolean);

      let sizesArr = sizes.map(s => ({
        ml: parseInt(s.ml) || 0,
        mrp: Math.round((parseFloat(s.mrp) || 0) * 1000),
        price: Math.round((parseFloat(s.price) || 0) * 1000),
        stock: parseInt(s.stock) || 0,
        outOfStock: (parseInt(s.stock) || 0) <= 0
      })).filter(s => s.ml > 0);

      if (sizesArr.length === 0) {
        if (isDraft) {
          sizesArr = [{ ml: 50, mrp: 0, price: 0, stock: 0, outOfStock: true }];
        } else {
          alert('Please add at least one flacon size with volume, MRP, price, and stock.');
          return;
        }
      }

      const validPrices = sizesArr.map(s => s.price).filter(p => p > 0);
      const validMrps = sizesArr.map(s => s.mrp).filter(p => p > 0);
      const basePrice = validPrices.length ? Math.min(...validPrices) : 0;
      const baseMrp = validMrps.length ? Math.min(...validMrps) : basePrice;
      const totalStock = sizesArr.reduce((acc, s) => acc + (s.stock || 0), 0);
      const allOutOfStock = sizesArr.every(s => s.outOfStock);
      const finalStock = allOutOfStock ? 0 : totalStock;

      const payload = {
        ...form,
        name,
        chamber,
        artifactCode,
        is_active,
        price: basePrice,
        mrp: baseMrp,
        stock: finalStock,
        sizes: sizesArr,
        isLimited: form.isLimited === 'true',
        topNotes: topNotesArr,
        heartNotes: heartNotesArr,
        baseNotes: baseNotesArr,
      };

      const result = await api.saveProduct(payload);
      if (result.success) {
        alert(isDraft ? 'Draft saved successfully!' : (product ? 'Artifact updated successfully!' : 'Artifact registered successfully!'));
        onSave();
      } else {
        alert('Failed to save artifact: ' + result.message);
      }
    } catch (err) {
      console.error(err);
      alert('Error saving artifact: ' + err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await saveProductData(false);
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
            <FormField
              label="English Name"
              arabicLabel="الاسم"
              placeholder="e.g. Oud Al Muluk"
              value={form.name}
              onChange={val => setForm({ ...form, name: val })}
            />
            <FormField
              label="Arabic Name"
              arabicLabel="الاسم العربي"
              placeholder="الاسم بالعربية..."
              value={form.arabicName}
              onChange={val => setForm({ ...form, arabicName: val })}
              isArabic
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <FormField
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
          <FormField
            label="English Description"
            placeholder="Describe the artifact..."
            multiline
            value={form.description}
            onChange={val => setForm({ ...form, description: val })}
          />

          <FormField
            label="Arabic Description"
            placeholder="Arabic story details..."
            multiline
            value={form.arabicStory}
            onChange={val => setForm({ ...form, arabicStory: val })}
            isArabic
          />

          <FormField
            label="Perfumer's Chronicle"
            placeholder="Historical chronicle..."
            multiline
            value={form.perfumersChronicle}
            onChange={val => setForm({ ...form, perfumersChronicle: val })}
          />

          {/* Visibility */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Visibility</label>
            <select
              value={form.is_active ? 'true' : 'false'}
              onChange={e => setForm({ ...form, is_active: e.target.value === 'true' })}
              style={{ width: '100%', maxWidth: 280, background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontFamily: "'Cairo', sans-serif", fontSize: 13, padding: '12px', outline: 'none' }}
            >
              <option value="true">Active (Visible)</option>
              <option value="false">Hidden (Archived)</option>
            </select>
          </div>

          {/* Size Editor */}
          <div style={{ marginBottom: 24, border: '1px solid var(--border)', padding: 16, background: 'rgba(255,255,255,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 13, color: 'var(--gold)', letterSpacing: '0.1em', margin: 0 }}>Flacon Size Options (KWD)</h3>
              {sizes.length < 3 && (
                <button
                  type="button"
                  onClick={() => setSizes([...sizes, { ml: '', mrp: '', price: '', stock: '', outOfStock: false }])}
                  style={{ background: 'none', border: '1px solid var(--gold)', color: 'var(--gold)', padding: '4px 10px', fontSize: 11, cursor: 'pointer', fontFamily: "'Cairo', sans-serif" }}
                >
                  + Add Size Option
                </button>
              )}
            </div>
            
            {sizes.map((sz, index) => (
              <div key={index} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: '0 0 90px' }}>
                  <label style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Volume (ml)</label>
                  <input
                    type="number"
                    value={sz.ml}
                    placeholder="e.g. 30"
                    onChange={e => {
                      const newSizes = [...sizes];
                      newSizes[index].ml = e.target.value;
                      setSizes(newSizes);
                    }}
                    style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '8px', fontSize: 12, outline: 'none' }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>MRP (KWD)</label>
                  <input
                    type="number"
                    step="0.001"
                    value={sz.mrp}
                    placeholder="e.g. 45.000"
                    onChange={e => {
                      const newSizes = [...sizes];
                      newSizes[index].mrp = e.target.value;
                      setSizes(newSizes);
                    }}
                    style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '8px', fontSize: 12, outline: 'none' }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Sale Price (KWD)</label>
                  <input
                    type="number"
                    step="0.001"
                    value={sz.price}
                    placeholder="e.g. 28.000"
                    onChange={e => {
                      const newSizes = [...sizes];
                      newSizes[index].price = e.target.value;
                      setSizes(newSizes);
                    }}
                    style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '8px', fontSize: 12, outline: 'none' }}
                  />
                </div>
                <div style={{ flex: '0 0 80px' }}>
                  <label style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Stock Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={sz.stock}
                    placeholder="0"
                    onChange={e => {
                      const newSizes = [...sizes];
                      newSizes[index].stock = e.target.value;
                      newSizes[index].outOfStock = parseInt(e.target.value) === 0;
                      setSizes(newSizes);
                    }}
                    style={{ width: '100%', background: parseInt(sz.stock) === 0 ? 'rgba(239,68,68,0.08)' : 'var(--obsidian-2)', border: `1px solid ${parseInt(sz.stock) === 0 ? 'rgba(239,68,68,0.4)' : 'var(--border)'}`, color: parseInt(sz.stock) === 0 ? '#EF4444' : 'var(--text-primary)', padding: '8px', fontSize: 12, outline: 'none' }}
                  />
                </div>
                {sizes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSizes(sizes.filter((_, idx) => idx !== index))}
                    style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: 16, cursor: 'pointer', alignSelf: 'flex-end', marginBottom: 8, flexShrink: 0 }}
                    title="Remove Size Option"
                  >
                    x
                  </button>
                )}
              </div>
            ))}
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
            <FormField label="Top Notes" placeholder="Oud, Smoke" value={form.topNotes} onChange={val => setForm({ ...form, topNotes: val })} />
            <FormField label="Heart Notes" placeholder="Musk, Amber" value={form.heartNotes} onChange={val => setForm({ ...form, heartNotes: val })} />
            <FormField label="Base Notes" placeholder="Incense" value={form.baseNotes} onChange={val => setForm({ ...form, baseNotes: val })} />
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

          {/* Secure Cloudinary Gallery Upload */}
          <div style={{ marginBottom: 24, marginTop: 16 }}>
            <label style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
              Gallery Images
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleGalleryUpload}
                  disabled={galleryUploading}
                  style={{ display: 'none' }}
                  id="cloudinary-gallery-upload"
                />
                <label
                  htmlFor="cloudinary-gallery-upload"
                  style={{
                    background: 'var(--gold-dim)', color: 'var(--parchment)',
                    border: '1px solid var(--gold-dark)',
                    padding: '12px 20px', fontFamily: "'Cairo', sans-serif",
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    opacity: galleryUploading ? 0.7 : 1
                  }}
                >
                  {galleryUploading ? 'Securing Gallery Images…' : 'Upload Gallery Images'}
                </label>
              </div>

              {form.gallery && form.gallery.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: 12, marginTop: 8 }}>
                  {form.gallery.map((imgUrl, idx) => (
                    <div key={idx} style={{ position: 'relative', width: 80, height: 100, border: '1px solid var(--border)' }}>
                      <img src={imgUrl} alt="Gallery item" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(idx)}
                        style={{
                          position: 'absolute', top: 2, right: 2,
                          background: 'rgba(231,76,60,0.9)', color: 'white',
                          border: 'none', borderRadius: '50%', width: 18, height: 18,
                          fontSize: 10, cursor: 'pointer', display: 'flex',
                          alignItems: 'center', justifyContent: 'center'
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button type="button" onClick={onClose} className="btn-seal btn-seal-ghost" style={{ padding: '12px 28px' }}>
              Cancel
            </button>
            {!product && (
              <button
                type="button"
                onClick={() => saveProductData(true)}
                className="btn-seal btn-seal-ghost"
                style={{ padding: '12px 28px', borderColor: 'var(--gold)', color: 'var(--gold)' }}
              >
                Save as Draft
              </button>
            )}
            <button type="submit" className="btn-seal btn-seal-dark" style={{ padding: '12px 28px' }}>
              {product ? 'Save Artifact' : 'Register Artifact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const inputStyle = { background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '11px 12px', outline: 'none', width: '100%' };

function SalesChart({ series, channel }) {
  const width = 900;
  const height = 260;
  const paddingLeft = 85; // increased to fully clear KWD labels
  const paddingRight = 30;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  let chartSeries = series;
  if (!chartSeries || chartSeries.length === 0) {
    chartSeries = [];
    const endVal = new Date();
    const startVal = new Date();
    startVal.setDate(endVal.getDate() - 29);
    for (let d = new Date(startVal); d <= endVal; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      chartSeries.push({
        sale_day: dateStr,
        online_total: 0,
        offline_total: 0,
        total: 0,
        orders_count: 0
      });
    }
  }

  const values = chartSeries.flatMap(day => channel === 'all'
    ? [Number(day.online_total), Number(day.offline_total)]
    : [Number(channel === 'online' ? day.online_total : day.offline_total)]);
  const max = Math.max(...values, 1000); // minimum max of 1 KWD (1000 fils)

  const x = index => paddingLeft + (index * chartWidth) / Math.max(chartSeries.length - 1, 1);
  const y = value => paddingTop + chartHeight - (Number(value) / max) * chartHeight;
  const points = key => chartSeries.map((day, index) => `${x(index)},${y(day[key])}`).join(' ');

  // Determine interval for X-axis labels to avoid crowding
  const labelInterval = Math.ceil(chartSeries.length / 8);

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', minWidth: 680, display: 'block' }} role="img" aria-label="Sales trend chart">
        {/* Grid lines and Y-axis labels */}
        {[0, 1, 2, 3, 4].map(line => {
          const lineY = paddingTop + line * (chartHeight / 4);
          const lineVal = max - (line * max) / 4;
          return (
            <g key={line}>
              <line x1={paddingLeft} x2={width - paddingRight} y1={lineY} y2={lineY} stroke="rgba(196,155,58,0.12)" />
              <text
                x={paddingLeft - 12}
                y={lineY + 3}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="8"
                style={{ fontFamily: "'Cairo', sans-serif" }}
              >
                KWD {(lineVal / 1000).toFixed(3)}
              </text>
            </g>
          );
        })}

        {/* Chart lines */}
        {(channel === 'all' || channel === 'online') && <polyline points={points('online_total')} fill="none" stroke="#C49B3A" strokeWidth="3" strokeLinejoin="round" />}
        {(channel === 'all' || channel === 'offline') && <polyline points={points('offline_total')} fill="none" stroke="#D9C29C" strokeWidth="3" strokeLinejoin="round" />}

        {/* Data points & X-axis labels */}
        {chartSeries.map((day, index) => {
          const isLabelVisible = (index === 0 || index === chartSeries.length - 1 || index % labelInterval === 0);
          return (
            <g key={day.sale_day}>
              {(channel === 'all' || channel === 'online') && (
                <circle cx={x(index)} cy={y(day.online_total)} r="3.5" fill="#C49B3A">
                  <title>{day.sale_day}: KWD {(Number(day.online_total) / 1000).toFixed(3)} online</title>
                </circle>
              )}
              {(channel === 'all' || channel === 'offline') && (
                <circle cx={x(index)} cy={y(day.offline_total)} r="3.5" fill="#D9C29C">
                  <title>{day.sale_day}: KWD {(Number(day.offline_total) / 1000).toFixed(3)} offline</title>
                </circle>
              )}
              {isLabelVisible && (
                <text
                  x={x(index)}
                  y={height - 8}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="8"
                  style={{ fontFamily: "'Cairo', sans-serif" }}
                >
                  {day.sale_day.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function OfflineSaleForm({ products, onSaved }) {
  const firstProduct = products[0];
  const newItem = () => ({ productId: firstProduct?.id || '', sizeMl: firstProduct?.sizes?.[0]?.ml || '', quantity: 1 });
  const [form, setForm] = useState({ customerName: '', phone: '', customerEmail: '', billReference: '', paymentMethod: 'Cash', saleDate: new Date().toISOString().slice(0, 16), items: [newItem()] });
  const [overrideTotal, setOverrideTotal] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [invoiceMsg, setInvoiceMsg] = useState('');

  const autoTotal = form.items.reduce((sum, item) => {
    const product = products.find(p => String(p.id) === String(item.productId));
    const size = product?.sizes?.find(s => String(s.ml) === String(item.sizeMl));
    const price = Number(size?.price) || 0;
    return sum + (price * Number(item.quantity || 1));
  }, 0) / 1000;

  const updateItem = (index, patch) => setForm(current => ({ ...current, items: current.items.map((item, i) => i === index ? { ...item, ...patch } : item) }));
  const submit = async event => {
    event.preventDefault();
    if (form.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail)) {
      setError('Invalid customer email format.');
      return;
    }
    setSaving(true); setError(''); setInvoiceMsg('');
    try {
      const payload = {
        ...form,
        total: overrideTotal !== '' ? Number(overrideTotal) : autoTotal
      };
      const result = await api.createOfflineSale(payload);
      setForm({ customerName: '', phone: '', customerEmail: '', billReference: '', paymentMethod: 'Cash', saleDate: new Date().toISOString().slice(0, 16), items: [newItem()] });
      setOverrideTotal('');
      if (form.customerEmail) {
        setInvoiceMsg(result.invoice_queued ? 'Order saved. Invoice will be emailed shortly.' : 'Order saved. Invoice sent to customer.');
      }
      onSaved();
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };
  const inputStyle = {
    background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)',
    padding: '10px 14px', outline: 'none', fontSize: 13, fontFamily: "'Cairo', sans-serif", width: '100%', boxSizing: 'border-box'
  };

  return (
    <form onSubmit={submit} style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: '24px', marginBottom: 32 }}>
      <h3 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 14, letterSpacing: '0.2em', color: 'var(--gold)', marginBottom: 20 }}>Record Offline Sale</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
        <input required placeholder="Customer Name" value={form.customerName} onChange={e => setForm({ ...form, customerName: e.target.value })} style={inputStyle} />
        <input placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={inputStyle} />
        <input placeholder="Customer Email" type="email" value={form.customerEmail} onChange={e => setForm({ ...form, customerEmail: e.target.value })} style={inputStyle} />
        <input placeholder="Bill Reference" value={form.billReference} onChange={e => setForm({ ...form, billReference: e.target.value })} style={inputStyle} />
        <select value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })} style={inputStyle}>
          <option value="Cash">Cash</option>
          <option value="Card">Card</option>
          <option value="Knet">Knet</option>
        </select>
        <input type="datetime-local" value={form.saleDate} onChange={e => setForm({ ...form, saleDate: e.target.value })} style={inputStyle} />
        <div style={{ position: 'relative' }}>
          <input
            type="number"
            step="0.001"
            placeholder={`Total: KWD ${autoTotal.toFixed(3)}`}
            value={overrideTotal}
            onChange={e => setOverrideTotal(e.target.value)}
            style={{ ...inputStyle, width: '100%', paddingRight: overrideTotal !== '' ? '85px' : '12px' }}
          />
          {overrideTotal !== '' && (
            <button
              type="button"
              onClick={() => setOverrideTotal('')}
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(196,155,58,0.1)',
                border: '1px solid rgba(196,155,58,0.3)',
                borderRadius: 4,
                color: 'var(--gold)',
                fontSize: 9,
                padding: '4px 6px',
                cursor: 'pointer',
                fontFamily: 'var(--font-cinzel)',
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>
      {form.items.map((item, index) => {
        const product = products.find(p => String(p.id) === String(item.productId));
        return <div key={index} style={{ display: 'grid', gridTemplateColumns: 'minmax(220px,2fr) minmax(110px,1fr) 90px 40px', gap: 10, marginBottom: 10 }}>
          <select required value={item.productId} onChange={e => { const selected = products.find(p => String(p.id) === e.target.value); updateItem(index, { productId: e.target.value, sizeMl: selected?.sizes?.[0]?.ml || '' }); }} style={inputStyle}><option value="">Select product</option>{products.filter(p => p.is_active).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <select required value={item.sizeMl} onChange={e => updateItem(index, { sizeMl: e.target.value })} style={inputStyle}><option value="">Size</option>{(product?.sizes || []).map(size => <option key={size.ml} value={size.ml}>{size.ml} ml - KWD {(Number(size.price) / 1000).toFixed(3)}</option>)}</select>
          <input type="number" min="1" value={item.quantity} onChange={e => updateItem(index, { quantity: e.target.value })} style={inputStyle} />
          <button type="button" disabled={form.items.length === 1} onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== index) })} style={{ ...inputStyle, color: '#E74C3C', cursor: 'pointer' }}>x</button>
        </div>;
      })}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 16 }}>
        <button type="button" onClick={() => setForm({ ...form, items: [...form.items, newItem()] })} className="btn-seal btn-seal-ghost" style={{ padding: '10px 18px' }}>+ Add Item</button>
        <button disabled={saving} className="btn-seal btn-seal-dark" style={{ padding: '10px 22px' }}>{saving ? 'Recording...' : 'Record Sale'}</button>
        {error && <span style={{ color: '#E74C3C', fontSize: 12 }}>{error}</span>}
        {invoiceMsg && <span style={{ color: '#2ECC71', fontSize: 12 }}>{invoiceMsg}</span>}
      </div>
    </form>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { products, reloadProducts } = useProducts();
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isAuthorized] = useState(() => {
    try {
      return !!JSON.parse(localStorage.getItem('alfaras-user') || 'null')?.isAdmin;
    } catch {
      return false;
    }
  });
  const [stats, setStats] = useState([]);
  
  // Dashboard lists
  const [recentOrders, setRecentOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);

  // Email Queue states
  const [emailQueue, setEmailQueue] = useState([]);
  const [emailQueueStats, setEmailQueueStats] = useState({ pending: 0, sent: 0, failed: 0, retrying: 0, total: 0 });
  const [emailQueueFilter, setEmailQueueFilter] = useState('');
  const [emailQueuePage, setEmailQueuePage] = useState(1);
  const [emailQueueLoading, setEmailQueueLoading] = useState(false);
  const [emailQueuePagination, setEmailQueuePagination] = useState({ total_pages: 1, total_count: 0 });
  const [failedEmailWarning, setFailedEmailWarning] = useState(false);
  const [retryingId, setRetryingId] = useState(null);
  const [retryingAll, setRetryingAll] = useState(false);

  // Settings states
  const [settings, setSettings] = useState({});
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [settingsSubTab, setSettingsSubTab] = useState('general');

  // Verification states
  const [verificationText, setVerificationText] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verifError, setVerifError] = useState('');

  // Search/Filters states
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [orderChannelFilter, setOrderChannelFilter] = useState('');
  const [couponSearch, setCouponSearch] = useState('');
  const [salesRange, setSalesRange] = useState({ start: REPORT_STARTS[30], end: REPORT_TODAY, channel: 'all' });
  const [salesReport, setSalesReport] = useState({ series: [], summary: {} });
  const [supportAnalytics, setSupportAnalytics] = useState(null);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState('');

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

  const handleAuthError = (err) => {
    if (err && err.message && (
      err.message.includes('Unauthorized') ||
      err.message.includes('Administrators only') ||
      err.message.includes('Session expired') ||
      err.message.includes('Missing user ID')
    )) {
      localStorage.removeItem('alfaras-user');
      navigate('/admin/login');
    }
  };

  const reloadDashboardStats = () => {
    api.getAdminDashboard()
      .then(result => { 
        setStats(result.stats); 
        setRecentOrders(result.recentOrders); 
      })
      .catch(handleAuthError);
  };

  const reloadAllOrdersList = () => {
    api.getAdminOrders(orderSearch, orderStatusFilter, orderChannelFilter)
      .then(result => setAllOrders(result.orders))
      .catch(handleAuthError);
  };

  const reloadSalesReport = () => {
    api.getSalesReport(salesRange.start, salesRange.end, salesRange.channel)
      .then(result => setSalesReport(result))
      .catch(handleAuthError);
  };

  const reloadCouponsList = () => {
    api.getCoupons()
      .then(result => setCoupons(result.coupons))
      .catch(handleAuthError);
  };

  const loadEmailQueue = async (filter = emailQueueFilter, page = emailQueuePage) => {
    setEmailQueueLoading(true);
    try {
      const result = await api.getEmailQueue(filter, page);
      setEmailQueue(result.emails || []);
      setEmailQueueStats(result.stats || { pending: 0, sent: 0, failed: 0, retrying: 0, total: 0 });
      setEmailQueuePagination(result.pagination || { total_pages: 1, total_count: 0 });
      setFailedEmailWarning(result.failed_warning || false);
    } catch (err) {
      handleAuthError(err);
    } finally {
      setEmailQueueLoading(false);
    }
  };

  const loadSettings = async () => {
    setSettingsLoading(true);
    try {
      const result = await api.getSettings();
      const raw = result.settings || {};
      const processed = { ...raw };
      const filsToKwdDisplay = (val) => {
        const num = parseFloat(val);
        if (isNaN(num)) return '';
        return num >= 1000 ? (num / 1000).toFixed(3) : num.toFixed(3);
      };
      if (processed.shipping_fee_default) {
        processed.shipping_fee_default = filsToKwdDisplay(processed.shipping_fee_default);
      }
      if (processed.free_shipping_threshold) {
        processed.free_shipping_threshold = filsToKwdDisplay(processed.free_shipping_threshold);
      }
      if (processed.cod_fee) {
        processed.cod_fee = filsToKwdDisplay(processed.cod_fee);
      }
      setSettings(processed);
    } catch (err) {
      handleAuthError(err);
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    setSettingsMsg('');
    try {
      const toSave = { ...settings };
      if (toSave.shipping_fee_default !== undefined && toSave.shipping_fee_default !== '') {
        const val = parseFloat(toSave.shipping_fee_default);
        toSave.shipping_fee_default = isNaN(val) ? '0' : Math.round(val * 1000).toString();
      }
      if (toSave.free_shipping_threshold !== undefined && toSave.free_shipping_threshold !== '') {
        const val = parseFloat(toSave.free_shipping_threshold);
        toSave.free_shipping_threshold = isNaN(val) ? '0' : Math.round(val * 1000).toString();
      }
      if (toSave.cod_fee !== undefined && toSave.cod_fee !== '') {
        const val = parseFloat(toSave.cod_fee);
        toSave.cod_fee = isNaN(val) ? '0' : Math.round(val * 1000).toString();
      }
      await api.saveSettings(toSave);
      setSettingsMsg('Settings saved successfully.');
      setTimeout(() => setSettingsMsg(''), 3000);
      
      // Reload settings to ensure formatted values are displayed
      setTimeout(loadSettings, 1000);
    } catch (err) {
      setSettingsMsg('Error: ' + err.message);
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleRetryEmail = async (id) => {
    setRetryingId(id);
    try {
      await api.retryEmail(id);
      loadEmailQueue();
    } catch (err) {
      alert('Retry failed: ' + err.message);
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAll = async () => {
    if (!window.confirm('Retry all pending and failed emails now?')) return;
    setRetryingAll(true);
    try {
      const result = await api.retryAllEmails();
      alert(`Retry complete: ${result.sent || 0} sent, ${result.failed || 0} failed.`);
      loadEmailQueue();
    } catch (err) {
      alert('Retry all failed: ' + err.message);
    } finally {
      setRetryingAll(false);
    }
  };

  const loadSupportAnalytics = async () => {
    setSupportLoading(true);
    setSupportError('');
    try {
      const result = await api.getSupportAnalytics();
      if (result.success) {
        setSupportAnalytics(result.analytics);
      } else {
        setSupportError(result.message || 'Failed to load support analytics.');
      }
    } catch (err) {
      setSupportError(err.message || 'Failed to load support analytics.');
    } finally {
      setSupportLoading(false);
    }
  };

  const handleDeleteAuditLog = async (id) => {
    if (!window.confirm('Are you sure you want to delete this audit log entry?')) return;
    try {
      const result = await api.deleteVerificationLog(id);
      if (result.success) {
        loadSupportAnalytics();
      }
    } catch (err) {
      alert('Failed to delete log entry: ' + err.message);
    }
  };

  const handleClearAllAuditLogs = async () => {
    if (!window.confirm('Are you sure you want to delete ALL audit log entries? This action cannot be undone.')) return;
    try {
      const result = await api.clearAllVerificationLogs();
      if (result.success) {
        loadSupportAnalytics();
      }
    } catch (err) {
      alert('Failed to clear logs: ' + err.message);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem('alfaras-user');
    if (stored) {
      try {
        const u = JSON.parse(stored);
        if (!u.isAdmin) navigate('/');
      } catch {
        localStorage.removeItem('alfaras-user');
        navigate('/admin/login');
      }
    } else {
      navigate('/admin/login');
    }
  }, [navigate]);

  useEffect(() => {
    if (isAuthorized) {
      if (activeTab === 'orders') reloadAllOrdersList();
      if (activeTab === 'seals') reloadCouponsList();
      if (activeTab === 'dashboard') { reloadDashboardStats(); reloadSalesReport(); }
      if (activeTab === 'support_analytics') loadSupportAnalytics();
      if (activeTab === 'email_queue') loadEmailQueue(emailQueueFilter, emailQueuePage);
      if (activeTab === 'settings') loadSettings();
    }
  }, [activeTab, orderSearch, orderStatusFilter, orderChannelFilter, salesRange.start, salesRange.end, salesRange.channel, isAuthorized, emailQueueFilter, emailQueuePage]);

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

  const handleVerifyMessage = async (e) => {
    e.preventDefault();
    if (!verificationText.trim()) {
      setVerifError('Please paste a WhatsApp message first.');
      return;
    }
    setVerifying(true);
    setVerifError('');
    setVerificationResult(null);
    try {
      const result = await api.verifyOrderMessage(verificationText);
      setVerificationResult(result);
    } catch (err) {
      console.error(err);
      setVerifError(err.message || 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const isProductOos = (p) => {
    if (p.stock <= 0) return true;
    if (p.sizes && Array.isArray(p.sizes)) {
      return p.sizes.every(s => s.stock <= 0 || !!s.outOfStock);
    }
    return false;
  };

  const filteredProducts = products
    .filter(p => {
      const q = productSearch.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.artifactCode.toLowerCase().includes(q) || p.chamber.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const aOos = isProductOos(a);
      const bOos = isProductOos(b);
      if (aOos && !bOos) return 1;
      if (!aOos && bOos) return -1;
      return 0;
    });

  const filteredCoupons = coupons.filter(c => {
    return c.code.toLowerCase().includes(couponSearch.toLowerCase());
  });

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: '◈' },
    { id: 'artifacts', label: 'Artifacts', icon: '◆' },
    { id: 'orders', label: 'Orders', icon: '✦' },
    { id: 'seals', label: 'Coupons', icon: '◎' },
    { id: 'verification', label: 'Verify Message', icon: '◇' },
    { id: 'support_analytics', label: 'Support Analytics', icon: '❖' },
    { id: 'email_queue', label: failedEmailWarning ? 'Email Queue [!]' : 'Email Queue', icon: '■' },
    { id: 'settings', label: 'Settings', icon: '⎔' },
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

      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 1400,
          }}
        />
      )}

      {/* Sidebar */}
      <div className={`admin-sidebar ${mobileSidebarOpen ? 'open' : ''}`}>
        <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 16 }}>
          <img src="/api/image.php?path=logo.png" alt="ALFARAS Logo" style={{ height: 44, width: 'auto' }} />
          <div>
            <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 16, fontWeight: 700, letterSpacing: '0.2em', color: 'var(--gold)', marginBottom: 2 }}>
              ALFARAS
            </p>
            <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 14, color: 'var(--parchment)', opacity: 0.4, marginTop: -2 }}>
              الفرس
            </p>
            <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '8px', letterSpacing: '0.15em', color: 'var(--gold)', textTransform: 'uppercase', marginTop: 4 }}>
              Royal Admin
            </p>
          </div>
        </div>

        <div style={{ padding: '16px 0', flex: 1 }}>
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); setMobileSidebarOpen(false); }}
              className={`admin-nav-item ${activeTab === item.id ? 'active' : ''}`}
            >
              <span style={{ width: 24, textAlign: 'center', fontSize: 16 }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ padding: '0 24px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            onClick={() => navigate('/')}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: "'Cairo', sans-serif", fontSize: 12,
              color: 'var(--text-muted)',
              display: 'flex', alignItems: 'center', gap: 8,
              transition: 'color 0.2s',
              textAlign: 'left',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--gold)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            ← Return to the Palace
          </button>

          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to sign out from the Admin panel?')) {
                localStorage.removeItem('alfaras-user');
                localStorage.removeItem('alfaras-csrf-token');
                navigate('/admin/login');
              }
            }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: "'Cairo', sans-serif", fontSize: 12,
              color: '#E74C3C',
              display: 'flex', alignItems: 'center', gap: 8,
              transition: 'color 0.2s',
              textAlign: 'left',
              marginTop: 4,
            }}
            onMouseEnter={e => e.currentTarget.style.color = '#FF6B6B'}
            onMouseLeave={e => e.currentTarget.style.color = '#E74C3C'}
          >
            <span style={{ fontSize: 14 }}>⎋</span> Sign Out
          </button>
        </div>
      </div>

      {/* Main area */}
      <div className="admin-content-area" style={{ direction: 'ltr' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40, gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button
              className="admin-mobile-toggle"
              onClick={() => setMobileSidebarOpen(true)}
            >
              ☰
            </button>
            <div>
              <h1 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 'clamp(20px, 3.5vw, 28px)', color: 'var(--parchment)', letterSpacing: '0.1em', fontWeight: 500, margin: 0 }}>
              {activeTab === 'dashboard' ? 'Royal Dashboard' :
               activeTab === 'artifacts' ? 'The Treasury — Artifact Registry' :
               activeTab === 'seals' ? 'Royal Seals & Coupons' :
               activeTab === 'verification' ? 'WhatsApp Verify' :
               activeTab === 'support_analytics' ? 'Support Analytics' :
               activeTab === 'email_queue' ? 'Email Queue' :
               activeTab === 'settings' ? 'Store Settings' :
               'Order Scrolls'}
            </h1>
            <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 14, color: 'var(--text-muted)', marginTop: 4, direction: 'rtl', textAlign: 'left' }}>
              {activeTab === 'dashboard' ? 'لوحة التحكم الملكية' :
               activeTab === 'artifacts' ? 'سجل القطع الأثرية' :
               activeTab === 'orders' ? 'طلبات المشترين' :
               activeTab === 'verification' ? 'التحقق من رسائل الواتساب' :
               activeTab === 'support_analytics' ? 'تحليلات الدعم والتحقق' :
               activeTab === 'email_queue' ? 'صندوق البريد الإلكتروني' :
               activeTab === 'settings' ? 'إعدادات المتجر' :
               'قسائم الخصم الملكية'}
            </p>
          </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* Theme toggle */}
            <ThemeToggle />
            <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)' }}>Royal Administrator</span>
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to sign out from the Admin panel?')) {
                  localStorage.removeItem('alfaras-user');
                  localStorage.removeItem('alfaras-csrf-token');
                  navigate('/admin/login');
                }
              }}
              className="btn-seal btn-seal-ghost"
              style={{ padding: '6px 12px', fontSize: '10px', letterSpacing: '0.1em', color: '#E74C3C', border: '1px solid rgba(231,76,60,0.3)', cursor: 'pointer' }}
            >
              Sign Out
            </button>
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

            <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', marginBottom: 32 }}>
              <div style={{ padding: 22, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 16, color: 'var(--parchment)', letterSpacing: '0.08em' }}>Sales Performance</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 5 }}>Online and offline revenue in one report</p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <select value={salesRange.channel} onChange={e => setSalesRange({ ...salesRange, channel: e.target.value })} style={{ ...inputStyle, width: 130 }}><option value="all">All sales</option><option value="online">Online only</option><option value="offline">Offline only</option></select>
                  <input type="date" value={salesRange.start} max={salesRange.end} onChange={e => setSalesRange({ ...salesRange, start: e.target.value })} style={{ ...inputStyle, width: 150 }} />
                  <input type="date" value={salesRange.end} min={salesRange.start} max={REPORT_TODAY} onChange={e => setSalesRange({ ...salesRange, end: e.target.value })} style={{ ...inputStyle, width: 150 }} />
                  {[7, 30, 90].map(days => <button key={days} type="button" onClick={() => setSalesRange({ ...salesRange, start: REPORT_STARTS[days], end: REPORT_TODAY })} style={{ background: 'transparent', border: '1px solid var(--border-bright)', color: 'var(--gold)', padding: '8px 10px', cursor: 'pointer' }}>{days}d</button>)}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 1, background: 'var(--border)' }}>
                {[
                  ['Revenue', salesReport.summary?.revenue, 'KWD'],
                  ['Orders', salesReport.summary?.orders_count, ''],
                  ['Average order', salesReport.summary?.average_order, 'KWD'],
                  ['Online', salesReport.summary?.online_revenue, 'KWD'],
                  ['Offline', salesReport.summary?.offline_revenue, 'KWD'],
                ].map(([label, value, currency]) => <div key={label} style={{ background: 'var(--obsidian-3)', padding: 18 }}><p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{label}</p><p style={{ color: 'var(--gold)', fontFamily: 'var(--font-cinzel)', fontSize: 18, marginTop: 7 }}>{currency ? `${currency} ${(Number(value || 0) / 1000).toFixed(3)}` : Number(value || 0)}</p></div>)}
              </div>
              <SalesChart series={salesReport.series || []} channel={salesRange.channel} />
              <div style={{ display: 'flex', gap: 22, padding: '0 24px 20px', fontSize: 10, color: 'var(--text-muted)' }}><span><b style={{ color: '#C49B3A' }}>--</b> Online</span><span><b style={{ color: '#D9C29C' }}>--</b> Offline</span></div>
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
                      {['Order ID', 'Channel', 'Patron', 'Amount', 'Status', 'Date'].map(h => (
                        <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontFamily: "'Cairo', sans-serif", fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '16px 20px', fontFamily: 'var(--font-cinzel)', fontSize: 11, color: 'var(--gold)', letterSpacing: '0.1em' }}>#{order.id}</td>
                        <td style={{ padding: '16px 20px', textTransform: 'capitalize', color: order.sales_channel === 'offline' ? 'var(--parchment-dark)' : 'var(--gold)', fontSize: 11 }}>{order.sales_channel || 'online'}</td>
                        <td style={{ padding: '16px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-primary)' }}>{order.customer}</td>
                        <td style={{ padding: '16px 20px', fontFamily: 'var(--font-cinzel)', fontSize: 13, color: 'var(--parchment)', fontWeight: 600 }}>KWD {(parseInt(order.amount) / 1000).toFixed(3)}</td>
                        <td style={{ padding: '16px 20px' }}>
                          <span style={{
                            padding: '4px 12px', fontSize: 10,
                            fontFamily: "'Cairo', sans-serif", letterSpacing: '0.05em',
                            background: 
                              order.status === 'Cancelled' ? 'rgba(239,68,68,0.1)' :
                              order.status === 'WhatsApp Pending' ? 'rgba(196,155,58,0.1)' :
                              (order.status === 'Processing' || order.status === 'Shipped') ? 'rgba(59,130,246,0.1)' :
                              'rgba(16,185,129,0.1)',
                            color: 
                              order.status === 'Cancelled' ? '#EF4444' :
                              order.status === 'WhatsApp Pending' ? 'var(--gold)' :
                              (order.status === 'Processing' || order.status === 'Shipped') ? '#3B82F6' :
                              '#10B981',
                            border: `1px solid ${
                              order.status === 'Cancelled' ? 'rgba(239,68,68,0.2)' :
                              order.status === 'WhatsApp Pending' ? 'rgba(196,155,58,0.2)' :
                              (order.status === 'Processing' || order.status === 'Shipped') ? 'rgba(59,130,246,0.2)' :
                              'rgba(16,185,129,0.2)'
                            }`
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
                      const isOos = isProductOos(product);
                      const isLowStock = !isOos && product.stock <= 5;

                      return (
                        <tr key={product.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '14px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <img src={product.image} alt={product.name} style={{ width: 40, height: 48, objectFit: 'cover', opacity: 0.8, filter: 'sepia(20%)' }} onError={e => { e.target.onerror = null; e.target.src = '/pink-bottle.png'; }} />
                              <div>
                                <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 12, color: 'var(--parchment)', letterSpacing: '0.08em', display: 'block' }}>{product.name}</span>
                                <span style={{ fontFamily: "'Amiri', serif", fontSize: 12, color: 'var(--gold)', opacity: 0.7, direction: 'rtl' }}>{product.arabicName}</span>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '14px 20px', fontFamily: 'var(--font-cinzel)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{product.chamber}</td>
                          <td style={{ padding: '14px 20px', fontFamily: 'var(--font-cinzel)', fontSize: 10, color: 'var(--gold)', letterSpacing: '0.1em' }}>{product.artifactCode}</td>
                          <td style={{ padding: '14px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 13 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'nowrap' }}>
                              <span style={{ color: isOos ? '#EF4444' : isLowStock ? 'var(--gold)' : 'var(--text-primary)', fontWeight: isLowStock ? 600 : 400, flexShrink: 0 }}>
                                {product.stock}
                              </span>
                              {isOos ? (
                                <span style={{ flexShrink: 0, fontSize: 9, background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)', padding: '2px 6px', textTransform: 'uppercase', whiteSpace: 'nowrap', display: 'inline-block' }}>Out Of Stock</span>
                              ) : isLowStock ? (
                                <span style={{ flexShrink: 0, fontSize: 9, background: 'rgba(196,155,58,0.1)', color: 'var(--gold)', border: '1px solid rgba(196,155,58,0.2)', padding: '2px 6px', textTransform: 'uppercase', whiteSpace: 'nowrap', display: 'inline-block' }}>Low Stock</span>
                              ) : null}
                            </div>
                          </td>
                          <td style={{ padding: '14px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--gold)', fontWeight: 600 }}>KWD {((product.price || 0) / 1000).toFixed(3)}</td>
                          <td style={{ padding: '14px 20px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-muted)', textDecoration: 'line-through' }}>KWD {((product.mrp || 0) / 1000).toFixed(3)}</td>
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
            <OfflineSaleForm products={products} onSaved={() => { reloadAllOrdersList(); reloadDashboardStats(); reloadSalesReport(); reloadProducts(); }} />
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
              <select
                value={orderChannelFilter}
                onChange={e => setOrderChannelFilter(e.target.value)}
                style={{ flex: 1, padding: '12px', background: 'var(--obsidian-3)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
              >
                <option value="">All Channels</option>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </select>
              <button
                onClick={() => window.open('/api/export.php?type=orders', '_blank')}
                className="btn-seal btn-seal-ghost"
                style={{ padding: '12px 24px', whiteSpace: 'nowrap', fontFamily: "'Cairo', sans-serif", border: '1px solid rgba(196,155,58,0.3)', color: 'var(--gold)', cursor: 'pointer' }}
              >
                Download CSV
              </button>
            </div>

            <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: '24px 0' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--obsidian-2)' }}>
                      {['Order ID / Channel', 'Patron Info', 'Delivery / Bill', 'Cart Items', 'Summary', 'Status Control'].map(h => (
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
                          <span style={{ display: 'block', marginTop: 6, fontFamily: "'Cairo', sans-serif", fontSize: 9, textTransform: 'uppercase', color: order.sales_channel === 'offline' ? 'var(--parchment-dark)' : 'var(--gold)' }}>{order.sales_channel || 'online'}</span>
                        </td>
                        
                        {/* Patron */}
                        <td style={{ padding: '20px', fontFamily: "'Cairo', sans-serif" }}>
                          <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 600 }}>{order.customer_name}</p>
                          <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 4 }}>{order.phone}</p>
                        </td>

                        {/* Shipping */}
                        <td style={{ padding: '20px', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, maxWidth: 200 }}>
                          {order.sales_channel === 'offline' ? 'Offline' : `${order.address}, ${order.city}, ${order.state} - ${order.pincode}`}
                        </td>

                        {/* Items */}
                        <td style={{ padding: '20px', fontSize: 12, color: 'var(--text-primary)' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {order.items && order.items.map((item, idx) => (
                              <div key={idx} style={{ borderBottom: idx < order.items.length - 1 ? '1px dashed var(--border)' : 'none', paddingBottom: 4 }}>
                                <span>{item.product_name} ({item.size_ml}ml) x {item.quantity}</span>
                                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: 10 }}>Unit price: KWD {((item.price || 0) / 1000).toFixed(3)}</span>
                              </div>
                            ))}
                          </div>
                        </td>

                        {/* Pricing summary */}
                        <td style={{ padding: '20px', fontFamily: "'Cairo', sans-serif", fontSize: 12 }}>
                          <p style={{ color: 'var(--text-secondary)' }}>Subtotal: KWD {(parseInt(order.subtotal) / 1000).toFixed(3)}</p>
                          {order.coupon_code && (
                            <p style={{ color: '#10B981', fontSize: 11 }}>Coupon: {order.coupon_code} (-KWD {(order.coupon_discount / 1000).toFixed(3)})</p>
                          )}
                          <p style={{ color: 'var(--text-secondary)' }}>Shipping: {parseInt(order.shipping) === 0 ? 'FREE' : `KWD ${(parseInt(order.shipping) / 1000).toFixed(3)}`}</p>
                          <p style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 700, marginTop: 4 }}>Total: KWD {(parseInt(order.total) / 1000).toFixed(3)}</p>
                        </td>

                        {/* Status Control */}
                        <td style={{ padding: '20px' }}>
                          {order.sales_channel === 'offline' ? (
                            <span style={{
                              padding: '8px 12px',
                              background: 'rgba(255,255,255,0.05)',
                              border: '1px solid rgba(255,255,255,0.15)',
                              color: 'var(--text-muted)',
                              fontFamily: "'Cairo', sans-serif", fontSize: 11,
                              fontWeight: 600,
                              borderRadius: 4,
                              display: 'inline-block'
                            }}>
                              Offline
                            </span>
                          ) : (
                            <select
                              value={order.status}
                              onChange={e => handleUpdateStatus(order.order_code, e.target.value)}
                              style={{
                                padding: '8px 12px', 
                                background: 
                                  order.status === 'Cancelled' ? 'rgba(239,68,68,0.1)' :
                                  order.status === 'WhatsApp Pending' ? 'rgba(196,155,58,0.1)' :
                                  (order.status === 'Processing' || order.status === 'Shipped') ? 'rgba(59,130,246,0.1)' :
                                  'rgba(16,185,129,0.1)',
                                border: `1px solid ${
                                  order.status === 'Cancelled' ? 'rgba(239,68,68,0.4)' :
                                  order.status === 'WhatsApp Pending' ? 'rgba(196,155,58,0.4)' :
                                  (order.status === 'Processing' || order.status === 'Shipped') ? 'rgba(59,130,246,0.4)' :
                                  'rgba(16,185,129,0.4)'
                                }`,
                                color: 
                                  order.status === 'Cancelled' ? '#EF4444' :
                                  order.status === 'WhatsApp Pending' ? 'var(--gold)' :
                                  (order.status === 'Processing' || order.status === 'Shipped') ? '#3B82F6' :
                                  '#10B981',
                                fontFamily: "'Cairo', sans-serif", fontSize: 11, outline: 'none',
                                fontWeight: 600
                              }}
                            >
                              {STATUS_OPTIONS.map(st => <option key={st} value={st}>{st}</option>)}
                            </select>
                          )}
                          {/* Resend Invoice */}
                          <button
                            onClick={async () => {
                              try {
                                const res = await api.resendInvoice(order.id);
                                alert(res.message || 'Invoice resend queued successfully.');
                              } catch (err) {
                                alert('Resend failed: ' + err.message);
                              }
                            }}
                            title="Resend invoice email to customer"
                            style={{
                              display: 'block', marginTop: 8, background: 'none',
                              border: '1px solid rgba(196,155,58,0.3)', color: 'var(--gold)',
                              cursor: 'pointer', padding: '5px 10px', borderRadius: 4,
                              fontSize: 10, fontFamily: "'Cairo', sans-serif", width: '100%',
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(196,155,58,0.1)'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}
                          >
                            Resend Invoice
                          </button>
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
                          <td style={{ padding: '14px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-primary)' }}>{coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `KWD ${(Number(coupon.discount_value) / 1000).toFixed(3)}`}</td>
                          <td style={{ padding: '14px 16px', fontFamily: "'Cairo', sans-serif", fontSize: 13, color: 'var(--text-primary)' }}>KWD {(parseInt(coupon.min_cart_amount) / 1000).toFixed(3)}</td>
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
                    <option value="flat">Flat Amount (KWD)</option>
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
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>Min Cart Total (KWD)</label>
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

        {/* VERIFICATION TAB */}
        {activeTab === 'verification' && (
          <div style={{ maxWidth: 800, margin: '0 auto', background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 32 }}>
            <h2 style={{ fontFamily: 'var(--font-cinzel)', color: 'var(--parchment)', fontSize: 18, marginBottom: 8, letterSpacing: '0.05em' }}>
              WhatsApp Order Authenticity Verifier
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24, lineHeight: 1.5 }}>
              Paste the raw WhatsApp message copied from the customer's chat. The system will extract the Order ID, fetch its database record, and run an integrity audit on the products, prices, address, and totals.
            </p>

            <form onSubmit={handleVerifyMessage} style={{ marginBottom: 28 }}>
              <div style={{ marginBottom: 16 }}>
                <textarea
                  required
                  rows={10}
                  placeholder="Paste the WhatsApp message here... (e.g. ✦ ALFARAS ORDER | الفرس ... Order ID: #ALF12345678)"
                  value={verificationText}
                  onChange={e => setVerificationText(e.target.value)}
                  style={{
                    width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)',
                    color: 'var(--text-primary)', padding: 16, fontSize: 13, outline: 'none',
                    fontFamily: 'monospace', lineHeight: 1.5, resize: 'vertical'
                  }}
                />
              </div>

              {verifError && (
                <div style={{ padding: 12, background: 'rgba(231,76,60,0.1)', border: '1px solid rgba(231,76,60,0.3)', color: '#E74C3C', fontSize: 13, marginBottom: 16 }}>
                  ✕ {verifError}
                </div>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="btn-seal btn-seal-dark"
                style={{ padding: '12px 32px' }}
              >
                {verifying ? 'Verifying Integrity…' : 'Verify WhatsApp Message'}
              </button>
            </form>

            {verificationResult && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 28, marginTop: 12 }}>
                <h3 style={{ fontFamily: 'var(--font-cinzel)', color: 'var(--gold)', fontSize: 14, marginBottom: 16, letterSpacing: '0.1em' }}>
                  Verification Audit Report
                </h3>

                {verificationResult.invalidOrderId ? (
                  <div style={{ padding: 16, background: 'rgba(231,76,60,0.1)', border: '1px solid rgba(231,76,60,0.4)', borderRadius: 8, color: '#E74C3C', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <strong style={{ fontSize: 14 }}>Verification Failed</strong>
                    <span style={{ fontSize: 12 }}>{verificationResult.message}</span>
                    <span style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
                      Audit Timestamp: {new Date().toLocaleString()}
                    </span>
                  </div>
                ) : verificationResult.verified ? (
                  <div style={{ padding: 16, background: 'rgba(46,204,113,0.1)', border: '1px solid rgba(46,204,113,0.4)', borderRadius: 8, color: '#2ECC71', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
                    <strong style={{ fontSize: 14 }}>Order Authentic [OK]</strong>
                    <span style={{ fontSize: 12 }}>{verificationResult.message}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                      Verified record: Order #{verificationResult.order?.orderCode} for {verificationResult.order?.customerName} (Status: {verificationResult.order?.status})
                    </span>
                  </div>
                ) : (
                  <div>
                    <div style={{ padding: 16, background: 'rgba(241,196,15,0.1)', border: '1px solid rgba(241,196,15,0.4)', borderRadius: 8, color: '#F1C40F', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
                      <strong style={{ fontSize: 14 }}>Warning: Integrity Mismatch [!]</strong>
                      <span style={{ fontSize: 12 }}>{verificationResult.message}</span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                        Associated record: Order #{verificationResult.order?.orderCode} for {verificationResult.order?.customerName} (Status: {verificationResult.order?.status})
                      </span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                        <thead>
                          <tr style={{ background: 'var(--obsidian-2)', borderBottom: '1px solid var(--border)' }}>
                            <th style={{ padding: '10px 14px', textAlign: 'left', color: 'var(--text-muted)' }}>Field Name</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', color: 'var(--text-muted)' }}>Expected Value</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', color: 'var(--text-muted)' }}>Received Value</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', color: 'var(--text-muted)' }}>Mismatch Type</th>
                          </tr>
                        </thead>
                        <tbody>
                          {verificationResult.differences.map((diff, index) => {
                            const formatValue = (field, val) => {
                              if (val === null || val === undefined) return 'None';
                              if (val === 'Missing' || val === 'None') return val;
                              const lowerField = field.toLowerCase();
                              const isMoney = ['discount', 'subtotal', 'shipping', 'total', 'price'].some(f => lowerField.includes(f));
                              if (isMoney && !isNaN(val)) {
                                return `KWD ${(parseFloat(val) / 1000).toFixed(3)}`;
                              }
                              return String(val);
                            };
                            return (
                              <tr key={index} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--text-primary)' }}>{diff.field}</td>
                                <td style={{ padding: '12px 14px', color: '#2ECC71' }}>{formatValue(diff.field, diff.expected)}</td>
                                <td style={{ padding: '12px 14px', color: '#E74C3C' }}>{formatValue(diff.field, diff.received)}</td>
                                <td style={{ padding: '12px 14px', color: '#F1C40F', fontWeight: 600 }}>{diff.mismatch_type || 'Value Tampered'}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* AI Explanation Block */}
                {verificationResult.explanation && (
                  <div style={{
                    marginTop: 24,
                    padding: 16,
                    background: 'var(--obsidian-2)',
                    borderLeft: '4px solid var(--gold)',
                    borderRadius: '4px 8px 8px 4px',
                  }}>
                    <h4 style={{
                      fontFamily: 'var(--font-cinzel)',
                      color: 'var(--gold)',
                      fontSize: 12,
                      letterSpacing: '0.05em',
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <span>✦</span> AUDIT ASSISTANT EXPLANATION
                    </h4>
                    <p style={{
                      color: 'var(--text-primary)',
                      fontSize: 13,
                      lineHeight: 1.6,
                      whiteSpace: 'pre-wrap'
                    }}>
                      {verificationResult.explanation}
                    </p>
                    <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-muted)' }}>
                      Audit Timestamp: {new Date().toLocaleString()}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Support & Verification Analytics View */}
        {activeTab === 'support_analytics' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {supportLoading ? (
              <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                <p style={{ fontFamily: 'var(--font-cinzel)', letterSpacing: '0.1em' }}>RETRIEVING SUPPORT STATISTICS...</p>
              </div>
            ) : supportError ? (
              <div style={{ padding: 16, background: 'rgba(231,76,60,0.1)', border: '1px solid rgba(231,76,60,0.3)', color: '#E74C3C', fontSize: 13 }}>
                ✕ {supportError}
              </div>
            ) : supportAnalytics ? (
              <>
                {/* Stats Summary Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
                  <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 24, borderRadius: 8 }}>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>Total Verified Orders</p>
                    <h3 style={{ fontSize: 36, fontFamily: 'var(--font-cinzel)', color: '#2ECC71', marginTop: 8, fontWeight: 'normal' }}>
                      {supportAnalytics.totalVerified}
                    </h3>
                  </div>

                  <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 24, borderRadius: 8 }}>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>Verification Failures</p>
                    <h3 style={{ fontSize: 36, fontFamily: 'var(--font-cinzel)', color: '#E74C3C', marginTop: 8, fontWeight: 'normal' }}>
                      {supportAnalytics.totalFailures}
                    </h3>
                  </div>

                  <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 24, borderRadius: 8 }}>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>Coupon / Discount Discrepancies</p>
                    <h3 style={{ fontSize: 36, fontFamily: 'var(--font-cinzel)', color: '#F1C40F', marginTop: 8, fontWeight: 'normal' }}>
                      {supportAnalytics.couponIssuesCount}
                    </h3>
                  </div>
                </div>

                {/* Analytical Breakdown: Left (Most Modified Fields), Right (Recent Verification Logs) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 24, alignItems: 'start' }}>
                  {/* Left Column: Most Modified Fields */}
                  <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 24, borderRadius: 8 }}>
                    <h3 style={{ fontFamily: 'var(--font-cinzel)', color: 'var(--gold)', fontSize: 14, marginBottom: 16, letterSpacing: '0.1em' }}>
                      Most Mismatched Fields
                    </h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 11 }}>
                          <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 'normal' }}>Field Name</th>
                          <th style={{ padding: '8px 10px', textAlign: 'right', width: 100, fontWeight: 'normal' }}>Mismatch Count</th>
                        </tr>
                      </thead>
                      <tbody>
                        {supportAnalytics.topModifiedFields.length === 0 ? (
                          <tr>
                            <td colSpan="2" style={{ padding: 12, textAlign: 'center', color: 'var(--text-muted)' }}>
                              No field mismatches recorded.
                            </td>
                          </tr>
                        ) : (
                          supportAnalytics.topModifiedFields.map((f, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                              <td style={{ padding: '10px 10px', color: 'var(--text-primary)', fontWeight: 500 }}>
                                {f.field}
                              </td>
                              <td style={{ padding: '10px 10px', textAlign: 'right', color: '#F1C40F', fontWeight: 600 }}>
                                {f.count}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Right Column: Recent Verification Logs */}
                  <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 24, borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ fontFamily: 'var(--font-cinzel)', color: 'var(--gold)', fontSize: 14, margin: 0, letterSpacing: '0.1em' }}>
                        Recent Audit Logs
                      </h3>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {(supportAnalytics?.recentLogs || []).length > 0 && (
                          <button
                            onClick={handleClearAllAuditLogs}
                            style={{
                              background: 'none', border: '1px solid rgba(231,76,60,0.3)', color: '#E74C3C',
                              cursor: 'pointer', padding: '4px 10px', borderRadius: 4, fontSize: 11,
                              fontFamily: "'Cairo', sans-serif"
                            }}
                          >
                            Clear All Logs
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 11, background: 'var(--obsidian-2)' }}>
                            <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 'normal' }}>Time</th>
                            <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 'normal' }}>Order ID</th>
                            <th style={{ padding: '10px 12px', textAlign: 'center', width: 80, fontWeight: 'normal' }}>Result</th>
                            <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 'normal' }}>Mismatches</th>
                            <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 'normal' }}>Admin</th>
                            <th style={{ padding: '10px 12px', textAlign: 'center', width: 60, fontWeight: 'normal' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(supportAnalytics?.recentLogs || []).length === 0 ? (
                            <tr>
                              <td colSpan="6" style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)' }}>
                                No order audits run yet.
                              </td>
                            </tr>
                          ) : (
                            (supportAnalytics?.recentLogs || []).map((log, idx) => {
                              let diffs = [];
                              try {
                                diffs = typeof log.differences === 'string' ? JSON.parse(log.differences || '[]') : (log.differences || []);
                              } catch (e) {
                                diffs = [];
                              }
                              const fields = diffs.map(d => `${d.field} (${d.mismatch_type || 'Mismatch'})`).join(', ') || 'None';
                              return (
                                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', verticalAlign: 'middle' }}>
                                  <td style={{ padding: '10px 12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                    {new Date(log.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                  </td>
                                  <td style={{ padding: '10px 12px', color: 'var(--text-primary)', fontWeight: 600 }}>
                                    #{log.order_code}
                                  </td>
                                  <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                    <span style={{
                                      padding: '2px 8px',
                                      borderRadius: 4,
                                      fontSize: 10,
                                      fontWeight: 'bold',
                                      background: log.is_verified ? 'rgba(46,204,113,0.15)' : 'rgba(231,76,60,0.15)',
                                      color: log.is_verified ? '#2ECC71' : '#E74C3C',
                                      border: log.is_verified ? '1px solid rgba(46,204,113,0.3)' : '1px solid rgba(231,76,60,0.3)'
                                    }}>
                                      {log.is_verified ? 'VERIFIED' : 'WARNING'}
                                    </span>
                                  </td>
                                  <td style={{ padding: '10px 12px', color: 'var(--text-muted)', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={fields}>
                                    {fields}
                                  </td>
                                  <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>
                                    {log.admin_user || 'Admin'}
                                  </td>
                                  <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                    <button
                                      onClick={() => handleDeleteAuditLog(log.id)}
                                      style={{
                                        background: 'none', border: 'none', color: '#E74C3C',
                                        cursor: 'pointer', fontSize: 13, padding: 0
                                      }}
                                      title="Delete Log"
                                    >
                                      ✕
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                No support analytics logs found. Run verifications to populate data.
              </div>
            )}
          </div>
        )}

        {/* EMAIL QUEUE TAB */}
        {activeTab === 'email_queue' && (
          <div>
            {/* Failed Email Warning Banner */}
            {failedEmailWarning && (
              <div style={{
                background: 'rgba(231,76,60,0.12)', border: '1px solid rgba(231,76,60,0.4)',
                borderRadius: 8, padding: '16px 20px', marginBottom: 24,
                display: 'flex', alignItems: 'center', gap: 12
              }}>
                <span style={{ fontSize: 24 }}>⚠</span>
                <div>
                  <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 13, color: '#E74C3C', marginBottom: 4 }}>Failed Invoice Emails Detected</p>
                  <p style={{ fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)' }}>
                    {emailQueueStats.failed} invoice email(s) have reached the maximum retry limit and require manual attention.
                  </p>
                </div>
              </div>
            )}

            {/* Stats Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16, marginBottom: 24 }}>
              {[
                { label: 'Total', value: emailQueueStats.total, color: 'var(--text-muted)' },
                { label: 'Pending', value: emailQueueStats.pending, color: '#F39C12' },
                { label: 'Sent', value: emailQueueStats.sent, color: '#2ECC71' },
                { label: 'Failed', value: emailQueueStats.failed, color: '#E74C3C' },
                { label: 'Retrying', value: emailQueueStats.retrying, color: '#3498DB' },
              ].map(s => (
                <div key={s.label} style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: '16px 20px', borderRadius: 4 }}>
                  <p style={{ fontFamily: "'Cairo', sans-serif", fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{s.label}</p>
                  <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 28, color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Controls */}
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
              {['', 'PENDING', 'SENT', 'FAILED', 'RETRYING'].map(f => (
                <button
                  key={f || 'all'}
                  onClick={() => { setEmailQueueFilter(f); setEmailQueuePage(1); }}
                  style={{
                    padding: '8px 16px', border: 'none', cursor: 'pointer', borderRadius: 4,
                    fontFamily: "'Cairo', sans-serif", fontSize: 12,
                    background: emailQueueFilter === f ? 'var(--gold)' : 'var(--obsidian-3)',
                    color: emailQueueFilter === f ? 'var(--obsidian)' : 'var(--text-muted)',
                    transition: 'all 0.2s'
                  }}
                >{f || 'All'}</button>
              ))}
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <button
                  onClick={loadEmailQueue}
                  style={{ padding: '8px 16px', background: 'none', border: '1px solid var(--border)', color: 'var(--text-muted)', cursor: 'pointer', borderRadius: 4, fontFamily: "'Cairo', sans-serif", fontSize: 12 }}
                >Refresh</button>
                <button
                  onClick={handleRetryAll}
                  disabled={retryingAll}
                  style={{ padding: '8px 16px', background: 'rgba(243,156,18,0.15)', border: '1px solid rgba(243,156,18,0.3)', color: '#F39C12', cursor: 'pointer', borderRadius: 4, fontFamily: "'Cairo', sans-serif", fontSize: 12 }}
                >{retryingAll ? 'Retrying...' : 'Retry All Pending'}</button>
              </div>
            </div>

            {/* Email Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, fontFamily: "'Cairo', sans-serif" }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['ID', 'To', 'Subject', 'Status', 'Retries', 'Last Attempt', 'Created', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {emailQueueLoading ? (
                    <tr><td colSpan="8" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</td></tr>
                  ) : emailQueue.length === 0 ? (
                    <tr><td colSpan="8" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>No emails found.</td></tr>
                  ) : emailQueue.map(email => {
                    const statusColors = { PENDING: '#F39C12', SENT: '#2ECC71', FAILED: '#E74C3C', RETRYING: '#3498DB' };
                    return (
                      <tr key={email.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>#{email.id}</td>
                        <td style={{ padding: '10px 12px', color: 'var(--text-primary)' }}>
                          <div>{email.to_name || '—'}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{email.email}</div>
                        </td>
                        <td style={{ padding: '10px 12px', color: 'var(--text-primary)' }}>
                          <div style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={email.subject}>
                            {email.subject}
                          </div>
                          {email.order_code ? (
                            <div style={{ marginTop: 4, display: 'flex', gap: 6, alignItems: 'center' }}>
                              <span style={{
                                fontSize: 9,
                                background: email.sales_channel === 'offline' ? 'rgba(196,155,58,0.15)' : 'rgba(52,152,219,0.15)',
                                color: email.sales_channel === 'offline' ? 'var(--gold)' : '#3498DB',
                                border: `1px solid ${email.sales_channel === 'offline' ? 'rgba(196,155,58,0.3)' : 'rgba(52,152,219,0.3)'}`,
                                padding: '1px 5px',
                                borderRadius: 2,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em'
                              }}>
                                {email.sales_channel === 'offline' ? 'Offline' : 'Online'}
                              </span>
                              <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                                #{email.order_code}
                              </span>
                            </div>
                          ) : (
                            <div style={{ marginTop: 4 }}>
                              <span style={{ fontSize: 9, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                No associated order
                              </span>
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{
                            padding: '3px 10px', borderRadius: 4, fontSize: 10, fontWeight: 700,
                            background: `${statusColors[email.status] || '#888'}22`,
                            color: statusColors[email.status] || '#888',
                            border: `1px solid ${statusColors[email.status] || '#888'}44`
                          }}>{email.status}</span>
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'center', color: email.retry_count > 3 ? '#E74C3C' : 'var(--text-muted)' }}>{email.retry_count}</td>
                        <td style={{ padding: '10px 12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {email.last_attempt_at ? new Date(email.last_attempt_at).toLocaleString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) : '—'}
                        </td>
                        <td style={{ padding: '10px 12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {new Date(email.created_at).toLocaleString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          {email.status !== 'SENT' && (
                            <button
                              onClick={() => handleRetryEmail(email.id)}
                              disabled={retryingId === email.id}
                              style={{ background: 'none', border: '1px solid var(--border)', color: 'var(--gold)', cursor: 'pointer', padding: '4px 10px', borderRadius: 4, fontSize: 11, fontFamily: "'Cairo', sans-serif" }}
                            >{retryingId === email.id ? '...' : 'Retry'}</button>
                          )}
                          {email.failure_reason && (
                            <span title={email.failure_reason} style={{ marginLeft: 6, cursor: 'help', color: '#E74C3C', fontSize: 14 }}>ℹ</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {emailQueuePagination.total_pages > 1 && (
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20 }}>
                {Array.from({ length: emailQueuePagination.total_pages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => setEmailQueuePage(p)}
                    style={{
                      width: 32, height: 32, border: 'none', borderRadius: 4, cursor: 'pointer',
                      background: emailQueuePage === p ? 'var(--gold)' : 'var(--obsidian-3)',
                      color: emailQueuePage === p ? 'var(--obsidian)' : 'var(--text-muted)',
                      fontFamily: "'Cairo', sans-serif", fontSize: 12
                    }}
                  >{p}</button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div>
            {settingsLoading ? (
              <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>Loading settings...</div>
            ) : (
              <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start', flexWrap: 'wrap' }}>

                {/* Left Sub-tabs Sidebar */}
                <div style={{ width: '100%', maxWidth: 220, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    { id: 'general', label: 'General Store', icon: '✦' },
                    { id: 'shipping_payments', label: 'Shipping & Payments', icon: '◆' },
                    { id: 'email', label: 'Email Settings', icon: '▲' },
                  ].map(sub => (
                    <button
                      key={sub.id}
                      onClick={() => setSettingsSubTab(sub.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '12px 16px',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer',
                        background: settingsSubTab === sub.id ? 'var(--gold)' : 'var(--obsidian-3)',
                        color: settingsSubTab === sub.id ? 'var(--obsidian)' : 'var(--text-muted)',
                        fontFamily: "'Cairo', sans-serif",
                        fontSize: 13,
                        fontWeight: 600,
                        textAlign: 'left',
                        transition: 'all 0.2s',
                        boxShadow: settingsSubTab === sub.id ? '0 4px 15px rgba(196,155,58,0.2)' : 'none',
                      }}
                    >
                      <span style={{ fontSize: 16 }}>{sub.icon}</span>
                      {sub.label}
                    </button>
                  ))}
                </div>

                {/* Right Form Fields */}
                <div style={{ flex: 1, minWidth: 280, maxWidth: 640 }}>
                  <div style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 24, borderRadius: 4, marginBottom: 24 }}>

                    {/* Render fields dynamically based on sub-tab */}
                    {settingsSubTab === 'general' && (
                      <div>
                        <h3 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 12, letterSpacing: '0.2em', color: 'var(--gold)', marginBottom: 20, textTransform: 'uppercase' }}>
                          General Store Settings
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          {[
                            { key: 'store_name', label: 'Store Name', placeholder: 'ALFARAS' },
                            { key: 'company_name', label: 'Company Registered Name', placeholder: 'ALFARAS Perfumes' },
                            { key: 'store_contact_phone', label: 'Store Support Phone', placeholder: '+965 9876 5432' },
                            { key: 'support_email', label: 'Store Support Email', placeholder: 'support@alfaras.in' },
                            { key: 'company_address', label: 'Store Physical Address', placeholder: 'Kuwait City, Kuwait' },
                            { key: 'currency', label: 'Base Currency', placeholder: 'KWD' },
                            { key: 'gst_number', label: 'Tax ID / GST Number', placeholder: 'Leave blank if not applicable' },
                          ].map(({ key, label, placeholder }) => (
                            <div key={key}>
                              <label style={{ display: 'block', fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{label}</label>
                              <input
                                type="text"
                                value={settings[key] || ''}
                                onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                                placeholder={placeholder}
                                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '10px 14px', outline: 'none', fontSize: 13, fontFamily: "'Cairo', sans-serif", boxSizing: 'border-box', borderRadius: 4 }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {settingsSubTab === 'shipping_payments' && (
                      <div>
                        <h3 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 12, letterSpacing: '0.2em', color: 'var(--gold)', marginBottom: 20, textTransform: 'uppercase' }}>
                          Shipping & Payment Settings
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          {[
                            { key: 'shipping_fee_default', label: `Default Shipping Fee (${settings.currency || 'KWD'})`, placeholder: '2.000' },
                            { key: 'free_shipping_threshold', label: `Free Shipping Threshold (${settings.currency || 'KWD'})`, placeholder: '15.000' },
                            { key: 'cod_fee', label: `Cash on Delivery (COD) Fee (${settings.currency || 'KWD'})`, placeholder: '1.000' },
                          ].map(({ key, label, placeholder }) => (
                            <div key={key}>
                              <label style={{ display: 'block', fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{label}</label>
                              <input
                                type="text"
                                value={settings[key] || ''}
                                onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                                placeholder={placeholder}
                                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '10px 14px', outline: 'none', fontSize: 13, fontFamily: "'Cairo', sans-serif", boxSizing: 'border-box', borderRadius: 4 }}
                              />
                            </div>
                          ))}
                          <div>
                            <label style={{ display: 'block', fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Enabled Payment Methods</label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
                              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--text-primary)', cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={(settings.payment_methods_enabled || '').split(',').includes('cod')}
                                  onChange={() => {
                                    const methods = (settings.payment_methods_enabled || '').split(',').filter(Boolean);
                                    const newMethods = methods.includes('cod') ? methods.filter(m => m !== 'cod') : [...methods, 'cod'];
                                    setSettings(s => ({ ...s, payment_methods_enabled: newMethods.join(',') }));
                                  }}
                                  style={{ accentColor: 'var(--gold)', width: 16, height: 16 }}
                                />
                                Enable Cash on Delivery (COD)
                              </label>
                              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--text-primary)', cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={(settings.payment_methods_enabled || '').split(',').includes('card')}
                                  onChange={() => {
                                    const methods = (settings.payment_methods_enabled || '').split(',').filter(Boolean);
                                    const newMethods = methods.includes('card') ? methods.filter(m => m !== 'card') : [...methods, 'card'];
                                    setSettings(s => ({ ...s, payment_methods_enabled: newMethods.join(',') }));
                                  }}
                                  style={{ accentColor: 'var(--gold)', width: 16, height: 16 }}
                                />
                                Enable Online Card Payments
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}



                    {settingsSubTab === 'email' && (
                      <div>
                        <h3 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 12, letterSpacing: '0.2em', color: 'var(--gold)', marginBottom: 20, textTransform: 'uppercase' }}>
                          Email Configuration
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          {[
                            { key: 'brevo_sender_name', label: 'Sender Name', placeholder: 'ALFARAS Perfumes' },
                            { key: 'brevo_sender_email', label: 'Sender Email', placeholder: 'treasury@alfaras.in' },
                            { key: 'invoice_footer', label: 'Invoice Footer Text', placeholder: 'Thank you for choosing ALFARAS.' },
                          ].map(({ key, label, placeholder }) => (
                            <div key={key}>
                              <label style={{ display: 'block', fontFamily: "'Cairo', sans-serif", fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{label}</label>
                              <input
                                type="text"
                                value={settings[key] || ''}
                                onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                                placeholder={placeholder}
                                style={{ width: '100%', background: 'var(--obsidian-2)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '10px 14px', outline: 'none', fontSize: 13, fontFamily: "'Cairo', sans-serif", boxSizing: 'border-box', borderRadius: 4 }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>

                  {/* Save button and response message */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <button
                      onClick={handleSaveSettings}
                      disabled={settingsSaving}
                      className="btn-seal btn-seal-dark"
                      style={{ padding: '14px 32px' }}
                    >{settingsSaving ? 'Saving...' : 'Save Settings'}</button>
                    {settingsMsg && (
                      <span style={{ fontFamily: "'Cairo', sans-serif", fontSize: 13, color: settingsMsg.startsWith('Error') ? '#E74C3C' : '#2ECC71' }}>
                        {settingsMsg}
                      </span>
                    )}
                  </div>
                </div>

              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
