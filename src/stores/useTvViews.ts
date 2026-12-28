import { create } from 'zustand';
import { getStoredString } from './storagePrimitives';

// TV layouts share the existing collection and player routes.
export const browseModes = ['flow','list','hex'] as const;
export const playerModes = ['classic','immersive','hifi'] as const;
export const palettes = ['rainbow','aurora','album'] as const;
type Views = { palette: typeof palettes[number]; browse: typeof browseModes[number]; player: typeof playerModes[number] };

const BROWSE_KEY = 'tv_view_browse';
const PLAYER_KEY = 'tv_view_player';
const PALETTE_KEY = 'tv_view_palette';
const keys = {palette:PALETTE_KEY,browse:BROWSE_KEY,player:PLAYER_KEY};

function load<T extends string>(key: keyof Views, modes: readonly T[]): T {
    const saved = getStoredString(keys[key],'');
    return modes.find(mode => mode === saved) ?? modes[0];
}

export const useTvViews = create<Views>(() => ({
    palette: load('palette', palettes),
    browse: load('browse',browseModes),
    player: load('player',playerModes),
}));

export function setTvView(key: keyof Views, value: unknown) {
    if (!(key === 'browse' ? browseModes : key === 'palette' ? palettes : playerModes).some(mode => mode === value)) return;
    useTvViews.setState({[key]: value});
    try { localStorage.setItem(keys[key],String(value)); } catch { /* Session only. */ }
}
