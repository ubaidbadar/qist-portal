interface MobileSectionsProps {
  sections: string[];
  selected: string;
  onSelect: (section: string) => void;
}

/** Phone-only section navigation. Desktop retains the existing full detail layout. */
export default function MobileSections({ sections, selected, onSelect }: MobileSectionsProps) {
  return (
    <nav aria-label="Detail sections" className="flex gap-1 overflow-x-auto rounded-card bg-surface p-1 hide-scrollbar lg:hidden">
      {sections.map((section) => (
        <button key={section} type="button" aria-current={selected === section ? 'true' : undefined}
          className={`min-h-11 flex-1 whitespace-nowrap rounded-control px-3 text-sm font-medium ${selected === section ? 'bg-accent/10 text-accent' : 'text-muted'}`}
          onClick={() => onSelect(section)}>{section}</button>
      ))}
    </nav>
  );
}
