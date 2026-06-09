import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext';
import { CHAMBERS, INCENSE_ROUTES, FRAGRANCE_TYPES } from '../data/mockData';
import ProductCard from '../components/ProductCard';

/* ─────────────────────────────────────────────────────────
   GOLD DUST PARTICLES
───────────────────────────────────────────────────────── */
function GoldDust() {
  const particles = Array.from({ length: 22 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    duration: `${7 + Math.random() * 8}s`,
    delay: `${Math.random() * 10}s`,
    drift: `${(Math.random() - 0.5) * 80}px`,
    size: `${1 + Math.random() * 2}px`,
  }));
  return (
    <div className="gold-dust" aria-hidden="true">
      {particles.map(p => (
        <div
          key={p.id}
          className="dust-particle"
          style={{
            left: p.left, bottom: 0,
            width: p.size, height: p.size,
            '--duration': p.duration, '--delay': p.delay, '--drift': p.drift,
          }}
        />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   INCENSE SMOKE WISPS
───────────────────────────────────────────────────────── */
function IncenseSmoke() {
  const wisps = [
    { dx: '10px',  sdur: '7s', sdel: '0s',   w: '80px', h: '120px', left: '45%' },
    { dx: '-15px', sdur: '9s', sdel: '1.5s', w: '60px', h: '100px', left: '50%' },
    { dx: '20px',  sdur: '8s', sdel: '3s',   w: '50px', h: '90px',  left: '55%' },
  ];
  return (
    <div className="incense-smoke" aria-hidden="true">
      {wisps.map((w, i) => (
        <div
          key={i}
          className="smoke-wisp"
          style={{ '--dx': w.dx, '--sdur': w.sdur, '--sdel': w.sdel, width: w.w, height: w.h, left: w.left }}
        />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   FRAGRANCE ICONS CAROUSEL
   3 products visible: left (dim), center (hero), right (dim)
   Arrows navigate; clicking center goes to product page
───────────────────────────────────────────────────────── */
function FragranceIconsCarousel({ products }) {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const [animDir, setAnimDir] = useState(null); // 'left' | 'right'
  const len = products.length;

  const go = useCallback((dir) => {
    setAnimDir(dir);
    setTimeout(() => {
      setCurrent(prev => (prev + (dir === 'right' ? 1 : -1) + len) % len);
      setAnimDir(null);
    }, 220);
  }, [len]);

  if (!products.length) return null;

  const prev = (current - 1 + len) % len;
  const next = (current + 1) % len;
  const product = products[current];

  return (
    <section style={{
      position: 'relative',
      padding: '120px 0 100px',
      background: 'var(--obsidian)',
      overflow: 'hidden',
    }}>
      {/* Subtle geo overlay */}
      <div className="geo-overlay" style={{ opacity: 0.5 }} aria-hidden="true" />

      {/* Gold accent line top */}
      <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: 80, height: 1, background: 'linear-gradient(90deg, transparent, var(--gold), transparent)' }} />

      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 70, position: 'relative', zIndex: 2 }}>
        <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.55em', textTransform: 'uppercase', color: 'var(--gold)', display: 'block', marginBottom: 18 }}>
          From the Treasury
        </span>
        <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 'clamp(24px, 4vw, 42px)', fontWeight: 500, color: 'var(--parchment)', letterSpacing: '0.18em', marginBottom: 8 }}>
          Our Fragrance Icons
        </h2>
        <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 22, color: 'var(--gold)', opacity: 0.55, direction: 'rtl' }}>
          أيقونات العطور
        </p>
      </div>

      {/* Carousel stage */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', height: 500, maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>

        {/* LEFT arrow */}
        <button
          onClick={() => go('left')}
          aria-label="Previous"
          style={{
            position: 'absolute',
            left: 16,
            zIndex: 20,
            width: 52, height: 52,
            borderRadius: '50%',
            background: 'rgba(196,155,58,0.08)',
            border: '1px solid var(--border-bright)',
            color: 'var(--gold)',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20,
            transition: 'all 0.25s ease',
            backdropFilter: 'blur(8px)',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(196,155,58,0.22)'; e.currentTarget.style.borderColor = 'var(--gold)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(196,155,58,0.08)'; e.currentTarget.style.borderColor = 'var(--border-bright)'; }}
        >
          ‹
        </button>

        {/* LEFT GHOST PRODUCT */}
        <div
          onClick={() => go('left')}
          style={{
            position: 'absolute',
            left: '5%',
            width: '22%',
            maxWidth: 200,
            opacity: 0.35,
            transform: 'scale(0.75)',
            filter: 'sepia(30%) brightness(0.55)',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            textAlign: 'center',
          }}
        >
          <img
            src={products[prev].image}
            alt={products[prev].name}
            style={{ width: '100%', height: 280, objectFit: 'cover', display: 'block', borderRadius: 2 }}
          />
        </div>

        {/* CENTER PRODUCT — HERO */}
        <div
          onClick={() => navigate(`/product/${product.id}`)}
          style={{
            position: 'relative',
            width: '36%',
            maxWidth: 340,
            cursor: 'pointer',
            zIndex: 10,
            textAlign: 'center',
            transition: 'transform 0.25s ease',
            opacity: animDir ? 0.7 : 1,
            transform: animDir ? `translateX(${animDir === 'right' ? -18 : 18}px)` : 'translateX(0)',
          }}
        >
          {/* Gold ring */}
          <div style={{
            position: 'absolute', inset: -12,
            border: '1px solid rgba(196,155,58,0.2)',
            borderRadius: 4,
            pointerEvents: 'none',
          }} />

          {/* Image */}
          <div style={{
            background: 'radial-gradient(ellipse at center, #1A1000 0%, #080604 100%)',
            padding: '32px 24px 24px',
            border: '1px solid var(--border)',
            boxShadow: '0 0 60px rgba(196,155,58,0.1), 0 40px 80px rgba(0,0,0,0.6)',
          }}>
            <img
              src={product.image}
              alt={product.name}
              style={{ width: '100%', height: 320, objectFit: 'cover', display: 'block', filter: 'sepia(10%) brightness(0.88)' }}
            />
          </div>

          {/* Info */}
          <div style={{ marginTop: 28, padding: '0 8px' }}>
            <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 24, color: 'var(--gold)', direction: 'rtl', marginBottom: 4 }}>
              {product.arabicName}
            </p>
            <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 13, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'var(--parchment)', marginBottom: 10 }}>
              {product.name}
            </p>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontStyle: 'italic', color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: 300, margin: '0 auto 14px' }}>
              {product.description?.slice(0, 90)}...
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.2em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {product.concentration} · {product.heritageYear}
              </span>
            </div>
          </div>

          {/* Hover label */}
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(8,6,4,0)',
            transition: 'background 0.3s ease',
          }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(8,6,4,0.35)';
              e.currentTarget.querySelector('.icon-view-label').style.opacity = '1';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(8,6,4,0)';
              e.currentTarget.querySelector('.icon-view-label').style.opacity = '0';
            }}
          >
            <span className="icon-view-label" style={{
              opacity: 0, transition: 'opacity 0.3s ease',
              fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.35em',
              color: 'var(--gold)', border: '1px solid var(--gold)', padding: '10px 22px',
              background: 'rgba(8,6,4,0.7)', backdropFilter: 'blur(4px)',
            }}>
              View Artifact
            </span>
          </div>
        </div>

        {/* RIGHT GHOST PRODUCT */}
        <div
          onClick={() => go('right')}
          style={{
            position: 'absolute',
            right: '5%',
            width: '22%',
            maxWidth: 200,
            opacity: 0.35,
            transform: 'scale(0.75)',
            filter: 'sepia(30%) brightness(0.55)',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            textAlign: 'center',
          }}
        >
          <img
            src={products[next].image}
            alt={products[next].name}
            style={{ width: '100%', height: 280, objectFit: 'cover', display: 'block', borderRadius: 2 }}
          />
        </div>

        {/* RIGHT arrow */}
        <button
          onClick={() => go('right')}
          aria-label="Next"
          style={{
            position: 'absolute',
            right: 16,
            zIndex: 20,
            width: 52, height: 52,
            borderRadius: '50%',
            background: 'rgba(196,155,58,0.08)',
            border: '1px solid var(--border-bright)',
            color: 'var(--gold)',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20,
            transition: 'all 0.25s ease',
            backdropFilter: 'blur(8px)',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(196,155,58,0.22)'; e.currentTarget.style.borderColor = 'var(--gold)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(196,155,58,0.08)'; e.currentTarget.style.borderColor = 'var(--border-bright)'; }}
        >
          ›
        </button>
      </div>

      {/* Dot indicators */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 40, position: 'relative', zIndex: 2 }}>
        {products.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            style={{
              width: i === current ? 24 : 6,
              height: 6,
              borderRadius: 3,
              background: i === current ? 'var(--gold)' : 'rgba(196,155,58,0.2)',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              padding: 0,
            }}
          />
        ))}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   FRAGRANCE NOTE FILTER
   Select top / heart / base notes → filter products
───────────────────────────────────────────────────────── */
function FragranceNoteFilter({ products, onFiltered }) {
  const navigate = useNavigate();
  const [selectedNotes, setSelectedNotes] = useState({ top: [], heart: [], base: [] });

  // Extract unique notes from all products
  const allTopNotes    = [...new Set(products.flatMap(p => p.topNotes   || []))].sort();
  const allHeartNotes  = [...new Set(products.flatMap(p => p.heartNotes || []))].sort();
  const allBaseNotes   = [...new Set(products.flatMap(p => p.baseNotes  || []))].sort();

  const toggleNote = (tier, note) => {
    setSelectedNotes(prev => ({
      ...prev,
      [tier]: prev[tier].includes(note)
        ? prev[tier].filter(n => n !== note)
        : [...prev[tier], note],
    }));
  };

  const hasFilter = Object.values(selectedNotes).some(arr => arr.length > 0);

  const filtered = hasFilter ? products.filter(p =>
    (selectedNotes.top.length   === 0 || selectedNotes.top.some(n   => p.topNotes?.includes(n)))   &&
    (selectedNotes.heart.length === 0 || selectedNotes.heart.some(n => p.heartNotes?.includes(n))) &&
    (selectedNotes.base.length  === 0 || selectedNotes.base.some(n  => p.baseNotes?.includes(n)))
  ) : [];

  const NoteRow = ({ tier, label, arabicLabel, notes }) => (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 14, direction: 'rtl' }}>
        <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, var(--gold-dim), transparent)' }} />
        <span style={{ fontFamily: 'var(--font-arabic)', fontSize: 16, color: 'var(--gold)', whiteSpace: 'nowrap' }}>{arabicLabel}</span>
        <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.35em', textTransform: 'uppercase', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{label}</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {notes.map(note => {
          const active = selectedNotes[tier].includes(note);
          return (
            <button
              key={note}
              onClick={() => toggleNote(tier, note)}
              style={{
                background: active ? 'var(--gold)' : 'transparent',
                border: `1px solid ${active ? 'var(--gold)' : 'rgba(196,155,58,0.22)'}`,
                color: active ? 'var(--obsidian)' : 'var(--text-muted)',
                fontFamily: 'var(--font-cinzel)',
                fontSize: '9px',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                padding: '8px 16px',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
                borderRadius: 0,
              }}
              onMouseEnter={e => { if (!active) { e.currentTarget.style.borderColor = 'var(--gold)'; e.currentTarget.style.color = 'var(--gold)'; } }}
              onMouseLeave={e => { if (!active) { e.currentTarget.style.borderColor = 'rgba(196,155,58,0.22)'; e.currentTarget.style.color = 'var(--text-muted)'; } }}
            >
              {note}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section style={{
      padding: '100px 32px',
      background: 'var(--obsidian-2)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Arabic watermark */}
      <div aria-hidden="true" style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        fontFamily: 'var(--font-arabic)', fontSize: 240,
        color: 'var(--gold)', opacity: 0.025,
        pointerEvents: 'none', userSelect: 'none', lineHeight: 1, whiteSpace: 'nowrap',
      }}>
        نوتة
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.55em', textTransform: 'uppercase', color: 'var(--gold)', display: 'block', marginBottom: 18 }}>
            Compose Your Scent
          </span>
          <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 'clamp(22px, 3.5vw, 40px)', fontWeight: 500, color: 'var(--parchment)', letterSpacing: '0.12em', marginBottom: 8 }}>
            The Fragrance Manuscript
          </h2>
          <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 20, color: 'var(--gold)', opacity: 0.55, direction: 'rtl', marginBottom: 20 }}>
            اختر نوتاتك العطرية
          </p>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontStyle: 'italic', color: 'var(--text-muted)', maxWidth: 500, margin: '0 auto' }}>
            Select from the top, heart, and base notes to reveal the artifacts that match your soul.
          </p>
        </div>

        {/* Note tiers */}
        <NoteRow tier="top"   label="Top Notes"   arabicLabel="النوتة الأولى"   notes={allTopNotes} />
        <NoteRow tier="heart" label="Heart Notes"  arabicLabel="نوتة القلب"      notes={allHeartNotes} />
        <NoteRow tier="base"  label="Base Notes"   arabicLabel="النوتة الأساسية" notes={allBaseNotes} />

        {/* Clear */}
        {hasFilter && (
          <div style={{ textAlign: 'center', marginTop: 8, marginBottom: 40 }}>
            <button
              onClick={() => setSelectedNotes({ top: [], heart: [], base: [] })}
              style={{ background: 'none', border: 'none', fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.25em', color: 'var(--text-muted)', cursor: 'pointer', textTransform: 'uppercase', textDecoration: 'underline' }}
            >
              Clear All Selections
            </button>
          </div>
        )}

        {/* Filtered results */}
        {hasFilter && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 8 }}>
                <div style={{ width: 40, height: 1, background: 'linear-gradient(90deg, transparent, var(--gold))' }} />
                <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.35em', color: 'var(--gold)', textTransform: 'uppercase' }}>
                  {filtered.length} Artifact{filtered.length !== 1 ? 's' : ''} Revealed
                </span>
                <div style={{ width: 40, height: 1, background: 'linear-gradient(90deg, var(--gold), transparent)' }} />
              </div>
            </div>

            {filtered.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 2 }}>
                {filtered.map(p => (
                  <div key={p.id} onClick={() => navigate(`/product/${p.id}`)} style={{ cursor: 'pointer' }}>
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontStyle: 'italic', color: 'var(--text-muted)' }}>
                  No artifacts match this precise combination of notes.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   INCENSE ROUTE MAP
───────────────────────────────────────────────────────── */
function IncenseRouteMap() {
  const [activeNode, setActiveNode] = useState(null);
  const activeRoute = INCENSE_ROUTES.find(r => r.id === activeNode);

  return (
    <section className="route-section">
      <div className="container">
        <div className="section-header reveal">
          <span className="section-eyebrow">The Ancient Trade Network</span>
          <h2 className="section-title">The Incense Routes</h2>
          <div className="ornament" style={{ marginTop: 16, marginBottom: 12 }}>
            <div className="ornament-diamond" />
          </div>
          <p className="section-arabic">طرق البخور القديمة</p>
        </div>

        <div className="route-map-container">
          <div className="route-map">
            <div className="route-map-bg" aria-hidden="true" />
            <svg
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 5, pointerEvents: 'none' }}
              viewBox="0 0 100 56" preserveAspectRatio="none"
            >
              {[
                [42, 58, 55, 45], [55, 45, 60, 38], [55, 45, 72, 52], [72, 52, 85, 58], [60, 38, 72, 52],
              ].map(([x1, y1, x2, y2], i) => (
                <line
                  key={i}
                  x1={`${x1}%`} y1={`${y1}%`} x2={`${x2}%`} y2={`${y2}%`}
                  stroke="#C49B3A" strokeWidth="0.3" strokeDasharray="1,1" opacity="0.4"
                >
                  <animate attributeName="stroke-dashoffset" from="2" to="0" dur={`${3 + i * 0.5}s`} repeatCount="indefinite" />
                </line>
              ))}
              {[42, 55, 60, 72, 85].map((x, i) => {
                const ys = [58, 45, 38, 52, 58];
                return (
                  <circle key={i} cx={`${x}%`} cy={`${ys[i]}%`} r="0.6" fill="#C49B3A" opacity="0.7">
                    <animate attributeName="opacity" values="0.3;1;0.3" dur={`${2 + i * 0.3}s`} repeatCount="indefinite" />
                  </circle>
                );
              })}
            </svg>

            {INCENSE_ROUTES.map(route => (
              <div
                key={route.id}
                className="route-node"
                style={{ left: `${route.x}%`, top: `${route.y}%` }}
                onClick={() => setActiveNode(route.id === activeNode ? null : route.id)}
              >
                <div className="route-node-pulse" />
                <div className="route-node-dot" style={{ background: activeNode === route.id ? '#E8C06A' : undefined }} />
                <div className="route-node-label">
                  <span className="route-region">{route.region}</span>
                  <span className="route-ingredient">{route.arabicIngredient}</span>
                  <span className="route-en-ingredient">{route.ingredient}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="route-detail-panel">
            {activeRoute ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, direction: 'rtl' }}>
                  <span className="section-eyebrow" style={{ marginBottom: 0 }}>{activeRoute.region}</span>
                  <span style={{ fontFamily: 'var(--font-arabic)', fontSize: 28, color: 'var(--gold)' }}>{activeRoute.arabic}</span>
                </div>
                <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 16, color: 'var(--gold)', letterSpacing: '0.15em', marginBottom: 12 }}>
                  {activeRoute.ingredient} · {activeRoute.arabicIngredient}
                </p>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontStyle: 'italic', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                  {activeRoute.description}
                </p>
              </div>
            ) : (
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontStyle: 'italic', color: 'var(--text-muted)', textAlign: 'center', paddingTop: 16 }}>
                Select a region to reveal its ancient fragrance secret.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   HOMEPAGE
───────────────────────────────────────────────────────── */
export default function HomePage() {
  const { products } = useProducts();
  const navigate = useNavigate();
  const revealRefs = useRef([]);
  const isAdmin = (() => { try { const u = JSON.parse(localStorage.getItem('alfaras-user') || 'null'); return u && u.isAdmin; } catch { return false; } })();

  const newArrivals = products.filter(p => p.isNew).concat(products.slice(0, 4)).slice(0, 4);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
      { threshold: 0.08 }
    );
    const els = document.querySelectorAll('.reveal');
    els.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <main>
      {/* ══════════════════════════════════════════════
          SCENE 1 — THE PALACE GATE
          (background image + all existing effects preserved)
      ══════════════════════════════════════════════ */}
      <section className="palace-gate" id="palace-gate">

        {/* ── Translucent hero background image (banner.png from assets) ── */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 0,
            backgroundImage: `url('/api/image.php?path=banner.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            opacity: 0.65,
            filter: 'sepia(10%) brightness(0.75) contrast(1.1)',
          }}
        />
        {/* Dark radial vignette on top of image */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute', inset: 0, zIndex: 1,
            background: 'radial-gradient(ellipse 80% 80% at 50% 60%, rgba(26,18,0,0.25) 0%, rgba(8,6,4,0.65) 65%, rgba(3,2,0,0.85) 100%)',
          }}
        />

        {/* Existing background effects (lantern glow, geo overlay) */}
        <div className="palace-gate-bg" style={{ zIndex: 2 }}>
          <div className="lantern-glow lantern-top-left" />
          <div className="lantern-glow lantern-top-right" />
          <div className="lantern-glow lantern-bottom" />
          <div className="geo-overlay" />
        </div>

        {/* Gold dust & smoke */}
        <GoldDust />
        <IncenseSmoke />

        {/* Palace content — UNCHANGED */}
        <div className="palace-content">
          <p className="palace-established">Established · 743 AH · Guardians of Arabian Fragrance</p>
          <h1 className="palace-arabic-title">الفرس</h1>
          <div className="palace-divider">
            <div className="palace-divider-gem" />
            <div className="palace-divider-gem" style={{ opacity: 0.5 }} />
            <div className="palace-divider-gem" style={{ opacity: 0.25 }} />
          </div>
          <p className="palace-en-title">A L F A R A S</p>
          <p className="palace-tagline">"A Fragrance Treasury Lost to Time"</p>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
            {!isAdmin && <Link to="/treasury" className="btn-seal btn-seal-dark">Enter The Treasury</Link>}
            <button
              type="button"
              className="btn-seal btn-seal-ghost"
              onClick={() => document.getElementById('manuscript-section')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Our Heritage
            </button>
            {isAdmin && (
              <Link to="/admin" className="btn-seal btn-seal-dark">Royal Dashboard</Link>
            )}
          </div>

          <p style={{
            fontFamily: 'var(--font-arabic)', fontSize: 'clamp(14px, 2vw, 20px)',
            color: 'var(--text-muted)', marginTop: 48, letterSpacing: 0,
            direction: 'rtl', opacity: 0, animation: 'fadeInUp 1s 2.8s ease forwards',
          }}>
            بيت العطور العربية العتيقة
          </p>
        </div>

        <div className="palace-scroll-indicator">Descend</div>
      </section>

      {/* ══════════════════════════════════════════════
          SCENE 2 — THE ANCIENT MANUSCRIPT
      ══════════════════════════════════════════════ */}
      <section className="manuscript-section" id="manuscript-section">
        <div className="container">
          <div className="manuscript-paper reveal">
            <div className="manuscript-corner manuscript-corner-tl" />
            <div className="manuscript-corner manuscript-corner-tr" />
            <div className="manuscript-corner manuscript-corner-bl" />
            <div className="manuscript-corner manuscript-corner-br" />
            <p className="manuscript-eyebrow">The Chronicle of ALFARAS</p>
            <p className="manuscript-text">
              From the deserts of Arabia,<br />
              where frankincense once travelled<br />
              through forgotten kingdoms...<br /><br />
              <em>ALFARAS</em> was not founded.<br />
              It was inherited.<br /><br />
              From perfumers who served sultans.<br />
              From caravans that crossed the Empty Quarter.<br />
              From formulas sealed in copper and buried in palace vaults.
            </p>
            <p className="manuscript-arabic">
              من صحاري الجزيرة العربية،<br />
              حيث سافر اللبان عبر ممالك منسية...<br />
              الفرس لم تُأسَّس — بل وُرِثت.
            </p>
            <div className="manuscript-seal">
              <div className="wax-seal" />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          FRAGRANCE ICONS CAROUSEL (NEW)
          — Before the chambers grid
      ══════════════════════════════════════════════ */}
      {products.length > 0 && <FragranceIconsCarousel products={products} />}

      {/* ══════════════════════════════════════════════
          SCENE 3 — THE TREASURY (CHAMBERS)
      ══════════════════════════════════════════════ */}
      <section className="chambers-section">
        <div className="section-header reveal container">
          <span className="section-eyebrow">The Five Sacred Chambers</span>
          <h2 className="section-title">Enter the Treasury</h2>
          <div className="ornament" style={{ marginTop: 16, marginBottom: 12 }}>
            <div className="ornament-diamond" />
          </div>
          <p className="section-arabic">خزانة الفرس</p>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontStyle: 'italic', color: 'var(--text-muted)', maxWidth: 560, margin: '16px auto 0' }}>
            Each chamber guards a different dynasty of scent. Enter freely. Leave changed.
          </p>
        </div>

        <div className="chambers-grid">
          {CHAMBERS.map((chamber, i) => (
            <div
              key={chamber.id}
              className="chamber-card reveal"
              style={{ transitionDelay: `${i * 80}ms` }}
              onClick={() => navigate(`/treasury?chamber=${chamber.id}`)}
            >
              <img
                className="chamber-bg-img"
                src={[
                  'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=1200&fit=crop',
                  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&h=1200&fit=crop',
                  'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800&h=1200&fit=crop',
                  'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&h=1200&fit=crop',
                  'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=800&h=1200&fit=crop',
                ][i]}
                alt={chamber.name}
              />
              <span className="chamber-icon">{chamber.icon}</span>
              <div className="chamber-content">
                <span className="chamber-arabic">{chamber.arabic}</span>
                <span className="chamber-name">{chamber.name}</span>
                <span className="chamber-desc">{chamber.description}</span>
                <span className="chamber-enter">Enter Chamber</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          FRAGRANCE NOTE FILTER (NEW)
      ══════════════════════════════════════════════ */}
      {products.length > 0 && <FragranceNoteFilter products={products} />}

      {/* ══════════════════════════════════════════════
          THE INCENSE ROUTE MAP
      ══════════════════════════════════════════════ */}
      <IncenseRouteMap />

      {/* ══════════════════════════════════════════════
          NEW ARRIVALS — RECOVERED ARTIFACTS
      ══════════════════════════════════════════════ */}
      <section className="section-pad" style={{ background: 'var(--obsidian-2)' }}>
        <div className="container">
          <div className="section-header reveal">
            <span className="section-eyebrow">Recently Recovered</span>
            <h2 className="section-title">New Additions to the Treasury</h2>
            <div className="ornament" style={{ marginTop: 16, marginBottom: 12 }}>
              <div className="ornament-diamond" />
            </div>
            <p className="section-arabic">إضافات جديدة إلى الخزانة</p>
          </div>

          <div className="artifact-grid" style={{ marginTop: 0 }}>
            {newArrivals.map((product, i) => (
              <div key={product.id} className="reveal" style={{ transitionDelay: `${i * 80}ms` }}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 64 }}>
            <Link to="/treasury" className="btn-seal">View All Artifacts</Link>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          THE OATH — BRAND STATEMENT
      ══════════════════════════════════════════════ */}
      <section style={{
        position: 'relative', padding: '160px 32px',
        background: 'radial-gradient(ellipse at center, #1A1200 0%, var(--obsidian) 70%)',
        textAlign: 'center', overflow: 'hidden',
      }}>
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-arabic)', fontSize: 'clamp(120px, 25vw, 320px)',
          color: 'var(--gold)', opacity: 0.04, pointerEvents: 'none', lineHeight: 1, userSelect: 'none',
        }}>
          الفرس
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <span className="section-eyebrow" style={{ display: 'block', marginBottom: 24 }}>The Oath of ALFARAS</span>
          <p style={{
            fontFamily: 'var(--font-display)', fontSize: 'clamp(22px, 3vw, 42px)',
            fontStyle: 'italic', color: 'var(--parchment)', lineHeight: 1.7,
            maxWidth: 780, margin: '0 auto 24px',
          }}>
            "We do not sell perfume.<br />
            We recover what was lost.<br />
            We restore what was forgotten.<br />
            We return what was taken from the world."
          </p>
          <p style={{
            fontFamily: 'var(--font-arabic)', fontSize: 'clamp(16px, 2vw, 22px)',
            color: 'var(--gold)', opacity: 0.7, direction: 'rtl', marginTop: 32, marginBottom: 56,
          }}>
            لا نبيع العطور — نستعيد ما ضاع، ونُعيد ما نُسي.
          </p>
          <Link to="/quiz" className="btn-seal" style={{ marginTop: 0 }}>
            Find Your Ancestral Scent
          </Link>
        </div>
      </section>
    </main>
  );
}
