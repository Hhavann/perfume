import React from 'react';

export default function SkeletonLoader() {
  return (
    <div style={{
      minHeight: '80vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--obsidian)',
      color: 'var(--parchment)',
      padding: '48px 24px',
      textAlign: 'center',
      direction: 'ltr'
    }}>
      <div style={{
        position: 'relative',
        marginBottom: 24,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          border: '2px solid rgba(196,155,58,0.1)',
          borderTopColor: 'var(--gold)',
          animation: 'spin 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite'
        }} />
        <span style={{
          position: 'absolute',
          fontFamily: 'var(--font-arabic)',
          fontSize: 24,
          color: 'var(--gold)',
          opacity: 0.6
        }}>الفرس</span>
      </div>
      <p style={{
        fontFamily: 'var(--font-cinzel)',
        fontSize: 11,
        letterSpacing: '0.3em',
        color: 'var(--gold)',
        textTransform: 'uppercase',
        opacity: 0.8
      }}>
        Opening the Royal Archives...
      </p>
      <p style={{
        fontFamily: 'var(--font-display)',
        fontSize: 13,
        fontStyle: 'italic',
        color: 'var(--text-muted)',
        marginTop: 8
      }}>
        Please wait as the treasury records load
      </p>

      {/* Inject Keyframe animation directly */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
