import type { ReactNode } from 'react';
import { AudioLines, AudioWaveform, Disc3, FolderOpen, Headphones, ListMusic, Music, Music2, Radio, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ProviderAccountSummary } from '../../../../types/onlineMusic';
import './tvWelcome.css';

// TV guest home. Search and account actions stay owned by Grid3D.
const tabIcons = { playlist: ListMusic, radio: Radio, albums: Disc3, local: FolderOpen };
const badges = { netease: Music2, kugou: Headphones, qq: Music, bodian: AudioWaveform };

interface Props {
    tabs: { id: string; label: string; enabled: boolean; select: () => void }[];
    active: string;
    providers: ProviderAccountSummary[];
    resolving: boolean;
    expired: boolean;
    playing: boolean;
    search: ReactNode;
    onSettings: () => void;
    onSelect: (provider: ProviderAccountSummary) => void;
    onQueue?: () => void;
}

type BarProps = Pick<Props, 'tabs' | 'active' | 'playing' | 'onSettings' | 'onQueue'> & { tools?: ReactNode };

export function TvHomeBar({ tabs, active, playing, onSettings, onQueue, tools }: BarProps) {
    const { t } = useTranslation();
    return (
        <header className="tv-home-bar" data-folia-home-header="true">
            <b><AudioLines />Folia</b>
            <button type="button" onClick={onSettings}><Settings />{t('tvMenu.title')}</button>
            <nav>
                {tabs.map(tab => {
                    const Icon = tabIcons[tab.id as keyof typeof tabIcons] ?? Music;
                    return <button key={tab.id} type="button" disabled={!tab.enabled}
                        aria-current={tab.id === active ? 'page' : undefined} onClick={tab.select}>
                        <Icon />{tab.label}
                    </button>;
                })}
                {playing && onQueue && <button type="button" onClick={onQueue} aria-label={t('home.lattice')}><ListMusic /></button>}
            </nav>
            {tools}
        </header>
    );
}

export default function TvWelcome({ tabs, active, providers, resolving, expired, playing, search, onSettings, onSelect, onQueue }: Props) {
    const { t } = useTranslation();
    return (
        <div className="tv-welcome" data-playing={playing}>
            <TvHomeBar {...{ tabs, active, playing, onSettings, onQueue }} />
            <section>
                <div className="tv-vinyl" aria-hidden="true" />
                <h1>{t('tvHome.title')}<span>{t('tvHome.mark')}</span></h1>
                <p>{expired ? t('status.loginExpired') : t('tvHome.hint')}</p>
                {search}
            </section>
            <h2>{t('tvHome.login')}</h2>
            <div className="tv-sources" aria-busy={resolving}>
                {providers.filter(provider => provider.availability.reason !== 'runtime-unavailable').map(provider => {
                    const id = provider.providerId;
                    const Icon = badges[id as keyof typeof badges] ?? Music;
                    return <button type="button" key={id} data-source={id} disabled={resolving || !provider.availability.configured} onClick={() => onSelect(provider)}>
                        <i><Icon /></i>
                        {id === 'bodian' ? t('tvHome.bodian') : t('lyricProvider.' + id, provider.displayName)}
                    </button>;
                })}
            </div>
            {!playing && <footer><span>{t('tvHome.keys')}</span><span>{t('tvHome.trial')}</span></footer>}
        </div>
    );
}
