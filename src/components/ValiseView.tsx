import { useState } from 'react';
import { db } from '../db';
import type { ClothingItem, PackingTrip, OccasionType } from '../types';
import type { UserProfile } from '../App';

interface ValiseViewProps {
  items: ClothingItem[];
  onItemsChange: () => Promise<void>;
  profile: UserProfile;
  showToast: (msg: string, icon?: string) => void;
}

type Climate = PackingTrip['climate'];

const CLIMATES: { id: Climate; label: string; emoji: string; temp: string }[] = [
  { id: 'chaud', label: 'Chaud', emoji: '🌞', temp: '+25°C' },
  { id: 'tempéré', label: 'Tempéré', emoji: '🌤️', temp: '15–24°C' },
  { id: 'froid', label: 'Froid', emoji: '🧥', temp: '<14°C' },
  { id: 'pluvieux', label: 'Pluvieux', emoji: '🌧️', temp: 'Tous temps' },
];

const OCCASIONS: OccasionType[] = ['casual', 'travail', 'soirée', 'sport', 'formel'];

function generatePacking(items: ClothingItem[], climate: Climate, days: number, occasions: OccasionType[]): ClothingItem[] {
  const result: ClothingItem[] = [];

  // Filter by season relevance
  const seasonMap: Record<Climate, string[]> = {
    chaud: ['été', 'printemps'],
    tempéré: ['printemps', 'automne'],
    froid: ['hiver', 'automne'],
    pluvieux: ['automne', 'hiver', 'printemps'],
  };
  const relevantSeasons = seasonMap[climate];

  const suitable = items.filter(i =>
    !i.seasons || i.seasons.length === 0 ||
    i.seasons.some(s => relevantSeasons.includes(s))
  );

  // Add by occasion fit
  const addCat = (cat: ClothingItem['category'], count: number) => {
    const pool = suitable.filter(i => i.category === cat);
    const shuffled = pool.sort(() => Math.random() - 0.5);
    result.push(...shuffled.slice(0, count));
  };

  const daysNeeded = Math.ceil(days);
  addCat('hauts', Math.min(daysNeeded + 1, 6));
  addCat('bas', Math.min(Math.ceil(daysNeeded / 2) + 1, 4));
  if (climate !== 'chaud') addCat('vestes', Math.min(2, 2));
  addCat('chaussures', Math.min(2, 2));
  addCat('accessoires', 2);
  if (occasions.includes('soirée')) addCat('robes', 1);

  return result;
}

export default function ValiseView({ items, showToast }: ValiseViewProps) {
  const [trips, setTrips] = useState<(PackingTrip & { id: number; resolvedItems: ClothingItem[] })[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [activeTrip, setActiveTrip] = useState<number | null>(null);

  // Form state
  const [dest, setDest] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [climate, setClimate] = useState<Climate>('tempéré');
  const [occasions, setOccasions] = useState<OccasionType[]>(['casual']);
  const [generating, setGenerating] = useState(false);

  const daysCount = startDate && endDate
    ? Math.max(1, Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000))
    : 0;

  const toggleOccasion = (o: OccasionType) => {
    setOccasions(prev => prev.includes(o) ? prev.filter(x => x !== o) : [...prev, o]);
  };

  const handleGenerate = async () => {
    if (!dest.trim() || !startDate || !endDate) return;
    setGenerating(true);
    await new Promise(r => setTimeout(r, 1200));

    const packedItems = generatePacking(items, climate, daysCount, occasions);
    const itemIds = packedItems.map(i => i.id as number);

    const trip: Omit<PackingTrip, 'id'> = {
      destination: dest.trim(),
      startDate,
      endDate,
      climate,
      occasions,
      itemIds,
      createdAt: new Date().toISOString(),
    };

    const id = await db.trips.add(trip as PackingTrip);
    const withId = { ...trip, id: id as number, resolvedItems: packedItems };
    setTrips(prev => [withId, ...prev]);
    setShowNew(false);
    setActiveTrip(id as number);
    setGenerating(false);
    showToast(`Valise pour ${dest} générée !`, '🧳');

    // Reset form
    setDest('');
    setStartDate('');
    setEndDate('');
    setClimate('tempéré');
    setOccasions(['casual']);
  };

  const displayTrip = trips.find(t => t.id === activeTrip);

  return (
    <div>
      {/* Header */}
      <div className="top-header">
        <div>
          <p className="logo-text">Ma <span className="logo-dot">Valise</span></p>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
            Capsule voyage optimisée
          </p>
        </div>
        <button
          id="btn-new-trip"
          className="btn btn-amber"
          style={{ padding: '9px 16px', fontSize: 13 }}
          onClick={() => setShowNew(true)}
        >
          + Nouveau voyage
        </button>
      </div>

      <div className="page">
        {/* ── Trip list ────────────────────────────────── */}
        {trips.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon"><span style={{ fontSize: 28 }}>🧳</span></div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem' }}>Aucun voyage planifié</h3>
            <p className="body-sm" style={{ maxWidth: 260 }}>
              Crée un voyage et l'IA sélectionne les pièces parfaites depuis ton dressing.
            </p>
            <button className="btn btn-amber" onClick={() => setShowNew(true)} id="btn-new-trip-empty">
              🧳 Planifier un voyage
            </button>
          </div>
        )}

        {trips.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p className="label-kicker">Mes voyages</p>
            {trips.map(trip => (
              <div
                key={trip.id}
                className="card"
                style={{
                  padding: '14px',
                  cursor: 'pointer',
                  borderColor: activeTrip === trip.id ? 'var(--border-accent)' : undefined,
                  background: activeTrip === trip.id ? 'var(--amber-glow)' : undefined,
                }}
                onClick={() => setActiveTrip(activeTrip === trip.id ? null : trip.id)}
                id={`trip-${trip.id}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 16, fontFamily: 'var(--font-serif)' }}>
                      {trip.destination}
                    </p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                      {new Date(trip.startDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} →{' '}
                      {new Date(trip.endDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} ·{' '}
                      {daysCount} jours
                    </p>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className="badge badge-subtle">{trip.climate}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{trip.itemIds.length} pièces</span>
                  </div>
                </div>

                {/* Expanded view */}
                {activeTrip === trip.id && trip.resolvedItems.length > 0 && (
                  <div style={{ marginTop: 16, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
                      Pièces sélectionnées ({trip.resolvedItems.length})
                    </p>
                    <div className="garment-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                      {trip.resolvedItems.map(item => (
                        <div key={item.id} style={{
                          background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--r-sm)', overflow: 'hidden',
                        }}>
                          <div style={{
                            height: 60, background: 'var(--bg-elevated)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            {item.imageUrl
                              ? <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : <span style={{ fontSize: 18 }}>
                                  {item.category === 'hauts' ? '👕' : item.category === 'bas' ? '👖' : item.category === 'chaussures' ? '👟' : '📦'}
                                </span>}
                          </div>
                          <p style={{ fontSize: 9, fontWeight: 600, padding: '4px 6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── New Trip Sheet ─────────────────────────────── */}
      {showNew && (
        <div className="overlay-bg" onClick={() => !generating && setShowNew(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-header">
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>Nouveau voyage</h2>
              {!generating && <button className="btn-icon-sm" onClick={() => setShowNew(false)}>✕</button>}
            </div>
            <div className="sheet-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Destination
                </label>
                <input
                  id="trip-dest"
                  className="input"
                  placeholder="Rome, New York, Marrakech…"
                  value={dest}
                  onChange={e => setDest(e.target.value)}
                  autoFocus
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Départ</label>
                  <input id="trip-start" className="input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Retour</label>
                  <input id="trip-end" className="input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                </div>
              </div>

              {daysCount > 0 && (
                <div className="card-amber" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 18 }}>🗓️</span>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--amber)' }}>
                    {daysCount} jour{daysCount > 1 ? 's' : ''} → environ {Math.ceil(daysCount * 1.5)} pièces
                  </p>
                </div>
              )}

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 10 }}>
                  Climat
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {CLIMATES.map(c => (
                    <button
                      key={c.id}
                      id={`climate-${c.id}`}
                      onClick={() => setClimate(c.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        background: climate === c.id ? 'var(--amber-glow)' : 'var(--bg-card)',
                        border: `1px solid ${climate === c.id ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                        borderRadius: 'var(--r-md)', padding: '12px',
                        cursor: 'pointer', transition: 'all 0.15s',
                        fontFamily: 'var(--font-ui)', color: climate === c.id ? 'var(--amber)' : 'var(--text-secondary)',
                      }}
                    >
                      <span style={{ fontSize: 22 }}>{c.emoji}</span>
                      <div style={{ textAlign: 'left' }}>
                        <p style={{ fontSize: 13, fontWeight: 700 }}>{c.label}</p>
                        <p style={{ fontSize: 10, opacity: 0.7 }}>{c.temp}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Occasions prévues
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {OCCASIONS.map(o => (
                    <button
                      key={o}
                      className={`occ-pill ${occasions.includes(o) ? 'active' : ''}`}
                      onClick={() => toggleOccasion(o)}
                      id={`occ-${o}`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 20px 20px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
              <button
                id="btn-generate-trip"
                className="btn btn-amber"
                style={{ width: '100%', fontSize: 15, padding: '15px 24px' }}
                onClick={handleGenerate}
                disabled={!dest.trim() || !startDate || !endDate || generating || items.length === 0}
              >
                {generating
                  ? <><span className="animate-spin">✦</span> Génération de la valise…</>
                  : '🧳 Générer ma valise capsule'}
              </button>
              {items.length === 0 && (
                <p className="body-sm" style={{ textAlign: 'center', marginTop: 8 }}>
                  Ajoute des vêtements dans ton dressing d'abord.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
