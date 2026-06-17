import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext';
import { CHAMBERS } from '../data/mockData';
import ProductCard from '../components/ProductCard';
import { decodeDisplayText } from '../utils/textUtils';

export default function ShopPage() {
  const { products, loading } = useProducts();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  
  // Advanced Filter states
  const [selectedFamilies, setSelectedFamilies] = useState([]);
  const [selectedTopNotes, setSelectedTopNotes] = useState([]);
  const [selectedHeartNotes, setSelectedHeartNotes] = useState([]);
  const [selectedBaseNotes, setSelectedBaseNotes] = useState([]);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const chamberParam = searchParams.get('chamber');
  const typeParam = searchParams.get('type');
  const queryParam = searchParams.get('q');

  useEffect(() => {
    if (chamberParam) setActiveFilter(chamberParam);
    else if (typeParam) setActiveFilter(typeParam);
    else setActiveFilter('all');
  }, [chamberParam, typeParam]);

  // Extract unique options dynamically from products to ensure single source of truth
  const scentFamilies = Array.from(new Set(products.flatMap(p => 
    p.scent_family ? decodeDisplayText(p.scent_family).split(',').map(s => s.trim()) : []
  ))).filter(Boolean).sort();

  const topNotesList = Array.from(new Set(products.flatMap(p => 
    Array.isArray(p.topNotes) ? p.topNotes : []
  ))).filter(Boolean).sort();

  const heartNotesList = Array.from(new Set(products.flatMap(p => 
    Array.isArray(p.heartNotes) ? p.heartNotes : (p.heartNotes ? [p.heartNotes] : [])
  ))).filter(Boolean).sort();

  const baseNotesList = Array.from(new Set(products.flatMap(p => 
    Array.isArray(p.baseNotes) ? p.baseNotes : []
  ))).filter(Boolean).sort();

  // Reset advanced filters
  const clearAllFilters = () => {
    setSelectedFamilies([]);
    setSelectedTopNotes([]);
    setSelectedHeartNotes([]);
    setSelectedBaseNotes([]);
  };

  const toggleFilter = (list, setList, item) => {
    if (list.includes(item)) {
      setList(list.filter(x => x !== item));
    } else {
      setList([...list, item]);
    }
  };

  // Perform multi-category concurrent filtering
  const filtered = products.filter(p => {
    // 1. Search Query Filter
    if (queryParam) {
      const q = queryParam.toLowerCase();
      const matchesSearch = p.name.toLowerCase().includes(q) || 
                            p.arabicName?.includes(queryParam) || 
                            p.chamber?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
    }
    
    // 2. Chamber/ChamberId Filter (Horizontal Buttons at Top)
    if (activeFilter !== 'all') {
      const matchesChamber = p.chamberId === activeFilter || p.chamber === activeFilter || p.fragranceType === activeFilter;
      if (!matchesChamber) return false;
    }

    // 3. Scent Family Filter (Multi-select OR logic within category)
    if (selectedFamilies.length > 0) {
      const pFamilies = p.scent_family ? decodeDisplayText(p.scent_family).split(',').map(s => s.trim().toLowerCase()) : [];
      const hasFamilyMatch = selectedFamilies.some(family => pFamilies.includes(family.toLowerCase()));
      if (!hasFamilyMatch) return false;
    }

    // 4. Top Notes Filter (Multi-select OR logic within category)
    if (selectedTopNotes.length > 0) {
      const pTopNotes = Array.isArray(p.topNotes) ? p.topNotes.map(n => n.toLowerCase()) : [];
      const hasTopNoteMatch = selectedTopNotes.some(note => pTopNotes.includes(note.toLowerCase()));
      if (!hasTopNoteMatch) return false;
    }

    // 5. Heart Notes Filter (Multi-select OR logic within category)
    if (selectedHeartNotes.length > 0) {
      const pHeartNotes = Array.isArray(p.heartNotes) ? p.heartNotes.map(n => n.toLowerCase()) : [];
      const hasHeartNoteMatch = selectedHeartNotes.some(note => pHeartNotes.includes(note.toLowerCase()));
      if (!hasHeartNoteMatch) return false;
    }

    // 6. Base Notes Filter (Multi-select OR logic within category)
    if (selectedBaseNotes.length > 0) {
      const pBaseNotes = Array.isArray(p.baseNotes) ? p.baseNotes.map(n => n.toLowerCase()) : [];
      const hasBaseNoteMatch = selectedBaseNotes.some(note => pBaseNotes.includes(note.toLowerCase()));
      if (!hasBaseNoteMatch) return false;
    }

    return true;
  });

  const isProdOutOfStock = (p) => {
    if (p.stock <= 0) return true;
    if (p.sizes && Array.isArray(p.sizes)) {
      return p.sizes.every(s => s.stock <= 0 || !!s.outOfStock);
    }
    return false;
  };

  const sorted = [...filtered].sort((a, b) => {
    const aOut = isProdOutOfStock(a);
    const bOut = isProdOutOfStock(b);
    if (aOut && !bOut) return 1;
    if (!aOut && bOut) return -1;

    if (sortBy === 'price-asc') return a.price - b.price;
    if (sortBy === 'price-desc') return b.price - a.price;
    if (sortBy === 'newest') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
    if (sortBy === 'rating') return b.rating - a.rating;
    return 0;
  });

  const ALL_FILTERS = [
    { id: 'all', label: 'All Artifacts', arabic: 'جميع القطع' },
    ...CHAMBERS.map(c => ({ id: c.id, label: c.name, arabic: c.arabic })),
  ];

  const hasActiveFilters = selectedFamilies.length > 0 || selectedTopNotes.length > 0 || selectedHeartNotes.length > 0 || selectedBaseNotes.length > 0;

  return (
    <main style={{ minHeight: '100vh', background: 'var(--obsidian)' }} className="pb-24">
      {/* Back button */}
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <button 
          onClick={() => navigate(-1)} 
          className="btn-seal btn-seal-ghost" 
          style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
        >
          ← Back
        </button>
      </div>
      {/* Treasury header */}
      <div className="treasury-header text-center pt-12 pb-8">
        <span className="section-eyebrow" style={{ display: 'block', marginBottom: 20 }}>
          The ALFARAS Collection
        </span>
        <h1 style={{
          fontFamily: 'var(--font-cinzel)',
          fontSize: 'clamp(28px, 5vw, 56px)',
          fontWeight: 500,
          color: 'var(--parchment)',
          letterSpacing: '0.12em',
          marginBottom: 12,
        }}>
          The Treasury
        </h1>
        <p style={{
          fontFamily: 'var(--font-arabic)',
          fontSize: 'clamp(20px, 3vw, 32px)',
          color: 'var(--gold)',
          opacity: 0.6,
          direction: 'rtl',
          marginBottom: 20,
        }}>
          خزانة الفرس
        </p>
        <div className="ornament">
          <div className="ornament-diamond" />
        </div>
        <p style={{
          fontFamily: 'var(--font-display)',
          fontSize: 16,
          fontStyle: 'italic',
          color: 'var(--text-muted)',
          maxWidth: 560,
          margin: '24px auto 0',
          lineHeight: 1.8,
        }}>
          Each artifact was recovered from a royal vault, ancient caravan, or sacred incense route.
          These formulas have never been altered.
        </p>

        {queryParam && (
          <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 11, letterSpacing: '0.2em', color: 'var(--gold)', marginTop: 24 }}>
            Searching the treasury for: "{queryParam}"
          </p>
        )}
      </div>

      {/* Categories Buttons & Sort Bar */}
      <div className="max-w-7xl mx-auto px-6 mb-8">
        <div className="flex flex-col lg:flex-row items-center justify-between border-b border-border pb-6 gap-4">
          {/* Category Filters */}
          <div className="flex flex-wrap gap-2 justify-center lg:justify-start w-full lg:w-auto">
            {ALL_FILTERS.map(f => (
              <button
                key={f.id}
                className={`filter-btn ${activeFilter === f.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveFilter(f.id);
                  if (f.id === 'all') setSearchParams({});
                  else setSearchParams({ chamber: f.id });
                }}
              >
                {f.label}
                <span className="filter-btn-arabic">{f.arabic}</span>
              </button>
            ))}
          </div>

          {/* Sort & Mobile filter trigger */}
          <div className="flex items-center justify-between lg:justify-end gap-4 w-full lg:w-auto">
            <button 
              onClick={() => setShowMobileFilters(!showMobileFilters)} 
              className="lg:hidden px-4 py-2 border border-gold text-xs font-cinzel text-gold hover:bg-gold hover:text-obsidian transition-all duration-300 uppercase tracking-widest"
            >
              Filters {hasActiveFilters ? `(${selectedFamilies.length + selectedTopNotes.length + selectedHeartNotes.length + selectedBaseNotes.length})` : ''}
            </button>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              style={{
                background: 'var(--obsidian-3)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-cinzel)',
                fontSize: '9px',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                padding: '12px 20px',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="default">Sort by Default</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Recently Recovered</option>
              <option value="rating">Most Revered</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row gap-8">
        
        {/* Left Column: Sidebar Filters (Desktop) */}
        <aside className="w-full lg:w-72 flex-shrink-0 hidden lg:block">
          <div className="border border-border bg-obsidian-2 p-6 sticky top-28">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
              <h3 className="font-cinzel text-xs text-gold tracking-widest uppercase">Refine Treasury</h3>
              {hasActiveFilters && (
                <button onClick={clearAllFilters} className="text-[10px] text-crimson hover:underline font-cinzel uppercase tracking-wider">
                  Clear All
                </button>
              )}
            </div>

            {/* Scent Family Multi-select */}
            <div className="mb-6">
              <h4 className="font-cinzel text-[10px] text-text-secondary tracking-widest uppercase mb-3 border-b border-border/10 pb-1">Shop By Scent</h4>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar">
                {scentFamilies.map(family => (
                  <label key={family} className="flex items-center gap-3 text-xs text-text-muted hover:text-parchment cursor-pointer group">
                    <input 
                      type="checkbox" 
                      checked={selectedFamilies.includes(family)}
                      onChange={() => toggleFilter(selectedFamilies, setSelectedFamilies, family)}
                      className="accent-gold h-3.5 w-3.5 border-border bg-obsidian-3 rounded focus:ring-0 focus:ring-offset-0 flex-shrink-0"
                    />
                    <span className="group-hover:translate-x-1 transition-transform duration-200 break-words" style={{ fontFamily: 'var(--font-arabic)', direction: 'rtl' }}>{family}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Top Notes Multi-select */}
            <div className="mb-6">
              <h4 className="font-cinzel text-[10px] text-text-secondary tracking-widest uppercase mb-3 border-b border-border/10 pb-1">Top Notes</h4>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                {topNotesList.map(note => (
                  <label key={note} className="flex items-center gap-3 text-xs text-text-muted hover:text-parchment cursor-pointer group">
                    <input 
                      type="checkbox" 
                      checked={selectedTopNotes.includes(note)}
                      onChange={() => toggleFilter(selectedTopNotes, setSelectedTopNotes, note)}
                      className="accent-gold h-3.5 w-3.5 border-border bg-obsidian-3 rounded focus:ring-0"
                    />
                    <span className="group-hover:translate-x-1 transition-transform duration-200">{note}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Heart Notes Multi-select */}
            <div className="mb-6">
              <h4 className="font-cinzel text-[10px] text-text-secondary tracking-widest uppercase mb-3 border-b border-border/10 pb-1">Heart Notes</h4>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                {heartNotesList.map(note => (
                  <label key={note} className="flex items-center gap-3 text-xs text-text-muted hover:text-parchment cursor-pointer group">
                    <input 
                      type="checkbox" 
                      checked={selectedHeartNotes.includes(note)}
                      onChange={() => toggleFilter(selectedHeartNotes, setSelectedHeartNotes, note)}
                      className="accent-gold h-3.5 w-3.5 border-border bg-obsidian-3 rounded focus:ring-0"
                    />
                    <span className="group-hover:translate-x-1 transition-transform duration-200">{note}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Base Notes Multi-select */}
            <div className="mb-2">
              <h4 className="font-cinzel text-[10px] text-text-secondary tracking-widest uppercase mb-3 border-b border-border/10 pb-1">Base Notes</h4>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                {baseNotesList.map(note => (
                  <label key={note} className="flex items-center gap-3 text-xs text-text-muted hover:text-parchment cursor-pointer group">
                    <input 
                      type="checkbox" 
                      checked={selectedBaseNotes.includes(note)}
                      onChange={() => toggleFilter(selectedBaseNotes, setSelectedBaseNotes, note)}
                      className="accent-gold h-3.5 w-3.5 border-border bg-obsidian-3 rounded focus:ring-0"
                    />
                    <span className="group-hover:translate-x-1 transition-transform duration-200">{note}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Filters Drawer / Collapsible */}
        {showMobileFilters && (
          <div className="w-full border border-border bg-obsidian-2 p-6 lg:hidden animate-slide-down">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
              <h3 className="font-cinzel text-xs text-gold tracking-widest uppercase">Refine Treasury</h3>
              <div className="flex gap-4">
                {hasActiveFilters && (
                  <button onClick={clearAllFilters} className="text-[10px] text-crimson hover:underline font-cinzel uppercase tracking-wider">
                    Clear All
                  </button>
                )}
                <button onClick={() => setShowMobileFilters(false)} className="text-[10px] text-gold hover:underline font-cinzel uppercase tracking-wider">
                  Apply & Close
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Scent Family */}
              <div>
                <h4 className="font-cinzel text-[10px] text-text-secondary tracking-widest uppercase mb-3 border-b border-border/10 pb-1">Shop By Scent</h4>
                <div className="flex flex-col gap-2 max-h-36 overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar">
                  {scentFamilies.map(family => (
                    <label key={family} className="flex items-center gap-3 text-xs text-text-muted cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedFamilies.includes(family)}
                        onChange={() => toggleFilter(selectedFamilies, setSelectedFamilies, family)}
                        className="accent-gold h-3.5 w-3.5 flex-shrink-0"
                      />
                      <span style={{ fontFamily: 'var(--font-arabic)', direction: 'rtl' }} className="break-words">{family}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Top Notes */}
              <div>
                <h4 className="font-cinzel text-[10px] text-text-secondary tracking-widest uppercase mb-3 border-b border-border/10 pb-1">Top Notes</h4>
                <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-2 custom-scrollbar">
                  {topNotesList.map(note => (
                    <label key={note} className="flex items-center gap-3 text-xs text-text-muted cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedTopNotes.includes(note)}
                        onChange={() => toggleFilter(selectedTopNotes, setSelectedTopNotes, note)}
                        className="accent-gold h-3.5 w-3.5"
                      />
                      <span>{note}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Heart Notes */}
              <div>
                <h4 className="font-cinzel text-[10px] text-text-secondary tracking-widest uppercase mb-3 border-b border-border/10 pb-1">Heart Notes</h4>
                <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-2 custom-scrollbar">
                  {heartNotesList.map(note => (
                    <label key={note} className="flex items-center gap-3 text-xs text-text-muted cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedHeartNotes.includes(note)}
                        onChange={() => toggleFilter(selectedHeartNotes, setSelectedHeartNotes, note)}
                        className="accent-gold h-3.5 w-3.5"
                      />
                      <span>{note}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Base Notes */}
              <div>
                <h4 className="font-cinzel text-[10px] text-text-secondary tracking-widest uppercase mb-3 border-b border-border/10 pb-1">Base Notes</h4>
                <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-2 custom-scrollbar">
                  {baseNotesList.map(note => (
                    <label key={note} className="flex items-center gap-3 text-xs text-text-muted cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedBaseNotes.includes(note)}
                        onChange={() => toggleFilter(selectedBaseNotes, setSelectedBaseNotes, note)}
                        className="accent-gold h-3.5 w-3.5"
                      />
                      <span>{note}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right Column: Grid and Results count */}
        <div className="flex-1">
          <div className="flex justify-between items-center mb-6">
            <p className="font-cinzel text-[9px] text-text-muted tracking-[0.2em] uppercase">
              {sorted.length} Artifact{sorted.length !== 1 ? 's' : ''} in the Treasury
            </p>
          </div>

          {sorted.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
              {sorted.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div style={{ padding: '120px 32px', textAlign: 'center' }}>
              <p style={{
                fontFamily: 'var(--font-arabic)',
                fontSize: 48,
                color: 'var(--gold)',
                opacity: 0.3,
                direction: 'rtl',
                marginBottom: 24,
              }}>
                الخزانة
              </p>
              <p style={{
                fontFamily: 'var(--font-display)',
                fontSize: 20,
                fontStyle: 'italic',
                color: 'var(--text-muted)',
              }}>
                No artifacts match your selected filters.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom chamber description */}
      {activeFilter !== 'all' && (() => {
        const chamber = CHAMBERS.find(c => c.id === activeFilter);
        if (!chamber) return null;
        return (
          <div style={{
            background: 'var(--obsidian-2)',
            borderTop: '1px solid var(--border)',
            padding: '80px 32px',
            textAlign: 'center',
            marginTop: 80,
          }}>
            <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 48, color: 'var(--gold)', opacity: 0.5, direction: 'rtl', marginBottom: 16 }}>
              {chamber.arabic}
            </p>
            <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 24, color: 'var(--parchment)', letterSpacing: '0.15em', marginBottom: 20 }}>
              {chamber.name}
            </h2>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontStyle: 'italic', color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto', lineHeight: 1.8 }}>
              {chamber.subtext}
            </p>
          </div>
        );
      })()}
    </main>
  );
}
