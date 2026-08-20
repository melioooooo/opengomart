import { useState, useCallback } from 'react';
import type { ClothingItem } from '../types';
import type { UserProfile } from '../App';
import { db } from '../db';
import { getCategorySvg } from '../utils/fashionAssets';
import AddItemModal from './AddItemModal';
import BulkUploadModal from './BulkUploadModal';
import ItemDetailModal from './ItemDetailModal';

interface DressingViewProps {
  items: ClothingItem[];
  onItemsChange: () => Promise<void>;
  profile: UserProfile;
  showToast: (msg: string, icon?: string) => void;
}

const CATEGORIES = [
  { id: 'tous', label: 'Tout', emoji: '✦' },
  { id: 'hauts', label: 'Hauts', emoji: '👕' },
  { id: 'bas', label: 'Bas', emoji: '👖' },
  { id: 'robes', label: 'Robes', emoji: '👗' },
  { id: 'vestes', label: 'Vestes', emoji: '🧥' },
  { id: 'chaussures', label: 'Chaussures', emoji: '👟' },
  { id: 'accessoires', label: 'Accessoires', emoji: '👜' },
  { id: 'sous-vêtements', label: 'Sous-vêt.', emoji: '🩲' },
];

const SORT_OPTIONS = [
  { id: 'recent', label: 'Récent' },
  { id: 'worn', label: 'Plus porté' },
  { id: 'unworn', label: 'Jamais porté' },
  { id: 'alpha', label: 'A–Z' },
  { id: 'price', label: 'Prix (€)' },
];

type ViewMode = 'grid' | 'list';

export default function DressingView({ items, onItemsChange, showToast }: DressingViewProps) {
  const [activeCategory, setActiveCategory] = useState('tous');
  const [sortBy, setSortBy] = useState('recent');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ClothingItem | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);

  // Filter & sort
  const filtered = useCallback(() => {
    let result = [...items];
    if (activeCategory !== 'tous') {
      result = result.filter(i => i.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(i =>
        i.name.toLowerCase().includes(q) ||
        (i.brand || '').toLowerCase().includes(q) ||
        (i.color || '').toLowerCase().includes(q)
      );
    }
    switch (sortBy) {
      case 'worn':   result.sort((a, b) => (b.wearCount || 0) - (a.wearCount || 0)); break;
      case 'unworn': result.sort((a, b) => (a.wearCount || 0) - (b.wearCount || 0)); break;
      case 'alpha':  result.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'price':  result.sort((a, b) => (b.price || 0) - (a.price || 0)); break;
      default:       result.sort((a, b) => (b.id as number) - (a.id as number)); break;
    }
    return result;
  }, [items, activeCategory, sortBy, search]);

  const displayItems = filtered();

  const handleDelete = async (id: number) => {
    await db.items.delete(id);
    await onItemsChange();
    showToast('Pièce supprimée', '🗑️');
    setSelectedItem(null);
  };

  return (
    <div style={{ paddingBottom: 'calc(100px + env(safe-area-inset-bottom, 16px))' }}>
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="top-header">
        <div>
          <p className="logo-text">Mon <span className="logo-dot">Dressing</span></p>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
            {items.length} pièce{items.length !== 1 ? 's' : ''} enregistrée{items.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* View mode toggle */}
          <button
            id="btn-view-grid"
            className={`btn-icon ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')}
            aria-label="Changer la vue"
            style={viewMode === 'grid' ? { borderColor: 'var(--border-accent)', background: 'var(--amber-glow)', color: 'var(--amber)' } : {}}
          >
            {viewMode === 'grid' ? '☰' : '⊞'}
          </button>
          {/* Add button */}
          <button
            id="btn-add-menu"
            className="btn btn-amber"
            style={{ padding: '9px 14px', fontSize: 13, gap: 4 }}
            onClick={() => setShowAddMenu(true)}
          >
            <span>+</span> Ajouter
          </button>
        </div>
      </div>

      {/* ── Search Bar ──────────────────────────────────────── */}
      <div style={{ padding: '10px 16px 0' }}>
        <div style={{ position: 'relative' }}>
          <span style={{
            position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--text-muted)', fontSize: 15, pointerEvents: 'none',
          }}>🔍</span>
          <input
            id="search-dressing"
            className="input"
            placeholder="Rechercher par nom, marque, couleur…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 38, fontSize: 13, height: 42 }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{
                position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
                color: 'var(--text-secondary)', cursor: 'pointer', width: 22, height: 22,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11,
              }}
            >✕</button>
          )}
        </div>
      </div>

      {/* ── Category Filter Row ─────────────────────────────── */}
      <div style={{ padding: '10px 16px 0' }}>
        <div className="chips-row">
          {CATEGORIES.map(cat => {
            const count = cat.id === 'tous' ? items.length : items.filter(i => i.category === cat.id).length;
            return (
              <button
                key={cat.id}
                id={`filter-${cat.id}`}
                className={`chip ${activeCategory === cat.id ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                <span>{cat.emoji}</span>
                {cat.label}
                <span style={{
                  opacity: 0.8, fontSize: 10, marginLeft: 2,
                  color: activeCategory === cat.id ? 'var(--text-invert)' : 'var(--text-muted)',
                }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Sort & Count ─────────────────────────────────────── */}
      <div style={{ padding: '10px 16px 4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {displayItems.length} vêtement{displayItems.length !== 1 ? 's' : ''}
        </p>
        <select
          id="sort-dressing"
          className="input select"
          style={{ width: 'auto', padding: '5px 28px 5px 10px', fontSize: 12, height: 32 }}
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
        >
          {SORT_OPTIONS.map(s => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>

      {/* ── Items Grid / List ─────────────────────────────────── */}
      <div style={{ padding: '10px 16px 16px' }}>
        {displayItems.length === 0 ? (
          <div className="empty-state" style={{ padding: '36px 16px' }}>
            <div className="empty-icon" style={{ width: 64, height: 64 }}>
              <span style={{ fontSize: 32 }}>👗</span>
            </div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', marginTop: 12 }}>
              {search ? 'Aucun résultat trouvé' : 'Dressing vide'}
            </h3>
            <p className="body-sm" style={{ maxWidth: 280, marginTop: 4 }}>
              {search
                ? `Aucun vêtement ne correspond à "${search}".`
                : 'Ajoute tes vêtements en quelques secondes par photo ou importe toute ta garde-robe.'}
            </p>
            {!search && (
              <button
                className="btn btn-amber"
                onClick={() => setShowBulkModal(true)}
                id="btn-bulk-empty"
                style={{ marginTop: 16 }}
              >
                📸 Importer ma garde-robe
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="garment-grid">
            {displayItems.map((item, i) => (
              <GarmentCard
                key={item.id}
                item={item}
                delay={Math.min(i * 20, 200)}
                onClick={() => setSelectedItem(item)}
              />
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {displayItems.map((item, i) => (
              <GarmentListRow
                key={item.id}
                item={item}
                delay={Math.min(i * 15, 200)}
                onClick={() => setSelectedItem(item)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Floating Action Button (Mobile) ───────────────────── */}
      <button
        id="fab-add"
        className="fab"
        onClick={() => setShowAddMenu(true)}
        aria-label="Ajouter un vêtement"
      >
        <span style={{ fontSize: 24, lineHeight: 1 }}>+</span>
      </button>

      {/* ── Add Options Sheet ─────────────────────────────────── */}
      {showAddMenu && (
        <div className="overlay-bg" onClick={() => setShowAddMenu(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-header">
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>Ajouter au dressing</h3>
              <button className="btn-icon-sm" onClick={() => setShowAddMenu(false)}>✕</button>
            </div>
            <div className="sheet-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
              {[
                {
                  icon: '📸', title: 'Import en masse (Dressing complet)',
                  sub: 'Prends ou glisse 10, 20, 50+ photos d\'un coup avec détection auto',
                  action: () => { setShowAddMenu(false); setShowBulkModal(true); },
                  id: 'add-bulk',
                  accent: true,
                },
                {
                  icon: '📷', title: 'Ajouter une pièce photo',
                  sub: 'Prendre ou sélectionner une photo et renseigner la marque et le prix',
                  action: () => { setShowAddMenu(false); setShowAddModal(true); },
                  id: 'add-one-by-one',
                },
                {
                  icon: '✍️', title: 'Saisie rapide sans photo',
                  sub: 'Ajouter une pièce uniquement par son nom et sa catégorie',
                  action: () => { setShowAddMenu(false); setShowAddModal(true); },
                  id: 'add-manual',
                },
              ].map(opt => (
                <button
                  key={opt.id}
                  id={opt.id}
                  onClick={opt.action}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    background: opt.accent ? 'var(--amber-glow)' : 'var(--bg-card)',
                    border: `1px solid ${opt.accent ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                    borderRadius: 'var(--r-md)',
                    padding: '14px 16px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                    transition: 'all 0.15s ease',
                    fontFamily: 'var(--font-ui)',
                  }}
                >
                  <span style={{ fontSize: 26, lineHeight: 1 }}>{opt.icon}</span>
                  <div style={{ flex: 1 }}>
                    <p style={{
                      fontSize: 14, fontWeight: 700,
                      color: opt.accent ? 'var(--amber)' : 'var(--text-primary)',
                      marginBottom: 2,
                    }}>
                      {opt.title}
                    </p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.3 }}>
                      {opt.sub}
                    </p>
                  </div>
                  {opt.accent && (
                    <span className="badge badge-amber" style={{ flexShrink: 0, fontSize: 10 }}>Conseillé</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Modals ─────────────────────────────────────────── */}
      {showAddModal && (
        <AddItemModal
          onClose={() => setShowAddModal(false)}
          onSave={async () => {
            await onItemsChange();
            setShowAddModal(false);
            showToast('Vêtement ajouté à ton dressing !', '✨');
          }}
        />
      )}
      {showBulkModal && (
        <BulkUploadModal
          onClose={() => setShowBulkModal(false)}
          onSave={async (count) => {
            await onItemsChange();
            setShowBulkModal(false);
            showToast(`${count} pièces ajoutées avec succès !`, '🎉');
          }}
        />
      )}
      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onUpdate={async () => { await onItemsChange(); setSelectedItem(null); }}
          onDelete={() => handleDelete(selectedItem.id as number)}
          showToast={showToast}
        />
      )}
    </div>
  );
}

// ── Garment Card (Grid) ──────────────────────────────────────
function GarmentCard({ item, delay, onClick }: { item: ClothingItem; delay: number; onClick: () => void }) {
  const cpw = item.price && item.wearCount ? item.price / item.wearCount : null;

  return (
    <div
      className="garment-card animate-fade"
      style={{ animationDelay: `${delay}ms` }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      id={`garment-${item.id}`}
      onKeyDown={e => e.key === 'Enter' && onClick()}
    >
      <div className="garment-photo">
        <img
          src={item.imageUrl || getCategorySvg(item.category)}
          alt={item.name}
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src = getCategorySvg(item.category);
          }}
        />

        {/* Favorite indicator */}
        {item.isFavorite && (
          <div style={{
            position: 'absolute', top: 6, right: 6,
            width: 20, height: 20, borderRadius: '50%',
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, color: '#E8A44A',
          }}>
            ★
          </div>
        )}

        {/* Never worn badge */}
        {(item.wearCount || 0) === 0 && (
          <div style={{
            position: 'absolute', top: 6, left: 6,
            background: 'rgba(224,82,82,0.9)', borderRadius: 4,
            padding: '2px 5px', fontSize: 8, fontWeight: 800, color: '#fff',
            letterSpacing: '0.04em',
          }}>
            NEUF
          </div>
        )}
      </div>

      <div className="garment-info">
        <p className="garment-name">{item.name}</p>
        <div className="garment-meta">
          <span>{item.brand || item.category}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {item.wearCount ? (
              <span style={{ color: 'var(--text-muted)' }}>{item.wearCount}×</span>
            ) : null}
            {cpw !== null && (
              <span className={cpw < 8 ? 'cpw-great' : cpw < 25 ? 'cpw-ok' : 'cpw-bad'} style={{ fontSize: 10 }}>
                {cpw.toFixed(0)}€/p
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Garment List Row ─────────────────────────────────────────
function GarmentListRow({ item, delay, onClick }: { item: ClothingItem; delay: number; onClick: () => void }) {
  return (
    <div
      className="animate-fade"
      style={{
        animationDelay: `${delay}ms`,
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--r-md)',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
      }}
      onClick={onClick}
      id={`garment-list-${item.id}`}
    >
      <div style={{
        width: 60, height: 68, flexShrink: 0,
        background: 'var(--bg-elevated)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
      }}>
        <img
          src={item.imageUrl || getCategorySvg(item.category)}
          alt={item.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={(e) => {
            (e.target as HTMLImageElement).src = getCategorySvg(item.category);
          }}
        />
      </div>
      <div style={{ flex: 1, minWidth: 0, padding: '0 4px' }}>
        <p style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.name}
        </p>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
          {[item.brand, item.category].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div style={{ textAlign: 'right', padding: '0 14px 0 0', flexShrink: 0 }}>
        {item.price && (
          <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{item.price}€</p>
        )}
        <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
          {item.wearCount || 0}× porté
        </p>
      </div>
    </div>
  );
}
