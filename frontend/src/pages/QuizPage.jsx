import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SCENT_QUIZ_QUESTIONS } from '../data/mockData';
import { useProducts } from '../context/ProductsContext';
import ProductCard from '../components/ProductCard';

function getRecommendations(answers, products) {
  return products.filter(p => {
    let score = 0;
    if (answers.gender && (p.gender === answers.gender || p.gender === 'unisex')) score += 2;
    if (answers.budget === 'luxe' && p.tier === 'luxe') score += 2;
    if (answers.budget === 'budget' && p.price < 500) score += 2;
    if (answers.budget === 'mid-low' && p.price >= 500 && p.price < 2000) score += 2;
    if (answers.budget === 'mid-high' && p.price >= 2000 && p.price < 8000) score += 2;
    if (answers.mood === 'fresh' && ['fresh', 'aquatic', 'citrus'].includes(p.fragranceType)) score += 1;
    if (answers.mood === 'warm' && ['oriental', 'gourmand', 'woody'].includes(p.fragranceType)) score += 1;
    if (answers.mood === 'mysterious' && ['musky', 'oriental', 'spicy'].includes(p.fragranceType)) score += 1;
    if (answers.mood === 'playful' && ['fruity', 'floral', 'citrus'].includes(p.fragranceType)) score += 1;
    if (answers.intensity === 'strong' && p.concentration === 'EDP') score += 1;
    if (answers.intensity === 'light' && p.concentration === 'EDT') score += 1;
    return score >= 2;
  }).slice(0, 5).map(p => ({ ...p, matchPct: Math.floor(70 + Math.random() * 28) }));
}

export default function QuizPage() {
  const navigate = useNavigate();
  const { products } = useProducts();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState(null);
  const [animating, setAnimating] = useState(false);

  const total = SCENT_QUIZ_QUESTIONS.length;
  const question = SCENT_QUIZ_QUESTIONS[step];

  useEffect(() => {
    const saved = localStorage.getItem('essencia-quiz-answers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.results) setResults(parsed.results);
      } catch {}
    }
  }, []);

  const handleSelect = (value) => {
    const newAnswers = { ...answers, [question.id]: value };
    setAnswers(newAnswers);
    setAnimating(true);
    setTimeout(() => {
      setAnimating(false);
      if (step < total - 1) {
        setStep(step + 1);
      } else {
        const recs = getRecommendations(Object.values(newAnswers).reduce((acc, v, i) => {
          const keys = ['mood', 'occasion', 'intensity', 'gender', 'budget'];
          acc[keys[i]] = v;
          return acc;
        }, {}), products);
        setResults(recs);
        localStorage.setItem('essencia-quiz-answers', JSON.stringify({ answers: newAnswers, results: recs }));
      }
    }, 300);
  };

  const restart = () => {
    setStep(0); setAnswers({}); setResults(null);
    localStorage.removeItem('essencia-quiz-answers');
  };

  if (results) {
    return (
      <main className="section-pad" style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
        <div className="container max-w-4xl">
          <div className="mb-6">
            <button 
              onClick={() => navigate(-1)} 
              className="btn-seal btn-seal-ghost" 
              style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
            >
              ← Back
            </button>
          </div>
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ background: 'rgba(201,168,76,0.12)', border: '1px solid var(--gold)' }}>
              <span className="text-2xl">✨</span>
            </div>
            <p className="section-subheading">Your Personalized Results</p>
            <h1 className="section-heading mt-2" style={{ fontSize: '48px' }}>Your Perfect Scents</h1>
            <p className="mt-3 text-base" style={{ color: 'var(--text-muted)' }}>
              Based on your answers, we've curated {results.length} fragrance{results.length !== 1 ? 's' : ''} just for you.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-12">
            {results.map((product) => (
              <div key={product.id} className="relative">
                <div
                  className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full text-xs font-bold"
                  style={{ background: 'var(--gold)', color: '#0A0A0A', whiteSpace: 'nowrap' }}
                >
                  {product.matchPct}% Match
                </div>
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-4">
            <button className="btn-seal btn-seal-ghost" onClick={restart}>Retake Quiz</button>
            <button className="btn-seal btn-seal-dark" onClick={() => navigate('/shop')}>Browse All</button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px' }}>
      <div style={{ width: '100%', maxWidth: 640 }}>
        <div className="mb-6" style={{ alignSelf: 'flex-start' }}>
          <button 
            onClick={() => navigate(-1)} 
            className="btn-seal btn-seal-ghost" 
            style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
          >
            ← Back
          </button>
        </div>
        {/* Progress */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>
              Question {step + 1} of {total}
            </span>
            <span className="text-xs" style={{ color: 'var(--gold)' }}>{Math.round(((step) / total) * 100)}% complete</span>
          </div>
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${((step) / total) * 100}%` }} />
          </div>
        </div>

        {/* Question */}
        <div
          style={{
            opacity: animating ? 0 : 1,
            transform: animating ? 'translateY(16px)' : 'translateY(0)',
            transition: 'opacity 0.25s ease, transform 0.25s ease',
          }}
        >
          <h1
            className="font-display font-medium mb-8 text-center"
            style={{ fontSize: 'clamp(24px, 4vw, 36px)', color: 'var(--text-primary)', letterSpacing: '0.02em', lineHeight: 1.3 }}
          >
            {question.question}
          </h1>

          <div className="flex flex-col gap-3">
            {question.options.map((opt) => (
              <button
                key={opt.value}
                id={`quiz-opt-${opt.value}`}
                className={`quiz-option ${answers[question.id] === opt.value ? 'selected' : ''}`}
                onClick={() => handleSelect(opt.value)}
              >
                <span className="text-2xl">{opt.emoji}</span>
                <div className="text-left flex-1">
                  <p className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{opt.label}</p>
                </div>
                {answers[question.id] === opt.value && (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="7" fill="var(--gold)"/>
                    <path d="M5 8l2 2 4-4" stroke="#0A0A0A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>
            ))}
          </div>

          {step > 0 && (
            <button
              className="mt-6 text-sm mx-auto block"
              style={{ color: 'var(--text-muted)' }}
              onClick={() => setStep(step - 1)}
            >
              ← Back
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
