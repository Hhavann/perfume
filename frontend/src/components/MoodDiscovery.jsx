/*
 * IMAGES REQUIRED FOR THIS COMPONENT:
 * /public/assets/moods/date_night.png
 * /public/assets/moods/office.png
 * /public/assets/moods/dark.png
 * /public/assets/moods/clean.png
 * /public/assets/moods/summer.png
 * /public/assets/moods/winter.png
 * /public/assets/moods/elegant.png
 * /public/assets/moods/sexy.png
 * /public/assets/moods/fresh.png
 * /public/assets/moods/party.png
 * /public/assets/moods/wedding.png
 * /public/assets/moods/luxury.png
 */
import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const MOODS = [
  { id: 'date_night', name: 'Date Night', file: 'date_night.png' },
  { id: 'office', name: 'Office Safe', file: 'office.png' },
  { id: 'dark', name: 'Dark & Mysterious', file: 'dark.png' },
  { id: 'clean', name: 'Clean Girl', file: 'clean.png' },
  { id: 'summer', name: 'Summer Vacation', file: 'summer.png' },
  { id: 'winter', name: 'Cozy Winter', file: 'winter.png' },
  { id: 'elegant', name: 'Elegant', file: 'elegant.png' },
  { id: 'sexy', name: 'Sexy', file: 'sexy.png' },
  { id: 'fresh', name: 'Fresh After Shower', file: 'fresh.png' },
  { id: 'party', name: 'Party', file: 'party.png' },
  { id: 'wedding', name: 'Wedding', file: 'wedding.png' },
  { id: 'luxury', name: 'Luxury', file: 'luxury.png' },
];

export default function MoodDiscovery() {
  const navigate = useNavigate();
  const scrollRef = useRef(null);

  return (
    <section className="section-pad bg-[var(--bg-primary)]">
      <div className="container">
        <div className="flex justify-between items-end mb-10">
          <div>
            <p className="section-subheading text-left">Find Your Vibe</p>
            <h2 className="section-heading text-left mt-2">Shop by Mood</h2>
          </div>
          <div className="hidden md:flex gap-4">
            <button 
              className="w-10 h-10 rounded-full border border-[var(--border)] flex items-center justify-center hover:border-[var(--gold)] transition-colors text-[var(--text-primary)]"
              onClick={() => scrollRef.current?.scrollBy({ left: -300, behavior: 'smooth' })}
            >
              ←
            </button>
            <button 
              className="w-10 h-10 rounded-full border border-[var(--border)] flex items-center justify-center hover:border-[var(--gold)] transition-colors text-[var(--text-primary)]"
              onClick={() => scrollRef.current?.scrollBy({ left: 300, behavior: 'smooth' })}
            >
              →
            </button>
          </div>
        </div>

        <div 
          ref={scrollRef}
          className="flex overflow-x-auto gap-6 pb-8 snap-x hide-scrollbar"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {MOODS.map((mood) => (
            <div 
              key={mood.id}
              className="snap-start flex-shrink-0 w-[260px] h-[340px] rounded-2xl relative overflow-hidden group cursor-pointer"
              onClick={() => navigate(`/shop?mood=${mood.id}`)}
              style={{ border: '1px solid var(--border)' }}
            >
              {/* Dark/Light gradient background */}
              <div className="absolute inset-0 bg-gradient-to-br from-[var(--bg-secondary)] to-[var(--bg-card)] transition-transform duration-500 group-hover:scale-105" />
              
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 z-10 text-center">
                <div className="w-24 h-24 mb-6 rounded-full bg-[var(--bg-primary)] shadow-inner flex items-center justify-center overflow-hidden border border-[var(--border)] group-hover:border-[var(--gold)] transition-colors duration-300">
                  <img 
                    src={`/assets/moods/${mood.file}`} 
                    alt={mood.name} 
                    className="w-16 h-16 object-contain"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                </div>
                <h3 className="font-display text-2xl font-semibold mb-6 text-[var(--text-primary)] group-hover:text-[var(--gold)] transition-colors duration-300">
                  {mood.name}
                </h3>
                <button className="px-6 py-2 rounded-full border border-[var(--border)] text-xs font-semibold tracking-widest uppercase text-[var(--text-primary)] group-hover:bg-[var(--gold)] group-hover:text-[#0A0A0A] group-hover:border-[var(--gold)] transition-all duration-300">
                  Explore
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
