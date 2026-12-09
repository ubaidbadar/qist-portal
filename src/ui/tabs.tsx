import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { useControllableState } from '../hooks/useControllableState';

const ARROW_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };

export interface Tab {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  tabs: Tab[];
  activeTabId?: string;
  defaultTabId?: string;
  onChange?: (id: string) => void;
  className?: string;
}

export default function Tabs({ tabs, activeTabId, defaultTabId, onChange, className = '' }: TabsProps) {
  const idPrefix = useId();
  const [selectedId, setSelectedId] = useControllableState(activeTabId, defaultTabId || tabs[0]?.id || '', onChange);
  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.id === selectedId));
  const activeTab = tabs[activeIndex];

  if (!activeTab) return null;

  const tabId = (id: string) => `${idPrefix}-tab-${id}`;
  const panelId = (id: string) => `${idPrefix}-tabpanel-${id}`;

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = ARROW_STEPS[e.key];
    if (!step) return;

    e.preventDefault();
    const nextTab = tabs[(activeIndex + step + tabs.length) % tabs.length];
    setSelectedId(nextTab.id);
    document.getElementById(tabId(nextTab.id))?.focus();
  };

  return (
    <div className={`w-full ${className}`}>
      <div
        className="flex gap-1 overflow-x-auto hide-scrollbar rounded-card bg-surface p-1 lg:rounded-none lg:border-b lg:border-border lg:bg-transparent lg:p-0"
        role="tablist"
        aria-orientation="horizontal"
        onKeyDown={handleKeyDown}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <button
              type="button"
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-controls={panelId(tab.id)}
              id={tabId(tab.id)}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setSelectedId(tab.id)}
              className={`min-h-11 flex-1 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors -outline-offset-2 rounded-control lg:flex-none lg:rounded-t-small lg:rounded-b-none lg:border-b-2 ${
                isActive
                  ? 'border-accent text-accent bg-accent/10 cursor-default'
                  : 'border-transparent text-muted hover:text-ink hover:border-border hover:bg-border/50 cursor-pointer'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        className="py-4 rounded-small"
        role="tabpanel"
        tabIndex={0}
        id={panelId(activeTab.id)}
        aria-labelledby={tabId(activeTab.id)}
      >
        {activeTab.content}
      </div>
    </div>
  );
}
