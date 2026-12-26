import { Captions, ChevronRight, Image, Layers, Palette, SlidersHorizontal, Sparkles, TextCursor, Type, WandSparkles, Settings2, type LucideIcon } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
// src/components/shared/TvSettingsSidebar.tsx
// Shared vertical category navigation for nested TV editors.

const icons: Record<string, LucideIcon> = {
    styles: Sparkles, visualizer: SlidersHorizontal, background: Image, typography: Type,
    subtitle: Captions, common: Settings2, colors: Palette, details: Layers, content: TextCursor, ai: WandSparkles,
};

export default function TvSettingsSidebar<T extends string>({ items, value, onChange }: {
    items: { id: T; label: string }[];
    value: T;
    onChange: (id: T) => void;
}) {
    const { t } = useTranslation();
    return <nav data-tv-sidebar="editor" className="tv-settings-sidebar">
        {items.map(item => {
            const Icon = icons[item.id] ?? Settings2;
            return <button
                key={item.id}
                type="button"
                aria-current={item.id === value ? 'page' : undefined}
                onClick={() => onChange(item.id)}
                className="rounded-xl border border-white/10 px-4 py-3 text-left"
                style={{ color: 'var(--text-primary)', background: item.id === value ? 'var(--tv-selected-bg)' : undefined }}
            >
                <Icon size={21} aria-hidden="true" /><span>{item.label}</span><ChevronRight size={17} aria-hidden="true" />
            </button>;
        })}
        <p className="tv-nav-hint">{t('tvMenu.hint')}</p>
    </nav>;
}
