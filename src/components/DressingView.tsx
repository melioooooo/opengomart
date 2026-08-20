import { useState, useCallback } from 'react';
import type { ClothingItem } from '../types';
import type { UserProfile } from '../App';
import { db } from '../db';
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
  { id: 'price', label: 'Prix' },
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
    <div>
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="top-header">
        <div>
          <p className="logo-text">Mon <span className="logo-dot">Dressing</span></p>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
            {items.length} pièce{items.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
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
            style={{ padding: '9px 16px', fontSize: 13 }}
            onClick={() => setShowAddMenu(true)}
          >
            + Ajouter
          </button>
        </div>
      </div>

      {/* ── Search ─────────────────────────────────────────── */}
      <div style={{ padding: '12px 16px 0' }}>
        <div style={{ position: 'relative' }}>
          <span style={{
            position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--text-muted)', fontSize: 16,
          }}>🔍</span>
          <input
            id="search-dressing"
            className="input"
            placeholder="Chercher par nom, marque, couleur…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 40 }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{
                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16,
              }}
            >✕</button>
          )}
        </div>
      </div>

      {/* ── Category Filter Row ─────────────────────────────── */}
      <div style={{ padding: '12px 16px 0' }}>
        <div className="chips-row">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              id={`filter-${cat.id}`}
              className={`chip ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              <span>{cat.emoji}</span>
              {cat.label}
              {cat.id !== 'tous' && (
                <span style={{ 
                  opacity: 0.7, fontSize: 10,
                  color: activeCategory === cat.id ? 'var(--text-invert)' : 'var(--text-muted)',
                }}>
                  {items.filter(i => i.category === cat.id).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Sort & Count ─────────────────────────────────────── */}
      <div style={{ padding: '10px 16px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {displayItems.length} résultat{displayItems.length !== 1 ? 's' : ''}
        </p>
        <select
          id="sort-dressing"
          className="input select"
          style={{ width: 'auto', padding: '6px 30px 6px 10px', fontSize: 12 }}
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
        >
          {SORT_OPTIONS.map(s => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>

      {/* ── Items Grid / List ─────────────────────────────────── */}
      <div style={{ padding: 16 }}>
        {displayItems.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <span style={{ fontSize: 28 }}>👗</span>
            </div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem' }}>
              {search ? 'Aucun résultat' : 'Dressing vide'}
            </h3>
            <p className="body-sm" style={{ maxWidth: 260 }}>
              {search
                ? `Pas de vêtements correspondant à "${search}"`
                : 'Commence par ajouter tes premiers vêtements. Tu peux importer en masse depuis la caméra ou tes photos.'}
            </p>
            {!search && (
              <button
                className="btn btn-amber"
                onClick={() => setShowBulkModal(true)}
                id="btn-bulk-empty"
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
                delay={i * 30}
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
                delay={i * 20}
                onClick={() => setSelectedItem(item)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── FAB ─────────────────────────────────────────────── */}
      <button
        id="fab-add"
        className="fab"
        onClick={() => setShowAddMenu(true)}
        aria-label="Ajouter un vêtement"
      >
        <span style={{ fontSize: 24, lineHeight: 1 }}>+</span>
      </button>

      {/* ── Add Menu Sheet ────────────────────────────────────── */}
      {showAddMenu && (
        <div className="overlay-bg" onClick={() => setShowAddMenu(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-header">
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>Ajouter des vêtements</h3>
              <button className="btn-icon-sm" onClick={() => setShowAddMenu(false)}>✕</button>
            </div>
            <div className="sheet-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                {
                  icon: '📷', title: 'Photo par photo',
                  sub: 'Prendre ou choisir une photo, renseigner les détails',
                  action: () => { setShowAddMenu(false); setShowAddModal(true); },
                  id: 'add-one-by-one',
                },
                {
                  icon: '📸', title: 'Import en masse',
                  sub: 'Importer plusieurs photos à la fois — idéal pour dumper toute ta garde-robe',
                  action: () => { setShowAddMenu(false); setShowBulkModal(true); },
                  id: 'add-bulk',
                  accent: true,
                },
                {
                  icon: '✍️', title: 'Saisie manuelle',
                  sub: 'Décrire un vêtement sans photo',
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
                    padding: '16px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                    transition: 'all 0.15s ease',
                    fontFamily: 'var(--font-ui)',
                  }}
                >
                  <span style={{ fontSize: 28, lineHeight: 1 }}>{opt.icon}</span>
                  <div style={{ flex: 1 }}>
                    <p style={{
                      fontSize: 15, fontWeight: 700,
                      color: opt.accent ? 'var(--amber)' : 'var(--text-primary)',
                      marginBottom: 2,
                    }}>
                      {opt.title}
                    </p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                      {opt.sub}
                    </p>
                  </div>
                  {opt.accent && (
                    <span className="badge badge-amber" style={{ flexShrink: 0 }}>Recommandé</span>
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
            showToast('Pièce ajoutée !', '✨');
          }}
        />
      )}
      {showBulkModal && (
        <BulkUploadModal
          onClose={() => setShowBulkModal(false)}
          onSave={async (count) => {
            await onItemsChange();
            setShowBulkModal(false);
            showToast(`${count} pièce${count > 1 ? 's' : ''} ajoutée${count > 1 ? 's' : ''} !`, '🎉');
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
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} loading="lazy" />
        ) : (
          <div className="garment-photo-placeholder">
            <span style={{ fontSize: 32 }}>
              {item.category === 'hauts' ? '👕' :
               item.category === 'bas' ? '👖' :
               item.category === 'robes' ? '👗' :
               item.category === 'vestes' ? '🧥' :
               item.category === 'chaussures' ? '👟' :
               item.category === 'accessoires' ? '👜' : '📦'}
            </span>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Pas de photo</span>
          </div>
        )}
        {/* Color dot overlay */}
        {item.color && (
          <div style={{
            position: 'absolute', top: 7, right: 7,
            width: 12, height: 12, borderRadius: '50%',
            background: item.color, border: '2px solid rgba(255,255,255,0.2)',
          }} />
        )}
        {/* Never worn badge */}
        {(item.wearCount || 0) === 0 && (
          <div style={{
            position: 'absolute', top: 7, left: 7,
            background: 'rgba(224,82,82,0.85)', borderRadius: 4,
            padding: '2px 5px', fontSize: 8, fontWeight: 700, color: '#fff',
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
              <span className={cpw < 5 ? 'cpw-great' : cpw < 20 ? 'cpw-ok' : 'cpw-bad'} style={{ fontSize: 10 }}>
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
        width: 64, height: 72, flexShrink: 0,
        background: item.color ? item.color + '22' : 'var(--bg-elevated)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ fontSize: 22 }}>
            {item.category === 'hauts' ? '👕' : item.category === 'bas' ? '👖' : '👗'}
          </span>
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0, padding: '0 4px' }}>
        <p style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.name}
        </p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
          {[item.brand, item.category].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div style={{ textAlign: 'right', padding: '0 14px 0 0', flexShrink: 0 }}>
        {item.price && (
          <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{item.price}€</p>
        )}
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
          {item.wearCount || 0}× porté
        </p>
      </div>
    </div>
  );
}
