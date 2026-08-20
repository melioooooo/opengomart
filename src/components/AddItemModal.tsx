import { useState, useRef } from 'react';
import { db } from '../db';
import type { ClothingItem, CategoryType, SeasonType, OccasionType } from '../types';

interface AddItemModalProps {
  onClose: () => void;
  onSave: () => void;
  prefillCategory?: CategoryType;
}

const CATEGORIES: { id: CategoryType; label: string; emoji: string }[] = [
  { id: 'hauts', label: 'Haut', emoji: '👕' },
  { id: 'bas', label: 'Bas', emoji: '👖' },
  { id: 'robes', label: 'Robe / Combi', emoji: '👗' },
  { id: 'vestes', label: 'Veste / Manteau', emoji: '🧥' },
  { id: 'chaussures', label: 'Chaussures', emoji: '👟' },
  { id: 'accessoires', label: 'Accessoire', emoji: '👜' },
  { id: 'sous-vêtements', label: 'Sous-vêtements', emoji: '🩲' },
  { id: 'autre', label: 'Autre', emoji: '📦' },
];

const OCCASIONS: { id: OccasionType; label: string }[] = [
  { id: 'casual', label: 'Casual' },
  { id: 'travail', label: 'Travail' },
  { id: 'soirée', label: 'Soirée' },
  { id: 'sport', label: 'Sport' },
  { id: 'voyage', label: 'Voyage' },
  { id: 'formel', label: 'Formel' },
  { id: 'weekend', label: 'Weekend' },
];

const SEASONS: { id: SeasonType; label: string; emoji: string }[] = [
  { id: 'printemps', label: 'Printemps', emoji: '🌸' },
  { id: 'été', label: 'Été', emoji: '☀️' },
  { id: 'automne', label: 'Automne', emoji: '🍂' },
  { id: 'hiver', label: 'Hiver', emoji: '❄️' },
];

const COLORS = [
  { name: 'noir', hex: '#1A1A1A' },
  { name: 'blanc', hex: '#F5F3EF' },
  { name: 'gris', hex: '#9CA3AF' },
  { name: 'beige', hex: '#D5C8A8' },
  { name: 'crème', hex: '#F8F0E0' },
  { name: 'camel', hex: '#C19A6B' },
  { name: 'marron', hex: '#7B5230' },
  { name: 'rouge', hex: '#DC2626' },
  { name: 'bordeaux', hex: '#7F1D1D' },
  { name: 'rose', hex: '#F9A8D4' },
  { name: 'violet', hex: '#7C3AED' },
  { name: 'bleu marine', hex: '#1E3A5F' },
  { name: 'bleu clair', hex: '#93C5FD' },
  { name: 'bleu roi', hex: '#2563EB' },
  { name: 'vert', hex: '#16A34A' },
  { name: 'kaki', hex: '#6B7041' },
  { name: 'olive', hex: '#84845F' },
  { name: 'jaune', hex: '#EAB308' },
  { name: 'orange', hex: '#EA580C' },
  { name: 'multicolore', hex: 'linear-gradient(135deg, #f43f5e, #3b82f6, #22c55e)' },
];

export default function AddItemModal({ onClose, onSave, prefillCategory }: AddItemModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryType>(prefillCategory || 'hauts');
  const [color, setColor] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [occasions, setOccasions] = useState<OccasionType[]>(['casual']);
  const [seasons, setSeasons] = useState<SeasonType[]>(['printemps', 'été', 'automne', 'hiver']);
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [previewImg, setPreviewImg] = useState('');
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<'photo' | 'details'>('photo');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = e => {
      const result = e.target?.result as string;
      setPreviewImg(result);
      setImageUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const toggleOccasion = (id: OccasionType) => {
    setOccasions(prev =>
      prev.includes(id) ? prev.filter(o => o !== id) : [...prev, id]
    );
  };

  const toggleSeason = (id: SeasonType) => {
    setSeasons(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const item: Omit<ClothingItem, 'id'> = {
      name: name.trim(),
      category,
      color: color || undefined,
      brand: brand || undefined,
      price: price ? parseFloat(price) : undefined,
      imageUrl: imageUrl || undefined,
      seasons,
      occasions,
      wearCount: 0,
      status: 'propre',
      condition: 'neuf',
      notes: notes || undefined,
      tags: [],
      createdAt: new Date().toISOString(),
    };
    await db.items.add(item as ClothingItem);
    setSaving(false);
    onSave();
  };

  return (
    <div className="overlay-bg" onClick={onClose}>
      <div className="sheet" style={{ maxHeight: '96svh' }} onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>
            Nouvelle pièce
          </h2>
          <button className="btn-icon-sm" onClick={onClose}>✕</button>
        </div>

        {/* Step tabs */}
        <div style={{ display: 'flex', padding: '0 20px', gap: 0, borderBottom: '1px solid var(--border-subtle)' }}>
          {(['photo', 'details'] as const).map(s => (
            <button
              key={s}
              onClick={() => setStep(s)}
              style={{
                flex: 1, padding: '12px 0', fontSize: 13, fontWeight: 600,
                color: step === s ? 'var(--amber)' : 'var(--text-muted)',
                background: 'none', border: 'none',
                borderBottom: `2px solid ${step === s ? 'var(--amber)' : 'transparent'}`,
                cursor: 'pointer', transition: 'all 0.15s',
                textTransform: 'capitalize',
              }}
            >
              {s === 'photo' ? '📷 Photo' : '✏️ Détails'}
            </button>
          ))}
        </div>

        <div className="sheet-body">
          {step === 'photo' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Photo picker */}
              {previewImg ? (
                <div style={{ position: 'relative' }}>
                  <img
                    src={previewImg}
                    alt="Aperçu"
                    style={{
                      width: '100%', maxHeight: 300, objectFit: 'cover',
                      borderRadius: 'var(--r-lg)', border: '1px solid var(--border-default)',
                    }}
                  />
                  <button
                    onClick={() => { setPreviewImg(''); setImageUrl(''); }}
                    style={{
                      position: 'absolute', top: 10, right: 10,
                      width: 32, height: 32, borderRadius: '50%',
                      background: 'rgba(0,0,0,0.6)', border: 'none', color: '#fff',
                      cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >✕</button>
                </div>
              ) : (
                <div
                  id="add-photo-zone"
                  className="upload-zone"
                  style={{ minHeight: 200 }}
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={e => { e.preventDefault(); e.dataTransfer.files[0] && handleImageFile(e.dataTransfer.files[0]); }}
                  onDragOver={e => e.preventDefault()}
                >
                  <span style={{ fontSize: 48 }}>📷</span>
                  <p style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Ajouter une photo</p>
                  <p className="body-sm">Photo sur cintre, à plat ou portée</p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={e => e.target.files?.[0] && handleImageFile(e.target.files[0])}
              />

              {/* Category selection */}
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Catégorie *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      id={`cat-${cat.id}`}
                      onClick={() => setCategory(cat.id)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                        padding: '10px 4px', borderRadius: 'var(--r-md)',
                        background: category === cat.id ? 'var(--amber-glow)' : 'var(--bg-card)',
                        border: `1px solid ${category === cat.id ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                        cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'var(--font-ui)',
                        color: category === cat.id ? 'var(--amber)' : 'var(--text-muted)',
                        fontSize: 10, fontWeight: 600,
                      }}
                    >
                      <span style={{ fontSize: 20 }}>{cat.emoji}</span>
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => setStep('details')}
              >
                Continuer →
              </button>
            </div>
          )}

          {step === 'details' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Name */}
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Nom *
                </label>
                <input
                  id="item-name"
                  className="input"
                  placeholder="ex: Jean slim noir Acne"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Brand + Price */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                    Marque
                  </label>
                  <input
                    id="item-brand"
                    className="input"
                    placeholder="Zara, Sézane…"
                    value={brand}
                    onChange={e => setBrand(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                    Prix d'achat (€)
                  </label>
                  <input
                    id="item-price"
                    className="input"
                    type="number"
                    placeholder="0"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                  />
                </div>
              </div>

              {/* Color picker */}
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Couleur principale
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {COLORS.map(c => (
                    <button
                      key={c.name}
                      id={`color-${c.name.replace(/\s/g, '-')}`}
                      onClick={() => setColor(color === c.name ? '' : c.name)}
                      title={c.name}
                      style={{
                        width: 28, height: 28, borderRadius: '50%',
                        background: c.hex.startsWith('linear') ? c.hex : c.hex,
                        border: `2px solid ${color === c.name ? 'var(--text-primary)' : 'rgba(255,255,255,0.15)'}`,
                        cursor: 'pointer', transform: color === c.name ? 'scale(1.2)' : 'scale(1)',
                        transition: 'all 0.15s', padding: 0,
                      }}
                    />
                  ))}
                </div>
                {color && (
                  <p style={{ fontSize: 12, color: 'var(--amber)', marginTop: 6, fontWeight: 600 }}>
                    ✓ {color}
                  </p>
                )}
              </div>

              {/* Seasons */}
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Saisons
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {SEASONS.map(s => (
                    <button
                      key={s.id}
                      className={`chip ${seasons.includes(s.id) ? 'active-amber' : ''}`}
                      onClick={() => toggleSeason(s.id)}
                    >
                      {s.emoji} {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Occasions */}
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Occasions
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {OCCASIONS.map(o => (
                    <button
                      key={o.id}
                      className={`occ-pill ${occasions.includes(o.id) ? 'active' : ''}`}
                      onClick={() => toggleOccasion(o.id)}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Notes (optionnel)
                </label>
                <textarea
                  className="input"
                  rows={2}
                  placeholder="Taille, fit, conseils d'entretien…"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step === 'details' && (
          <div style={{ padding: '12px 20px 20px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0, display: 'flex', gap: 10 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setStep('photo')}>
              ← Retour
            </button>
            <button
              id="btn-save-item"
              className="btn btn-amber"
              style={{ flex: 2, fontSize: 15 }}
              onClick={handleSave}
              disabled={saving || !name.trim()}
            >
              {saving ? '⏳ Sauvegarde…' : '✓ Ajouter au dressing'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
