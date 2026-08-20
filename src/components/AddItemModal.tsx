import { useState, useRef } from 'react';
import { db } from '../db';
import { processImageFile, analyzeFilename } from '../services/imageProcessor';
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
  { name: 'bleu', hex: '#2563EB' },
  { name: 'vert', hex: '#16A34A' },
  { name: 'kaki', hex: '#6B7041' },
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
  const [occasions, setOccasions] = useState<OccasionType[]>(['casual', 'weekend']);
  const [seasons, setSeasons] = useState<SeasonType[]>(['printemps', 'été', 'automne', 'hiver']);
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [previewImg, setPreviewImg] = useState('');
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<'photo' | 'details'>('photo');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleImageFile = async (file: File) => {
    try {
      setProcessing(true);
      // Auto analyze filename
      const analysis = analyzeFilename(file.name);
      if (!name) setName(analysis.name);
      if (analysis.category && (!prefillCategory || prefillCategory === 'hauts')) {
        setCategory(analysis.category as CategoryType);
      }
      if (analysis.color && !color) {
        setColor(analysis.color);
      }

      // Process and compress image with Canvas
      const processed = await processImageFile(file, 1080, 0.85);
      setPreviewImg(processed.dataUrl);
      setImageUrl(processed.dataUrl);
    } catch (err) {
      console.error('Failed to process image:', err);
    } finally {
      setProcessing(false);
    }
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
    const finalName = name.trim() || `${category.charAt(0).toUpperCase() + category.slice(1)} ${color || ''}`.trim() || 'Nouvelle pièce';
    setSaving(true);
    try {
      const item: Omit<ClothingItem, 'id'> = {
        name: finalName,
        category,
        color: color || undefined,
        brand: brand.trim() || undefined,
        price: price ? parseFloat(price) : undefined,
        imageUrl: imageUrl || undefined,
        seasons,
        occasions,
        wearCount: 0,
        status: 'propre',
        condition: 'neuf',
        notes: notes.trim() || undefined,
        tags: [],
        createdAt: new Date().toISOString(),
      };
      await db.items.add(item as ClothingItem);
      onSave();
    } catch (e) {
      console.error('Error saving item:', e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay-bg" onClick={onClose}>
      <div
        className="sheet"
        style={{
          maxHeight: '92svh',
          display: 'flex',
          flexDirection: 'column',
          paddingBottom: 'env(safe-area-inset-bottom, 16px)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>
              Nouvelle pièce
            </h2>
            <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {step === 'photo' ? 'Étape 1/2 · Photo & Catégorie' : 'Étape 2/2 · Détails & Prix'}
            </p>
          </div>
          <button className="btn-icon-sm" onClick={onClose} aria-label="Fermer">✕</button>
        </div>

        {/* Step tabs */}
        <div style={{ display: 'flex', padding: '0 16px', borderBottom: '1px solid var(--border-subtle)' }}>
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

        <div className="sheet-body" style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
          {step === 'photo' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Photo picker or preview */}
              {previewImg ? (
                <div style={{ position: 'relative', borderRadius: 'var(--r-lg)', overflow: 'hidden', border: '1px solid var(--border-default)', background: '#141418' }}>
                  <img
                    src={previewImg}
                    alt="Aperçu"
                    style={{
                      width: '100%', maxHeight: 280, objectFit: 'contain', display: 'block', margin: '0 auto',
                    }}
                  />
                  <div style={{
                    position: 'absolute', bottom: 10, left: 10, right: 10,
                    display: 'flex', gap: 8, justifyContent: 'space-between',
                  }}>
                    <button
                      className="btn btn-sm"
                      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', color: '#fff', fontSize: 12 }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      🔄 Changer
                    </button>
                    <button
                      className="btn btn-sm"
                      style={{ background: 'rgba(224,82,82,0.8)', color: '#fff', fontSize: 12 }}
                      onClick={() => { setPreviewImg(''); setImageUrl(''); }}
                    >
                      🗑️ Supprimer
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    id="add-photo-zone"
                    className="upload-zone"
                    style={{ minHeight: 170, cursor: 'pointer', padding: '24px 16px' }}
                    onClick={() => fileInputRef.current?.click()}
                    onDrop={e => {
                      e.preventDefault();
                      if (e.dataTransfer.files[0]) handleImageFile(e.dataTransfer.files[0]);
                    }}
                    onDragOver={e => e.preventDefault()}
                  >
                    {processing ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 36, animation: 'spin 1s linear infinite' }}>⏳</span>
                        <p style={{ fontWeight: 600, color: 'var(--amber)' }}>Traitement de la photo…</p>
                      </div>
                    ) : (
                      <>
                        <span style={{ fontSize: 44 }}>📸</span>
                        <p style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                          Choisir une photo
                        </p>
                        <p className="body-sm" style={{ textAlign: 'center', maxWidth: 260 }}>
                          Sur cintre, à plat ou portée. Galerie ou fichiers.
                        </p>
                      </>
                    )}
                  </div>

                  {/* Mobile Camera Direct Button */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px 8px' }}
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <span>📷</span> Appareil photo
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px 8px' }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <span>🖼️</span> Ma galerie
                    </button>
                  </div>
                </div>
              )}

              {/* Hidden file inputs */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={e => e.target.files?.[0] && handleImageFile(e.target.files[0])}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={e => e.target.files?.[0] && handleImageFile(e.target.files[0])}
              />

              {/* Quick name preview / edit */}
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Nom de la pièce
                </label>
                <input
                  id="item-name-quick"
                  className="input"
                  placeholder="ex: Jean slim noir Acne Studios"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>

              {/* Category selection */}
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Catégorie *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      id={`cat-${cat.id}`}
                      onClick={() => setCategory(cat.id)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                        padding: '10px 4px', borderRadius: 'var(--r-md)',
                        background: category === cat.id ? 'var(--amber-glow)' : 'var(--bg-card)',
                        border: `1px solid ${category === cat.id ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                        cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'var(--font-ui)',
                        color: category === cat.id ? 'var(--amber)' : 'var(--text-muted)',
                        fontSize: 11, fontWeight: 600,
                      }}
                    >
                      <span style={{ fontSize: 22 }}>{cat.emoji}</span>
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action row */}
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ flex: 1 }}
                  onClick={() => setStep('details')}
                >
                  Plus de détails ✏️
                </button>
                <button
                  type="button"
                  id="btn-quick-save"
                  className="btn btn-amber"
                  style={{ flex: 1.5, fontSize: 14 }}
                  onClick={handleSave}
                  disabled={saving || processing}
                >
                  {saving ? '⏳ Sauvegarde…' : '✓ Enregistrer'}
                </button>
              </div>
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
                  placeholder="ex: Jean slim noir Acne Studios"
                  value={name}
                  onChange={e => setName(e.target.value)}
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
                      type="button"
                      id={`color-${c.name.replace(/\s/g, '-')}`}
                      onClick={() => setColor(color === c.name ? '' : c.name)}
                      title={c.name}
                      style={{
                        width: 28, height: 28, borderRadius: '50%',
                        background: c.hex,
                        border: `2px solid ${color === c.name ? 'var(--amber)' : 'rgba(255,255,255,0.15)'}`,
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
                      type="button"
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
                      type="button"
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
                  placeholder="Taille, coupe, matière, conseils de lavage…"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step === 'details' && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0, display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setStep('photo')}>
              ← Retour
            </button>
            <button
              type="button"
              id="btn-save-item"
              className="btn btn-amber"
              style={{ flex: 2, fontSize: 14 }}
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? '⏳ Sauvegarde…' : '✓ Ajouter au dressing'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
