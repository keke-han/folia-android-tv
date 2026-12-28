import { isTvMode } from '../../../services/tvMode';
import { useTvViews, setTvView, browseModes, playerModes, palettes } from '../../../stores/useTvViews';
import React from 'react';
import { MonitorPlay } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import type { Theme } from '../../../types';
import { PlaybackEntryViewOptions } from '../playback-entry-view/PlaybackEntryViewOptions';
import { SettingsAnchor } from './navigation/SettingsAnchorContext';
import SettingsSectionHeading from './navigation/SettingsSectionHeading';
import { usePlaybackEntryViewStore } from '../../../stores/usePlaybackEntryViewStore';

// src/components/modal/settings/PlaybackEntryViewSection.tsx
// Where pressing play lands. Same two cards the first-run prompt shows, mounted in 界面设置.

type PlaybackEntryViewSectionProps = {
    isDaylight: boolean;
    settingsCardClass: string;
    theme?: Theme;
};

const PlaybackEntryViewSection: React.FC<PlaybackEntryViewSectionProps> = ({
    isDaylight,
    settingsCardClass,
    theme,
}) => {
    const { t } = useTranslation();
    const { playbackEntryView, setPlaybackEntryView } = usePlaybackEntryViewStore(useShallow(state => ({
        playbackEntryView: state.playbackEntryView,
        setPlaybackEntryView: state.setPlaybackEntryView,
    })));

    const views = useTvViews();
    const accentColor = theme?.accentColor || (isDaylight ? '#3b82f6' : '#60a5fa');

    return (
        <SettingsAnchor anchorId="playbackEntryView" label={t('options.playbackEntryView')}>
            <SettingsSectionHeading icon={MonitorPlay} label={t('options.playbackEntryView')} />
            <div className={`p-4 rounded-xl border space-y-4 ${settingsCardClass}`}>
                <div className="text-[11px] opacity-50 max-w-[420px]" style={{ color: 'var(--text-secondary)' }}>
                    {t('options.playbackEntryViewDesc')}
                </div>
                {isTvMode() && <div className="tv-layout-options">
                    {(['browse','player'] as const).map(key=><div key={key}>
                        <strong>{t(key==='browse'?'tvViews.browse':'tvViews.player')}</strong>
                        <div>{(key==='browse'?browseModes:playerModes).map(mode=>
                            <button key={mode} aria-pressed={views[key]===mode && (key==='browse'||playbackEntryView==='player')}
                                onClick={()=>{
                                    setTvView(key,mode);
                                    if (key==='player') setPlaybackEntryView('player');
                                }}>{t(`tvViews.${mode}`)}</button>)}</div>
                    </div>)}
                    {views.player==='hifi' && playbackEntryView==='player' && <div>
                        <strong>{t('tvViews.palette')}</strong>
                        <div>{palettes.map(palette=>
                            <button key={palette} data-tv-palette={palette} aria-pressed={views.palette===palette}
                                onClick={()=>setTvView('palette',palette)}>{t(`tvViews.${palette}`)}</button>)}</div>
                    </div>}
                    <div><div>{(['lattice','stay'] as const).map(view=>
                        <button key={view} aria-pressed={playbackEntryView===view} onClick={()=>setPlaybackEntryView(view)}>
                            {t(`playbackEntryView.${view}.title`)}
                        </button>)}</div></div>
                </div>}
                {!isTvMode() && <PlaybackEntryViewOptions
                    value={playbackEntryView}
                    onChange={setPlaybackEntryView}
                    isDaylight={isDaylight}
                    accentColor={accentColor}
                />}
            </div>
        </SettingsAnchor>
    );
};

export default PlaybackEntryViewSection;
