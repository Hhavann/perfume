import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import CartDrawer from './CartDrawer';
import ThemeToggle from './ThemeToggle';
import { api } from '../services/api';

const NAV_LINKS = [
  { label: 'The Palace',        path: '/' },
  { label: 'The Treasury',      path: '/treasury' },
  { label: 'The Heritage',      path: '/#manuscript-section' },
  { label: 'The Caravan',       path: '/treasury?type=bakhoor' },
  { label: 'Royal Atelier',     path: '/quiz' },
];

export default function Navbar() {
  const { products } = useProducts();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [collections, setCollections] = useState([]);
  const { cartCount } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    async function loadCollections() {
      try {
        const data = await api.getCollections();
        if (data && data.success && Array.isArray(data.collections)) {
          setCollections(data.collections);
        }
      } catch (err) {
        console.error('Failed to load collections for Navbar:', err);
      }
    }
    loadCollections();
  }, []);

  useEffect(() => {
    const loadUser = () => {
      try { setUser(JSON.parse(localStorage.getItem('alfaras-user') || 'null')); }
      catch { setUser(null); }
    };
    loadUser();
    window.addEventListener('alfaras-auth', loadUser);
    window.addEventListener('storage', loadUser);
    return () => {
      window.removeEventListener('alfaras-auth', loadUser);
      window.removeEventListener('storage', loadUser);
    };
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem('alfaras-user');
    window.dispatchEvent(new Event('alfaras-auth'));
    setUser(null);
    setMenuOpen(false);
    navigate('/login');
  };

  const searchResults = searchQuery.length > 1
    ? products.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.arabicName?.includes(searchQuery) ||
        p.chamber?.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 6)
    : [];

  return (
    <>
      {/* Announcement Bar */}
      <div className="announcement-bar">
        <div className="marquee-track">
          {[
            '✦ الفرس — بيت العطور العربية العتيقة منذ ٧٤٣ هجرية',
            '✦ Established 743 AH · The Last House of Arabian Perfumery',
            '✦ شحن مجاني لجميع الطلبات داخل الهند · Free Shipping Across India',
            '✦ Every formula recovered from royal vaults — never commercially altered',
            '✦ العطر ليس تجارة — إنه إرث · Perfume is not commerce — it is inheritance',
            '✦ Pure Attar · Royal Oud · Taif Rose · Ancient Amber · Sacred Musk',
            '✦ كل قطعة أثرية وُثِّقت من طرق البخور القديمة · Each artifact traced to the ancient incense routes',
            '✦ Custodians of the Lost Arabian Fragrance Treasury · حُرَّاس خزانة العطور المفقودة',
            '✦ الفرس — بيت العطور العربية العتيقة منذ ٧٤٣ هجرية',
            '✦ Established 743 AH · The Last House of Arabian Perfumery',
            '✦ شحن مجاني لجميع الطلبات داخل الهند · Free Shipping Across India',
            '✦ Every formula recovered from royal vaults — never commercially altered',
            '✦ العطر ليس تجارة — إنه إرث · Perfume is not commerce — it is inheritance',
            '✦ Pure Attar · Royal Oud · Taif Rose · Ancient Amber · Sacred Musk',
            '✦ كل قطعة أثرية وُثِّقت من طرق البخور القديمة · Each artifact traced to the ancient incense routes',
            '✦ Custodians of the Lost Arabian Fragrance Treasury · حُرَّاس خزانة العطور المفقودة',
          ].map((text, i) => <span key={i}>{text}</span>)}
        </div>
      </div>

      {/* Navbar */}
      <nav className={`navbar${scrolled ? ' scrolled' : ''}`} style={{
        borderBottomColor: scrolled ? 'var(--border-bright)' : 'var(--border)',
      }}>
        <div className="navbar-inner">
          {/* Right side (RTL: start) — icons */}
          <div className="flex items-center gap-1">
            {/* Hamburger */}
            <button
              id="nav-hamburger"
              className="nav-icon-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <line x1="2" y1="5" x2="18" y2="5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="2" y1="10" x2="18" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="2" y1="15" x2="14" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          {/* Center — wordmark */}
          <Link to="/" className="wordmark">
            <span>ALFARAS</span>
            <span className="wordmark-arabic">الفرس</span>
          </Link>

          {/* Left side (RTL: end) — utility icons */}
          <div className="flex items-center gap-1">
            <button
              id="nav-search"
              className="nav-icon-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="7.5" cy="7.5" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
                <line x1="11.5" y1="11.5" x2="16" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>

            <Link to={user ? '/profile' : '/login'} id="nav-profile" className="nav-icon-btn" aria-label="Account">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="6" r="3.5" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M2 16c0-3.866 3.134-7 7-7s7 3.134 7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </Link>

            <ThemeToggle />

            {!user?.isAdmin && (
              <button
                id="nav-cart"
                className="nav-icon-btn"
                onClick={() => setCartOpen(true)}
                aria-label="Cart"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M1 1h2l2.4 9.6A2 2 0 0 0 7.4 12H14a2 2 0 0 0 1.94-1.51L17 5H4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="7.5" cy="15.5" r="1" fill="currentColor"/>
                  <circle cx="13.5" cy="15.5" r="1" fill="currentColor"/>
                </svg>
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </button>
            )}
          </div>
        </div>

        {/* Desktop nav links */}
        <div style={{ borderTop: '1px solid var(--border)', display: 'none' }} className="md:block">
          <ul
            className="nav-links"
            style={{ maxWidth: 1440, margin: '0 auto', padding: '0 32px', height: 44, display: 'flex', justifyContent: 'center', alignItems: 'center' }}
          >
            {NAV_LINKS.map(link => (
              <li key={link.path}>
                <Link to={link.path} style={{ fontSize: '9px' }}>{link.label}</Link>
              </li>
            ))}
            {collections.length > 0 && (
              <li className="relative group" style={{ height: '100%', display: 'flex', alignItems: 'center', marginLeft: 16 }}>
                <span style={{ fontSize: '9px', fontFamily: 'var(--font-cinzel)', letterSpacing: '0.22em', textTransform: 'uppercase', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  Collections <span style={{ fontSize: '7px' }}>▼</span>
                </span>
                <div className="absolute top-[44px] left-1/2 -translate-x-1/2 hidden group-hover:block z-[200] pt-1">
                  <ul style={{ background: 'var(--obsidian-2)', border: '1px solid var(--border)', padding: '8px 0', minWidth: '220px', listStyle: 'none', boxShadow: 'var(--shadow-deep)', margin: 0 }}>
                    {collections.map(col => (
                      <li key={col.slug}>
                        <Link
                          to={`/collection/${col.slug}`}
                          style={{
                            display: 'block',
                            padding: '10px 20px',
                            fontSize: '9px',
                            fontFamily: 'var(--font-cinzel)',
                            letterSpacing: '0.15em',
                            textTransform: 'uppercase',
                            color: 'var(--text-secondary)',
                            textDecoration: 'none',
                            textAlign: 'center',
                            transition: 'all 0.2s'
                          }}
                          className="hover:text-gold hover:bg-obsidian-3"
                        >
                          {col.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            )}
          </ul>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div className={`mobile-menu-overlay ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)} />

      {/* Mobile Menu Drawer */}
      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`}>
        <div className="flex items-center justify-between p-6 border-b">
          <button className="nav-icon-btn" onClick={() => setMenuOpen(false)} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <line x1="2" y1="2" x2="16" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <line x1="16" y1="2" x2="2" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
            <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 16, color: 'var(--gold)', letterSpacing: '0.3em' }}>ALFARAS</span>
            <span style={{ fontFamily: 'var(--font-arabic)', fontSize: 12, color: 'var(--text-secondary)' }}>الفرس</span>
          </div>
        </div>

        {/* Ornament */}
        <div style={{ padding: '0 24px 8px', borderBottom: '1px solid var(--border)' }}>
          <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '8px', letterSpacing: '0.4em', color: 'var(--gold)', textTransform: 'uppercase', textAlign: 'center', padding: '16px 0' }}>
            Established 743 AH
          </p>
        </div>

        <div style={{ padding: '8px 0' }}>
          {NAV_LINKS.map(link => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMenuOpen(false)}
              style={{
                display: 'block',
                padding: '16px 28px',
                fontFamily: 'var(--font-cinzel)',
                fontSize: '10px',
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                color: 'var(--text-secondary)',
                textDecoration: 'none',
                borderBottom: '1px solid var(--border)',
                transition: 'color 0.2s ease',
              }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--gold)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {collections.length > 0 && (
          <div style={{ borderBottom: '1px solid var(--border)', padding: '8px 0' }}>
            <p style={{
              fontFamily: 'var(--font-cinzel)',
              fontSize: '8px',
              letterSpacing: '0.3em',
              color: 'var(--gold)',
              textTransform: 'uppercase',
              padding: '8px 28px',
              margin: 0
            }}>
              Collections
            </p>
            {collections.map(col => (
              <Link
                key={col.slug}
                to={`/collection/${col.slug}`}
                onClick={() => setMenuOpen(false)}
                style={{
                  display: 'block',
                  padding: '10px 36px',
                  fontFamily: 'var(--font-cinzel)',
                  fontSize: '9px',
                  letterSpacing: '0.25em',
                  textTransform: 'uppercase',
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--gold)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
              >
                ✦ {col.name}
              </Link>
            ))}
          </div>
        )}

        <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {user ? (
            <>
              <Link to="/profile" onClick={() => setMenuOpen(false)} className="btn-seal btn-seal-dark" style={{ textAlign: 'center', display: 'block' }}>My Profile</Link>
              <button type="button" onClick={handleSignOut} className="btn-seal btn-seal-ghost" style={{ width: '100%' }}>Sign Out</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-seal btn-seal-dark" style={{ textAlign: 'center', display: 'block' }}>Enter</Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-seal btn-seal-ghost" style={{ textAlign: 'center', display: 'block' }}>Create Account</Link>
            </>
          )}
        </div>
      </div>

      {/* Search Overlay */}
      <div
        className={`search-overlay ${searchOpen ? 'open' : ''}`}
        onClick={e => { if (e.target === e.currentTarget) setSearchOpen(false); }}
      >
        <div className="search-box" style={{ width: '100%', maxWidth: 640, margin: '0 24px' }}>
          <div className="flex items-center p-4 border-b">
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" style={{ color: 'var(--gold)', flexShrink: 0, marginLeft: 12 }}>
              <circle cx="7.5" cy="7.5" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
              <line x1="11.5" y1="11.5" x2="16" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <input
              autoFocus
              type="text"
              placeholder="Search the treasury — ابحث في الخزانة"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && searchQuery) {
                  navigate(`/treasury?q=${searchQuery}`);
                  setSearchOpen(false);
                  setSearchQuery('');
                }
                if (e.key === 'Escape') setSearchOpen(false);
              }}
              style={{
                flex: 1,
                background: 'transparent',
                outline: 'none',
                fontFamily: 'var(--font-display)',
                fontSize: 16,
                color: 'var(--text-primary)',
                border: 'none',
                padding: '0 16px',
                direction: 'auto',
              }}
            />
            <button className="nav-icon-btn" onClick={() => setSearchOpen(false)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <line x1="1" y1="1" x2="13" y2="13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="13" y1="1" x2="1" y2="13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          {searchResults.length > 0 && (
            <div style={{ padding: 8 }}>
              {searchResults.map(product => (
                <button
                  key={product.id}
                  onClick={() => { navigate(`/product/${product.id}`); setSearchOpen(false); setSearchQuery(''); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: 14,
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    borderBottom: '1px solid var(--border)',
                    direction: 'rtl',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(196,155,58,0.05)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <img src={product.image} alt={product.name} style={{ width: 40, height: 52, objectFit: 'cover', opacity: 0.8 }} />
                  <div style={{ flex: 1, textAlign: 'right' }}>
                    <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 18, color: 'var(--gold)', marginBottom: 2 }}>{product.arabicName}</p>
                    <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 11, color: 'var(--text-secondary)', letterSpacing: '0.15em' }}>{product.name}</p>
                    <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.2em', marginTop: 2 }}>{product.artifactCode}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {searchQuery.length > 1 && searchResults.length === 0 && (
            <div style={{ padding: '32px 24px', textAlign: 'center' }}>
              <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', color: 'var(--text-muted)', fontSize: 15 }}>
                No artifacts found for "{searchQuery}"
              </p>
            </div>
          )}
        </div>
      </div>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
