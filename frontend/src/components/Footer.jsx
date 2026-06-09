import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        {/* Brand column */}
        <div>
          <div style={{ marginBottom: 24 }}>
            <h3 style={{
              fontFamily: 'var(--font-cinzel)',
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: '0.38em',
              color: 'var(--gold)',
              marginBottom: 4,
            }}>
              ALFARAS
            </h3>
            <p style={{
              fontFamily: 'var(--font-arabic)',
              fontSize: 32,
              color: 'var(--parchment)',
              opacity: 0.5,
              lineHeight: 1.2,
              direction: 'rtl',
            }}>
              الفرس
            </p>
          </div>
          <p style={{
            fontFamily: 'var(--font-cinzel)',
            fontSize: '9px',
            letterSpacing: '0.3em',
            color: 'var(--gold)',
            textTransform: 'uppercase',
            marginBottom: 16,
          }}>
            Established 743 AH
          </p>
          <p style={{
            fontFamily: 'var(--font-display)',
            fontSize: 13,
            fontStyle: 'italic',
            color: 'var(--text-muted)',
            lineHeight: 1.8,
            maxWidth: 260,
            marginBottom: 24,
          }}>
            Custodians of the Lost Arabian Fragrance Treasury. For centuries, we have guarded rare formulas from royal courts, desert caravans, and sacred incense routes.
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            {/* Instagram */}
            <a href="#" aria-label="Instagram"
              style={{
                width: 36, height: 36, borderRadius: '50%',
                border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-muted)', textDecoration: 'none',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--gold)'; e.currentTarget.style.color = 'var(--gold)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <rect x="1" y="1" width="14" height="14" rx="4" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="11.5" cy="4.5" r="0.8" fill="currentColor"/>
              </svg>
            </a>
            {/* WhatsApp */}
            <a href="https://wa.me/919999999999" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
              style={{
                width: 36, height: 36, borderRadius: '50%',
                border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-muted)', textDecoration: 'none',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#25D366'; e.currentTarget.style.color = '#25D366'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1C4.134 1 1 4.134 1 8c0 1.23.322 2.39.886 3.394L1 15l3.72-.872A7 7 0 1 0 8 1zm3.64 9.94c-.153.43-.884.822-1.228.87-.316.044-.718.062-1.158-.073-.267-.085-.61-.2-1.047-.39-1.842-.796-3.045-2.65-3.137-2.772-.09-.12-.736-.978-.736-1.865 0-.886.465-1.32.63-1.5.164-.18.357-.224.476-.224l.343.006c.11.005.258-.042.403.308l.52 1.23c.048.114.08.247.016.38-.063.132-.095.214-.19.33l-.285.33c-.094.093-.193.194-.083.382.11.189.49.808 1.051 1.308.722.643 1.33.842 1.518.936.188.094.297.079.407-.048l.412-.462c.102-.115.204-.153.344-.102l1.093.514c.14.066.234.099.268.154.034.055.034.317-.12.747z"/>
              </svg>
            </a>
          </div>
        </div>

        {/* The Treasury */}
        <div>
          <h4 style={{
            fontFamily: 'var(--font-cinzel)',
            fontSize: '9px',
            letterSpacing: '0.35em',
            textTransform: 'uppercase',
            color: 'var(--gold)',
            marginBottom: 24,
          }}>
            The Treasury
          </h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { label: 'The Oud Chamber', to: '/treasury?chamber=oud', arabic: 'حجرة العود' },
              { label: 'The Rose Chamber', to: '/treasury?chamber=rose', arabic: 'حجرة الورد' },
              { label: 'The Amber Chamber', to: '/treasury?chamber=amber', arabic: 'حجرة العنبر' },
              { label: 'The Musk Chamber', to: '/treasury?chamber=musk', arabic: 'حجرة المسك' },
              { label: 'Bakhoor Chamber', to: '/treasury?chamber=bakhoor', arabic: 'حجرة البخور' },
            ].map(link => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  style={{
                    fontFamily: 'var(--font-cinzel)',
                    fontSize: 11,
                    color: 'var(--text-muted)',
                    textDecoration: 'none',
                    letterSpacing: '0.1em',
                    transition: 'color 0.2s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--gold)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  {link.label}
                  <span style={{ fontFamily: 'var(--font-arabic)', fontSize: 12, opacity: 0.5, direction: 'rtl' }}>{link.arabic}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* The House */}
        <div>
          <h4 style={{
            fontFamily: 'var(--font-cinzel)',
            fontSize: '9px',
            letterSpacing: '0.35em',
            textTransform: 'uppercase',
            color: 'var(--gold)',
            marginBottom: 24,
          }}>
            The House
          </h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { label: 'The Heritage', to: '/heritage' },
              { label: 'The Incense Routes', to: '/#route' },
              { label: 'Royal Atelier', to: '/quiz' },
              { label: 'Contact the House', to: '/contact' },
              { label: 'Authenticate an Artifact', to: '/contact' },
            ].map(link => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  style={{
                    fontFamily: 'var(--font-cinzel)',
                    fontSize: 11,
                    color: 'var(--text-muted)',
                    textDecoration: 'none',
                    letterSpacing: '0.1em',
                    transition: 'color 0.2s ease',
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--gold)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Newsletter / Scroll of Correspondance */}
        <div>
          <h4 style={{
            fontFamily: 'var(--font-cinzel)',
            fontSize: '9px',
            letterSpacing: '0.35em',
            textTransform: 'uppercase',
            color: 'var(--gold)',
            marginBottom: 12,
          }}>
            The Scroll of Correspondence
          </h4>
          <p style={{
            fontFamily: 'var(--font-arabic)',
            fontSize: 14,
            color: 'var(--text-muted)',
            marginBottom: 8,
            direction: 'rtl',
          }}>
            مراسلات البيت الملكي
          </p>
          <p style={{
            fontFamily: 'var(--font-display)',
            fontSize: 13,
            fontStyle: 'italic',
            color: 'var(--text-muted)',
            lineHeight: 1.7,
            marginBottom: 20,
          }}>
            New formulas recovered. Ancient routes revealed. Rare artifacts unveiled.
          </p>
          <div style={{ display: 'flex', gap: 0 }}>
            <input
              type="email"
              placeholder="Your correspondence address"
              style={{
                flex: 1,
                background: 'var(--obsidian-2)',
                border: '1px solid var(--border)',
                borderRight: 'none',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-display)',
                fontStyle: 'italic',
                fontSize: 13,
                padding: '12px 16px',
                outline: 'none',
              }}
            />
            <button
              style={{
                background: 'var(--gold)',
                border: 'none',
                color: 'var(--obsidian)',
                fontFamily: 'var(--font-cinzel)',
                fontSize: '9px',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                padding: '12px 16px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'background 0.2s ease',
              }}
              onMouseEnter={e => e.target.style.background = 'var(--gold-bright)'}
              onMouseLeave={e => e.target.style.background = 'var(--gold)'}
            >
              Send
            </button>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div style={{
        maxWidth: 1200,
        margin: '80px auto 0',
        paddingTop: 32,
        borderTop: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        textAlign: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 40, height: 1, background: 'var(--border)' }} />
          <span style={{ fontFamily: 'var(--font-arabic)', fontSize: 18, color: 'var(--gold)', opacity: 0.4 }}>الفرس</span>
          <div style={{ width: 40, height: 1, background: 'var(--border)' }} />
        </div>
        <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.3em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          © ALFARAS — Established 743 AH — The Last House of Arabian Perfumery
        </p>
        <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 12, color: 'var(--text-muted)', direction: 'rtl' }}>
          جميع الحقوق محفوظة لبيت الفرس للعطور العربية
        </p>
      </div>
    </footer>
  );
}
