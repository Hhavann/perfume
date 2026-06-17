import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatPrice, computeShipping } from '../data/mockData';
import { api } from '../services/api';

const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu & Kashmir'];

function CheckoutField({ id, label, name, placeholder, type = 'text', half = false, as, form, setForm, errors }) {
  return (
    <div className={half ? 'flex-1' : 'w-full'}>
      <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>{label}</label>
      {as === 'select' ? (
        <select
          id={id}
          value={form[name] || ''}
          onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
          className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
          style={{
            background: 'var(--bg-card)',
            border: `1px solid ${errors[name] ? '#EF4444' : 'var(--border)'}`,
            color: form[name] ? 'var(--text-primary)' : 'var(--text-muted)',
            fontFamily: 'DM Sans, sans-serif',
          }}
        >
          <option value="">Select state</option>
          {STATES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      ) : (
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={form[name] || ''}
          onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
          className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
          style={{
            background: 'var(--bg-card)',
            border: `1px solid ${errors[name] ? '#EF4444' : 'var(--border)'}`,
            color: 'var(--text-primary)',
            fontFamily: 'DM Sans, sans-serif',
          }}
        />
      )}
      {errors[name] && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors[name]}</p>}
    </div>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cartItems, cartTotal, clearCart } = useCart();
  const [placing, setPlacing] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', address: '', city: '', state: '', pincode: '' });
  const [errors, setErrors] = useState({});
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('alfaras-user') || 'null'));
  const [emailOption, setEmailOption] = useState(user ? 'registered' : 'another');
  const [customEmail, setCustomEmail] = useState('');

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscountVal, setCouponDiscountVal] = useState(0);
  const [couponDiscountType, setCouponDiscountType] = useState('percentage');

  useEffect(() => {
    // Read applied coupon

    // Read applied coupon
    try {
      const saved = localStorage.getItem('alfaras-applied-coupon');
      if (saved) {
        const parsed = JSON.parse(saved);
        setCouponCode(parsed.code);
        setCouponDiscountVal(parsed.discountVal);
        setCouponDiscountType(parsed.discountType);
      }
    } catch (e) {
      localStorage.removeItem('alfaras-applied-coupon');
    }
  }, []);

  const SHIPPING = computeShipping(cartTotal);
  const discount = couponCode
    ? (couponDiscountType === 'percentage'
        ? Math.floor(cartTotal * (couponDiscountVal / 100))
        : couponDiscountVal)
    : 0;
  const total = Math.max(0, cartTotal - discount + SHIPPING);

  // Block Admins from checking out
  if (user && user.isAdmin) {
    return (
      <main className="section-pad">
        <div className="container text-center py-20" style={{ maxWidth: 600, margin: '0 auto' }}>
          <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 64, color: 'var(--gold)', opacity: 0.2 }}>الفرس</p>
          <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 24, color: 'var(--gold)', letterSpacing: '0.1em', margin: '24px 0 12px' }}>
            Administrative Shield Active
          </h2>
          <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', color: 'var(--text-muted)', marginBottom: 32, lineHeight: 1.6 }}>
            Administrators are restricted from placing customer orders to preserve the inventory ledgers.
          </p>
          <button className="btn-seal btn-seal-dark" onClick={() => navigate('/admin')}>
            Enter Admin Dashboard
          </button>
        </div>
      </main>
    );
  }

  // If cart is empty, redirect to cart page
  if (cartItems.length === 0 && !placing) {
    return (
      <main className="section-pad">
        <div className="container text-center py-20" style={{ maxWidth: 600, margin: '0 auto' }}>
          <p style={{ fontFamily: 'var(--font-arabic)', fontSize: 64, color: 'var(--gold)', opacity: 0.2 }}>الفرس</p>
          <h2 style={{ fontFamily: 'var(--font-cinzel)', fontSize: 24, color: 'var(--gold)', letterSpacing: '0.1em', margin: '24px 0 12px' }}>
            Your Cart is Empty
          </h2>
          <button className="btn-seal btn-seal-dark" onClick={() => navigate('/shop')}>
            Go to the Treasury
          </button>
        </div>
      </main>
    );
  }

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full Name is required';
    if (!/^[6-9]\d{9}$/.test(form.phone)) e.phone = 'Enter a valid 10-digit phone number';
    if (!form.address.trim()) e.address = 'Shipping Address is required';
    if (!form.city.trim()) e.city = 'City is required';
    if (!form.state) e.state = 'Select a state';
    if (!/^\d{6}$/.test(form.pincode)) e.pincode = 'Enter a valid 6-digit pincode';
    
    if (emailOption === 'another') {
      if (!customEmail.trim()) {
        e.customEmail = 'Email address is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customEmail)) {
        e.customEmail = 'Enter a valid email address';
      }
    }
    return e;
  };

  const handlePlaceOrder = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setPlacing(true);

    try {
      // Step 1: Pre-save Order in Backend Database
      const orderData = {
        userId: user?.id,
        address: form,
        items: cartItems,
        couponCode: couponCode || null,
        couponDiscount: discount,
        email: emailOption === 'registered' ? user?.email : (emailOption === 'another' ? customEmail : null)
      };

      const result = await api.createOrder(orderData);

      if (!result || !result.success || !result.orderId) {
        throw new Error(result.message || 'Failed to register your order request in our archives.');
      }

      // Step 2: Format the professional WhatsApp order message
      let productsText = '';
      cartItems.forEach((item, index) => {
        productsText += `${index + 1}. ${item.product.name}\nSize: ${item.size.ml} ml\nQuantity: ${item.quantity}\nUnit Price: ${formatPrice(item.size.price)}\nLine Total: ${formatPrice(item.size.price * item.quantity)}\n\n`;
      });

      const formattedMsg = `✦ ALFARAS ORDER

Customer Name:
${form.name}

Phone:
${form.phone}

Address:
${form.address}, ${form.city}, ${form.state} - ${form.pincode}

Products:
${productsText}Coupon Applied:
${couponCode || 'None'}

Discount:
${formatPrice(discount)}

Subtotal:
${formatPrice(cartTotal)}

Shipping:
${formatPrice(SHIPPING)}

Total:
${formatPrice(total)}

Order ID:
#${result.orderId}

Verification Token:
${result.verificationToken || 'None'}

Please confirm availability, payment details, and shipping information.`;

      // Save formatted message in localStorage as fallback
      localStorage.setItem('alfaras-last-wa-msg', formattedMsg);

      // Step 3: Clear Cart & Coupon state
      clearCart();
      localStorage.removeItem('alfaras-applied-coupon');

      // Step 4: Open WhatsApp window
      const waUrl = `https://wa.me/918015038981?text=${encodeURIComponent(formattedMsg)}`;
      window.open(waUrl, '_blank');

      // Step 5: Navigate to Order Confirmation Page
      navigate(`/order-confirmation?orderId=${result.orderId}`);
    } catch (err) {
      setErrors({ form: err.message || 'An error occurred during checkout. Please try again.' });
    } finally {
      setPlacing(false);
    }
  };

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
        <h1 className="font-display font-semibold mb-10" style={{ fontSize: '48px', color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
          Checkout
        </h1>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left — form */}
          <div className="flex-1">
            <div className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <h2 className="font-semibold mb-6 flex items-center gap-2" style={{ color: 'var(--text-primary)', fontSize: '15px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                <span style={{ color: 'var(--gold)' }}>01</span> Shipping & Delivery Details
              </h2>
              
              <div className="flex flex-col gap-4">
                <div className="flex gap-4">
                  <CheckoutField id="checkout-name" label="Full Name" name="name" placeholder="Priya Sharma" half form={form} setForm={setForm} errors={errors} />
                  <CheckoutField id="checkout-phone" label="Phone" name="phone" placeholder="9876543210" type="tel" half form={form} setForm={setForm} errors={errors} />
                </div>
                
                <CheckoutField id="checkout-address" label="Shipping Address" name="address" placeholder="Flat / House no., Street, Area, landmark" form={form} setForm={setForm} errors={errors} />
                
                <div className="flex gap-4">
                  <CheckoutField id="checkout-city" label="City" name="city" placeholder="Mumbai" half form={form} setForm={setForm} errors={errors} />
                  <CheckoutField id="checkout-state" label="State" name="state" placeholder="" as="select" half form={form} setForm={setForm} errors={errors} />
                </div>
                
                <div className="flex gap-4">
                  <CheckoutField id="checkout-pincode" label="Pincode" name="pincode" placeholder="400001" half form={form} setForm={setForm} errors={errors} />
                  <div className="flex-1" />
                </div>
              </div>
            </div>

            {/* Section 02: Invoice Email Preferences */}
            <div className="rounded-2xl p-6 mt-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <h2 className="font-semibold mb-6 flex items-center gap-2" style={{ color: 'var(--text-primary)', fontSize: '15px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                <span style={{ color: 'var(--gold)' }}>02</span> Invoice Email Preferences
              </h2>
              
              <div className="flex flex-col gap-4">
                {user ? (
                  <>
                    <label className="flex items-center gap-3 cursor-pointer text-sm" style={{ color: 'var(--text-primary)' }}>
                      <input 
                        type="radio" 
                        name="emailOption" 
                        value="registered" 
                        checked={emailOption === 'registered'} 
                        onChange={() => setEmailOption('registered')}
                        className="accent-amber-500" 
                      />
                      <span>Send invoice to registered email: <strong style={{ color: 'var(--gold)' }}>{user.email}</strong></span>
                    </label>
                    
                    <label className="flex items-center gap-3 cursor-pointer text-sm" style={{ color: 'var(--text-primary)' }}>
                      <input 
                        type="radio" 
                        name="emailOption" 
                        value="another" 
                        checked={emailOption === 'another'} 
                        onChange={() => setEmailOption('another')}
                        className="accent-amber-500" 
                      />
                      <span>Send invoice to a different email address</span>
                    </label>
                  </>
                ) : (
                  <label className="flex items-center gap-3 cursor-pointer text-sm" style={{ color: 'var(--text-primary)' }}>
                    <input 
                      type="radio" 
                      name="emailOption" 
                      value="another" 
                      checked={emailOption === 'another'} 
                      onChange={() => setEmailOption('another')}
                      className="accent-amber-500" 
                    />
                    <span>Send invoice to my email address</span>
                  </label>
                )}

                <label className="flex items-center gap-3 cursor-pointer text-sm" style={{ color: 'var(--text-primary)' }}>
                  <input 
                    type="radio" 
                    name="emailOption" 
                    value="none" 
                    checked={emailOption === 'none'} 
                    onChange={() => setEmailOption('none')}
                    className="accent-amber-500" 
                  />
                  <span>Do not send an email invoice receipt</span>
                </label>

                {emailOption === 'another' && (
                  <div className="mt-2 pl-6">
                    <label className="text-xs font-semibold tracking-widest uppercase mb-2 block" style={{ color: 'var(--text-muted)' }}>
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="hello@example.com"
                      value={customEmail}
                      onChange={e => setCustomEmail(e.target.value)}
                      className="px-4 py-3 rounded-xl text-sm outline-none transition-all w-full md:w-80"
                      style={{
                        background: 'var(--bg-card-nest, #1a140b)',
                        border: `1px solid ${errors.customEmail ? '#EF4444' : 'var(--border)'}`,
                        color: 'var(--text-primary)',
                        fontFamily: 'DM Sans, sans-serif',
                      }}
                    />
                    {errors.customEmail && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{errors.customEmail}</p>}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right — summary */}
          <div className="lg:w-96 flex-shrink-0">
            <div className="rounded-2xl p-6 sticky top-24" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <h2 className="font-display font-semibold text-xl mb-5" style={{ color: 'var(--text-primary)' }}>Order Summary</h2>

              <div className="flex flex-col gap-3 mb-5 max-h-56 overflow-y-auto pr-1">
                {cartItems.map(item => (
                  <div key={item.key} className="flex gap-3 items-center">
                    <img src={item.product.image} alt={item.product.name} className="w-12 h-14 object-cover rounded-lg flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs truncate font-medium" style={{ color: 'var(--text-primary)' }}>{item.product.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{item.size.ml}ml × {item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold flex-shrink-0" style={{ color: 'var(--text-primary)' }}>{formatPrice(item.size.price * item.quantity)}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                <div className="flex justify-between text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <span>Subtotal</span><span>{formatPrice(cartTotal)}</span>
                </div>
                
                {discount > 0 && (
                  <div className="flex justify-between text-sm" style={{ color: '#10B981' }}>
                    <span>Coupon ({couponCode})</span><span>−{formatPrice(discount)}</span>
                  </div>
                )}
                
                <div className="flex justify-between text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <span>Shipping</span>
                  <span style={{ color: SHIPPING === 0 ? '#10B981' : 'inherit' }}>{SHIPPING === 0 ? 'FREE' : formatPrice(SHIPPING)}</span>
                </div>
                
                <div className="flex justify-between font-bold text-base pt-3" style={{ borderTop: '1px solid var(--border)', color: 'var(--text-primary)' }}>
                  <span>Total</span><span>{formatPrice(total)}</span>
                </div>
              </div>

              <button
                id="place-order-btn"
                onClick={handlePlaceOrder}
                disabled={placing}
                className="btn-seal btn-seal-dark w-full mt-5"
                style={{
                  padding: '16px',
                  border: 'none',
                  opacity: placing ? 0.7 : 1,
                  cursor: placing ? 'not-allowed' : 'pointer',
                }}
              >
                {placing ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Saving Order…
                  </span>
                ) : 'Order via WhatsApp'}
              </button>

              {errors.form && <p className="text-xs text-center mt-3" style={{ color: '#EF4444' }}>{errors.form}</p>}

              <p className="text-xs text-center mt-4" style={{ color: 'var(--text-muted)', lineHeight: 1.4 }}>
                📱 You will be redirected to WhatsApp to confirm delivery and complete payment.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
