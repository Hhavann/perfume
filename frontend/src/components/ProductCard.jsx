import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/mockData';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  if (!product) return null;

  const isOutOfStock = (product.sizes && Array.isArray(product.sizes) && product.sizes.length > 0)
    ? product.sizes.every(s => (parseInt(s.stock) || 0) <= 0 || !!s.outOfStock)
    : (product.stock <= 0);

  const user = JSON.parse(localStorage.getItem('alfaras-user') || 'null');
  const isAdmin = user && user.isAdmin;

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (isOutOfStock || isAdmin) return;
    // Fallback if no sizes array
    const defaultSize = product.sizes?.[0] || { ml: 50, price: product.price, mrp: product.mrp };
    addToCart(product, defaultSize);
  };

  const discountPercent = product.mrp > product.price 
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;

  return (
    <div
      className="artifact-card"
      onClick={() => navigate(`/product/${product.id}`)}
      style={{ cursor: 'pointer', position: 'relative', opacity: isOutOfStock ? 0.75 : 1 }}
    >
      {/* Image */}
      <div className="artifact-image-wrap" style={{ position: 'relative' }}>
        <img
          src={product.image}
          alt={product.name}
          className="artifact-image"
          onError={e => { e.target.onerror = null; e.target.src = '/pink-bottle.png'; }}
          style={{ filter: isOutOfStock ? 'grayscale(80%) sepia(20%) brightness(0.7)' : 'sepia(10%) brightness(0.9)' }}
        />
        <div className="artifact-smoke-overlay" />

        {/* Artifact code top-left */}
        <span className="artifact-code">{product.artifactCode}</span>

        {/* Out of Stock Overlay / Badge */}
        {isOutOfStock ? (
          <span 
            className="artifact-limited-badge" 
            style={{ background: '#EF4444', border: '1px solid #EF4444', color: '#FFF' }}
          >
            Out of Stock
          </span>
        ) : product.isLimited ? (
          <span className="artifact-limited-badge">Limited</span>
        ) : product.isNew ? (
          <span
            className="artifact-limited-badge"
            style={{ background: 'transparent', border: '1px solid var(--gold)', color: 'var(--gold)' }}
          >
            Recovered
          </span>
        ) : null}

        {/* Discount Badge */}
        {!isOutOfStock && discountPercent > 0 && (
          <span
            style={{
              position: 'absolute',
              bottom: 12,
              right: 12,
              background: 'rgba(196,155,58,0.9)',
              color: 'var(--obsidian)',
              fontFamily: 'var(--font-cinzel)',
              fontSize: '9px',
              fontWeight: 600,
              letterSpacing: '0.1em',
              padding: '4px 8px',
              borderRadius: 2,
              zIndex: 12
            }}
          >
            {discountPercent}% OFF
          </span>
        )}

        {/* Hover overlay — enter button */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(8,6,4,0.6)',
            opacity: 0,
            transition: 'opacity 0.3s ease',
            zIndex: 10,
          }}
          className="artifact-card-overlay"
        >
          <span style={{
            fontFamily: 'var(--font-cinzel)',
            fontSize: '9px',
            letterSpacing: '0.35em',
            color: 'var(--gold)',
            textTransform: 'uppercase',
            border: '1px solid var(--gold)',
            padding: '10px 20px',
          }}>
            View Artifact
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="artifact-body">
        {/* Arabic name */}
        <p className="artifact-arabic-name">{product.arabicName}</p>
        {/* English name */}
        <p className="artifact-en-name">{product.name}</p>
        {/* Subtitle */}
        <p className="artifact-subtitle">{product.subtitle}</p>

        {/* Notes preview */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {product.topNotes?.slice(0, 2).map(note => (
            <span
              key={note}
              style={{
                fontFamily: 'var(--font-cinzel)',
                fontSize: '8px',
                letterSpacing: '0.15em',
                color: 'var(--text-muted)',
                border: '1px solid var(--border)',
                padding: '3px 8px',
                textTransform: 'uppercase',
              }}
            >
              {note}
            </span>
          ))}
        </div>

        {/* Meta row */}
        <div className="artifact-meta">
          <div>
            {/* MRP struck through first, then sale price, then discount badge */}
            {discountPercent > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ textDecoration: 'line-through', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-cinzel)', letterSpacing: '0.05em' }}>
                  {formatPrice(product.mrp)}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <p className="artifact-price" style={{ color: 'var(--gold)' }}>{formatPrice(product.price)}</p>
                  <span style={{
                    background: 'var(--gold)',
                    color: 'var(--obsidian)',
                    fontFamily: 'var(--font-cinzel)',
                    fontSize: '8px',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    padding: '2px 6px',
                    borderRadius: 2,
                  }}>
                    {discountPercent}% OFF
                  </span>
                </div>
              </div>
            ) : (
              <p className="artifact-price" style={{ color: 'var(--gold)' }}>{formatPrice(product.price)}</p>
            )}
            <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '8px', letterSpacing: '0.1em', color: 'var(--text-muted)', marginTop: 2 }}>
              {product.concentration}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p className="artifact-heritage">{product.heritageYear}</p>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontStyle: 'italic', color: 'var(--text-muted)', marginTop: 2 }}>
              {product.originRegion}
            </p>
          </div>
        </div>

        {/* Add to cart — discreet */}
        {!isAdmin && (
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            style={{
              marginTop: 16,
              width: '100%',
              background: 'transparent',
              border: `1px solid ${isOutOfStock ? 'var(--border)' : 'var(--border)'}`,
              color: isOutOfStock ? 'var(--text-muted)' : 'var(--text-muted)',
              fontFamily: 'var(--font-cinzel)',
              fontSize: '9px',
              letterSpacing: '0.3em',
              textTransform: 'uppercase',
              padding: '10px',
              cursor: isOutOfStock ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              opacity: isOutOfStock ? 0.5 : 1
            }}
            onMouseEnter={e => {
              if (isOutOfStock) return;
              e.currentTarget.style.borderColor = 'var(--gold)';
              e.currentTarget.style.color = 'var(--gold)';
              e.currentTarget.style.background = 'rgba(196,155,58,0.05)';
            }}
            onMouseLeave={e => {
              if (isOutOfStock) return;
              e.currentTarget.style.borderColor = 'var(--border)';
              e.currentTarget.style.color = 'var(--text-muted)';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            {isOutOfStock ? 'Out of Stock' : 'Acquire This Artifact'}
          </button>
        )}
      </div>

      <style>{`
        .artifact-card:hover .artifact-card-overlay { opacity: 1 !important; }
      `}</style>
    </div>
  );
}
