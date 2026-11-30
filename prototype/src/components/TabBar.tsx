import Icon, { type IconName } from './Icon';
import { useApp } from '../app/store';
import type { Scene } from '../app/types';

const TABS: { scene: Scene; icon: IconName; label: string }[] = [
  { scene: 'home', icon: 'home', label: 'Home' },
  { scene: 'discover', icon: 'search', label: 'Discover' },
  { scene: 'plan', icon: 'clipboard', label: 'Meal plan' },
  { scene: 'profile', icon: 'grid', label: 'Menu' },
];

/** Bottom navigation — Home / Discover / Plan / Menu, as in the deck. */
export default function TabBar({ active }: { active: Scene }) {
  const { go } = useApp();

  return (
    <nav className="tabbar" aria-label="Primary">
      {TABS.map((tab) => {
        const isActive = tab.scene === active;
        return (
          <button
            key={tab.scene}
            type="button"
            className={`tabbar__item ${isActive ? 'is-active' : ''}`.trim()}
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => go(tab.scene)}
          >
            <Icon name={tab.icon} size={21} strokeWidth={isActive ? 2 : 1.7} />
            <span className="tabbar__mark" />
          </button>
        );
      })}
    </nav>
  );
}
