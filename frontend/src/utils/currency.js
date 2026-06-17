/** KWD is stored internally as fils (1 KWD = 1000 fils). 1 KWD ≈ 310 INR. */
export const FILS_PER_KWD = 1000;
export const INR_PER_KWD = 310;

export const DEFAULT_SHIPPING_FEE = 2000; // 2.000 KWD
export const FREE_SHIPPING_THRESHOLD = 15000; // 15.000 KWD

export const toKwd = (fils) => (Number(fils) || 0) / FILS_PER_KWD;

export const toFils = (kwd) => Math.round((Number(kwd) || 0) * FILS_PER_KWD);

export const formatPrice = (priceInFils) => {
  const kwd = toKwd(priceInFils);
  return new Intl.NumberFormat('en-KW', {
    style: 'currency',
    currency: 'KWD',
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(kwd);
};

export const computeShipping = (cartTotalFils) =>
  cartTotalFils >= FREE_SHIPPING_THRESHOLD ? 0 : DEFAULT_SHIPPING_FEE;

export const inrToFils = (inr) => Math.round((Number(inr) || 0) / INR_PER_KWD * FILS_PER_KWD);
