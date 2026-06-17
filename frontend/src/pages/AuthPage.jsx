import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import OtpInput from '../components/OtpInput';
import ThemeToggle from '../components/ThemeToggle';

// ─────────────────────────────────────────────────────────────────────────────
// Shared field component
// ─────────────────────────────────────────────────────────────────────────────
function Field({ id, label, name, type = 'text', placeholder, form, setForm, errors, autoComplete }) {
  return (
    <div>
      <label
        className="text-xs font-semibold tracking-widest uppercase mb-2 block"
        style={{ color: 'var(--text-muted)' }}
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={form[name] || ''}
        onChange={(e) => setForm((f) => ({ ...f, [name]: e.target.value }))}
        autoComplete={autoComplete || (type === 'password' ? 'new-password' : undefined)}
        className={`w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all bg-[var(--bg-secondary)] text-[var(--text-primary)] font-[DM_Sans] ${
          errors[name] ? 'border border-[#EF4444]' : 'border border-[var(--border)]'
        } focus:border-[var(--gold)]`}
      />
      {errors[name] && (
        <p className="text-xs mt-1.5" style={{ color: '#EF4444' }}>
          {errors[name]}
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Small step-dot indicator
// ─────────────────────────────────────────────────────────────────────────────
function StepIndicator({ total, current }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 20 }}>
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          style={{
            width: i === current - 1 ? 24 : 8,
            height: 8,
            borderRadius: 4,
            background: i === current - 1 ? 'var(--gold)' : 'var(--border)',
            transition: 'all 0.3s ease',
          }}
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared card header (branding)
// ─────────────────────────────────────────────────────────────────────────────
function CardHeader({ subtitle, title }) {
  return (
    <div className="text-center mb-8">
      <Link
        to="/"
        style={{
          textDecoration: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <img src="/api/image.php?path=logo.png" alt="ALFARAS Logo" style={{ height: 60, width: 'auto', marginBottom: 8 }} />
        <p
          style={{
            fontFamily: 'var(--font-cinzel)',
            fontSize: 20,
            letterSpacing: '0.38em',
            color: 'var(--gold)',
            marginBottom: 4,
          }}
        >
          ALFARAS
        </p>
        <p
          style={{
            fontFamily: 'var(--font-arabic)',
            fontSize: 20,
            color: 'var(--parchment)',
            opacity: 0.5,
            direction: 'rtl',
          }}
        >
          الفرس
        </p>
      </Link>
      <div
        style={{
          width: 40,
          height: 1,
          background: 'linear-gradient(90deg, transparent, var(--gold), transparent)',
          margin: '16px auto',
        }}
      />
      <p
        style={{
          fontFamily: 'var(--font-cinzel)',
          fontSize: '9px',
          letterSpacing: '0.4em',
          textTransform: 'uppercase',
          color: 'var(--text-muted)',
          marginBottom: 8,
        }}
      >
        {subtitle}
      </p>
      <h1
        style={{
          fontFamily: 'var(--font-cinzel)',
          fontSize: 24,
          color: 'var(--parchment)',
          letterSpacing: '0.12em',
          fontWeight: 500,
        }}
      >
        {title}
      </h1>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Submit button
// ─────────────────────────────────────────────────────────────────────────────
function SubmitBtn({ loading, label, loadingLabel = 'Please wait...' }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="btn-seal btn-seal-dark w-full mt-2"
      style={{ padding: '16px', opacity: loading ? 0.7 : 1, width: '100%' }}
    >
      {loading ? (
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <span
            style={{
              width: 16,
              height: 16,
              border: '2px solid rgba(255,255,255,0.3)',
              borderTopColor: '#fff',
              borderRadius: '50%',
              display: 'inline-block',
              animation: 'spin 0.7s linear infinite',
            }}
          />
          {loadingLabel}
        </span>
      ) : (
        label
      )}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Back link
// ─────────────────────────────────────────────────────────────────────────────
function BackLink({ onClick, label = '← Go back' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'var(--text-muted)',
        fontSize: 13,
        fontFamily: 'DM Sans, sans-serif',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        transition: 'color 0.2s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--gold)')}
      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
    >
      {label}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Divider
// ─────────────────────────────────────────────────────────────────────────────
function Divider({ label = 'or' }) {
  return (
    <div className="relative my-6">
      <div style={{ height: '1px', background: 'var(--border)' }} />
      <span
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-3 text-xs"
        style={{ background: 'var(--bg-card)', color: 'var(--text-muted)' }}
      >
        {label}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Error message block
// ─────────────────────────────────────────────────────────────────────────────
function ErrorMsg({ msg }) {
  if (!msg) return null;
  return (
    <p
      className="text-sm rounded-xl px-4 py-3"
      style={{
        color: '#EF4444',
        background: 'rgba(239,68,68,0.08)',
        border: '1px solid rgba(239,68,68,0.2)',
        fontFamily: 'DM Sans, sans-serif',
      }}
    >
      {msg}
    </p>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Success message block
// ─────────────────────────────────────────────────────────────────────────────
function SuccessMsg({ msg }) {
  if (!msg) return null;
  return (
    <p
      className="text-sm rounded-xl px-4 py-3"
      style={{
        color: '#22C55E',
        background: 'rgba(34,197,94,0.08)',
        border: '1px solid rgba(34,197,94,0.2)',
        fontFamily: 'DM Sans, sans-serif',
      }}
    >
      {msg}
    </p>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TEXT button (secondary action)
// ─────────────────────────────────────────────────────────────────────────────
function TextBtn({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'var(--gold)',
        fontFamily: 'DM Sans, sans-serif',
        fontSize: 13,
        fontWeight: 600,
        padding: 0,
        textDecoration: 'underline',
        textUnderlineOffset: 3,
        transition: 'opacity 0.2s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.75')}
      onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
    >
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Store user & dispatch event
// ─────────────────────────────────────────────────────────────────────────────
function storeUser(user) {
  localStorage.setItem('alfaras-user', JSON.stringify(user));
  window.dispatchEvent(new Event('alfaras-auth'));
}

// ─────────────────────────────────────────────────────────────────────────────
// Spin keyframe injection (once)
// ─────────────────────────────────────────────────────────────────────────────
if (typeof document !== 'undefined' && !document.getElementById('alfaras-spin-kf')) {
  const style = document.createElement('style');
  style.id = 'alfaras-spin-kf';
  style.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
  document.head.appendChild(style);
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGE WRAPPER
// ─────────────────────────────────────────────────────────────────────────────
function PageWrapper({ children }) {
  return (
    <main
      className="min-h-screen flex items-center justify-center py-20 px-4 relative"
      style={{
        background:
          'radial-gradient(ellipse 100% 100% at 50% 0%, var(--obsidian-3) 0%, var(--obsidian) 60%, var(--bg-primary) 100%)',
      }}
    >
      {/* Theme Toggle in top right */}
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>
      {/* ambient blobs */}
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
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.12)',
        }}
      >
        {children}
      </div>
    </main>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// REGISTER FLOW
// ═════════════════════════════════════════════════════════════════════════════
function RegisterFlow() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [otp, setOtp] = useState('');
  const [otpKey, setOtpKey] = useState(0); // bump to reset OtpInput timer

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match';
    return e;
  };

  // Step 1 → send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.sendOtp(form.email, 'register');
      if (res.quota_exceeded) {
        setErrorMsg('OTP service is currently unavailable. Please try again later.');
        return;
      }
      setStep(2);
      setOtpKey((k) => k + 1);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2 → verify OTP then register
  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length < 6) {
      setErrorMsg('Please enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      await api.verifyOtp(form.email, otp, 'register');
      const result = await api.register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      if (!result?.user) throw new Error('Registration failed. Please try again.');
      storeUser(result.user);
      navigate('/');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg('');
    try {
      const res = await api.sendOtp(form.email, 'register');
      if (res.quota_exceeded) {
        setErrorMsg('OTP service is currently unavailable. Please try again later.');
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <>
      <StepIndicator total={2} current={step} />

      {step === 1 && (
        <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
          <Field id="reg-name" label="Full Name" name="name" placeholder="Priya Sharma" form={form} setForm={setForm} errors={errors} />
          <Field id="reg-email" label="Email" name="email" type="email" placeholder="hello@example.com" form={form} setForm={setForm} errors={errors} />
          <Field id="reg-phone" label="Phone (optional)" name="phone" type="tel" placeholder="9876543210" form={form} setForm={setForm} errors={errors} />
          <Field id="reg-password" label="Password" name="password" type="password" placeholder="••••••••" form={form} setForm={setForm} errors={errors} />
          <Field id="reg-confirm" label="Confirm Password" name="confirm" type="password" placeholder="••••••••" form={form} setForm={setForm} errors={errors} />
          <ErrorMsg msg={errorMsg} />
          <SubmitBtn loading={loading} label="Send Verification OTP" />
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerify} className="flex flex-col gap-5">
          <p
            style={{
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontFamily: 'DM Sans, sans-serif',
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            Enter the OTP sent to{' '}
            <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{form.email}</span>
          </p>

          <OtpInput
            key={otpKey}
            length={6}
            value={otp}
            onChange={setOtp}
            onResend={handleResend}
            expiresIn={300}
          />

          <ErrorMsg msg={errorMsg} />
          <SubmitBtn loading={loading} label="Verify & Create Account" />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <BackLink onClick={() => { setStep(1); setOtp(''); setErrorMsg(''); }} label="← Back to details" />
          </div>
        </form>
      )}

      <Divider />
      <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
        Already have an account?{' '}
        <Link to="/login" id="go-to-login" className="font-semibold" style={{ color: 'var(--gold)' }}>
          Sign in
        </Link>
      </p>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// LOGIN FLOW (password sub-mode)
// ═════════════════════════════════════════════════════════════════════════════
function LoginPasswordFlow({ isAdminLogin, onSwitchOtp, onSwitchForgot }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const validate = () => {
    const e = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 1) e.password = 'Password is required';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setErrorMsg('');
    try {
      const result = await api.login({ email: form.email, password: form.password });
      if (!result?.user) throw new Error('Unable to sign in. Please try again.');
      if (isAdminLogin && !result.user.isAdmin) throw new Error('Admin credentials are required for this page.');
      if (!isAdminLogin && result.user.isAdmin) throw new Error('Please use the separate admin login page.');

      storeUser(result.user);
      navigate(isAdminLogin && result.user.isAdmin ? '/admin' : '/');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field id="auth-email" label="Email" name="email" type="email" placeholder="hello@example.com" form={form} setForm={setForm} errors={errors} autoComplete="email" />
      <Field id="auth-password" label="Password" name="password" type="password" placeholder="••••••••" form={form} setForm={setForm} errors={errors} autoComplete="current-password" />

      {!isAdminLogin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <TextBtn onClick={onSwitchForgot}>Forgot Password?</TextBtn>
        </div>
      )}

      <ErrorMsg msg={errorMsg} />
      <SubmitBtn loading={loading} label="Enter the Treasury" />

      {!isAdminLogin && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
          <TextBtn onClick={onSwitchOtp}>Login with OTP instead</TextBtn>
        </div>
      )}
    </form>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// LOGIN WITH OTP FLOW
// ═════════════════════════════════════════════════════════════════════════════
function LoginOtpFlow({ onBack }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [otp, setOtp] = useState('');
  const [otpKey, setOtpKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setEmailError('');
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.sendOtp(email, 'login');
      if (res.quota_exceeded) {
        setErrorMsg('OTP service is currently unavailable. Please try again later.');
        return;
      }
      setStep(2);
      setOtpKey((k) => k + 1);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginOtp = async (e) => {
    e.preventDefault();
    if (otp.length < 6) {
      setErrorMsg('Please enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const result = await api.loginWithOtp(email, otp);
      if (!result?.user) throw new Error('Login failed. Please try again.');
      if (result.user.isAdmin) throw new Error('Please use the separate admin login page.');
      storeUser(result.user);
      navigate('/');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg('');
    try {
      const res = await api.sendOtp(email, 'login');
      if (res.quota_exceeded) {
        setErrorMsg('OTP service is currently unavailable. Please try again later.');
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <>
      <StepIndicator total={2} current={step} />

      {step === 1 && (
        <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
          <div>
            <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>
              Email
            </label>
            <input
              type="email"
              placeholder="hello@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className={`w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all bg-[var(--bg-secondary)] text-[var(--text-primary)] font-[DM_Sans] ${
                emailError ? 'border border-[#EF4444]' : 'border border-[var(--border)]'
              } focus:border-[var(--gold)]`}
            />
            {emailError && <p className="text-xs mt-1.5" style={{ color: '#EF4444' }}>{emailError}</p>}
          </div>
          <ErrorMsg msg={errorMsg} />
          <SubmitBtn loading={loading} label="Send OTP" />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <BackLink onClick={onBack} label="← Back to Password Login" />
          </div>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleLoginOtp} className="flex flex-col gap-5">
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'DM Sans, sans-serif', fontSize: 14, lineHeight: 1.6 }}>
            Enter the OTP sent to{' '}
            <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{email}</span>
          </p>
          <OtpInput
            key={otpKey}
            length={6}
            value={otp}
            onChange={setOtp}
            onResend={handleResend}
            expiresIn={300}
          />
          <ErrorMsg msg={errorMsg} />
          <SubmitBtn loading={loading} label="Login with OTP" />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <BackLink onClick={() => { setStep(1); setOtp(''); setErrorMsg(''); }} label="← Change email" />
          </div>
        </form>
      )}
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// FORGOT PASSWORD FLOW
// ═════════════════════════════════════════════════════════════════════════════
function ForgotPasswordFlow({ onBack }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [otp, setOtp] = useState('');
  const [otpKey, setOtpKey] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setEmailError('');
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.sendOtp(email, 'forgot_password');
      if (res.quota_exceeded) {
        setErrorMsg('OTP service is currently unavailable. Please try again later.');
        return;
      }
      setStep(2);
      setOtpKey((k) => k + 1);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.length < 6) {
      setErrorMsg('Please enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      await api.verifyOtp(email, otp, 'forgot_password');
      setStep(3);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (newPassword.length < 6) errs.newPassword = 'Password must be at least 6 characters';
    if (newPassword !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setPasswordErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setErrorMsg('');
    try {
      await api.resetPassword(email, otp, newPassword);
      setSuccessMsg('Password reset successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg('');
    try {
      const res = await api.sendOtp(email, 'forgot_password');
      if (res.quota_exceeded) {
        setErrorMsg('OTP service is currently unavailable. Please try again later.');
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <>
      <StepIndicator total={3} current={step} />

      {step === 1 && (
        <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
          <div>
            <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>
              Email
            </label>
            <input
              type="email"
              placeholder="hello@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className={`w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all bg-[var(--bg-secondary)] text-[var(--text-primary)] font-[DM_Sans] ${
                emailError ? 'border border-[#EF4444]' : 'border border-[var(--border)]'
              } focus:border-[var(--gold)]`}
            />
            {emailError && <p className="text-xs mt-1.5" style={{ color: '#EF4444' }}>{emailError}</p>}
          </div>
          <ErrorMsg msg={errorMsg} />
          <SubmitBtn loading={loading} label="Send Reset OTP" />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <BackLink onClick={onBack} label="← Back to Login" />
          </div>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyOtp} className="flex flex-col gap-5">
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'DM Sans, sans-serif', fontSize: 14, lineHeight: 1.6 }}>
            Enter the OTP sent to{' '}
            <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{email}</span>
          </p>
          <OtpInput
            key={otpKey}
            length={6}
            value={otp}
            onChange={setOtp}
            onResend={handleResend}
            expiresIn={300}
          />
          <ErrorMsg msg={errorMsg} />
          <SubmitBtn loading={loading} label="Verify OTP" />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <BackLink onClick={() => { setStep(1); setOtp(''); setErrorMsg(''); }} label="← Change email" />
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'DM Sans, sans-serif', fontSize: 14, lineHeight: 1.6, marginBottom: 4 }}>
            Set a new password for{' '}
            <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{email}</span>
          </p>

          <div>
            <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>
              New Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              className={`w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all bg-[var(--bg-secondary)] text-[var(--text-primary)] font-[DM_Sans] ${
                passwordErrors.newPassword ? 'border border-[#EF4444]' : 'border border-[var(--border)]'
              } focus:border-[var(--gold)]`}
            />
            {passwordErrors.newPassword && (
              <p className="text-xs mt-1.5" style={{ color: '#EF4444' }}>{passwordErrors.newPassword}</p>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>
              Confirm Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className={`w-full px-4 py-3.5 rounded-xl text-sm outline-none transition-all bg-[var(--bg-secondary)] text-[var(--text-primary)] font-[DM_Sans] ${
                passwordErrors.confirmPassword ? 'border border-[#EF4444]' : 'border border-[var(--border)]'
              } focus:border-[var(--gold)]`}
            />
            {passwordErrors.confirmPassword && (
              <p className="text-xs mt-1.5" style={{ color: '#EF4444' }}>{passwordErrors.confirmPassword}</p>
            )}
          </div>

          <ErrorMsg msg={errorMsg} />
          <SuccessMsg msg={successMsg} />
          <SubmitBtn loading={loading} label="Reset Password" />
        </form>
      )}
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN AuthPage EXPORT
// ═════════════════════════════════════════════════════════════════════════════
export default function AuthPage({ mode = 'login' }) {
  const isRegister   = mode === 'register';
  const isAdminLogin = mode === 'admin-login';
  const isLogin      = !isRegister && !isAdminLogin;

  // Sub-modes only apply to login
  const [subMode, setSubMode] = useState('password'); // 'password' | 'otp-login' | 'forgot-password'

  // Reset subMode when top-level mode changes
  useEffect(() => {
    setSubMode('password');
  }, [mode]);

  // ── title + subtitle based on mode/subMode ──
  const subtitle = isAdminLogin
    ? 'Royal Administration Access'
    : isRegister
    ? 'Become a Patron'
    : subMode === 'forgot-password'
    ? 'Account Recovery'
    : subMode === 'otp-login'
    ? 'Passwordless Access'
    : 'Welcome to the Royal House';

  const title = isAdminLogin
    ? 'Admin Login'
    : isRegister
    ? 'Join ALFARAS'
    : subMode === 'forgot-password'
    ? 'Reset Password'
    : subMode === 'otp-login'
    ? 'Login with OTP'
    : 'Enter';

  return (
    <PageWrapper>
      <CardHeader subtitle={subtitle} title={title} />

      {/* ── REGISTER ── */}
      {isRegister && <RegisterFlow />}

      {/* ── LOGIN (password) ── */}
      {isLogin && subMode === 'password' && (
        <>
          <LoginPasswordFlow
            isAdminLogin={false}
            onSwitchOtp={() => setSubMode('otp-login')}
            onSwitchForgot={() => setSubMode('forgot-password')}
          />
          <Divider />
          <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
            Don't have an account?{' '}
            <Link to="/register" id="go-to-register" className="font-semibold" style={{ color: 'var(--gold)' }}>
              Create one
            </Link>
          </p>
          <p className="text-xs text-center mt-4" style={{ color: 'var(--text-muted)' }}>
            Store administrator?{' '}
            <Link to="/admin/login" style={{ color: 'var(--gold)' }}>
              Admin login
            </Link>
          </p>
        </>
      )}

      {/* ── LOGIN with OTP ── */}
      {isLogin && subMode === 'otp-login' && (
        <>
          <LoginOtpFlow onBack={() => setSubMode('password')} />
          <Divider />
          <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold" style={{ color: 'var(--gold)' }}>
              Create one
            </Link>
          </p>
        </>
      )}

      {/* ── FORGOT PASSWORD ── */}
      {isLogin && subMode === 'forgot-password' && (
        <ForgotPasswordFlow onBack={() => setSubMode('password')} />
      )}

      {/* ── ADMIN LOGIN ── */}
      {isAdminLogin && (
        <>
          <LoginPasswordFlow
            isAdminLogin={true}
            onSwitchOtp={null}
            onSwitchForgot={null}
          />
          <Divider />
          <p className="text-xs text-center mt-2" style={{ color: 'var(--text-muted)' }}>
            Customer account?{' '}
            <Link to="/login" style={{ color: 'var(--gold)' }}>
              Customer login
            </Link>
          </p>
        </>
      )}

      <p className="text-xs text-center mt-4" style={{ color: 'var(--text-muted)' }}>
        By continuing, you agree to our{' '}
        <Link to="/privacy" style={{ color: 'var(--text-muted)', textDecoration: 'underline' }}>
          Privacy Policy
        </Link>
      </p>
    </PageWrapper>
  );
}
