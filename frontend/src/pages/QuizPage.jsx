import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SCENT_QUIZ_QUESTIONS } from '../data/mockData';
import { useProducts } from '../context/ProductsContext';
import ProductCard from '../components/ProductCard';
import { api } from '../services/api';

function getRecommendations(answers, products) {
  // Map quiz answer values to ALFARAS product chambers/properties
  const chambersFromMood = {
    'oud': ['oud'],
    'rose': ['rose'],
    'amber': ['amber'],
    'musk': ['musk', 'bakhoor'],
  };
  const chambersFromOccasion = {
    'dawn': ['rose', 'musk'],
    'night': ['oud', 'amber'],
    'ceremony': ['bakhoor', 'oud'],
    'always': ['musk', 'rose', 'amber', 'oud'],
  };
  const chambersFromElement = {
    'oud': ['oud'],
    'musk': ['bakhoor', 'musk'],
    'rose': ['rose'],
    'amber': ['amber'],
  };

  // Use named keys for reliable access regardless of insertion order
  const moodAnswer = answers.mood || answers['1'] || '';
  const occasionAnswer = answers.occasion || answers['2'] || '';
  const elementAnswer = answers.element || answers['3'] || '';

  const preferredChambers = [
    ...(chambersFromMood[moodAnswer] || []),
    ...(chambersFromOccasion[occasionAnswer] || []),
    ...(chambersFromElement[elementAnswer] || []),
  ];

  const scored = products.map(p => {
    let score = 0;
    const chamber = (p.chamber || '').toLowerCase();
    preferredChambers.forEach(c => { if (chamber === c) score++; });
    return { ...p, score };
  }).filter(p => p.score > 0);

  scored.sort((a, b) => b.score - a.score || a.id - b.id);

  // If no matches, return a sample of all products
  const results = scored.length > 0 ? scored.slice(0, 6) : products.slice(0, 6);

  // Deterministic match percentage based on score and product id (no Math.random)
  return results.map((p, idx) => {
    const baseScore = p.score || 1;
    const maxScore = results[0]?.score || 1;
    const matchPct = Math.round(70 + ((baseScore / maxScore) * 25) - (idx * 2));
    return { ...p, matchPct: Math.max(70, Math.min(98, matchPct)) };
  });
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

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('alfaras-user') || 'null');
    } catch {
      return null;
    }
  });

  // Listen for auth changes
  useEffect(() => {
    const handleAuth = () => {
      try {
        setUser(JSON.parse(localStorage.getItem('alfaras-user') || 'null'));
      } catch { setUser(null); }
    };
    window.addEventListener('alfaras-auth', handleAuth);
    return () => window.removeEventListener('alfaras-auth', handleAuth);
  }, []);

  useEffect(() => {
    if (products && products.length > 0) {
      if (user) {
        if (user.quizAnswers) {
          const recs = getRecommendations(user.quizAnswers, products.filter(p => p.is_active !== false));
          setResults(recs);
        } else {
          setResults(null);
        }
      } else {
        const saved = localStorage.getItem('essencia-quiz-answers-guest');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed.results) setResults(parsed.results);
          } catch {}
        } else {
          setResults(null);
        }
      }
    }
  }, [user?.id, products]);

  const handleSelect = (value) => {
    const newAnswers = { ...answers, [question.id]: value };
    setAnswers(newAnswers);
    setAnimating(true);
    setTimeout(async () => {
      setAnimating(false);
      if (step < total - 1) {
        setStep(step + 1);
      } else {
        const reducedAnswers = Object.values(newAnswers).reduce((acc, v, i) => {
          const keys = ['mood', 'occasion', 'element'];
          acc[keys[Math.min(i, keys.length - 1)]] = v;
          return acc;
        }, {});

        const recs = getRecommendations(reducedAnswers, products.filter(p => p.is_active !== false));

        if (user) {
          try {
            const res = await api.saveQuizAnswers(user.id, reducedAnswers);
            if (res.success && res.user) {
              localStorage.setItem('alfaras-user', JSON.stringify(res.user));
              window.dispatchEvent(new Event('alfaras-auth'));
            }
          } catch (err) {
            console.error('Failed to save quiz answers to db:', err);
          }
        } else {
          localStorage.setItem('essencia-quiz-answers-guest', JSON.stringify({ answers: newAnswers, results: recs }));
        }
        setResults(recs);
      }
    }, 300);
  };

  const restart = async () => {
    setStep(0);
    setAnswers({});
    setResults(null);
    if (user) {
      try {
        const res = await api.saveQuizAnswers(user.id, null);
        if (res.success && res.user) {
          localStorage.setItem('alfaras-user', JSON.stringify(res.user));
          window.dispatchEvent(new Event('alfaras-auth'));
        }
      } catch (err) {
        console.error('Failed to clear quiz answers in db:', err);
      }
    } else {
      localStorage.removeItem('essencia-quiz-answers-guest');
    }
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
              <span className="text-2xl">✦</span>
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
