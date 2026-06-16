import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';

function Field({ id, label, name, type = 'text', placeholder, form, setForm, errors, inputMode, pattern }) {
  return (
    <div>
      <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>{label}</label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={form[name]}
        onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
        autoComplete={type === 'password' ? 'new-password' : undefined}
        inputMode={inputMode}
        pattern={pattern}
        className={`w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all bg-[var(--bg-secondary)] text-[var(--text-primary)] font-[DM Sans] ${errors[name] ? 'border border-[#EF4444]' : 'border border-[var(--border)]'} focus:border-[var(--gold)]`}
      />
      {errors[name] && <p className="text-xs mt-1.5" style={{ color: '#EF4444' }}>{errors[name]}</p>}
    </div>
  );
}

export default function AuthPage({ mode = 'login' }) {
  const navigate = useNavigate();
  const isLogin = mode === 'login';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!isLogin && !form.name.trim()) e.name = 'Name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (!isLogin && form.password !== form.confirm) e.confirm = 'Passwords do not match';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      const result = isLogin
        ? await api.login({ email: form.email, password: form.password })
        : await api.register({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      if (!result || !result.user) {
        throw new Error('Unable to sign in. Please try again.');
      }
      localStorage.setItem('alfaras-user', JSON.stringify(result.user));
      window.dispatchEvent(new Event('alfaras-auth'));
      navigate('/profile');
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="min-h-screen flex items-center justify-center py-20 px-4"
      style={{ background: 'var(--bg-secondary)' }}
    >
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute rounded-full blur-3xl"
          style={{ width: 400, height: 400, top: '10%', left: '-10%', background: 'rgba(201,168,76,0.04)' }}
        />
        <div
          className="absolute rounded-full blur-3xl"
          style={{ width: 300, height: 300, bottom: '10%', right: '-5%', background: 'rgba(201,168,76,0.04)' }}
        />
      </div>

      <div
        className="w-full max-w-md rounded-3xl p-8 md:p-10 relative"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: '0 32px 80px rgba(0,0,0,0.12)' }}
      >
        <div className="text-center mb-8">
          <Link to="/" style={{ textDecoration: 'none', display: 'block' }}>
            <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: 20, letterSpacing: '0.38em', color: 'var(--gold)', marginBottom: 4 }}>ALFARAS</p>
            <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 20, color: 'var(--parchment)', opacity: 0.5, direction: 'rtl' }}>الفرس</p>
          </Link>
          <div style={{ width: 40, height: 1, background: 'linear-gradient(90deg, transparent, var(--gold), transparent)', margin: '16px auto' }} />
          <p style={{ fontFamily: 'var(--font-cinzel)', fontSize: '9px', letterSpacing: '0.4em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
            {isLogin ? 'Welcome to the Royal House' : 'Become a Patron'}
          </p>
          <h1 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 24, color: 'var(--parchment)', letterSpacing: '0.12em', fontWeight: 500 }}>
            {isLogin ? 'Enter' : 'Join ALFARAS'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {!isLogin && <Field id="auth-name" label="Full Name" name="name" placeholder="Priya Sharma" form={form} setForm={setForm} errors={errors} />}
          <Field id="auth-email" label="Email" name="email" type="email" placeholder="hello@example.com" form={form} setForm={setForm} errors={errors} />
          {!isLogin && <Field id="auth-phone" label="Phone (optional)" name="phone" type="tel" placeholder="9876543210" form={form} setForm={setForm} errors={errors} inputMode="tel" pattern="[+0-9\s\-]{7,20}" />}
          <Field id="auth-password" label="Password" name="password" type="password" placeholder="********" form={form} setForm={setForm} errors={errors} />
          {!isLogin && <Field id="auth-confirm" label="Confirm Password" name="confirm" type="password" placeholder="********" form={form} setForm={setForm} errors={errors} />}

          {isLogin && (
            <div className="text-right">
              <button type="button" className="text-xs" style={{ color: 'var(--gold)' }}>Forgot password?</button>
            </div>
          )}

          {errors.form && <p className="text-sm" style={{ color: '#EF4444' }}>{errors.form}</p>}

          <button
            id="auth-submit-btn"
            type="submit"
            disabled={loading}
            className="btn-seal btn-seal-dark w-full mt-2"
            style={{ padding: '16px', opacity: loading ? 0.7 : 1, width: '100%' }}
          >
            {loading ? 'Please wait...' : (isLogin ? 'Enter the Treasury' : 'Become a Patron')}
          </button>
        </form>

        <div className="relative my-6">
          <div style={{ height: '1px', background: 'var(--border)' }} />
          <span
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-3 text-xs"
            style={{ background: 'var(--bg-card)', color: 'var(--text-muted)' }}
          >or</span>
        </div>

        <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <Link
            to={isLogin ? '/register' : '/login'}
            id={isLogin ? 'go-to-register' : 'go-to-login'}
            className="font-semibold transition-colors"
            style={{ color: 'var(--gold)' }}
          >
            {isLogin ? 'Create one' : 'Sign in'}
          </Link>
        </p>

        <p className="text-xs text-center mt-4" style={{ color: 'var(--text-muted)' }}>
          By continuing, you agree to our{' '}
          <Link to="/privacy" style={{ color: 'var(--text-muted)', textDecoration: 'underline' }}>Privacy Policy</Link>
        </p>
      </div>
    </main>
  );
}
