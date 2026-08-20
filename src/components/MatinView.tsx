import { useState, useEffect } from 'react';
import type { ClothingItem } from '../types';
import type { UserProfile } from '../App';
import { stylistEngine } from '../services/stylistEngine';

interface MatinViewProps {
  items: ClothingItem[];
  onItemsChange: () => Promise<void>;
  profile: UserProfile;
  showToast: (msg: string, icon?: string) => void;
  onOpenSettings: () => void;
}

interface WeatherInfo {
  temp: number;
  condition: string;
  emoji: string;
  description: string;
}

const MOCK_WEATHER: WeatherInfo = {
  temp: 22,
  condition: 'ensoleillé',
  emoji: '☀️',
  description: 'Parfait pour sortir !',
};

// Get motivational greeting
function getGreeting(name: string): { salut: string; sub: string } {
  const h = new Date().getHours();
  let salut = '';
  if (h < 5)        salut = 'Bonne nuit';
  else if (h < 12)  salut = 'Bonjour';
  else if (h < 18)  salut = 'Bon après-midi';
  else               salut = 'Bonsoir';
  const n = name && name !== 'Toi' ? `, ${name}` : '';
  const subs = [
    'Qu\'est-ce qu\'on met aujourd\'hui ?',
    'Ton dressing t\'attend.',
    'Une nouvelle tenue, une nouvelle journée.',
    'Style check !',
  ];
  const sub = subs[new Date().getDay() % subs.length];
  return { salut: salut + n, sub };
}

// Day date formatting
function todayLabel(): string {
  return new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
}

export default function MatinView({ items, profile, showToast, onOpenSettings }: MatinViewProps) {
  const [weather, setWeather] = useState<WeatherInfo>(MOCK_WEATHER);
  const [outfit, setOutfit] = useState<ClothingItem[]>([]);
  const [savedOutfit, setSavedOutfit] = useState<ClothingItem[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [outfitWorn, setOutfitWorn] = useState(false);
  const [showWeatherEdit, setShowWeatherEdit] = useState(false);
  const [tempInput, setTempInput] = useState(weather.temp.toString());

  // ── Generate outfit ──────────────────────────────────────
  const generateOutfit = async () => {
    if (items.length < 2) return;
    setGenerating(true);
    await new Promise(r => setTimeout(r, 900));
    try {
      const suggestion = stylistEngine.generateDailyOutfit(items, {
        weather: weather.condition,
        temperature: weather.temp,
        occasion: 'everyday',
      });
      setOutfit(suggestion);
      setSavedOutfit(null);
      setOutfitWorn(false);
    } catch {
      // fallback: random 2-3 items
      const shuffled = [...items].sort(() => Math.random() - 0.5).slice(0, 3);
      setOutfit(shuffled);
    }
    setGenerating(false);
  };

  // ── Auto-generate on mount ───────────────────────────────
  useEffect(() => {
    if (items.length > 0) generateOutfit();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const { salut, sub } = getGreeting(profile.name);

  const markOutfitWorn = () => {
    setOutfitWorn(true);
    showToast('Tenue enregistrée ! +1 porté.', '✅');
  };

  const saveOutfit = () => {
    setSavedOutfit(outfit);
    showToast('Tenue sauvegardée !', '❤️');
  };

  return (
    <div>
      {/* ── Hero Header ─────────────────────────────────── */}
      <div style={{
        padding: '52px 20px 24px',
        background: 'linear-gradient(180deg, rgba(232,164,74,0.08) 0%, transparent 100%)',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--amber)', marginBottom: 6 }}>
              {todayLabel()}
            </p>
            <h1 className="display-lg" style={{ marginBottom: 4 }}>{salut}</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{sub}</p>
          </div>
          <button
            id="btn-settings"
            onClick={onOpenSettings}
            className="btn-icon"
            aria-label="Paramètres"
          >
            ⚙️
          </button>
        </div>

        {/* Weather + Wardrobe Stats Row */}
        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <button
            className="weather-badge"
            id="btn-weather"
            onClick={() => setShowWeatherEdit(true)}
          >
            <span>{weather.emoji}</span>
            <span>{weather.temp}°C · {weather.condition}</span>
          </button>
          <div className="weather-badge" style={{ cursor: 'default' }}>
            <span>👗</span>
            <span>{items.length} pièces</span>
          </div>
        </div>
      </div>

      <div className="page">

        {/* ── Today's Outfit ──────────────────────────────── */}
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <p className="label-kicker" style={{ marginBottom: 3 }}>Tenue du jour</p>
              <h2 className="section-title" style={{ fontSize: '1.3rem' }}>Proposée par l'IA</h2>
            </div>
            <button
              id="btn-regenerate"
              className="btn btn-ghost"
              onClick={generateOutfit}
              disabled={generating || items.length < 2}
              style={{ fontSize: 12, padding: '8px 14px' }}
            >
              {generating ? <span className="animate-spin">↻</span> : '↻'} Regénérer
            </button>
          </div>

          {items.length < 2 ? (
            <div className="empty-state">
              <div className="empty-icon">👗</div>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                Ajoute au moins 2 vêtements dans ton dressing pour générer une tenue.
              </p>
            </div>
          ) : generating ? (
            <div style={{
              height: 220, background: 'var(--bg-card)', borderRadius: 'var(--r-xl)',
              border: '1px solid var(--border-subtle)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12,
            }}>
              <div className="animate-spin" style={{ fontSize: 28 }}>✦</div>
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Analyse de ta garde-robe…</p>
            </div>
          ) : outfit.length > 0 ? (
            <div>
              <div className="flatlay" style={{ minHeight: 200 }}>
                {outfit.map((item, i) => (
                  <div key={item.id} className="flatlay-item animate-fade" style={{ animationDelay: `${i * 80}ms` }}>
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} style={{ maxWidth: 90, maxHeight: 110 }} />
                    ) : (
                      <div style={{
                        width: 80, height: 100,
                        background: `linear-gradient(145deg, ${item.color || '#2a2a30'}, #1A1A20)`,
                        borderRadius: 'var(--r-md)', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: 28,
                      }}>
                        {item.category === 'hauts' ? '👕' : item.category === 'bas' ? '👖' : item.category === 'chaussures' ? '👟' : '👔'}
                      </div>
                    )}
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>

              {/* Outfit actions */}
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                {!outfitWorn ? (
                  <button
                    id="btn-mark-worn"
                    className="btn btn-primary"
                    style={{ flex: 1, fontSize: 13 }}
                    onClick={markOutfitWorn}
                  >
                    ✓ Je porte ça aujourd'hui
                  </button>
                ) : (
                  <div style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    gap: 6, padding: '12px', background: 'var(--sage-glow)',
                    border: '1px solid rgba(107,158,122,0.4)', borderRadius: 'var(--r-full)',
                    fontSize: 13, fontWeight: 600, color: 'var(--sage)',
                  }}>
                    ✓ Tenue validée !
                  </div>
                )}
                <button
                  id="btn-save-outfit"
                  className="btn-icon"
                  onClick={saveOutfit}
                  title="Sauvegarder"
                  style={{ width: 44, height: 44 }}
                >
                  {savedOutfit ? '❤️' : '🤍'}
                </button>
                <button
                  id="btn-share-outfit"
                  className="btn-icon"
                  title="Partager"
                  style={{ width: 44, height: 44 }}
                >
                  ↗
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {/* ── Quick Stats Row ──────────────────────────────── */}
        <section>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{items.length}</div>
              <div className="stat-label">Pièces dans le dressing</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                {Math.round(items.reduce((sum, i) => sum + (i.wearCount || 0), 0) / Math.max(items.length, 1))}×
              </div>
              <div className="stat-label">Portés en moyenne</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                {items.filter(i => (i.wearCount || 0) === 0).length}
              </div>
              <div className="stat-label">Jamais portés</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ fontSize: '1.2rem' }}>
                {items.length > 0 ? (() => {
                  const totalValue = items.reduce((s, i) => s + (i.price || 0), 0);
                  const totalWears = items.reduce((s, i) => s + (i.wearCount || 1), 0);
                  return totalWears > 0 ? `${(totalValue / totalWears).toFixed(0)}€` : '—';
                })() : '—'}
              </div>
              <div className="stat-label">Coût par porté moyen</div>
            </div>
          </div>
        </section>

        {/* ── Most Worn ────────────────────────────────────── */}
        {items.filter(i => (i.wearCount || 0) > 0).length > 0 && (
          <section>
            <p className="label-kicker" style={{ marginBottom: 10 }}>Tes favoris</p>
            <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }} className="no-scroll">
              {[...items]
                .sort((a, b) => (b.wearCount || 0) - (a.wearCount || 0))
                .slice(0, 5)
                .map(item => (
                  <div key={item.id} style={{
                    flexShrink: 0,
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--r-md)',
                    overflow: 'hidden',
                    width: 96,
                  }}>
                    <div style={{
                      height: 100, background: item.color ? item.color + '22' : 'var(--bg-elevated)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28,
                    }}>
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span>{item.category === 'hauts' ? '👕' : item.category === 'bas' ? '👖' : '👟'}</span>
                      )}
                    </div>
                    <div style={{ padding: '8px 8px 10px' }}>
                      <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.name}
                      </p>
                      <p style={{ fontSize: 9, color: 'var(--amber)', fontWeight: 700, marginTop: 2 }}>
                        {item.wearCount}× porté
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* ── Unworn Alert ─────────────────────────────────── */}
        {items.filter(i => (i.wearCount || 0) === 0).length > 0 && (
          <section>
            <div className="card-amber" style={{ padding: '16px' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span style={{ fontSize: 22 }}>⚠️</span>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--amber)', marginBottom: 4 }}>
                    {items.filter(i => (i.wearCount || 0) === 0).length} pièces jamais portées
                  </p>
                  <p className="body-sm">
                    Des vêtements qui prennent la poussière. L'IA peut les intégrer à tes suggestions, ou génère des annonces Vinted dans Studio.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

      </div>

      {/* Weather Edit Sheet */}
      {showWeatherEdit && (
        <div className="overlay-bg" onClick={() => setShowWeatherEdit(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-header">
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>Météo locale</h3>
              <button className="btn-icon-sm" onClick={() => setShowWeatherEdit(false)}>✕</button>
            </div>
            <div className="sheet-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                    Température (°C)
                  </label>
                  <input
                    className="input"
                    type="number"
                    value={tempInput}
                    onChange={e => setTempInput(e.target.value)}
                    placeholder="22"
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                    Conditions
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {[
                      { c: 'ensoleillé', e: '☀️' },
                      { c: 'nuageux', e: '☁️' },
                      { c: 'pluvieux', e: '🌧️' },
                      { c: 'orageux', e: '⛈️' },
                      { c: 'neigeux', e: '❄️' },
                      { c: 'venteux', e: '💨' },
                    ].map(({ c, e }) => (
                      <button
                        key={c}
                        className={`chip ${weather.condition === c ? 'active' : ''}`}
                        onClick={() => setWeather(prev => ({ ...prev, condition: c, emoji: e }))}
                      >
                        {e} {c}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setWeather(prev => ({ ...prev, temp: parseInt(tempInput) || prev.temp }));
                    setShowWeatherEdit(false);
                    generateOutfit();
                  }}
                >
                  Mettre à jour et regénérer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
