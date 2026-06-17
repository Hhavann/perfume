import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { formatPrice } from '../data/mockData';
import { useProducts } from '../context/ProductsContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import { api } from '../services/api';

function StarRating({ rating, size = 14 }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(s => (
        <svg key={s} width={size} height={size} viewBox="0 0 14 14" fill={s <= Math.round(rating) ? '#C49B3A' : 'rgba(196, 155, 58, 0.15)'}>
          <path d="M7 1l1.545 3.13 3.455.503-2.5 2.436.59 3.44L7 8.785 3.91 10.509l.59-3.44L2 4.633l3.455-.503z"/>
        </svg>
      ))}
    </div>
  );
}

function ReviewBar({ rating, count, total }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
      <span style={{ fontSize: 12, width: 16, textAlign: 'right', color: 'var(--text-muted)', fontFamily: 'var(--font-cinzel)' }}>{rating}</span>
      <div style={{ flex: 1, height: 4, background: 'rgba(196,155,58,0.1)', borderRadius: 2 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: 'var(--gold)', borderRadius: 2 }} />
      </div>
      <span style={{ fontSize: 11, width: 32, color: 'var(--text-muted)', fontFamily: 'var(--font-cinzel)' }}>{count}</span>
    </div>
  );
}

export default function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlist } = useCart();
  const { products, reloadProducts } = useProducts();

  const user = JSON.parse(localStorage.getItem('alfaras-user') || 'null');
  const isAdminUser = user && user.isAdmin;

  const product = products.find(p => p.id === +productId);
  const [selectedSize, setSelectedSize] = useState(null);
  const [activeTab, setActiveTab] = useState('chronicle');
  const [activeImage, setActiveImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);
  const [imgErr, setImgErr] = useState(false);

  const [dbReviews, setDbReviews] = useState([]);
  const [isEligible, setIsEligible] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  const totalReviews = dbReviews.length;
  const avgRating = totalReviews > 0
    ? (dbReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
    : 5.0;

  const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  dbReviews.forEach(r => {
    const rInt = Math.round(r.rating);
    if (ratingCounts[rInt] !== undefined) {
      ratingCounts[rInt]++;
    }
  });

  const loadReviews = async () => {
    try {
      const data = await api.getProductReviews(productId);
      if (data && data.success && Array.isArray(data.reviews)) {
        setDbReviews(data.reviews);
      }
    } catch (err) {
      console.error('Failed to load product reviews:', err);
    }
  };

  const checkEligibility = async () => {
    if (!user || user.isAdmin) {
      setIsEligible(false);
      return;
    }
    try {
      const data = await api.checkReviewEligibility(productId, user.id);
      if (data && data.success) {
        setIsEligible(data.eligible);
      }
    } catch (err) {
      console.error('Failed to check review eligibility:', err);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (reviewRating < 1 || reviewRating > 5 || !reviewText.trim()) {
      setReviewMsg('Please provide a rating and review text.');
      return;
    }
    setSubmittingReview(true);
    setReviewMsg('');
    try {
      const res = await api.createReview({
        productId: product.id,
        userId: user.id,
        customerName: user.name,
        rating: reviewRating,
        text: reviewText.trim()
      });
      if (res.success) {
        setReviewMsg('Review submitted successfully!');
        setReviewText('');
        setReviewRating(5);
        loadReviews();
        checkEligibility();
        if (reloadProducts) reloadProducts();
      } else {
        setReviewMsg('Error: ' + res.message);
      }
    } catch (err) {
      setReviewMsg('Error: ' + err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes?.[1] || product.sizes?.[0] || null);
      loadReviews();
      checkEligibility();
    }
    setImgErr(false);
    window.scrollTo(0, 0);
  }, [productId, product]);

  if (!product || (!product.is_active && !isAdminUser)) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--obsidian)', direction: 'ltr' }}>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 32, color: 'var(--gold)', marginBottom: 20 }}>Artifact Not Found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontStyle: 'italic' }}>This fragrance has been hidden from the public archives.</p>
          <button className="btn-seal" onClick={() => navigate('/treasury')}>Return to the Treasury</button>
        </div>
      </div>
    );
  }

  const isOutOfStock = product.stock <= 0 || (product.sizes && Array.isArray(product.sizes) && product.sizes.every(s => s.stock <= 0 || !!s.outOfStock));

  const isSelectedSizeOutOfStock = selectedSize 
    ? (selectedSize.stock <= 0 || !!selectedSize.outOfStock) 
    : isOutOfStock;

  const related = products.filter(p => p.is_active && p.id !== product.id && (p.chamber === product.chamber || p.fragranceType === product.fragranceType)).slice(0, 4);
  const isWishlisted = wishlist.includes(product.id);
  
  const displayImage = imgErr 
    ? '/pink-bottle.png' 
    : product.image;
    
  const images = Array.isArray(product.gallery) && product.gallery.length > 0
    ? [displayImage, ...product.gallery]
    : [displayImage, displayImage, displayImage];

  const handleAddToCart = () => {
    if (!product || !selectedSize || isSelectedSizeOutOfStock || isAdminUser) return;
    addToCart(product, selectedSize);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const chamberLabels = {
    oud: { en: 'The Oud Chamber', ar: 'حجرة العود' },
    rose: { en: 'The Rose Chamber', ar: 'حجرة الورد' },
    amber: { en: 'The Amber Chamber', ar: 'حجرة العنبر' },
    musk: { en: 'The Musk Chamber', ar: 'حجرة المسك' },
    bakhoor: { en: 'The Bakhoor Chamber', ar: 'حجرة البخور' }
  };
  const currentChamber = chamberLabels[product.chamber] || { en: 'The Royal Chamber', ar: 'الحجرة الملكية' };

  // Calculate discount percent
  const currentPrice = selectedSize?.price || product.price;
  const currentMrp = selectedSize?.mrp || product.mrp || currentPrice;
  const discountPercent = currentMrp > currentPrice 
    ? Math.round(((currentMrp - currentPrice) / currentMrp) * 100)
    : 0;

  return (
    <main style={{ background: 'var(--obsidian)', color: 'var(--parchment)', padding: '120px 0 100px', direction: 'ltr' }}>
      <div className="container" style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
        {/* Back button */}
        <div className="mb-6">
          <button 
            onClick={() => navigate(-1)} 
            className="btn-seal btn-seal-ghost" 
            style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
          >
            ← Back
          </button>
        </div>
        {/* Breadcrumbs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, fontFamily: 'var(--font-cinzel)', color: 'var(--text-muted)', marginBottom: 48, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
          <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }} className="hover-gold">Home</button>
          <span>/</span>
          <button onClick={() => navigate('/treasury')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }} className="hover-gold">The Treasury</button>
          <span>/</span>
          <span style={{ color: 'var(--gold)' }}>{product.name}</span>
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', lg: 'row', gap: 64 }} className="details-layout-flex">
          
          {/* Left Gallery */}
          <div style={{ flex: '0 0 42%', maxWidth: 480 }} className="gallery-column">
            <div style={{ position: 'relative', border: '1px solid var(--border)', background: 'radial-gradient(ellipse at center, #1A1000 0%, #080604 100%)', padding: 24, boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
              
              {/* Wax Seal Overlay / Border Details */}
              <div style={{ position: 'absolute', inset: 8, border: '1px solid rgba(196,155,58,0.15)', pointerEvents: 'none' }} />
              
              <img
                src={images[activeImage]}
                alt={product.name}
                onError={() => setImgErr(true)}
                style={{ 
                  width: '100%', 
                  height: 'auto', 
                  display: 'block', 
                  filter: isOutOfStock ? 'grayscale(80%) sepia(20%) brightness(0.7)' : 'sepia(10%) brightness(0.9)' 
                }}
              />
            </div>

            {/* Thumbnails */}
            <div style={{ display: 'flex', gap: 12, marginTop: 20, justifyContent: 'center' }}>
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  style={{
                    width: 70, height: 80,
                    overflow: 'hidden',
                    border: `1px solid ${activeImage === i ? 'var(--gold)' : 'var(--border)'}`,
                    background: 'var(--obsidian-2)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    padding: 4
                  }}
                >
                  <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: activeImage === i ? 1 : 0.6 }} />
                </button>
              ))}
            </div>
          </div>

          {/* Right Info Column */}
          <div style={{ flex: 1 }} className="info-column">
            
            {/* Artifact Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContainer: 'space-between', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 11, letterSpacing: '0.3em', color: 'var(--gold)' }}>
                {product.artifactCode}
              </span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {isOutOfStock ? (
                  <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 9, letterSpacing: '0.2em', background: '#EF4444', border: '1px solid #EF4444', color: '#FFF', padding: '2px 10px', textTransform: 'uppercase' }}>
                    Out of Stock
                  </span>
                ) : product.stock <= 5 ? (
                  <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 9, letterSpacing: '0.2em', border: '1px solid #EF4444', color: '#EF4444', padding: '2px 10px', textTransform: 'uppercase' }}>
                    Only {product.stock} Left
                  </span>
                ) : null}

                {product.isLimited && (
                  <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 9, letterSpacing: '0.2em', border: '1px solid var(--gold)', color: 'var(--gold)', padding: '2px 10px', textTransform: 'uppercase' }}>
                    Limited Artifact
                  </span>
                )}
              </div>
            </div>

            {/* Arabic Title */}
            <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 42, color: 'var(--gold)', direction: 'rtl', textAlign: 'left', marginBottom: 8 }}>
              {product.arabicName}
            </p>

            {/* English Title & Subtitle */}
            <h1 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 500, color: 'var(--parchment)', letterSpacing: '0.08em', marginBottom: 4 }}>
              {product.name}
            </h1>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontStyle: 'italic', color: 'var(--text-muted)', marginBottom: 24 }}>
              {product.subtitle}
            </p>

            {/* Rating */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
              <StarRating rating={product.rating} />
              <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 12, color: 'var(--gold)' }}>{product.rating}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>· {product.reviews} Scrolls of Honor</span>
            </div>

            {/* Ancient Specs Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 24px', padding: '20px 24px', border: '1px solid var(--border)', background: 'var(--obsidian-2)', marginBottom: 32 }}>
              <div>
                <span style={{ display: 'block', fontSize: 10, fontFamily: 'var(--font-cinzel)', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 4 }}>Chamber Assignment</span>
                <span style={{ fontSize: 14, fontFamily: 'var(--font-cinzel)', color: 'var(--gold)' }}>
                  {currentChamber.en} <span style={{ fontFamily: 'var(--font-arabic)', fontSize: 14, marginLeft: 4 }}>{currentChamber.ar}</span>
                </span>
              </div>
              <div>
                <span style={{ display: 'block', fontSize: 10, fontFamily: 'var(--font-cinzel)', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 4 }}>Heritage Age</span>
                <span style={{ fontSize: 14, fontFamily: 'var(--font-cinzel)', color: 'var(--parchment)' }}>Formulated {product.heritageYear}</span>
              </div>
              <div>
                <span style={{ display: 'block', fontSize: 10, fontFamily: 'var(--font-cinzel)', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 4 }}>Sourced Region</span>
                <span style={{ fontSize: 14, fontFamily: 'var(--font-display)', fontStyle: 'italic', color: 'var(--parchment)' }}>{product.originRegion}</span>
              </div>
              <div>
                <span style={{ display: 'block', fontSize: 10, fontFamily: 'var(--font-cinzel)', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 4 }}>Concentration</span>
                <span style={{ fontSize: 14, fontFamily: 'var(--font-cinzel)', color: 'var(--parchment)' }}>{product.concentration}</span>
              </div>
            </div>

            {/* Price */}
            <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 36, color: 'var(--gold)', fontWeight: 500 }}>
                {formatPrice(currentPrice)}
              </span>
              {discountPercent > 0 && (
                <span style={{ textDecoration: 'line-through', fontSize: 18, color: 'var(--text-muted)', fontFamily: 'var(--font-cinzel)' }}>
                  {formatPrice(currentMrp)}
                </span>
              )}
              {discountPercent > 0 && (
                <span style={{
                  background: 'var(--gold)',
                  color: 'var(--obsidian)',
                  fontFamily: 'var(--font-cinzel)',
                  fontSize: '10px',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  padding: '4px 8px',
                  borderRadius: 2
                }}>
                  {discountPercent}% OFF
                </span>
              )}
              {selectedSize && (
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontStyle: 'italic', color: 'var(--text-muted)', marginLeft: 4 }}>
                  for {selectedSize.ml}ml flacon
                </span>
              )}
            </div>

            {/* Size Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div style={{ marginBottom: 32 }}>
                <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>Select Flacon Volume</p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {product.sizes.map(size => {
                    const sizeMrp = size.mrp || size.price;
                    const sizeDisc = sizeMrp > size.price ? Math.round(((sizeMrp - size.price)/sizeMrp)*100) : 0;
                    const sizeOutOfStock = (size.stock <= 0 || !!size.outOfStock);
                    return (
                      <button
                        key={size.ml}
                        onClick={() => setSelectedSize(size)}
                        style={{
                          padding: '10px 18px',
                          background: selectedSize?.ml === size.ml ? 'rgba(196,155,58,0.1)' : 'transparent',
                          border: `1px solid ${selectedSize?.ml === size.ml ? 'var(--gold)' : 'var(--border)'}`,
                          color: sizeOutOfStock ? 'var(--text-muted)' : selectedSize?.ml === size.ml ? 'var(--gold)' : 'var(--text-secondary)',
                          fontFamily: 'var(--font-cinzel)',
                          fontSize: 12,
                          cursor: sizeOutOfStock ? 'not-allowed' : 'pointer',
                          transition: 'all 0.2s ease',
                          textAlign: 'center',
                          opacity: sizeOutOfStock ? 0.4 : 1,
                          textDecoration: sizeOutOfStock ? 'line-through' : 'none'
                        }}
                      >
                        {size.ml}ml {sizeOutOfStock && '(Out)'}
                        <span style={{ display: 'block', fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                          {sizeDisc > 0 && (
                            <span style={{ textDecoration: 'line-through', marginRight: 4 }}>{formatPrice(sizeMrp)}</span>
                          )}
                          {formatPrice(size.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Acquire CTAs */}
            {!isAdminUser ? (
              <div style={{ display: 'flex', gap: 16, marginBottom: 40 }}>
                <button
                  onClick={handleAddToCart}
                  disabled={isSelectedSizeOutOfStock}
                  style={{
                    flex: 1,
                    background: isSelectedSizeOutOfStock ? 'transparent' : addedToCart ? '#3CB371' : 'var(--gold)',
                    border: `1px solid ${isSelectedSizeOutOfStock ? 'var(--border)' : addedToCart ? '#3CB371' : 'var(--gold)'}`,
                    color: isSelectedSizeOutOfStock ? 'var(--text-muted)' : 'var(--obsidian)',
                    fontFamily: 'var(--font-cinzel)',
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: '0.25em',
                    textTransform: 'uppercase',
                    padding: 16,
                    cursor: isSelectedSizeOutOfStock ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    opacity: isSelectedSizeOutOfStock ? 0.5 : 1
                  }}
                  className="btn-acquire"
                >
                  {isSelectedSizeOutOfStock ? 'Out of Stock' : addedToCart ? '✓ Flacon Secured' : 'Acquire This Artifact'}
                </button>
                <button
                  onClick={() => toggleWishlist(product.id)}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${isWishlisted ? 'var(--crimson)' : 'var(--border)'}`,
                    color: isWishlisted ? 'var(--crimson)' : 'var(--parchment)',
                    padding: '0 20px',
                    cursor: 'pointer',
                    transition: 'all 0.25s ease'
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" fill={isWishlisted ? 'var(--crimson)' : 'none'}>
                    <path d="M9 15.5S2 11 2 6.5A3.5 3.5 0 0 1 9 5a3.5 3.5 0 0 1 7 1.5C16 11 9 15.5 9 15.5z" stroke={isWishlisted ? 'var(--crimson)' : 'currentColor'} strokeWidth="1.5" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 16, marginBottom: 40 }}>
                <button
                  disabled
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    color: 'var(--text-muted)',
                    fontFamily: 'var(--font-cinzel)',
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: '0.25em',
                    textTransform: 'uppercase',
                    padding: 16,
                    cursor: 'not-allowed',
                    opacity: 0.5
                  }}
                >
                  Viewing as Administrator
                </button>
              </div>
            )}

            {/* Fragrance Notes */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 28 }}>
              <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 18 }}>The Fragrance Pyramid</p>
              <div style={{ border: '1px solid var(--border)', background: 'var(--obsidian-2)' }}>
                {[
                  { label: 'Top Notes', ar: 'رائحة البداية', notes: product.topNotes, icon: '⬡' },
                  { label: 'Heart Notes', ar: 'رائحة القلب', notes: product.heartNotes, icon: '✦' },
                  { label: 'Base Notes', ar: 'رائحة القاعدة', notes: product.baseNotes, icon: '◈' }
                ].map((tier, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 16,
                      borderBottom: i < 2 ? '1px solid var(--border)' : 'none',
                      direction: 'ltr'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: 'var(--gold)', fontSize: 12 }}>{tier.icon}</span>
                      <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 12, color: 'var(--text-primary)' }}>{tier.label}</span>
                      <span style={{ fontFamily: 'var(--font-arabic)', fontSize: 12, color: 'var(--text-muted)', marginLeft: 6 }}>{tier.ar}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'end' }}>
                      {tier.notes && tier.notes.map(note => (
                        <span key={note} style={{ fontFamily: 'var(--font-cinzel)', fontSize: 9, letterSpacing: '0.1em', background: 'rgba(196,155,58,0.08)', color: 'var(--gold)', border: '1px solid rgba(196,155,58,0.2)', padding: '4px 10px', textTransform: 'uppercase' }}>
                          {note}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Tabs Section */}
        <div style={{ marginTop: 80, borderTop: '1px solid var(--border)', paddingTop: 48 }}>
          <div style={{ display: 'flex', gap: 32, borderBottom: '1px solid var(--border)', marginBottom: 32 }}>
            {[
              { id: 'chronicle', label: 'The Chronicle' },
              { id: 'perfumer', label: "Perfumer's Log · سجل العطار" },
              { id: 'reviews', label: `Reviews (${totalReviews})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: activeTab === tab.id ? '2px solid var(--gold)' : '2px solid transparent',
                  paddingBottom: 16,
                  color: activeTab === tab.id ? 'var(--gold)' : 'var(--text-muted)',
                  fontFamily: 'var(--font-cinzel)',
                  fontSize: 13,
                  letterSpacing: '0.18em',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  textTransform: 'uppercase'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'chronicle' && (
            <div style={{ maxWidth: 800 }}>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--text-secondary)', lineHeight: 2, fontStyle: 'italic', marginBottom: 24 }}>
                {product.description}
              </p>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)', lineHeight: 1.8 }}>
                Every flacon is individually numbered and sealed in our royal atelier using the same heritage methods defined in 743 AH. Kept in darkness since its creation, this artifact represents the peak of historic perfumery.
              </p>
            </div>
          )}

          {activeTab === 'perfumer' && (
            <div style={{ display: 'flex', flexDirection: 'column', md: 'row', gap: 48, background: 'var(--obsidian-2)', border: '1px solid var(--border)', padding: '40px 32px' }} className="perfumer-tab-flex">
              
              {/* English chronicle */}
              <div style={{ flex: 1 }}>
                <h3 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 14, letterSpacing: '0.15em', color: 'var(--gold)', textTransform: 'uppercase', marginBottom: 16 }}>The Historical Chronicle</h3>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontStyle: 'italic', color: 'var(--text-secondary)', lineHeight: 1.9 }}>
                  {product.perfumersChronicle || 'No english chronicle registered for this formula.'}
                </p>
              </div>

              {/* Arabic chronicle paper */}
              <div style={{ flex: 1, borderLeft: '1px solid var(--border)', paddingLeft: 40 }} className="arabic-chronicle-column">
                <h3 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 14, letterSpacing: '0.15em', color: 'var(--gold)', textTransform: 'uppercase', marginBottom: 16 }}>سجل العطار القديم</h3>
                <div style={{
                  background: 'rgba(196,155,58,0.02)',
                  border: '1px solid rgba(196,155,58,0.15)',
                  padding: 24,
                  position: 'relative'
                }}>
                  {/* Decorative corner borders */}
                  <div style={{ position: 'absolute', top: 6, left: 6, width: 10, height: 10, borderTop: '1px solid var(--gold)', borderLeft: '1px solid var(--gold)' }} />
                  <div style={{ position: 'absolute', top: 6, right: 6, width: 10, height: 10, borderTop: '1px solid var(--gold)', borderRight: '1px solid var(--gold)' }} />
                  <div style={{ position: 'absolute', bottom: 6, left: 6, width: 10, height: 10, borderBottom: '1px solid var(--gold)', borderLeft: '1px solid var(--gold)' }} />
                  <div style={{ position: 'absolute', bottom: 6, right: 6, width: 10, height: 10, borderBottom: '1px solid var(--gold)', borderRight: '1px solid var(--gold)' }} />
                  
                  <p style={{
                    fontFamily: 'var(--font-arabic)',
                    fontSize: 20,
                    color: 'var(--parchment)',
                    lineHeight: 2.1,
                    direction: 'rtl',
                    textAlign: 'right'
                  }}>
                    {product.arabicStory || 'لا يوجد سجل عربي لهذه الوصفة.'}
                  </p>
                </div>
              </div>

            </div>
          )}

          {activeTab === 'reviews' && (
            <div style={{ maxWidth: 800 }}>
              <div style={{ display: 'flex', flexDirection: 'column', md: 'row', gap: 40, marginBottom: 48 }} className="reviews-summary-flex">
                <div style={{ textAlign: 'center', minWidth: 150 }}>
                  <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 48, fontWeight: 700, color: 'var(--gold)', marginBottom: 8 }}>
                    {avgRating}
                  </p>
                  <StarRating rating={parseFloat(avgRating)} size={16} />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Based on {totalReviews} scrolls</span>
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <ReviewBar rating={5} count={ratingCounts[5]} total={totalReviews} />
                  <ReviewBar rating={4} count={ratingCounts[4]} total={totalReviews} />
                  <ReviewBar rating={3} count={ratingCounts[3]} total={totalReviews} />
                  <ReviewBar rating={2} count={ratingCounts[2]} total={totalReviews} />
                  <ReviewBar rating={1} count={ratingCounts[1]} total={totalReviews} />
                </div>
              </div>

              {isEligible && (
                <form onSubmit={handleSubmitReview} style={{ background: 'var(--obsidian-3)', border: '1px solid var(--border)', padding: 24, marginBottom: 32, borderRadius: 4 }}>
                  <h4 style={{ fontFamily: 'var(--font-cinzel)', color: 'var(--gold)', fontSize: 13, letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 16 }}>Write a Scroll of Honor</h4>
                  
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Rating</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => setReviewRating(star)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                        >
                          <svg width="20" height="20" viewBox="0 0 14 14" fill={star <= reviewRating ? '#C49B3A' : 'rgba(196, 155, 58, 0.15)'}>
                            <path d="M7 1l1.545 3.13 3.455.503-2.5 2.436.59 3.44L7 8.785 3.91 10.509l.59-3.44L2 4.633l3.455-.503z"/>
                          </svg>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Your Review</label>
                    <textarea
                      required
                      rows={4}
                      value={reviewText}
                      onChange={e => setReviewText(e.target.value)}
                      placeholder="Share your olfactory journey..."
                      style={{
                        width: '100%',
                        background: 'var(--obsidian-2)',
                        border: '1px solid var(--border)',
                        color: 'var(--text-primary)',
                        padding: 12,
                        fontSize: 13,
                        outline: 'none',
                        fontFamily: 'var(--font-display)',
                        resize: 'vertical',
                        boxSizing: 'border-box',
                        borderRadius: 4
                      }}
                    />
                  </div>

                  {reviewMsg && (
                    <p style={{
                      fontSize: 12,
                      color: reviewMsg.toLowerCase().includes('error') ? '#E74C3C' : '#2ECC71',
                      marginBottom: 16
                    }}>
                      {reviewMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="btn-seal btn-seal-dark"
                    style={{ padding: '8px 24px', fontSize: 10 }}
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Scroll'}
                  </button>
                </form>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {dbReviews.length === 0 ? (
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontStyle: 'italic', color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
                    No scrolls of honor have been written for this artifact yet.
                  </p>
                ) : (
                  dbReviews.map(r => {
                    let formattedDate = '';
                    if (r.created_at) {
                      try {
                        const normalized = r.created_at.replace(' ', 'T');
                        const d = new Date(normalized);
                        if (!isNaN(d.getTime())) {
                          formattedDate = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
                        } else {
                          const dRaw = new Date(r.created_at);
                          if (!isNaN(dRaw.getTime())) {
                            formattedDate = dRaw.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
                          } else {
                            formattedDate = r.created_at.split(' ')[0] || '';
                          }
                        }
                      } catch (e) {
                        formattedDate = r.created_at.split(' ')[0] || '';
                      }
                    }
                    return {
                      id: 'db-' + r.id,
                      user: r.customer_name,
                      rating: r.rating,
                      date: formattedDate,
                      text: r.text,
                      verified: true
                    };
                  }).map(review => (
                    <div key={review.id} style={{ background: 'var(--obsidian-2)', border: '1px solid var(--border)', padding: 24, borderRadius: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <div>
                          <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 13, color: 'var(--parchment)' }}>{review.user}</span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 12 }}>{review.date}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <StarRating rating={review.rating} size={12} />
                          {review.verified && (
                            <span style={{ fontSize: 10, border: '1px solid rgba(60,179,113,0.3)', color: '#3CB371', padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              Verified Patron
                            </span>
                          )}
                        </div>
                      </div>
                      <p style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontStyle: 'italic', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                        "{review.text}"
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* You May Also Like */}
        {related.length > 0 && (
          <section style={{ marginTop: 100, borderTop: '1px solid var(--border)', paddingTop: 64 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
              <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 24, letterSpacing: '0.12em', color: 'var(--parchment)', fontWeight: 500 }}>You May Also Like</h2>
              <button onClick={() => navigate('/treasury')} style={{ background: 'none', border: '1px solid var(--border)', color: 'var(--text-muted)', fontFamily: 'var(--font-cinzel)', fontSize: 10, letterSpacing: '0.18em', padding: '10px 24px', cursor: 'pointer', textTransform: 'uppercase' }} className="hover-gold">
                View Treasury
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
              {related.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}

      </div>
      
      {/* Styles for hover transitions */}
      <style>{`
        .hover-gold:hover { color: var(--gold) !important; }
        .btn-acquire:hover:not(:disabled) { background: var(--gold-bright) !important; border-color: var(--gold-bright) !important; }
        @media (min-width: 992px) {
          .details-layout-flex { flex-direction: row !important; }
          .gallery-column { flex: 0 0 42% !important; }
          .perfumer-tab-flex { flex-direction: row !important; }
          .arabic-chronicle-column { border-left: 1px solid var(--border) !important; padding-left: 40px !important; margin-top: 0 !important; }
          .reviews-summary-flex { flex-direction: row !important; }
        }
        @media (max-width: 991px) {
          .details-layout-flex { flex-direction: column !important; align-items: center !important; }
          .gallery-column { flex: 1 1 auto !important; width: 100% !important; max-width: 480px !important; }
          .perfumer-tab-flex { flex-direction: column !important; gap: 32px !important; }
          .arabic-chronicle-column { border-left: none !important; padding-left: 0 !important; border-top: 1px solid var(--border) !important; paddingTop: 32px !important; margin-top: 16px !important; }
          .reviews-summary-flex { flex-direction: column !important; gap: 24px !important; }
        }
      `}</style>
    </main>
  );
}
