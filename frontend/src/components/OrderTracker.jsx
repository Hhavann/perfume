const STATUS_ORDER = ['WhatsApp Pending', 'Confirmed', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const STEPS = [
  { key: 'pending', label: 'WhatsApp Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'paid', label: 'Paid' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

function getStepIndex(status) {
  return STEPS.findIndex(step => step.label === status);
}

export default function OrderTracker({ order }) {
  const activeIndex = getStepIndex(order.status);

  if (order.status === 'Cancelled') {
    return (
      <div className="order-tracker-cancelled">
        <p>Order Cancelled</p>
      </div>
    );
  }

  return (
    <div className="order-tracker">
      <div className="order-tracker-heading">
        <p>Order Journey</p>
        <span>{order.status}</span>
      </div>
      <div className="order-tracker-scroll">
        <div className="order-tracker-steps">
          <div className="order-tracker-line" />
          <div
            className="order-tracker-line order-tracker-line-active"
            style={{ width: `${Math.max(0, activeIndex) * (100 / STEPS.length)}%` }}
          />
          {STEPS.map((step, index) => {
            const done = index <= activeIndex;
            const current = index === activeIndex;
            return (
              <div className={`order-tracker-step${done ? ' done' : ''}${current ? ' current' : ''}`} key={step.key}>
                <div className="order-tracker-dot">
                  {done ? (
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path d="M3 7L6 10L11 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : <span>{index + 1}</span>}
                </div>
                <p>{step.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export { STATUS_ORDER };
