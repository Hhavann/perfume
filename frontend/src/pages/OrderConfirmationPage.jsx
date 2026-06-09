import { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';

function SuccessAnimation() {
  return (
    <div className="flex items-center justify-center mb-8">
      <svg width="100" height="100" viewBox="0 0 100 100" fill="none">
        <circle
          cx="50" cy="50" r="46"
          fill="rgba(196,155,58,0.06)"
          stroke="var(--gold)"
          strokeWidth="2"
          className="success-circle"
        />
        <path
          d="M30 50l15 15 25-25"
          stroke="var(--gold)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="success-check"
        />
      </svg>
    </div>
  );
}

export default function OrderConfirmationPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const orderId = params.get('orderId') || 'ALF0000000';
  const [lastWaMsg, setLastWaMsg] = useState('');

  useEffect(() => {
    const msg = localStorage.getItem('alfaras-last-wa-msg') || '';
    setLastWaMsg(msg);
  }, []);

  const waUrl = `https://wa.me/918015038981?text=${encodeURIComponent(lastWaMsg)}`;

  return (
    <main
      className="section-pad flex flex-col items-center justify-center text-center"
      style={{ minHeight: '90vh', background: 'var(--bg-primary)', position: 'relative', overflow: 'hidden' }}
    >
      <div className="container max-w-lg mb-4" style={{ textAlign: 'left', position: 'relative', zIndex: 2 }}>
        <button
          onClick={() => navigate(-1)}
          className="btn-seal btn-seal-ghost"
          style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
        >
          ← Back
        </button>
      </div>
      <div className="container max-w-lg" style={{ position: 'relative', zIndex: 2 }}>
        <SuccessAnimation />

        <p
          className="text-xs tracking-widest uppercase mb-3"
          style={{ color: 'var(--gold)', letterSpacing: '0.3em' }}
        >
          Order Requested
        </p>
        <h1
          className="font-display font-semibold mb-4"
          style={{ fontSize: 'clamp(32px, 5vw, 52px)', color: 'var(--text-primary)', letterSpacing: '0.04em' }}
        >
          Securing Artifacts
        </h1>
        <p className="text-base mb-8" style={{ color: 'var(--text-muted)', lineHeight: 1.8 }}>
          Your order request has been registered in the royal archives. We have redirected you to WhatsApp to complete your acquisition.
        </p>

        {/* Order details card */}
        <div
          className="rounded-2xl p-6 mb-8 text-left"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Order ID</p>
                <p className="font-mono font-semibold mt-0.5" style={{ color: 'var(--text-primary)', letterSpacing: '0.1em' }}>#{orderId}</p>
              </div>
              <div
                className="px-3 py-1.5 rounded-full text-xs font-semibold"
                style={{ background: 'rgba(196,155,58,0.1)', color: 'var(--gold)', border: '1px solid rgba(196,155,58,0.2)' }}
              >
                ⏳ WhatsApp Pending
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Payment & Delivery Coordination</p>
              <p className="font-medium text-sm mt-0.5" style={{ color: 'var(--text-primary)' }}>
                📱 Directly on WhatsApp (+91 80150 38981)
              </p>
            </div>
          </div>
        </div>

        {/* If redirected block failed or closed */}
        {lastWaMsg && (
          <div style={{ marginBottom: 32, padding: '16px 20px', background: 'rgba(196,155,58,0.03)', border: '1px dashed var(--border)', borderRadius: 12 }}>
            <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
              If the WhatsApp redirect did not open automatically, click below to send your order:
            </p>
            <a 
              href={waUrl} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="btn-seal btn-seal-dark"
              style={{ display: 'inline-block', width: '100%', padding: '12px', boxSizing: 'border-box' }}
            >
              💬 Send Order on WhatsApp
            </a>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <Link to="/profile" className="btn-seal btn-seal-ghost flex-1 text-center" style={{ padding: '14px' }}>
            View Order Logs
          </Link>
          <Link to="/" className="btn-seal btn-seal-dark flex-1 text-center" style={{ padding: '14px' }}>
            Return to Palace
          </Link>
        </div>
      </div>
    </main>
  );
}
