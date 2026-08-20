import { useState, useRef, useCallback } from 'react';
import { db } from '../db';
import { processImageFile, analyzeFilename } from '../services/imageProcessor';
import type { ClothingItem, CategoryType } from '../types';

interface BulkUploadModalProps {
  onClose: () => void;
  onSave: (count: number) => void;
}

const CATEGORIES: { id: CategoryType; label: string; emoji: string }[] = [
  { id: 'hauts', label: 'Hauts', emoji: '👕' },
  { id: 'bas', label: 'Bas', emoji: '👖' },
  { id: 'robes', label: 'Robes', emoji: '👗' },
  { id: 'vestes', label: 'Vestes', emoji: '🧥' },
  { id: 'chaussures', label: 'Chaussures', emoji: '👟' },
  { id: 'accessoires', label: 'Accessoires', emoji: '👜' },
];

const SEASONS: ClothingItem['seasons'] = ['printemps', 'été', 'automne', 'hiver'];

interface PendingItem {
  id: string;
  preview: string;
  name: string;
  category: CategoryType;
  color: string;
  brand: string;
  price: string;
  seasons: string[];
  done: boolean;
  error?: string;
}

export default function BulkUploadModal({ onClose, onSave }: BulkUploadModalProps) {
  const [items, setItems] = useState<PendingItem[]>([]);
  const [dragover, setDragover] = useState(false);
  const [processingFiles, setProcessingFiles] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [phase, setPhase] = useState<'upload' | 'edit' | 'saving' | 'done'>('upload');
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(async (files: FileList | File[]) => {
    const fileArr = Array.from(files).filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
    if (!fileArr.length) return;

    setProcessingFiles(true);

    const newItems: PendingItem[] = [];
    for (const file of fileArr) {
      try {
        const analysis = analyzeFilename(file.name);
        const processed = await processImageFile(file, 1080, 0.85);
        newItems.push({
          id: Math.random().toString(36).slice(2),
          preview: processed.dataUrl,
          name: analysis.name,
          category: (analysis.category || 'hauts') as CategoryType,
          color: analysis.color || '',
          brand: '',
          price: '',
          seasons: ['printemps', 'été', 'automne', 'hiver'],
          done: false,
        });
      } catch (err) {
        console.error('Error processing bulk file:', file.name, err);
      }
    }

    setProcessingFiles(false);
    if (newItems.length > 0) {
      setItems(prev => [...prev, ...newItems]);
      setPhase('edit');
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragover(false);
    if (e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  }, [processFiles]);

  const updateItem = (id: string, patch: Partial<PendingItem>) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, ...patch } : it));
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(it => it.id !== id));
  };

  const saveAll = async () => {
    if (!items.length) return;
    setSaving(true);
    setPhase('saving');
    let count = 0;

    for (const it of items) {
      try {
        const record: Omit<ClothingItem, 'id'> = {
          name: it.name || 'Vêtement',
          category: it.category,
          color: it.color || undefined,
          brand: it.brand.trim() || undefined,
          price: it.price ? parseFloat(it.price) : undefined,
          imageUrl: it.preview,
          seasons: it.seasons as ClothingItem['seasons'],
          occasions: ['casual', 'weekend'],
          wearCount: 0,
          status: 'propre',
          condition: 'neuf',
          notes: '',
          tags: [],
          createdAt: new Date().toISOString(),
        };
        await db.items.add(record as ClothingItem);
        count++;
        setSavedCount(count);
        updateItem(it.id, { done: true });
      } catch (e) {
        console.error('Failed to save bulk item:', e);
        updateItem(it.id, { error: 'Erreur' });
      }
    }

    setSaving(false);
    setPhase('done');
    setTimeout(() => {
      onSave(count);
    }, 1200);
  };

  const editingItem = editingId ? items.find(it => it.id === editingId) : null;

  return (
    <div className="overlay-bg" onClick={onClose}>
      <div
        className="sheet"
        style={{
          maxHeight: '94svh',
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
              Import en masse
            </h2>
            <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {items.length > 0
                ? `${items.length} photo${items.length > 1 ? 's' : ''} prêtes`
                : 'Ajoute toutes les photos de ton dressing en une seule fois'}
            </p>
          </div>
          <button className="btn-icon-sm" onClick={onClose} aria-label="Fermer">✕</button>
        </div>

        <div className="sheet-body" style={{ flex: 1, overflowY: 'auto', padding: 0 }}>

          {/* ── Phase: Upload ────────────────────────────── */}
          {phase === 'upload' && (
            <div style={{ padding: 16 }}>
              <div
                id="bulk-drop-zone"
                className={`upload-zone ${dragover ? 'dragover' : ''}`}
                style={{ minHeight: 200, cursor: 'pointer', padding: '28px 16px' }}
                onDragOver={e => { e.preventDefault(); setDragover(true); }}
                onDragLeave={() => setDragover(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                {processingFiles ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 40, animation: 'spin 1s linear infinite' }}>⏳</span>
                    <p style={{ fontWeight: 700, color: 'var(--amber)' }}>Traitement et optimisation des photos…</p>
                  </div>
                ) : (
                  <>
                    <span style={{ fontSize: 48 }}>📸</span>
                    <p style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)' }}>
                      Glisse toutes tes photos ici
                    </p>
                    <p className="body-sm" style={{ textAlign: 'center', maxWidth: 280 }}>
                      Sélectionne 10, 20 ou 50+ photos. Optimisation automatique et stockage 100% local.
                    </p>
                    <button type="button" className="btn btn-amber" style={{ pointerEvents: 'none', marginTop: 6 }}>
                      Ouvrir ma galerie
                    </button>
                  </>
                )}
              </div>

              {/* Action buttons on mobile */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '14px 8px' }}
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <span>📷</span> Prendre en rafale
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '14px 8px' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span>🖼️</span> Tout importer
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
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                style={{ display: 'none' }}
                onChange={e => e.target.files && processFiles(e.target.files)}
              />

              {/* Tips */}
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--bg-elevated)', padding: 14, borderRadius: 'var(--r-md)' }}>
                {[
                  '⚡ L\'intelligence catégorise automatiquement chaque vêtement',
                  '🔒 Zéro upload sur internet : tout est stocké dans la mémoire de ton téléphone',
                  '✨ Tu peux ajuster les titres et catégories avant de valider',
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
                <div style={{ padding: '12px 16px', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>Enregistrement local…</p>
                    <p style={{ fontSize: 13, color: 'var(--amber)', fontWeight: 700 }}>{savedCount} / {items.length}</p>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${(savedCount / items.length) * 100}%` }} />
                  </div>
                </div>
              )}

              {/* Thumbnail grid */}
              <div style={{ padding: '12px 14px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {items.map(it => (
                  <div
                    key={it.id}
                    id={`bulk-item-${it.id}`}
                    style={{
                      position: 'relative', borderRadius: 'var(--r-md)', overflow: 'hidden',
                      border: `1.5px solid ${it.done ? 'var(--sage)' : editingId === it.id ? 'var(--amber)' : 'var(--border-subtle)'}`,
                      cursor: 'pointer', background: 'var(--bg-card)',
                      transition: 'all 0.15s ease',
                    }}
                    onClick={() => phase === 'edit' && setEditingId(it.id === editingId ? null : it.id)}
                  >
                    <img src={it.preview} alt={it.name} style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover' }} />
                    {/* Done overlay */}
                    {it.done && (
                      <div style={{
                        position: 'absolute', inset: 0, background: 'rgba(107,158,122,0.6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, color: '#fff',
                      }}>
                        ✓
                      </div>
                    )}
                    {/* Label */}
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
                      padding: '14px 6px 6px',
                    }}>
                      <p style={{ fontSize: 10, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {it.name}
                      </p>
                      <p style={{ fontSize: 9, color: 'var(--amber)' }}>{it.category}</p>
                    </div>
                    {/* Remove btn */}
                    {phase === 'edit' && (
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); removeItem(it.id); }}
                        style={{
                          position: 'absolute', top: 4, right: 4,
                          width: 22, height: 22, borderRadius: '50%',
                          background: 'rgba(0,0,0,0.7)', border: 'none', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 11, color: '#fff',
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
                      cursor: 'pointer', background: 'rgba(255,255,255,0.02)',
                    }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <span style={{ fontSize: 24, color: 'var(--amber)' }}>+</span>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>Ajouter d'autres</p>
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
            <div style={{ padding: '36px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
              <span style={{ fontSize: 56 }}>🎉</span>
              <div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                  {savedCount} vêtements enregistrés !
                </h3>
                <p className="body-sm" style={{ maxWidth: 300, margin: '0 auto' }}>
                  Ton dressing est à jour. Les suggestions stylistiques et calculs de coût par porté s'adaptent en direct.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ── Editing Panel for a single pending item ── */}
        {editingItem && phase === 'edit' && (
          <div style={{
            borderTop: '1px solid var(--border-default)',
            background: 'var(--bg-elevated)',
            padding: '14px 16px',
            maxHeight: '45vh',
            overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <p style={{ fontWeight: 700, fontSize: 13, color: 'var(--amber)' }}>Modifier : {editingItem.name}</p>
              <button className="btn-icon-sm" onClick={() => setEditingId(null)}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                className="input input-sm"
                placeholder="Nom de la pièce"
                value={editingItem.name}
                onChange={e => updateItem(editingItem.id, { name: e.target.value })}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <select
                  className="input input-sm select"
                  value={editingItem.category}
                  onChange={e => updateItem(editingItem.id, { category: e.target.value as CategoryType })}
                >
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
                </select>
                <input
                  className="input input-sm"
                  placeholder="Marque"
                  value={editingItem.brand}
                  onChange={e => updateItem(editingItem.id, { brand: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Footer CTA ─────────────────────────────────── */}
        {phase === 'edit' && items.length > 0 && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
            <button
              type="button"
              id="btn-save-bulk"
              className="btn btn-amber"
              style={{ width: '100%', fontSize: 15, padding: '15px 20px' }}
              onClick={saveAll}
              disabled={saving}
            >
              {saving ? '⏳ Enregistrement…' : `✓ Tout enregistrer (${items.length} pièces)`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
