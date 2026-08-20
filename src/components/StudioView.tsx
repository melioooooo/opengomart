import { useState } from 'react';
import type { ClothingItem, CategoryType } from '../types';
import type { UserProfile } from '../App';
import { stylistEngine } from '../services/stylistEngine';

interface StudioViewProps {
  items: ClothingItem[];
  onItemsChange: () => Promise<void>;
  profile: UserProfile;
  showToast: (msg: string, icon?: string) => void;
}

type StudioTab = 'checker' | 'tenues' | 'look';

export default function StudioView({ items, showToast }: StudioViewProps) {
  const [tab, setTab] = useState<StudioTab>('checker');

  return (
    <div>
      {/* Header */}
      <div className="top-header">
        <div>
          <p className="logo-text">Studio <span className="logo-dot">IA</span></p>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
            Tous les outils débloqués
          </p>
        </div>
        <span className="badge badge-amber">PRO</span>
      </div>

      {/* Sub-tabs */}
      <div style={{ display: 'flex', padding: '12px 16px 0', gap: 8, overflowX: 'auto' }} className="no-scroll">
        {[
          { id: 'checker' as StudioTab, label: '🛍️ Check Avant d\'Acheter' },
          { id: 'tenues' as StudioTab, label: '✦ Créer une Tenue' },
          { id: 'look' as StudioTab, label: '📸 Copier un Look' },
        ].map(t => (
          <button
            key={t.id}
            id={`studio-tab-${t.id}`}
            className={`chip ${tab === t.id ? 'active' : ''}`}
            style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="page">
        {tab === 'checker' && <CheckerPanel items={items} showToast={showToast} />}
        {tab === 'tenues' && <TenuesPanel items={items} showToast={showToast} />}
        {tab === 'look' && <LookPanel items={items} />}
      </div>
    </div>
  );
}

// ── Check Before You Buy ─────────────────────────────────────────
function CheckerPanel({ items, showToast }: { items: ClothingItem[]; showToast: (msg: string, icon?: string) => void }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryType>('hauts');
  const [color, setColor] = useState('');
  const [price, setPrice] = useState('');
  const [result, setResult] = useState<ReturnType<typeof stylistEngine.checkBeforeYouBuy> | null>(null);
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    if (!name.trim()) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    const res = stylistEngine.checkBeforeYouBuy(items, {
      name: name.trim(),
      category,
      color: color || undefined,
      price: parseFloat(price) || 50,
    });
    setResult(res);
    setLoading(false);
  };

  const verdictConfig = {
    'ACHETER': { color: 'var(--sage)', bg: 'var(--sage-glow)', border: 'rgba(107,158,122,0.4)', emoji: '✅', label: 'ACHÈTE-LE !' },
    'RÉFLÉCHIR': { color: 'var(--amber)', bg: 'var(--amber-glow)', border: 'var(--border-accent)', emoji: '🤔', label: 'À RÉFLÉCHIR' },
    'PASSER': { color: 'var(--danger)', bg: 'var(--danger-glow)', border: 'rgba(224,82,82,0.3)', emoji: '❌', label: 'PASSE TON TOUR' },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <p className="label-kicker" style={{ marginBottom: 8 }}>Check Before You Buy</p>
        <h2 className="section-title">Achète malin, analyse d'abord.</h2>
        <p className="body-sm" style={{ marginTop: 6 }}>
          L'IA analyse si cette pièce s'intègre à ton dressing actuel avant de l'acheter.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input
          id="checker-name"
          className="input"
          placeholder="Nom ou description de la pièce"
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <select id="checker-cat" className="input select" value={category} onChange={e => setCategory(e.target.value as CategoryType)}>
            {(['hauts', 'bas', 'robes', 'vestes', 'chaussures', 'accessoires'] as CategoryType[]).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input className="input" placeholder="Couleur" value={color} onChange={e => setColor(e.target.value)} />
          <input
            id="checker-price"
            className="input"
            type="number"
            placeholder="Prix (€)"
            value={price}
            onChange={e => setPrice(e.target.value)}
          />
        </div>
        <button
          id="btn-checker-analyze"
          className="btn btn-amber"
          style={{ width: '100%', fontSize: 15 }}
          onClick={analyze}
          disabled={loading || !name.trim() || items.length < 2}
        >
          {loading ? <><span className="animate-spin">✦</span> Analyse en cours…</> : '🔍 Analyser cet achat'}
        </button>
        {items.length < 2 && (
          <p className="body-sm" style={{ textAlign: 'center' }}>
            Ajoute d'abord des vêtements à ton dressing pour utiliser cette fonction.
          </p>
        )}
      </div>

      {result && (
        <div className="animate-zoom">
          {/* Verdict */}
          <div style={{
            background: verdictConfig[result.verdict].bg,
            border: `1px solid ${verdictConfig[result.verdict].border}`,
            borderRadius: 'var(--r-xl)',
            padding: '24px',
            textAlign: 'center',
            marginBottom: 16,
          }}>
            <div style={{ fontSize: 44, marginBottom: 8 }}>{verdictConfig[result.verdict].emoji}</div>
            <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', color: verdictConfig[result.verdict].color, marginBottom: 4 }}>
              VERDICT
            </p>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: verdictConfig[result.verdict].color }}>
              {verdictConfig[result.verdict].label}
            </h3>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center', gap: 4 }}>
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: i < result.versatilityScore ? verdictConfig[result.verdict].color : 'var(--border-default)',
                  transition: 'background 0.1s',
                  animationDelay: `${i * 50}ms`,
                }} />
              ))}
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>Versatilité : {result.versatilityScore}/10</p>
          </div>

          {/* Stats */}
          <div className="stats-grid" style={{ marginBottom: 16 }}>
            <div className="stat-card">
              <div className="stat-value">{result.matchCount}</div>
              <div className="stat-label">Pièces compatibles</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{result.outfitCount}</div>
              <div className="stat-label">Nouvelles tenues</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{result.estimatedCPW}€</div>
              <div className="stat-label">Coût/porté estimé</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{result.confidenceScore}%</div>
              <div className="stat-label">Confiance IA</div>
            </div>
          </div>

          {/* Rationale */}
          <div className="card" style={{ padding: '16px' }}>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {result.rationale}
            </p>
          </div>

          {result.duplicateWarning && (
            <div style={{
              background: 'var(--danger-glow)', border: '1px solid rgba(224,82,82,0.3)',
              borderRadius: 'var(--r-md)', padding: '12px 16px', marginTop: 12,
            }}>
              <p style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>⚠️ {result.duplicateWarning}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Créer une Tenue ──────────────────────────────────────────────
function TenuesPanel({ items, showToast }: { items: ClothingItem[]; showToast: (msg: string, icon?: string) => void }) {
  const [occasion, setOccasion] = useState('casual');
  const [temp, setTemp] = useState(20);
  const [outfits, setOutfits] = useState<ReturnType<typeof stylistEngine.generateMultipleOutfits>>([]);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1000));
    const results = stylistEngine.generateMultipleOutfits(items, { occasion, temperature: temp }, 4);
    setOutfits(results);
    setLoading(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <p className="label-kicker" style={{ marginBottom: 8 }}>Créer une Tenue</p>
        <h2 className="section-title">L'IA assemble pour toi.</h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Occasion</label>
            <select id="tenues-occasion" className="input select" value={occasion} onChange={e => setOccasion(e.target.value)}>
              {['casual', 'travail', 'soirée', 'sport', 'voyage', 'formel', 'weekend'].map(o => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Température</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                id="tenues-temp"
                type="range"
                min={-5} max={40} value={temp}
                onChange={e => setTemp(parseInt(e.target.value))}
                style={{ flex: 1, accentColor: 'var(--amber)' }}
              />
              <span style={{ fontSize: 14, fontWeight: 700, width: 40, flexShrink: 0 }}>{temp}°C</span>
            </div>
          </div>
        </div>

        <button
          id="btn-generate-outfits"
          className="btn btn-primary"
          style={{ width: '100%' }}
          onClick={generate}
          disabled={loading || items.length < 2}
        >
          {loading ? <><span className="animate-spin">✦</span> Génération…</> : '✦ Générer 4 tenues'}
        </button>
      </div>

      {outfits.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {outfits.map((suggestion, i) => (
            <div key={i} className="card animate-fade" style={{ animationDelay: `${i * 80}ms` }}>
              <div style={{ padding: '14px 14px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Tenue {i + 1}
                  </p>
                  <span style={{
                    fontSize: 11, fontWeight: 700, color: suggestion.score >= 75 ? 'var(--sage)' : suggestion.score >= 50 ? 'var(--amber)' : 'var(--text-muted)',
                    background: suggestion.score >= 75 ? 'var(--sage-glow)' : suggestion.score >= 50 ? 'var(--amber-glow)' : 'var(--bg-tag)',
                    border: `1px solid ${suggestion.score >= 75 ? 'rgba(107,158,122,0.4)' : suggestion.score >= 50 ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                    borderRadius: 'var(--r-full)', padding: '3px 9px',
                  }}>
                    {suggestion.score}% match
                  </span>
                </div>
              </div>

              {/* Items in this outfit */}
              <div style={{ display: 'flex', gap: 8, padding: '0 14px 12px', overflowX: 'auto' }} className="no-scroll">
                {suggestion.items.map(item => (
                  <div key={item.id} style={{ flexShrink: 0, textAlign: 'center' }}>
                    <div style={{
                      width: 72, height: 90,
                      background: item.color ? item.color + '22' : 'var(--bg-elevated)',
                      borderRadius: 'var(--r-sm)', border: '1px solid var(--border-subtle)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      overflow: 'hidden',
                    }}>
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span style={{ fontSize: 24 }}>
                          {item.category === 'hauts' ? '👕' : item.category === 'bas' ? '👖' : item.category === 'chaussures' ? '👟' : '👔'}
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 4, maxWidth: 72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </p>
                  </div>
                ))}
              </div>

              <div style={{
                borderTop: '1px solid var(--border-subtle)',
                padding: '10px 14px',
                background: 'rgba(255,255,255,0.02)',
              }}>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  ✦ {suggestion.note}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Copier un Look ───────────────────────────────────────────────
function LookPanel({ items }: { items: ClothingItem[] }) {
  const [description, setDescription] = useState('');
  const [results, setResults] = useState<ClothingItem[]>([]);
  const [searched, setSearched] = useState(false);

  const findMatches = () => {
    if (!description.trim()) return;
    const q = description.toLowerCase();
    const matches = items.filter(i =>
      i.color?.toLowerCase().includes(q) ||
      i.category.includes(q) ||
      i.name.toLowerCase().includes(q) ||
      (i.brand || '').toLowerCase().includes(q) ||
      (i.tags || []).some(t => t.includes(q))
    );
    setResults(matches.slice(0, 9));
    setSearched(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <p className="label-kicker" style={{ marginBottom: 8 }}>Copier un Look</p>
        <h2 className="section-title">Décris le style, on trouve les pièces.</h2>
        <p className="body-sm" style={{ marginTop: 6 }}>
          Décris une couleur, une ambiance ou un style. L'IA fouille ton dressing pour recréer ce look.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <textarea
          id="look-description"
          className="input"
          rows={3}
          placeholder="ex: tenue casual chic en beige et camel, ou look bureau épuré en noir et blanc, ou style street dark..."
          value={description}
          onChange={e => setDescription(e.target.value)}
        />
        <button
          id="btn-find-look"
          className="btn btn-primary"
          style={{ width: '100%' }}
          onClick={findMatches}
          disabled={!description.trim() || items.length === 0}
        >
          🔍 Trouver les pièces dans mon dressing
        </button>
      </div>

      {searched && (
        <div className="animate-zoom">
          {results.length > 0 ? (
            <>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                {results.length} pièce{results.length > 1 ? 's' : ''} trouvée{results.length > 1 ? 's' : ''}
              </p>
              <div className="garment-grid">
                {results.map(item => (
                  <div key={item.id} style={{
                    background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--r-md)', overflow: 'hidden',
                  }}>
                    <div style={{
                      height: 100, background: item.color ? item.color + '22' : 'var(--bg-elevated)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28,
                    }}>
                      {item.imageUrl
                        ? <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <span>{item.category === 'hauts' ? '👕' : item.category === 'bas' ? '👖' : '👗'}</span>}
                    </div>
                    <div style={{ padding: '8px 8px 10px' }}>
                      <p style={{ fontSize: 10, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</p>
                      <p style={{ fontSize: 9, color: 'var(--text-muted)' }}>{item.color || item.category}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon"><span style={{ fontSize: 28 }}>🔍</span></div>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                Aucune pièce trouvée pour cette description. Essaie une couleur ou un mot-clé différent.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
