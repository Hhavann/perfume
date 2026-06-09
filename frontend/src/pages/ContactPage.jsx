import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function ContactPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', subject: 'Order issue', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;

    try {
      setError('');
      await api.sendContact(form);
      setSubmitted(true);
      setForm({ name: '', email: '', subject: 'Order issue', message: '' });
      setTimeout(() => setSubmitted(false), 5000);
    } catch (err) {
      setError(err.message);
    }
  };

  const Field = ({ id, label, name, type = 'text', placeholder, as }) => (
    <div>
      <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>{label}</label>
      {as === 'textarea' ? (
        <textarea
          id={id}
          rows="5"
          placeholder={placeholder}
          value={form[name]}
          onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
          className="w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all resize-none"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            fontFamily: 'DM Sans, sans-serif',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--gold)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        />
      ) : as === 'select' ? (
        <select
          id={id}
          value={form[name]}
          onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
          className="w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            fontFamily: 'DM Sans, sans-serif',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--gold)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        >
          <option value="Order issue">Order issue</option>
          <option value="Product query">Product query</option>
          <option value="Return">Return / Exchange</option>
          <option value="Other">Other</option>
        </select>
      ) : (
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={form[name]}
          onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
          className="w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            fontFamily: 'DM Sans, sans-serif',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--gold)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        />
      )}
    </div>
  );

  return (
    <main className="section-pad">
      <div className="container max-w-5xl">
        <div className="mb-6">
          <button 
            onClick={() => navigate(-1)} 
            className="btn-seal btn-seal-ghost" 
            style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
          >
            ← Back
          </button>
        </div>
        <div className="text-center mb-16">
          <p className="text-xs tracking-widest uppercase mb-3" style={{ color: 'var(--gold)', letterSpacing: '0.3em' }}>Get in Touch</p>
          <h1 className="font-display font-semibold mb-4" style={{ fontSize: 'clamp(40px, 5vw, 64px)', color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
            Contact Us
          </h1>
          <p className="text-base max-w-xl mx-auto" style={{ color: 'var(--text-muted)' }}>
            We're here to help. Reach out for any questions regarding your orders, our products, or fragrance recommendations.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          {/* Info Side */}
          <div className="lg:w-1/3 flex flex-col gap-8">
            <div className="p-8 rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-6" style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--gold)' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h3 className="font-display text-xl font-medium mb-2" style={{ color: 'var(--text-primary)' }}>WhatsApp Support</h3>
              <p className="text-sm mb-4" style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>
                Fastest way to reach us. Available Mon-Sat, 10 AM to 7 PM.
              </p>
              <a href="https://wa.me/919999999999?text=Hi+I+need+help" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold flex items-center gap-2" style={{ color: '#25D366' }}>
                Chat with us →
              </a>
            </div>

            <div className="p-8 rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-6" style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--gold)' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h3 className="font-display text-xl font-medium mb-2" style={{ color: 'var(--text-primary)' }}>Email Us</h3>
              <p className="text-sm mb-4" style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>
                For detailed queries, bulk orders, or partnerships. We reply within 24 hours.
              </p>
              <a href="mailto:support@essencia.in" className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                support@essencia.in
              </a>
            </div>
          </div>

          {/* Form Side */}
          <div className="lg:w-2/3">
            <div className="p-8 md:p-10 rounded-3xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              {submitted ? (
                <div className="py-16 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6" style={{ background: 'rgba(16,185,129,0.1)', color: '#10B981' }}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <h3 className="font-display text-2xl mb-2" style={{ color: 'var(--text-primary)' }}>Message Sent</h3>
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Thank you for reaching out. We'll get back to you shortly.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Field id="contact-name" label="Full Name" name="name" placeholder="Priya Sharma" />
                    <Field id="contact-email" label="Email Address" name="email" type="email" placeholder="priya@example.com" />
                  </div>
                  <Field id="contact-subject" label="Subject" name="subject" as="select" />
                  <Field id="contact-message" label="Message" name="message" as="textarea" placeholder="How can we help you?" />
                  {error && <p className="text-sm" style={{ color: '#EF4444' }}>{error}</p>}
                  
                  <button type="submit" className="btn-seal btn-seal-dark w-full md:w-auto md:px-12 mt-2" style={{ padding: '16px' }}>
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
