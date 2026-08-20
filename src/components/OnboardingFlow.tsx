import { useState } from 'react';
import type { UserProfile } from '../App';

interface OnboardingFlowProps {
  onComplete: (profile: UserProfile) => void;
  onSkip: () => void;
}

const STYLE_OPTIONS = [
  { id: 'casual', label: 'Casual', emoji: '👟' },
  { id: 'chic',   label: 'Chic',   emoji: '👠' },
  { id: 'sport',  label: 'Sport',  emoji: '🏃' },
  { id: 'minimaliste', label: 'Minimaliste', emoji: '⬜' },
  { id: 'streetwear',  label: 'Street',      emoji: '🧢' },
  { id: 'classique',   label: 'Classique',   emoji: '🎩' },
  { id: 'boheme',      label: 'Bohème',      emoji: '🌸' },
  { id: 'preppy',      label: 'Preppy',      emoji: '🏇' },
];

export default function OnboardingFlow({ onComplete, onSkip }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Paris');
  const [styles, setStyles] = useState<string[]>([]);

  const STEPS = 3;

  const toggleStyle = (id: string) => {
    setStyles(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const finish = () => {
    onComplete({
      name: name.trim() || 'Toi',
      city: city.trim() || 'Paris',
      style: styles,
      onboarded: true,
    });
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'var(--bg-base)',
      zIndex: 200, display: 'flex', flexDirection: 'column',
      maxWidth: 480, margin: '0 auto',
    }}>
      {/* Background gradient */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '50%',
        background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(232,164,74,0.12) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Progress */}
      <div style={{ padding: '20px 20px 0', display: 'flex', gap: 6, position: 'relative' }}>
        {Array.from({ length: STEPS }).map((_, i) => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i <= step ? 'var(--amber)' : 'var(--border-subtle)',
            transition: 'background 0.3s ease',
          }} />
        ))}
      </div>

      {/* Skip */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 20px 0', position: 'relative' }}>
        <button onClick={onSkip} style={{
          fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-ui)',
          cursor: 'pointer', background: 'none', border: 'none',
        }}>
          Passer →
        </button>
      </div>

      {/* Step Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px 24px 0', position: 'relative', overflow: 'hidden' }}>

        {/* Step 0: Welcome */}
        {step === 0 && (
          <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <p className="label-kicker" style={{ marginBottom: 10 }}>Bienvenue</p>
              <h1 className="display-lg">
                Ton dressing,<br /><em style={{ color: 'var(--amber)' }}>maîtrisé.</em>
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginTop: 14, lineHeight: 1.6 }}>
                OpenGomart c'est l'appli dressing sans paywall. Tenues du jour, studio IA, valise capsule — tout gratuit, tout local.
              </p>
            </div>

            {/* Feature highlights */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { icon: '☀️', text: 'Suggestions de tenues chaque matin' },
                { icon: '🛍️', text: 'Check Before You Buy — Achète malin' },
                { icon: '🧳', text: 'Valise capsule pour chaque voyage' },
                { icon: '📊', text: 'Analyse ta garde-robe en profondeur' },
              ].map(f => (
                <div key={f.icon} style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--r-md)', padding: '12px 14px',
                }}>
                  <span style={{ fontSize: 20 }}>{f.icon}</span>
                  <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{f.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 1: Name & City */}
        {step === 1 && (
          <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div>
              <p className="label-kicker" style={{ marginBottom: 10 }}>À propos de toi</p>
              <h2 className="display-md">Comment tu t'appelles ?</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Ton prénom
                </label>
                <input
                  id="onboard-name"
                  className="input"
                  placeholder="Marie, Lucas, Alex…"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoFocus
                />
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Ta ville (pour la météo)
                </label>
                <input
                  id="onboard-city"
                  className="input"
                  placeholder="Paris, Lyon, Bordeaux…"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Style */}
        {step === 2 && (
          <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <p className="label-kicker" style={{ marginBottom: 10 }}>Style</p>
              <h2 className="display-md">Ton style, c'est quoi ?</h2>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 8 }}>
                Sélectionne tout ce qui te définit.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {STYLE_OPTIONS.map(s => (
                <button
                  key={s.id}
                  onClick={() => toggleStyle(s.id)}
                  style={{
                    background: styles.includes(s.id) ? 'var(--amber-glow)' : 'var(--bg-card)',
                    border: `1px solid ${styles.includes(s.id) ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                    borderRadius: 'var(--r-md)',
                    padding: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    color: styles.includes(s.id) ? 'var(--amber)' : 'var(--text-secondary)',
                    fontFamily: 'var(--font-ui)',
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  <span style={{ fontSize: 22 }}>{s.emoji}</span>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CTA */}
      <div style={{ padding: 24, paddingBottom: 36 }}>
        <button
          className="btn btn-amber"
          id={`onboard-next-${step}`}
          style={{ width: '100%', fontSize: 15, padding: '15px 24px' }}
          onClick={() => step < STEPS - 1 ? setStep(s => s + 1) : finish()}
        >
          {step === 0 ? 'Commencer' : step < STEPS - 1 ? 'Continuer' : 'Lancer mon dressing ✨'}
        </button>
      </div>
    </div>
  );
}
