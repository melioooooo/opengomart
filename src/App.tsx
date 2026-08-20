import { useState, useEffect, useCallback } from 'react';
import { db } from './db';
import type { ClothingItem } from './types';
import './index.css';

// Components
import BottomNav from './components/BottomNav';
import MatinView from './components/MatinView';
import DressingView from './components/DressingView';
import StudioView from './components/StudioView';
import ValiseView from './components/ValiseView';
import AnalysesView from './components/AnalysesView';
import AgendaView from './components/AgendaView';
import SettingsModal from './components/SettingsModal';
import OnboardingFlow from './components/OnboardingFlow';

export type TabId = 'matin' | 'dressing' | 'studio' | 'valise' | 'analyses' | 'agenda';

export interface UserProfile {
  name: string;
  city: string;
  style: string[];
  onboarded: boolean;
}

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  city: 'Paris',
  style: [],
  onboarded: false,
};

function App() {
  const [activeTab, setActiveTab] = useState<TabId>('matin');
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [toast, setToast] = useState<{ msg: string; icon?: string } | null>(null);

  // ── Load all items from DB ──────────────────────────────
  const loadItems = useCallback(async () => {
    const all = await db.items.toArray();
    setItems(all);
  }, []);

  // ── Init ────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      
      // Load profile from localStorage
      const raw = localStorage.getItem('opengomart_profile');
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as UserProfile;
          setProfile(parsed);
          if (!parsed.onboarded) {
            setShowOnboarding(true);
          }
        } catch {
          setShowOnboarding(true);
        }
      } else {
        setShowOnboarding(true);
      }

      // Seed DB if empty
      const count = await db.items.count();
      if (count === 0) {
        const { seedInitialData } = await import('./db/initialSeed');
        await seedInitialData();
      }

      await loadItems();
      setLoading(false);
    };
    init();
  }, [loadItems]);

  // ── Save profile ─────────────────────────────────────────
  const saveProfile = useCallback((p: UserProfile) => {
    setProfile(p);
    localStorage.setItem('opengomart_profile', JSON.stringify(p));
  }, []);

  // ── Complete onboarding ──────────────────────────────────
  const completeOnboarding = useCallback((p: UserProfile) => {
    const updated = { ...p, onboarded: true };
    saveProfile(updated);
    setShowOnboarding(false);
    showToast('Bienvenue dans ton dressing ! 🎉');
  }, [saveProfile]);

  // ── Toast helper ────────────────────────────────────────
  const showToast = (msg: string, icon?: string) => {
    setToast({ msg, icon });
    setTimeout(() => setToast(null), 2800);
  };

  if (loading) {
    return (
      <div className="app-shell" style={{ alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <div style={{ textAlign: 'center' }}>
          <p className="logo-text" style={{ fontSize: '2rem', marginBottom: 8 }}>
            Open<span className="logo-dot">Gomart</span>
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Chargement de ton dressing…</p>
          <div style={{ 
            width: 32, height: 32, border: '2px solid var(--border-default)', 
            borderTopColor: 'var(--amber)', borderRadius: '50%',
            margin: '20px auto 0', animation: 'spinAround 0.8s linear infinite'
          }} />
        </div>
      </div>
    );
  }

  const tabProps = {
    items,
    onItemsChange: loadItems,
    profile,
    showToast,
  };

  return (
    <div className="app-shell">
      {/* Onboarding */}
      {showOnboarding && (
        <OnboardingFlow
          onComplete={completeOnboarding}
          onSkip={() => {
            const p = { ...profile, name: 'Toi', onboarded: true };
            completeOnboarding(p);
          }}
        />
      )}

      {/* Main Content */}
      <div className="app-main">
        {activeTab === 'matin'    && <MatinView    {...tabProps} onOpenSettings={() => setShowSettings(true)} />}
        {activeTab === 'dressing' && <DressingView  {...tabProps} />}
        {activeTab === 'studio'   && <StudioView    {...tabProps} />}
        {activeTab === 'valise'   && <ValiseView    {...tabProps} />}
        {activeTab === 'analyses' && <AnalysesView  {...tabProps} />}
        {activeTab === 'agenda'   && <AgendaView    {...tabProps} />}
      </div>

      {/* Bottom Nav */}
      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          profile={profile}
          onSave={saveProfile}
          onClose={() => setShowSettings(false)}
          onItemsChange={loadItems}
          showToast={showToast}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="toast">
          {toast.icon && <span>{toast.icon}</span>}
          {toast.msg}
        </div>
      )}
    </div>
  );
}

export default App;
