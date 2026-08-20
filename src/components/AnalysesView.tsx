import type { ClothingItem, CategoryType } from '../types';
import type { UserProfile } from '../App';
import { stylistEngine } from '../services/stylistEngine';

interface AnalysesViewProps {
  items: ClothingItem[];
  onItemsChange: () => Promise<void>;
  profile: UserProfile;
  showToast: (msg: string, icon?: string) => void;
}

function cpwColor(cpw: number): string {
  if (cpw < 5) return 'var(--sage)';
  if (cpw < 20) return 'var(--amber)';
  return 'var(--danger)';
}

export default function AnalysesView({ items }: AnalysesViewProps) {
  const totalItems = items.length;
  const totalValue = items.reduce((s, i) => s + (i.price || 0), 0);
  const totalWears = items.reduce((s, i) => s + (i.wearCount || 0), 0);
  const avgCPW = totalValue > 0 && totalWears > 0 ? totalValue / totalWears : 0;
  const neverWorn = items.filter(i => (i.wearCount || 0) === 0);
  const mostWorn = [...items].sort((a, b) => (b.wearCount || 0) - (a.wearCount || 0)).slice(0, 5);
  const leastWorn = [...items].filter(i => (i.wearCount || 0) > 0).sort((a, b) => (a.wearCount || 0) - (b.wearCount || 0)).slice(0, 5);

  // Category distribution
  const catCounts: Partial<Record<CategoryType, number>> = {};
  for (const item of items) {
    catCounts[item.category] = (catCounts[item.category] || 0) + 1;
  }
  const catEntries = Object.entries(catCounts).sort((a, b) => (b[1] as number) - (a[1] as number)) as [CategoryType, number][];

  // Gaps
  const gaps = stylistEngine.analyzeGaps(items);

  // Color distribution
  const colorCounts: Record<string, number> = {};
  for (const item of items) {
    if (item.color) colorCounts[item.color] = (colorCounts[item.color] || 0) + 1;
  }
  const colorEntries = Object.entries(colorCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);

  const CAT_EMOJIS: Partial<Record<CategoryType, string>> = {
    hauts: '👕', bas: '👖', robes: '👗', vestes: '🧥',
    chaussures: '👟', accessoires: '👜', 'sous-vêtements': '🩲', autre: '📦',
  };

  return (
    <div>
      {/* Header */}
      <div className="top-header">
        <div>
          <p className="logo-text">Mes <span className="logo-dot">Analyses</span></p>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>Rapports complets débloqués</p>
        </div>
        <span className="badge badge-amber">PRO</span>
      </div>

      <div className="page">

        {/* ── Global Stats ─────────────────────────────── */}
        <section>
          <p className="label-kicker" style={{ marginBottom: 12 }}>Vue d'ensemble</p>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{totalItems}</div>
              <div className="stat-label">Pièces au total</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ fontSize: '1.4rem' }}>{totalValue > 0 ? `${totalValue.toLocaleString('fr')}€` : '—'}</div>
              <div className="stat-label">Valeur totale</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{totalWears}</div>
              <div className="stat-label">Portés au total</div>
            </div>
            <div className="stat-card">
              <div className={`stat-value ${avgCPW ? (avgCPW < 5 ? 'cpw-great' : avgCPW < 20 ? 'cpw-ok' : 'cpw-bad') : ''}`} style={{ fontSize: '1.3rem' }}>
                {avgCPW > 0 ? `${avgCPW.toFixed(2)}€` : '—'}
              </div>
              <div className="stat-label">Coût / porté moyen</div>
            </div>
          </div>
        </section>

        {/* ── Never Worn Alert ─────────────────────────── */}
        {neverWorn.length > 0 && (
          <section>
            <div style={{
              background: 'var(--danger-glow)', border: '1px solid rgba(224,82,82,0.3)',
              borderRadius: 'var(--r-lg)', padding: '16px',
            }}>
              <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
                <span style={{ fontSize: 24 }}>⚠️</span>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 15, color: 'var(--danger)', marginBottom: 2 }}>
                    {neverWorn.length} pièces jamais portées
                  </p>
                  <p className="body-sm">
                    Valeur dormante : {neverWorn.reduce((s, i) => s + (i.price || 0), 0)}€
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }} className="no-scroll">
                {neverWorn.slice(0, 6).map(item => (
                  <div key={item.id} style={{ flexShrink: 0, textAlign: 'center' }}>
                    <div style={{
                      width: 56, height: 64, background: 'var(--bg-card)',
                      borderRadius: 'var(--r-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: '1px solid rgba(224,82,82,0.3)', overflow: 'hidden',
                    }}>
                      {item.imageUrl
                        ? <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <span style={{ fontSize: 20 }}>{CAT_EMOJIS[item.category] || '📦'}</span>}
                    </div>
                    <p style={{ fontSize: 8, color: 'var(--text-muted)', marginTop: 4, maxWidth: 56, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </p>
                  </div>
                ))}
                {neverWorn.length > 6 && (
                  <div style={{ flexShrink: 0, width: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                    +{neverWorn.length - 6}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ── Category Distribution ─────────────────────── */}
        {catEntries.length > 0 && (
          <section>
            <p className="label-kicker" style={{ marginBottom: 12 }}>Répartition par catégorie</p>
            <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {catEntries.map(([cat, count]) => (
                <div key={cat}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>{CAT_EMOJIS[cat]}</span>
                      <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{cat}</span>
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {count} pièce{count > 1 ? 's' : ''} · {Math.round(count / totalItems * 100)}%
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${count / totalItems * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Color palette ─────────────────────────────── */}
        {colorEntries.length > 0 && (
          <section>
            <p className="label-kicker" style={{ marginBottom: 12 }}>Palette de couleurs</p>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {colorEntries.map(([color, count]) => (
                  <div key={color} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%',
                      background: color, border: '2px solid rgba(255,255,255,0.1)',
                      flexShrink: 0,
                    }} />
                    <div>
                      <p style={{ fontSize: 11, fontWeight: 600, textTransform: 'capitalize' }}>{color}</p>
                      <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>{count} pièce{count > 1 ? 's' : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── CPW Champions ─────────────────────────────── */}
        {mostWorn.length > 0 && (
          <section>
            <p className="label-kicker" style={{ marginBottom: 12 }}>Meilleur coût / porté</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {mostWorn.filter(i => i.price && (i.wearCount || 0) > 0).slice(0, 5).map((item, i) => {
                const cpw = item.price! / item.wearCount!;
                return (
                  <div key={item.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--r-md)', padding: '12px',
                  }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%',
                      background: i === 0 ? 'var(--amber-glow)' : 'var(--bg-tag)',
                      border: `1px solid ${i === 0 ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 700,
                      color: i === 0 ? 'var(--amber)' : 'var(--text-muted)',
                    }}>
                      {i + 1}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.name}
                      </p>
                      <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {item.wearCount}× · {item.price}€ neuf
                      </p>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <p style={{ fontSize: 15, fontWeight: 700, color: cpwColor(cpw) }}>
                        {cpw.toFixed(2)}€
                      </p>
                      <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>/ porté</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ── Gaps to fill ──────────────────────────────── */}
        {gaps.length > 0 && (
          <section>
            <p className="label-kicker" style={{ marginBottom: 12 }}>Lacunes de garde-robe</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {gaps.map((gap, i) => (
                <div key={i} className="card" style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ flexShrink: 0 }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: 'var(--r-sm)',
                        background: 'var(--amber-glow)', border: '1px solid var(--border-accent)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 20,
                      }}>
                        {CAT_EMOJIS[gap.category] || '📦'}
                      </div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <p style={{ fontWeight: 700, fontSize: 14 }}>{gap.name}</p>
                        <span className="badge badge-amber">Impact {gap.impactScore}/10</span>
                      </div>
                      <p className="body-sm">{gap.reason}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Least worn ────────────────────────────────── */}
        {leastWorn.length > 0 && (
          <section>
            <p className="label-kicker" style={{ marginBottom: 12 }}>À dépoussiérer</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {leastWorn.map(item => (
                <div key={item.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--r-md)', padding: '10px 12px',
                }}>
                  <div style={{
                    width: 44, height: 52, background: 'var(--bg-elevated)',
                    borderRadius: 'var(--r-sm)', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 20, overflow: 'hidden', flexShrink: 0,
                  }}>
                    {item.imageUrl
                      ? <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <span>{CAT_EMOJIS[item.category] || '📦'}</span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{item.name}</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Porté {item.wearCount}× · {item.lastWorn ? `Dernier : ${new Date(item.lastWorn).toLocaleDateString('fr')}` : 'Jamais porté'}</p>
                  </div>
                  <div style={{
                    fontSize: 10, fontWeight: 700, color: 'var(--amber)',
                    background: 'var(--amber-glow)', border: '1px solid var(--border-accent)',
                    borderRadius: 'var(--r-full)', padding: '3px 8px',
                  }}>
                    Ressortir
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Empty state */}
        {items.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon"><span style={{ fontSize: 28 }}>📊</span></div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem' }}>Dressing vide</h3>
            <p className="body-sm">Ajoute des vêtements pour voir tes analyses.</p>
          </div>
        )}

      </div>
    </div>
  );
}
