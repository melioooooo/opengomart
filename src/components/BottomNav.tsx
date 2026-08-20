import type { TabId } from '../App';

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'matin',    label: 'Matin',     icon: '☀️' },
  { id: 'dressing', label: 'Dressing',  icon: '👗' },
  { id: 'studio',   label: 'Studio',    icon: '✦' },
  { id: 'valise',   label: 'Valise',    icon: '🧳' },
  { id: 'analyses', label: 'Analyse',   icon: '📊' },
  { id: 'agenda',   label: 'Agenda',    icon: '📅' },
];

interface BottomNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

export default function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav" role="navigation" aria-label="Navigation principale">
      <div className="bottom-nav-inner">
        {TABS.map(tab => (
          <button
            key={tab.id}
            id={`nav-${tab.id}`}
            className={`nav-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
            aria-label={tab.label}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            <div className="nav-icon-wrap">
              <span style={{ fontSize: 18, lineHeight: 1 }}>{tab.icon}</span>
            </div>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
