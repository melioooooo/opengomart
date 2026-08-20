import { useState, useRef, useCallback } from 'react';
import { db } from '../db';
import type { ClothingItem } from '../types';

interface BulkUploadModalProps {
  onClose: () => void;
  onSave: (count: number) => void;
}

const CATEGORIES = ['hauts', 'bas', 'robes', 'vestes', 'chaussures', 'accessoires', 'sous-vêtements', 'autre'];
const SEASONS: ClothingItem['seasons'] = ['printemps', 'été', 'automne', 'hiver'];

interface PendingItem {
  id: string;
  file: File;
  preview: string;
  name: string;
  category: string;
  color: string;
  brand: string;
  price: string;
  seasons: string[];
  done: boolean;
  error?: string;
}

function guessCategory(filename: string): string {
  const f = filename.toLowerCase();
  if (/shirt|tshirt|t-shirt|chemise|pull|hoodie|sweat|top|blouse/.test(f)) return 'hauts';
  if (/pant|jean|short|skirt|jupe|legging|chino/.test(f)) return 'bas';
  if (/dress|robe/.test(f)) return 'robes';
  if (/jacket|veste|manteau|coat|blazer|parka/.test(f)) return 'vestes';
  if (/shoe|sneaker|boot|heel|chaussure|basket/.test(f)) return 'chaussures';
  if (/bag|sac|hat|chapeau|scarf|belt|accessoire/.test(f)) return 'accessoires';
  return 'hauts';
}

function guessName(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[_\-]+/g, ' ')
    .replace(/^\d+/, '')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase())
    .substring(0, 50) || 'Nouveau vêtement';
}

export default function BulkUploadModal({ onClose, onSave }: BulkUploadModalProps) {
  const [items, setItems] = useState<PendingItem[]>([]);
  const [dragover, setDragover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [phase, setPhase] = useState<'upload' | 'edit' | 'saving' | 'done'>('upload');
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(async (files: FileList | File[]) => {
    const fileArr = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (!fileArr.length) return;

    const newItems: PendingItem[] = await Promise.all(
      fileArr.map(file => new Promise<PendingItem>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const id = Math.random().toString(36).slice(2);
          resolve({
            id,
            file,
            preview: e.target?.result as string,
            name: guessName(file.name),
            category: guessCategory(file.name),
            color: '',
            brand: '',
            price: '',
            seasons: ['printemps', 'été', 'automne', 'hiver'],
            done: false,
          });
        };
        reader.readAsDataURL(file);
      }))
    );

    setItems(prev => [...prev, ...newItems]);
    if (newItems.length > 0) setPhase('edit');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragover(false);
    processFiles(e.dataTransfer.files);
  }, [processFiles]);

  const updateItem = (id: string, patch: Partial<PendingItem>) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, ...patch } : it));
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(it => it.id !== id));
  };

  const toggleSeason = (id: string, season: string) => {
    setItems(prev => prev.map(it =>
      it.id !== id ? it : {
        ...it,
        seasons: it.seasons.includes(season)
          ? it.seasons.filter(s => s !== season)
          : [...it.seasons, season],
      }
    ));
  };

  const saveAll = async () => {
    setSaving(true);
    setPhase('saving');
    let count = 0;
    for (const it of items) {
      try {
        const record: Omit<ClothingItem, 'id'> = {
          name: it.name || 'Vêtement',
          category: it.category as ClothingItem['category'],
          color: it.color || undefined,
          brand: it.brand || undefined,
          price: it.price ? parseFloat(it.price) : undefined,
          imageUrl: it.preview,
          seasons: it.seasons as ClothingItem['seasons'],
          occasions: ['casual'],
          wearCount: 0,
          lastWorn: undefined,
          notes: '',
          tags: [],
          createdAt: new Date().toISOString(),
        };
        await db.items.add(record as ClothingItem);
        count++;
        setSavedCount(count);
        updateItem(it.id, { done: true });
      } catch {
        updateItem(it.id, { error: 'Erreur' });
      }
    }
    setSaving(false);
    setPhase('done');
    setTimeout(() => onSave(count), 1000);
  };

  const editingItem = editingId ? items.find(it => it.id === editingId) : null;

  return (
    <div className="overlay-bg" onClick={onClose}>
      <div className="sheet" style={{ maxHeight: '96svh' }} onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>
              Import en masse
            </h2>
            {items.length > 0 && (
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                {items.length} photo{items.length > 1 ? 's' : ''} sélectionnée{items.length > 1 ? 's' : ''}
              </p>
            )}
          </div>
          <button className="btn-icon-sm" onClick={onClose}>✕</button>
        </div>

        <div className="sheet-body" style={{ gap: 0, padding: 0 }}>

          {/* ── Phase: Upload ────────────────────────────── */}
          {phase === 'upload' && (
            <div style={{ padding: 20 }}>
              <div
                id="bulk-drop-zone"
                className={`upload-zone ${dragover ? 'dragover' : ''}`}
                style={{ minHeight: 200 }}
                onDragOver={e => { e.preventDefault(); setDragover(true); }}
                onDragLeave={() => setDragover(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <span style={{ fontSize: 48 }}>📸</span>
                <p style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                  Glisse tes photos ici
                </p>
                <p className="body-sm" style={{ maxWidth: 260 }}>
                  Sélectionne autant de photos que tu veux. JPG, PNG, HEIC acceptés.
                </p>
                <button className="btn btn-amber" style={{ pointerEvents: 'none' }}>
                  Parcourir mes photos
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                id="bulk-file-input"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={e => e.target.files && processFiles(e.target.files)}
              />

              {/* Tips */}
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  '💡 Prends chaque vêtement en photo sur cintre ou à plat pour le meilleur résultat',
                  '⚡ L\'IA devine automatiquement la catégorie depuis le nom du fichier',
                  '🏷️ Tu peux éditer les détails de chaque pièce avant de sauvegarder',
                ].map((tip, i) => (
                  <p key={i} style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    {tip}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* ── Phase: Edit grid ────────────────────────── */}
          {(phase === 'edit' || phase === 'saving') && (
            <div>
              {/* Progress if saving */}
              {phase === 'saving' && (
                <div style={{ padding: '12px 20px', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>Sauvegarde en cours…</p>
                    <p style={{ fontSize: 13, color: 'var(--amber)' }}>{savedCount}/{items.length}</p>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${(savedCount / items.length) * 100}%` }} />
                  </div>
                </div>
              )}

              {/* Thumbnail grid */}
              <div style={{ padding: '12px 16px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {items.map(it => (
                  <div
                    key={it.id}
                    id={`bulk-item-${it.id}`}
                    style={{
                      position: 'relative', borderRadius: 'var(--r-md)', overflow: 'hidden',
                      border: `1px solid ${it.done ? 'rgba(107,158,122,0.5)' : editingId === it.id ? 'var(--amber)' : 'var(--border-subtle)'}`,
                      cursor: 'pointer', background: 'var(--bg-card)',
                      transition: 'border-color 0.15s ease',
                    }}
                    onClick={() => phase === 'edit' && setEditingId(it.id === editingId ? null : it.id)}
                  >
                    <img src={it.preview} alt={it.name} style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover' }} />
                    {/* Done overlay */}
                    {it.done && (
                      <div style={{
                        position: 'absolute', inset: 0, background: 'rgba(107,158,122,0.4)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28,
                      }}>
                        ✓
                      </div>
                    )}
                    {/* Label */}
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      background: 'linear-gradient(transparent, rgba(0,0,0,0.7))',
                      padding: '16px 6px 6px',
                    }}>
                      <p style={{ fontSize: 10, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {it.name}
                      </p>
                      <p style={{ fontSize: 9, color: 'rgba(255,255,255,0.6)' }}>{it.category}</p>
                    </div>
                    {/* Remove btn */}
                    {phase === 'edit' && (
                      <button
                        onClick={e => { e.stopPropagation(); removeItem(it.id); }}
                        style={{
                          position: 'absolute', top: 4, right: 4,
                          width: 20, height: 20, borderRadius: '50%',
                          background: 'rgba(0,0,0,0.6)', border: 'none', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 10, color: '#fff',
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}

                {/* Add more button */}
                {phase === 'edit' && (
                  <div
                    style={{
                      aspectRatio: '3/4', border: '2px dashed var(--border-default)',
                      borderRadius: 'var(--r-md)', display: 'flex', flexDirection: 'column',
                      alignItems: 'center', justifyContent: 'center', gap: 4,
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <span style={{ fontSize: 24, color: 'var(--text-muted)' }}>+</span>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center' }}>Ajouter</p>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={e => e.target.files && processFiles(e.target.files)}
              />
            </div>
          )}

          {/* ── Phase: Done ──────────────────────────────── */}
          {phase === 'done' && (
            <div style={{ padding: 32, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <span style={{ fontSize: 56 }}>🎉</span>
              <div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', marginBottom: 6 }}>
                  {savedCount} pièces ajoutées !
                </h3>
                <p className="body-sm">Ton dressing est mis à jour. Les suggestions s'adaptent automatiquement.</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Editing Panel ──────────────────────────────── */}
        {editingItem && (
          <div style={{
            borderTop: '1px solid var(--border-default)',
            background: 'var(--bg-elevated)',
            padding: '16px 20px',
            maxHeight: '50vh',
            overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <p style={{ fontWeight: 700, fontSize: 14 }}>Éditer : {editingItem.name}</p>
              <button className="btn-icon-sm" onClick={() => setEditingId(null)}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                className="input input-sm"
                placeholder="Nom du vêtement"
                value={editingItem.name}
                onChange={e => updateItem(editingItem.id, { name: e.target.value })}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <select
                  className="input input-sm select"
                  value={editingItem.category}
                  onChange={e => updateItem(editingItem.id, { category: e.target.value })}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  className="input input-sm"
                  placeholder="Marque"
                  value={editingItem.brand}
                  onChange={e => updateItem(editingItem.id, { brand: e.target.value })}
                />
                <input
                  className="input input-sm"
                  placeholder="Couleur"
                  value={editingItem.color}
                  onChange={e => updateItem(editingItem.id, { color: e.target.value })}
                />
                <input
                  className="input input-sm"
                  type="number"
                  placeholder="Prix (€)"
                  value={editingItem.price}
                  onChange={e => updateItem(editingItem.id, { price: e.target.value })}
                />
              </div>
              {/* Seasons */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {SEASONS.map(s => (
                  <button
                    key={s}
                    className={`chip ${editingItem.seasons.includes(s) ? 'active-amber' : ''}`}
                    style={{ fontSize: 11 }}
                    onClick={() => toggleSeason(editingItem.id, s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Footer CTA ─────────────────────────────────── */}
        {(phase === 'edit') && items.length > 0 && (
          <div style={{ padding: '12px 20px 20px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
            <button
              id="btn-save-bulk"
              className="btn btn-amber"
              style={{ width: '100%', fontSize: 15, padding: '15px 24px' }}
              onClick={saveAll}
              disabled={saving}
            >
              💾 Sauvegarder {items.length} pièce{items.length > 1 ? 's' : ''}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
