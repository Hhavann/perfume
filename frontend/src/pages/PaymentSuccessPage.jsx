import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function PaymentSuccessPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || 'ALF-UNKNOWN';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <main style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--obsidian)', padding: '40px 24px', direction: 'ltr' }}>
      <div style={{ width: '100%', maxWidth: 560, marginBottom: 16 }}>
        <button
          onClick={() => navigate('/')}
          className="btn-seal btn-seal-ghost"
          style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
        >
          ← Back to Home
        </button>
      </div>
      <div style={{
        background: 'var(--obsidian-3)',
        border: '1px solid var(--border-bright)',
        padding: '60px 40px',
        maxWidth: 560,
        width: '100%',
        textAlign: 'center',
        boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
      }}>
        {/* Checkmark Wax Seal */}
        <div style={{
          width: 80, height: 80,
          borderRadius: '50%',
          background: 'rgba(60,179,113,0.1)',
          border: '2px solid #3CB371',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 28px',
          color: '#3CB371',
          fontSize: 32
        }}>
          ✓
        </div>

        <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: 11, letterSpacing: '0.3em', color: 'var(--gold)', textTransform: 'uppercase', display: 'block', marginBottom: 12 }}>
          Acquisition Successful
        </span>
        
        <h1 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 32, fontWeight: 500, color: 'var(--parchment)', letterSpacing: '0.1em', marginBottom: 6 }}>
          Treasury Secured
        </h1>
        <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 24, color: 'var(--gold)', opacity: 0.6, direction: 'rtl', marginBottom: 28 }}>
          تم تسجيل طلبك بنجاح
        </p>

        <div style={{
          background: 'var(--obsidian-2)',
          border: '1px solid var(--border)',
          padding: '16px 20px',
          borderRadius: 4,
          marginBottom: 32
        }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 6px', fontFamily: 'var(--font-cinzel)', letterSpacing: '0.1em' }}>
            ORDER SCROLL CODE
          </p>
          <p style={{ fontSize: 18, color: 'var(--parchment)', fontFamily: 'var(--font-cinzel)', fontWeight: 600, letterSpacing: '0.15em', margin: 0 }}>
            {orderId}
          </p>
        </div>

        <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.8, marginBottom: 40 }}>
          Your payment has been verified. The royal scribes have registered your request, and the custodians are preparing your flacon from the vault.
        </p>

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
          <button className="btn-seal" onClick={() => navigate('/profile')}>
            View Order History
          </button>
          <button className="btn-seal btn-seal-ghost" onClick={() => navigate('/treasury')}>
            Continue Exploring
          </button>
        </div>
      </div>
    </main>
  );
}
