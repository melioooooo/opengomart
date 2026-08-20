import { useState } from 'react';
import { db } from '../db';
import type { ClothingItem, CategoryType, SeasonType, OccasionType } from '../types';
import { stylistEngine } from '../services/stylistEngine';

interface ItemDetailModalProps {
  item: ClothingItem;
  onClose: () => void;
  onUpdate: () => void;
  onDelete: () => void;
  showToast: (msg: string, icon?: string) => void;
}

const CATEGORIES: { id: CategoryType; label: string }[] = [
  { id: 'hauts', label: 'Haut' },
  { id: 'bas', label: 'Bas' },
  { id: 'robes', label: 'Robe' },
  { id: 'vestes', label: 'Veste' },
  { id: 'chaussures', label: 'Chaussures' },
  { id: 'accessoires', label: 'Accessoire' },
  { id: 'sous-vêtements', label: 'Sous-vêt.' },
  { id: 'autre', label: 'Autre' },
];

const SEASONS: SeasonType[] = ['printemps', 'été', 'automne', 'hiver'];
const OCCASIONS: OccasionType[] = ['casual', 'travail', 'soirée', 'sport', 'voyage', 'formel', 'weekend'];

type PanelType = 'info' | 'vinted' | 'style';

export default function ItemDetailModal({ item, onClose, onUpdate, onDelete, showToast }: ItemDetailModalProps) {
  const [panel, setPanel] = useState<PanelType>('info');
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draft, setDraft] = useState({ ...item });
  const [saving, setSaving] = useState(false);
  const [vintedListing, setVintedListing] = useState<{ title: string; description: string; suggestedPrice: number; tags: string[] } | null>(null);

  const cpw = item.price && item.wearCount ? (item.price / item.wearCount).toFixed(2) : null;
  const cpwClass = cpw ? (parseFloat(cpw) < 5 ? 'cpw-great' : parseFloat(cpw) < 20 ? 'cpw-ok' : 'cpw-bad') : '';

  const handleSave = async () => {
    setSaving(true);
    await db.items.put(draft as ClothingItem);
    setSaving(false);
    setEditing(false);
    onUpdate();
    showToast('Pièce mise à jour !', '✅');
  };

  const handleWear = async () => {
    const updated = { ...item, wearCount: (item.wearCount || 0) + 1, lastWorn: new Date().toISOString().split('T')[0] };
    await db.items.put(updated as ClothingItem);
    onUpdate();
    showToast(`+1 porté — ${updated.wearCount}× au total`, '👕');
  };

  const handleFavorite = async () => {
    await db.items.put({ ...item, isFavorite: !item.isFavorite } as ClothingItem);
    onUpdate();
    showToast(item.isFavorite ? 'Retiré des favoris' : 'Ajouté aux favoris ❤️');
  };

  const generateVinted = () => {
    const listing = stylistEngine.generateVintedListing(item);
    setVintedListing(listing);
    setPanel('vinted');
  };

  const toggleDraftSeason = (s: SeasonType) => {
    setDraft(d => ({
      ...d,
      seasons: d.seasons.includes(s) ? d.seasons.filter(x => x !== s) : [...d.seasons, s],
    }));
  };

  const toggleDraftOccasion = (o: OccasionType) => {
    setDraft(d => ({
      ...d,
      occasions: (d.occasions || []).includes(o)
        ? (d.occasions || []).filter(x => x !== o)
        : [...(d.occasions || []), o],
    }));
  };

  return (
    <div className="overlay-bg" onClick={onClose}>
      <div className="sheet" style={{ maxHeight: '96svh' }} onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />

        {/* Header */}
        <div style={{ padding: '8px 20px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={handleFavorite}
              style={{ fontSize: 22, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              {item.isFavorite ? '❤️' : '🤍'}
            </button>
            <button
              onClick={handleWear}
              className="btn btn-ghost"
              style={{ fontSize: 12, padding: '7px 12px' }}
              id="btn-log-wear"
            >
              + Porter aujourd'hui
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn-icon-sm"
              onClick={() => setEditing(!editing)}
              title="Modifier"
            >
              {editing ? '✕' : '✏️'}
            </button>
            <button className="btn-icon-sm" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Photo */}
        {item.imageUrl && !editing && (
          <div style={{ padding: '12px 20px', flexShrink: 0 }}>
            <img
              src={item.imageUrl}
              alt={item.name}
              style={{
                width: '100%', maxHeight: 240, objectFit: 'cover',
                borderRadius: 'var(--r-lg)', border: '1px solid var(--border-subtle)',
              }}
            />
          </div>
        )}

        {/* Title row */}
        {!editing && (
          <div style={{ padding: '0 20px 12px', flexShrink: 0 }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', marginBottom: 4 }}>{item.name}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              {item.brand && (
                <span className="badge badge-subtle">{item.brand}</span>
              )}
              <span className="badge badge-subtle">{item.category}</span>
              {item.color && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)' }}>
                  <span style={{
                    width: 12, height: 12, borderRadius: '50%',
                    background: item.color, border: '1px solid rgba(255,255,255,0.2)',
                  }} />
                  {item.color}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Panel tabs */}
        {!editing && (
          <div style={{ display: 'flex', padding: '0 20px', gap: 0, borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
            {([
              { id: 'info', label: 'Infos' },
              { id: 'vinted', label: '🏷️ Vinted' },
              { id: 'style', label: '✦ Style' },
            ] as { id: PanelType; label: string }[]).map(p => (
              <button
                key={p.id}
                onClick={() => { setPanel(p.id); if (p.id === 'vinted' && !vintedListing) generateVinted(); }}
                style={{
                  flex: 1, padding: '11px 0', fontSize: 13, fontWeight: 600,
                  borderBottom: `2px solid ${panel === p.id ? 'var(--amber)' : 'transparent'}`,
                  color: panel === p.id ? 'var(--amber)' : 'var(--text-muted)',
                  background: 'none', border: 'none',
                  cursor: 'pointer', transition: 'all 0.15s',
                  borderBottomStyle: 'solid', borderBottomWidth: 2,
                  borderBottomColor: panel === p.id ? 'var(--amber)' : 'transparent',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        <div className="sheet-body">
          {/* ── Edit mode ─────────────────────────────────── */}
          {editing && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Nom</label>
                <input className="input" value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Catégorie</label>
                  <select className="input select" value={draft.category} onChange={e => setDraft(d => ({ ...d, category: e.target.value as CategoryType }))}>
                    {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Marque</label>
                  <input className="input" value={draft.brand || ''} onChange={e => setDraft(d => ({ ...d, brand: e.target.value }))} placeholder="ex: Zara" />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Couleur</label>
                  <input className="input" value={draft.color || ''} onChange={e => setDraft(d => ({ ...d, color: e.target.value }))} placeholder="ex: noir" />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Prix (€)</label>
                  <input className="input" type="number" value={draft.price || ''} onChange={e => setDraft(d => ({ ...d, price: parseFloat(e.target.value) || undefined }))} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>Saisons</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {SEASONS.map(s => (
                    <button key={s} className={`chip ${draft.seasons.includes(s) ? 'active-amber' : ''}`} onClick={() => toggleDraftSeason(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>Occasions</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {OCCASIONS.map(o => (
                    <button key={o} className={`occ-pill ${(draft.occasions || []).includes(o) ? 'active' : ''}`} onClick={() => toggleDraftOccasion(o)}>
                      {o}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Notes</label>
                <textarea className="input" rows={3} value={draft.notes || ''} onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))} />
              </div>
            </div>
          )}

          {/* ── Info panel ────────────────────────────────── */}
          {!editing && panel === 'info' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Key stats */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-value">{item.wearCount || 0}</div>
                  <div className="stat-label">Fois porté</div>
                </div>
                {cpw ? (
                  <div className="stat-card">
                    <div className={`stat-value ${cpwClass}`} style={{ fontSize: '1.4rem' }}>{cpw}€</div>
                    <div className="stat-label">Coût / porté</div>
                  </div>
                ) : (
                  <div className="stat-card">
                    <div className="stat-value">—</div>
                    <div className="stat-label">Coût / porté</div>
                  </div>
                )}
                {item.price && (
                  <div className="stat-card">
                    <div className="stat-value" style={{ fontSize: '1.4rem' }}>{item.price}€</div>
                    <div className="stat-label">Prix d'achat</div>
                  </div>
                )}
                {item.lastWorn && (
                  <div className="stat-card">
                    <div className="stat-value" style={{ fontSize: '0.9rem' }}>
                      {new Date(item.lastWorn).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                    </div>
                    <div className="stat-label">Dernière fois</div>
                  </div>
                )}
              </div>

              {/* Quick info rows */}
              {[
                { label: 'Saisons', value: item.seasons?.join(', ') || '—' },
                { label: 'Occasions', value: item.occasions?.join(', ') || '—' },
                { label: 'Statut', value: item.status || 'propre' },
                { label: 'État', value: item.condition || '—' },
                { label: 'Notes', value: item.notes || '—' },
              ].map(row => (
                <div key={row.label} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12,
                  paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)',
                }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, flexShrink: 0 }}>{row.label}</span>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'right' }}>{row.value}</span>
                </div>
              ))}

              {/* Never worn alert */}
              {(item.wearCount || 0) === 0 && (
                <div className="card-amber" style={{ padding: '12px 14px' }}>
                  <p style={{ fontSize: 13, color: 'var(--amber)', fontWeight: 600 }}>
                    📦 Jamais porté
                  </p>
                  <p className="body-sm" style={{ marginTop: 4 }}>
                    Cette pièce n'a jamais été portée. Génère une annonce Vinted ou ajoute-la à ta prochaine tenue.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── Vinted panel ──────────────────────────────── */}
          {!editing && panel === 'vinted' && vintedListing && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <p className="label-kicker" style={{ marginBottom: 10 }}>Annonce générée</p>
                <div className="card-amber" style={{ padding: '16px' }}>
                  <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--amber)', marginBottom: 8 }}>
                    💰 Prix suggéré : {vintedListing.suggestedPrice}€
                  </p>
                  {item.price && (
                    <p className="body-sm">
                      {Math.round((1 - vintedListing.suggestedPrice / item.price) * 100)}% de remise par rapport au prix neuf ({item.price}€)
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Titre de l'annonce
                </label>
                <div style={{
                  background: 'var(--bg-input)', border: '1px solid var(--border-default)',
                  borderRadius: 'var(--r-md)', padding: '12px', fontSize: 14, color: 'var(--text-primary)',
                }}>
                  {vintedListing.title}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Description
                </label>
                <div style={{
                  background: 'var(--bg-input)', border: '1px solid var(--border-default)',
                  borderRadius: 'var(--r-md)', padding: '12px',
                  fontSize: 13, color: 'var(--text-secondary)',
                  whiteSpace: 'pre-line', lineHeight: 1.6,
                }}>
                  {vintedListing.description}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Tags
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {vintedListing.tags.map(tag => (
                    <span key={tag} className="badge badge-subtle">#{tag}</span>
                  ))}
                </div>
              </div>

              <button
                className="btn btn-amber"
                style={{ width: '100%' }}
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `${vintedListing.title}\n\n${vintedListing.description}`
                  );
                  showToast('Annonce copiée !', '📋');
                }}
              >
                📋 Copier l'annonce
              </button>
            </div>
          )}

          {/* ── Style panel ────────────────────────────────── */}
          {!editing && panel === 'style' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p className="label-kicker">Conseils de style</p>
              <div className="card" style={{ padding: '16px' }}>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {item.category === 'hauts'
                    ? `Ce haut ${item.color ? item.color : ''} se marie parfaitement avec un bas structuré ou un denim pour un look équilibré. Essaie-le avec un blazer pour un look plus habillé.`
                    : item.category === 'bas'
                    ? `Ce bas s'associe idéalement avec un t-shirt basique rentré ou une blouse légère. Pour un look monochrome, opte pour une couleur similaire au-dessus.`
                    : item.category === 'vestes'
                    ? `Cette veste est une pièce de layering parfaite. Porte-la ouverte sur un basique ou fermée comme pièce maîtresse de ta tenue.`
                    : item.category === 'chaussures'
                    ? `Ces chaussures fonctionnent avec la majorité de ta garde-robe. Pour maximiser leur usage, porte-les avec des tenues minimalistes où elles seront en vedette.`
                    : `Cette pièce apporte une touche distinctive à tes tenues. Laisse-la briller en gardant le reste de la tenue dans des tons neutres.`}
                </p>
              </div>

              {/* Occasions reminder */}
              {item.occasions && item.occasions.length > 0 && (
                <div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 8 }}>
                    Idéal pour
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {item.occasions.map(o => (
                      <span key={o} className="chip active-amber" style={{ cursor: 'default' }}>{o}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {editing ? (
          <div style={{ padding: '12px 20px 20px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0, display: 'flex', gap: 10 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => { setEditing(false); setDraft({ ...item }); }}>
              Annuler
            </button>
            <button
              id="btn-save-edit"
              className="btn btn-amber"
              style={{ flex: 2 }}
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? '⏳' : '✓ Sauvegarder'}
            </button>
          </div>
        ) : !confirmDelete ? (
          <div style={{ padding: '12px 20px 20px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
            <button
              id="btn-delete-item"
              className="btn btn-danger"
              style={{ width: '100%' }}
              onClick={() => setConfirmDelete(true)}
            >
              🗑️ Supprimer du dressing
            </button>
          </div>
        ) : (
          <div style={{ padding: '12px 20px 20px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10, textAlign: 'center' }}>
              Confirmer la suppression de <strong>{item.name}</strong> ?
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmDelete(false)}>Annuler</button>
              <button id="btn-confirm-delete" className="btn btn-danger" style={{ flex: 1 }} onClick={onDelete}>Supprimer</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
