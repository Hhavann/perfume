import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <main style={{
      minHeight: '85vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--obsidian)',
      color: 'var(--parchment)',
      padding: '80px 24px',
      textAlign: 'center',
      direction: 'ltr'
    }}>
      <div style={{ width: '100%', maxWidth: 500, marginBottom: 16, textAlign: 'left' }}>
        <button
          onClick={() => navigate(-1)}
          className="btn-seal btn-seal-ghost"
          style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
        >
          ← Back
        </button>
      </div>
      <div style={{ maxWidth: 500, margin: '0 auto', position: 'relative' }}>
        {/* Arabic aesthetic label */}
        <p style={{
          fontFamily: 'var(--font-arabic)',
          fontSize: 80,
          color: 'var(--gold)',
          opacity: 0.1,
          margin: 0,
          lineHeight: 1
        }}>الفرس</p>
        
        <h1 style={{
          fontFamily: 'var(--font-cinzel)',
          fontSize: 'clamp(32px, 5vw, 48px)',
          fontWeight: 500,
          color: 'var(--gold)',
          letterSpacing: '0.1em',
          margin: '24px 0 16px'
        }}>
          Lost in the Desert
        </h1>
        
        <p style={{
          fontFamily: 'var(--font-display)',
          fontSize: 15,
          fontStyle: 'italic',
          color: 'var(--text-muted)',
          lineHeight: 1.8,
          marginBottom: 40
        }}>
          The scroll or chamber you seek does not exist in the royal treasury archives. It may have been lost along the ancient caravan routes.
        </p>

        <button 
          onClick={() => navigate('/')} 
          className="btn-seal btn-seal-dark"
          style={{ padding: '14px 32px', letterSpacing: '0.2em' }}
        >
          Return to the Palace
        </button>
      </div>
    </main>
  );
}
