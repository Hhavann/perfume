import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * OtpInput – Premium OTP input component for ALFARAS
 *
 * Props:
 *   length      {number}   – number of OTP digits (default 6)
 *   value       {string}   – current OTP string (controlled)
 *   onChange    {fn}       – called with new OTP string
 *   onResend    {fn}       – called when user clicks Resend
 *   disabled    {boolean}  – disables all inputs
 *   expiresIn   {number}   – seconds until OTP expires (default 300)
 */
export default function OtpInput({
  length = 6,
  value = '',
  onChange,
  onResend,
  disabled = false,
  expiresIn = 300,
}) {
  // ── refs ──────────────────────────────────────────────────────────────────
  const inputRefs = useRef([]);

  // ── timer state ───────────────────────────────────────────────────────────
  const [secondsLeft, setSecondsLeft] = useState(expiresIn);
  const [resendCooldown, setResendCooldown] = useState(60);

  // Reset timer whenever expiresIn prop changes (e.g. after resend)
  useEffect(() => {
    setSecondsLeft(expiresIn);
    setResendCooldown(60);
  }, [expiresIn]);

  // Main countdown
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  // Resend cooldown countdown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setInterval(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [resendCooldown]);

  // ── helpers ───────────────────────────────────────────────────────────────
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const digits = Array.from({ length }, (_, i) => value[i] || '');

  const updateValue = useCallback(
    (newDigits) => {
      onChange && onChange(newDigits.join(''));
    },
    [onChange]
  );

  // ── input handlers ────────────────────────────────────────────────────────
  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const newDigits = [...digits];
      if (newDigits[index]) {
        newDigits[index] = '';
        updateValue(newDigits);
      } else if (index > 0) {
        newDigits[index - 1] = '';
        updateValue(newDigits);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleChange = (e, index) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) return;

    const newDigits = [...digits];

    // Handle multi-char input (e.g. autofill)
    if (raw.length > 1) {
      for (let i = 0; i < length; i++) {
        newDigits[i] = raw[i] || '';
      }
      updateValue(newDigits);
      const nextFocus = Math.min(raw.length, length - 1);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    newDigits[index] = raw[0];
    updateValue(newDigits);
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    const newDigits = Array.from({ length }, (_, i) => pasted[i] || '');
    updateValue(newDigits);
    const nextFocus = Math.min(pasted.length, length - 1);
    inputRefs.current[nextFocus]?.focus();
  };

  const handleFocus = (e) => {
    e.target.select();
  };

  // ── resend ────────────────────────────────────────────────────────────────
  const handleResend = () => {
    if (resendCooldown > 0) return;
    onResend && onResend();
    setSecondsLeft(expiresIn);
    setResendCooldown(60);
    onChange && onChange('');
    setTimeout(() => inputRefs.current[0]?.focus(), 50);
  };

  // ── derived ───────────────────────────────────────────────────────────────
  const isExpired = secondsLeft <= 0;
  const canResend = resendCooldown <= 0;
  const isDisabled = disabled || isExpired;

  // ── styles ────────────────────────────────────────────────────────────────
  const getBoxStyle = (idx) => ({
    width: 48,
    height: 56,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 700,
    border: `2px solid ${digits[idx] ? 'var(--gold)' : 'var(--border)'}`,
    borderRadius: 12,
    background: 'var(--bg-secondary)',
    color: 'var(--text-primary)',
    outline: 'none',
    fontFamily: 'DM Sans, sans-serif',
    transition: 'border-color 0.2s ease',
    caretColor: 'var(--gold)',
    opacity: isDisabled ? 0.55 : 1,
    cursor: isDisabled ? 'not-allowed' : 'text',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      {/* ── digit boxes ── */}
      <div style={{ display: 'flex', gap: 8 }} onPaste={handlePaste}>
        {Array.from({ length }, (_, idx) => (
          <input
            key={idx}
            ref={(el) => (inputRefs.current[idx] = el)}
            type="text"
            inputMode="numeric"
            pattern="\d*"
            maxLength={1}
            value={digits[idx]}
            disabled={isDisabled}
            autoComplete="one-time-code"
            style={getBoxStyle(idx)}
            onChange={(e) => handleChange(e, idx)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            onFocus={(e) => {
              handleFocus(e);
              // Gold border on focus
              e.currentTarget.style.borderColor = 'var(--gold)';
            }}
            onBlur={(e) => {
              // Restore border based on fill state
              e.currentTarget.style.borderColor = digits[idx] ? 'var(--gold)' : 'var(--border)';
            }}
          />
        ))}
      </div>

      {/* ── timer / expired notice ── */}
      <div style={{ textAlign: 'center' }}>
        {isExpired ? (
          <p
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#EF4444',
              fontFamily: 'DM Sans, sans-serif',
              letterSpacing: '0.02em',
            }}
          >
            OTP expired
          </p>
        ) : (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'DM Sans, sans-serif' }}>
            Expires in{' '}
            <span
              style={{
                fontWeight: 700,
                color: secondsLeft < 60 ? '#F59E0B' : 'var(--gold)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatTime(secondsLeft)}
            </span>
          </p>
        )}
      </div>

      {/* ── resend button ── */}
      <div style={{ textAlign: 'center' }}>
        {canResend ? (
          <button
            type="button"
            onClick={handleResend}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'DM Sans, sans-serif',
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--gold)',
              textDecoration: 'underline',
              textUnderlineOffset: 3,
              padding: 0,
              transition: 'opacity 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.75')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
          >
            Resend OTP
          </button>
        ) : (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'DM Sans, sans-serif' }}>
            Resend in{' '}
            <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              {resendCooldown}s
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
