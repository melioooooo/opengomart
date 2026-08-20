import { useState } from 'react';
import { db } from '../db';
import type { UserProfile } from '../App';

interface SettingsModalProps {
  profile: UserProfile;
  onSave: (p: UserProfile) => void;
  onClose: () => void;
  onItemsChange: () => Promise<void>;
  showToast: (msg: string, icon?: string) => void;
}

export default function SettingsModal({ profile, onSave, onClose, onItemsChange, showToast }: SettingsModalProps) {
  const [name, setName] = useState(profile.name);
  const [city, setCity] = useState(profile.city);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    onSave({ ...profile, name: name.trim() || 'Toi', city: city.trim() || 'Paris' });
    showToast('Profil mis à jour !', '✅');
    onClose();
  };

  const handleReset = async () => {
    setSaving(true);
    await db.items.clear();
    await db.outfits?.clear();
    await db.calendarLogs?.clear();
    await db.shoppingVerdicts?.clear();
    await db.trips?.clear();
    localStorage.removeItem('opengomart_profile');
    await onItemsChange();
    setSaving(false);
    showToast('Dressing réinitialisé.', '🗑️');
    onClose();
  };

  const handleExport = async () => {
    const items = await db.items.toArray();
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `opengomart_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Sauvegarde exportée !', '💾');
  };

  return (
    <div className="overlay-bg" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>Paramètres</h2>
          <button className="btn-icon-sm" onClick={onClose}>✕</button>
        </div>

        <div className="sheet-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* ── App identity ────────────────────────────── */}
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <p className="logo-text" style={{ fontSize: '2rem' }}>
              Open<span className="logo-dot">Gomart</span>
            </p>
            <p className="body-sm" style={{ marginTop: 4 }}>Ton dressing, maîtrisé. Sans paywall.</p>
            <span className="badge badge-pro" style={{ marginTop: 8, display: 'inline-flex' }}>✦ PRO · 100% FREE</span>
          </div>

          <div className="divider" />

          {/* ── Profile ──────────────────────────────────── */}
          <div>
            <p className="label-kicker" style={{ marginBottom: 12 }}>Profil</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Prénom</label>
                <input id="settings-name" className="input" value={name} onChange={e => setName(e.target.value)} placeholder="Ton prénom" />
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Ville (météo)</label>
                <input id="settings-city" className="input" value={city} onChange={e => setCity(e.target.value)} placeholder="Paris" />
              </div>
              <button
                id="btn-save-settings"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={handleSave}
              >
                ✓ Sauvegarder
              </button>
            </div>
          </div>

          <div className="divider" />

          {/* ── Data ─────────────────────────────────────── */}
          <div>
            <p className="label-kicker" style={{ marginBottom: 12 }}>Données & Vie privée</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{
                background: 'var(--sage-glow)', border: '1px solid rgba(107,158,122,0.4)',
                borderRadius: 'var(--r-md)', padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'flex-start',
              }}>
                <span style={{ fontSize: 18 }}>🔒</span>
                <p className="body-sm">
                  Toutes tes données restent <strong style={{ color: 'var(--sage)' }}>sur ton appareil</strong>. Aucun serveur, aucun cloud, zéro tracking.
                </p>
              </div>

              <button
                id="btn-export"
                className="btn btn-ghost"
                style={{ width: '100%' }}
                onClick={handleExport}
              >
                💾 Exporter mes données (JSON)
              </button>

              {!confirmReset ? (
                <button
                  id="btn-reset"
                  className="btn btn-danger"
                  style={{ width: '100%' }}
                  onClick={() => setConfirmReset(true)}
                >
                  🗑️ Réinitialiser le dressing
                </button>
              ) : (
                <div style={{
                  background: 'var(--danger-glow)', border: '1px solid rgba(224,82,82,0.3)',
                  borderRadius: 'var(--r-md)', padding: '14px',
                }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--danger)', marginBottom: 10 }}>
                    ⚠️ Cette action supprime TOUS tes vêtements. Irréversible.
                  </p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmReset(false)}>
                      Annuler
                    </button>
                    <button
                      id="btn-confirm-reset"
                      className="btn btn-danger"
                      style={{ flex: 1 }}
                      onClick={handleReset}
                      disabled={saving}
                    >
                      {saving ? '⏳' : 'Supprimer tout'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="divider" />

          {/* ── About ────────────────────────────────────── */}
          <div style={{ textAlign: 'center', paddingBottom: 8 }}>
            <p className="body-sm">OpenGomart · v2.0.0</p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              Open source · Local-first · No paywall
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
