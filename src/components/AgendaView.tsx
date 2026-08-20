import { useState } from 'react';
import type { ClothingItem } from '../types';
import type { UserProfile } from '../App';

interface AgendaViewProps {
  items: ClothingItem[];
  onItemsChange: () => Promise<void>;
  profile: UserProfile;
  showToast: (msg: string, icon?: string) => void;
}

interface AgendaEntry {
  id: string;
  date: string;
  eventName: string;
  outfitItems: ClothingItem[];
  notes: string;
  rating?: number;
}

function getWeekDays(offset = 0): Date[] {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay() + 1 + offset * 7); // Monday
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });
}

function toDateStr(d: Date) {
  return d.toISOString().split('T')[0];
}

function isToday(date: Date) {
  const today = new Date();
  return date.toDateString() === today.toDateString();
}

export default function AgendaView({ items, showToast }: AgendaViewProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [entries, setEntries] = useState<AgendaEntry[]>([]);
  const [selectedDate, setSelectedDate] = useState(toDateStr(new Date()));
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [eventName, setEventName] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([]);

  const week = getWeekDays(weekOffset);

  const entriesForDate = (date: string) => entries.filter(e => e.date === date);
  const selectedEntries = entriesForDate(selectedDate);

  const saveEntry = () => {
    if (!eventName.trim()) return;
    const entry: AgendaEntry = {
      id: Math.random().toString(36).slice(2),
      date: selectedDate,
      eventName: eventName.trim(),
      outfitItems: items.filter(i => selectedItemIds.includes(i.id as number)),
      notes: notes.trim(),
    };
    setEntries(prev => [...prev, entry]);
    setShowEntryForm(false);
    setEventName('');
    setNotes('');
    setSelectedItemIds([]);
    showToast('Événement ajouté !', '📅');
  };

  const toggleItem = (id: number) => {
    setSelectedItemIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const DAYS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

  return (
    <div>
      {/* Header */}
      <div className="top-header">
        <div>
          <p className="logo-text">Mon <span className="logo-dot">Agenda</span></p>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
            Planifie tes tenues à l'avance
          </p>
        </div>
        <button
          id="btn-new-event"
          className="btn btn-amber"
          style={{ padding: '9px 16px', fontSize: 13 }}
          onClick={() => setShowEntryForm(true)}
        >
          + Événement
        </button>
      </div>

      {/* ── Week strip ──────────────────────────────────── */}
      <div style={{ padding: '12px 16px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button className="btn-icon-sm" onClick={() => setWeekOffset(w => w - 1)} id="btn-prev-week">‹</button>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
            {week[0].getDate()} {MONTHS_FR[week[0].getMonth()]} – {week[6].getDate()} {MONTHS_FR[week[6].getMonth()]} {week[0].getFullYear()}
          </p>
          <button className="btn-icon-sm" onClick={() => setWeekOffset(w => w + 1)} id="btn-next-week">›</button>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          {week.map((day, i) => {
            const ds = toDateStr(day);
            const hasEntry = entriesForDate(ds).length > 0;
            const active = selectedDate === ds;
            const today = isToday(day);
            return (
              <button
                key={i}
                id={`day-btn-${ds}`}
                onClick={() => setSelectedDate(ds)}
                style={{
                  flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  padding: '10px 0', borderRadius: 'var(--r-md)',
                  background: active ? 'var(--amber)' : today ? 'var(--amber-glow)' : 'var(--bg-card)',
                  border: `1px solid ${active ? 'var(--amber)' : today ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                  cursor: 'pointer', transition: 'all 0.15s',
                  color: active ? '#000' : today ? 'var(--amber)' : 'var(--text-secondary)',
                  fontFamily: 'var(--font-ui)',
                }}
              >
                <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  {DAYS_FR[i]}
                </span>
                <span style={{ fontSize: 16, fontWeight: 800, lineHeight: 1 }}>
                  {day.getDate()}
                </span>
                {hasEntry && (
                  <div style={{
                    width: 5, height: 5, borderRadius: '50%',
                    background: active ? 'rgba(0,0,0,0.4)' : 'var(--amber)',
                  }} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="page">
        {/* ── Selected day ─────────────────────────────── */}
        <section>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 12 }}>
            {new Date(selectedDate + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>

          {selectedEntries.length === 0 ? (
            <div style={{
              background: 'var(--bg-card)', border: '1px dashed var(--border-default)',
              borderRadius: 'var(--r-lg)', padding: '24px', textAlign: 'center',
            }}>
              <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 10 }}>Aucun événement prévu</p>
              <button
                className="btn btn-ghost"
                style={{ fontSize: 12 }}
                onClick={() => setShowEntryForm(true)}
              >
                + Planifier une tenue
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {selectedEntries.map(entry => (
                <div key={entry.id} className="card" style={{ padding: '14px' }}>
                  <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{entry.eventName}</p>
                  {entry.outfitItems.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      {entry.outfitItems.map(item => (
                        <div key={item.id} style={{
                          width: 48, height: 56, background: 'var(--bg-elevated)',
                          borderRadius: 'var(--r-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          overflow: 'hidden', border: '1px solid var(--border-subtle)',
                        }}>
                          {item.imageUrl
                            ? <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            : <span style={{ fontSize: 18 }}>👕</span>}
                        </div>
                      ))}
                    </div>
                  )}
                  {entry.notes && <p className="body-sm" style={{ marginTop: 8 }}>{entry.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Upcoming events ───────────────────────────── */}
        {entries.length > 0 && (
          <section>
            <p className="label-kicker" style={{ marginBottom: 12 }}>À venir</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {entries
                .filter(e => e.date >= toDateStr(new Date()))
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(0, 5)
                .map(entry => {
                  const d = new Date(entry.date + 'T12:00:00');
                  return (
                    <div
                      key={entry.id}
                      className="cal-entry"
                      onClick={() => setSelectedDate(entry.date)}
                    >
                      <div className="cal-date-block">
                        <span className="cal-day">{d.getDate()}</span>
                        <span className="cal-month">{MONTHS_FR[d.getMonth()]}</span>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {entry.eventName}
                        </p>
                        {entry.outfitItems.length > 0 && (
                          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                            {entry.outfitItems.length} pièce{entry.outfitItems.length > 1 ? 's' : ''} sélectionnée{entry.outfitItems.length > 1 ? 's' : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        )}
      </div>

      {/* ── New Entry Sheet ────────────────────────────── */}
      {showEntryForm && (
        <div className="overlay-bg" onClick={() => setShowEntryForm(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-header">
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>Planifier une tenue</h2>
              <button className="btn-icon-sm" onClick={() => setShowEntryForm(false)}>✕</button>
            </div>
            <div className="sheet-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Événement
                </label>
                <input
                  id="event-name"
                  className="input"
                  placeholder="Réunion, dîner, mariage…"
                  value={eventName}
                  onChange={e => setEventName(e.target.value)}
                  autoFocus
                />
              </div>

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Date
                </label>
                <input
                  id="event-date"
                  className="input"
                  type="date"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Tenue (sélectionne les pièces)
                </label>
                {items.length === 0 ? (
                  <p className="body-sm">Ajoute des vêtements dans ton dressing d'abord.</p>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                    {items.slice(0, 12).map(item => (
                      <button
                        key={item.id}
                        onClick={() => toggleItem(item.id as number)}
                        style={{
                          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                          background: selectedItemIds.includes(item.id as number) ? 'var(--amber-glow)' : 'var(--bg-card)',
                          border: `1px solid ${selectedItemIds.includes(item.id as number) ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
                          borderRadius: 'var(--r-sm)', padding: '6px 4px',
                          cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'var(--font-ui)',
                        }}
                      >
                        <div style={{
                          width: 44, height: 54, background: 'var(--bg-elevated)',
                          borderRadius: 4, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          {item.imageUrl
                            ? <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            : <span style={{ fontSize: 18 }}>👕</span>}
                        </div>
                        <p style={{ fontSize: 8, fontWeight: 600, textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%', color: selectedItemIds.includes(item.id as number) ? 'var(--amber)' : 'var(--text-muted)' }}>
                          {item.name}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  Notes
                </label>
                <textarea
                  className="input"
                  rows={2}
                  placeholder="Météo prévue, dress code…"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div style={{ padding: '12px 20px 20px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
              <button
                id="btn-save-event"
                className="btn btn-amber"
                style={{ width: '100%', fontSize: 15 }}
                onClick={saveEntry}
                disabled={!eventName.trim()}
              >
                ✓ Planifier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
