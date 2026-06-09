/*
 * IMAGES REQUIRED FOR THIS COMPONENT:
 * None
 */
import React, { useState } from 'react';
import { useProducts } from '../context/ProductsContext';
import ProductCard from './ProductCard';

const TOP_NOTES = ['Bergamot', 'Lemon', 'Mandarin', 'Pink Pepper', 'Mint'];
const HEART_NOTES = ['Jasmine', 'Rose', 'Lavender', 'Geranium', 'Orange Blossom'];
const BASE_NOTES = ['Vanilla', 'Musk', 'Patchouli', 'Sandalwood', 'Cedarwood'];

export default function FragranceNoteFilter() {
  const { products } = useProducts();
  const [selectedTop, setSelectedTop] = useState([]);
  const [selectedHeart, setSelectedHeart] = useState([]);
  const [selectedBase, setSelectedBase] = useState([]);
  const [matchMode, setMatchMode] = useState('OR'); // 'AND' or 'OR'
  const [showAllResults, setShowAllResults] = useState(false);

  const toggleNote = (note, list, setList) => {
    if (list.includes(note)) setList(list.filter(n => n !== note));
    else setList([...list, note]);
  };

  // Live count
  const matchingProducts = products.filter(p => {
    const hasTop = selectedTop.some(n => p.topNotes?.includes(n));
    const hasHeart = selectedHeart.some(n => p.heartNotes?.includes(n));
    const hasBase = selectedBase.some(n => p.baseNotes?.includes(n));

    const selections = [];
    if (selectedTop.length > 0) selections.push(hasTop);
    if (selectedHeart.length > 0) selections.push(hasHeart);
    if (selectedBase.length > 0) selections.push(hasBase);

    if (selections.length === 0) return true; // Show all if nothing selected

    if (matchMode === 'AND') {
      return selections.every(Boolean);
    } else {
      return selections.some(Boolean);
    }
  });

  const NoteChip = ({ note, list, setList }) => {
    const isSelected = list.includes(note);
    return (
      <button
        onClick={() => toggleNote(note, list, setList)}
        className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-widest transition-all duration-300 ${
          isSelected 
            ? 'bg-[var(--gold)] text-white shadow-[0_0_15px_rgba(201,168,76,0.4)] border-transparent' 
            : 'bg-transparent text-[var(--gold)] border border-[var(--gold)] hover:bg-[var(--gold)] hover:bg-opacity-10'
        }`}
        style={{ borderWidth: '1px' }}
      >
        {note}
      </button>
    );
  };

  return (
    <section className="section-pad">
      <div className="container max-w-4xl">
        <div className="text-center mb-10">
          <p className="section-subheading">Refine By Ingredients</p>
          <h2 className="section-heading mt-2">Notes Discovery</h2>
        </div>

        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 md:p-10 shadow-lg relative">
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-8 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold tracking-widest uppercase text-[var(--text-primary)]">
                {matchingProducts.length} Match{matchingProducts.length !== 1 ? 'es' : ''} Found
              </span>
              <button
                type="button"
                className="text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full border border-[var(--gold)] transition-all duration-200 hover:bg-[var(--gold)] hover:text-white"
                onClick={() => setShowAllResults(prev => !prev)}
              >
                {showAllResults ? 'Hide results' : 'View all'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs ${matchMode === 'AND' ? 'text-[var(--text-muted)]' : 'text-[var(--gold)] font-bold'}`}>ANY</span>
              <button 
                className="w-12 h-6 rounded-full relative transition-colors duration-300"
                style={{ backgroundColor: 'var(--border)' }}
                onClick={() => setMatchMode(m => m === 'AND' ? 'OR' : 'AND')}
              >
                <div 
                  className="w-5 h-5 bg-[var(--gold)] rounded-full absolute top-0.5 transition-transform duration-300"
                  style={{ transform: matchMode === 'AND' ? 'translateX(26px)' : 'translateX(2px)' }}
                />
              </button>
              <span className={`text-xs ${matchMode === 'AND' ? 'text-[var(--gold)] font-bold' : 'text-[var(--text-muted)]'}`}>ALL</span>
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--text-muted)] mb-4 font-semibold">Top Notes (15-30 mins)</p>
              <div className="flex flex-wrap gap-3">
                {TOP_NOTES.map(note => <NoteChip key={note} note={note} list={selectedTop} setList={setSelectedTop} />)}
              </div>
            </div>

            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--text-muted)] mb-4 font-semibold">Heart Notes (30 min - 2 hrs)</p>
              <div className="flex flex-wrap gap-3">
                {HEART_NOTES.map(note => <NoteChip key={note} note={note} list={selectedHeart} setList={setSelectedHeart} />)}
              </div>
            </div>

            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--text-muted)] mb-4 font-semibold">Base Notes (Hours)</p>
              <div className="flex flex-wrap gap-3">
                {BASE_NOTES.map(note => <NoteChip key={note} note={note} list={selectedBase} setList={setSelectedBase} />)}
              </div>
            </div>
          </div>

          {matchingProducts.length === 0 && (
            <div className="mt-8 text-center p-6 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border)]">
              <p className="text-[var(--text-primary)] font-display text-xl">No perfumes match this combination.</p>
              <p className="text-xs text-[var(--text-muted)] mt-2">Try switching to 'ANY' or removing some notes.</p>
            </div>
          )}
        </div>

        {showAllResults && (
          <div className="mt-10">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <p className="text-xs uppercase tracking-widest text-[var(--text-muted)] mb-2 font-semibold">Selected Notes</p>
                <div className="flex flex-wrap gap-2">
                  {[...selectedTop, ...selectedHeart, ...selectedBase].length > 0 ? (
                    [...selectedTop, ...selectedHeart, ...selectedBase].map(note => (
                      <span key={note} className="px-3 py-1 rounded-full bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text-primary)] text-[11px] uppercase tracking-wider">
                        {note}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">No notes selected — showing all perfumes.</span>
                  )}
                </div>
              </div>
              <div className="text-sm text-[var(--text-muted)]">
                {matchingProducts.length} perfume{matchingProducts.length !== 1 ? 's' : ''} match this filter
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {matchingProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
