import { expect, test, type Page } from '@playwright/test';
import { APP_VERSION, GUIDE_VERSION_STORAGE_KEY, waitForAppMounted } from '../helpers/appState';
import { installBaseState, mockNeteaseApi, neteaseFixtures } from './helpers/appFixtures';
// test/ui/androidTvSettings.spec.ts
// Exercises shipped settings with real layout and keyboard events, no component doubles.

test.use({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });

const openTvHome = async (page: Page) => {
    await page.addInitScript(([version, guideKey]) => {
        localStorage.clear();
        localStorage.setItem('library_suite_prompt_seen', 'true');
        localStorage.setItem('i18nextLng', 'zh-CN');
        localStorage.setItem('static_mode', 'true');
        localStorage.setItem('visualizer_mode', 'classic');
        localStorage.setItem(guideKey, version);
    }, [APP_VERSION, GUIDE_VERSION_STORAGE_KEY]);
    await page.route('**/__mock_netease__/**', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await page.goto('/?tv=1');
    await waitForAppMounted(page);
};

const openSettings = async (page: Page, subview: string | null = null) => {
    await openTvHome(page);
    await page.evaluate(async subview => {
        const path = '/src/stores/useSettingsModalStore.ts';
        const { useSettingsModalStore } = await import(path);
        useSettingsModalStore.getState().openSettings('options', subview);
    }, subview);
};

test('all settings categories use the left sidebar and its final menu stays reachable', async ({ page }) => {
    await openSettings(page);
    const nav = page.locator('[data-tv-sidebar="settings"]');
    const body = page.locator('[data-folia-settings-content]');
    const categories = nav.locator('[data-tv-section]');
    await expect(categories).toHaveCount(3);
    for (const category of await categories.all()) {
        await category.focus();
        await page.keyboard.press('Enter');
        await expect(category).toHaveAttribute('aria-current', 'page');
        await expect(body).toBeVisible();
        const [left, right] = await Promise.all([nav.boundingBox(), body.boundingBox()]);
        expect(left!.x + left!.width).toBeLessThanOrEqual(right!.x + 5);
    }
    const first = categories.first();
    await first.focus();
    const count = await nav.locator('button').count();
    for (let index = 1; index < count; index++) await page.keyboard.press('ArrowDown');
    await expect(nav.locator('button').last()).toBeFocused();
    expect(await nav.evaluate(node => node.scrollTop)).toBe(0);
    await page.screenshot({ path: 'test-results/tv-settings.png' });
});

test('obsolete settings targets return to the compact menu without a search overlay', async ({ page }) => {
    await openSettings(page, 'lab');
    const nav = page.locator('[data-tv-sidebar="settings"]');
    await expect(nav.locator('input')).toHaveCount(0);
    await expect(nav.locator('[data-tv-section]')).toHaveText(['歌词与外观', '歌单与播放页', '播放控制']);
    await expect(page.locator('.tv-quick-links')).toBeVisible();
});

test('lyrics editor exposes all six vertical categories and enters their controls', async ({ page }) => {
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    const menus = scope.locator('[data-tv-sidebar] button');
    await expect(menus).toHaveCount(6);
    await expect(scope.locator('[data-tv-live-preview]')).toBeVisible();
    for (const menu of await menus.all()) {
        await menu.focus();
        await page.keyboard.press('ArrowRight');
        await expect(menu).toHaveAttribute('aria-current', 'page');
        await expect.poll(() => scope.locator('[data-tv-content]').evaluate(node => node.contains(document.activeElement))).toBe(true);
    }
    await page.screenshot({ path: 'test-results/tv-lyrics-settings.png' });
});

test('range keys change the saved value and Down leaves the slider', async ({ page }) => {
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    await scope.locator('[data-tv-sidebar] button').last().focus();
    await page.keyboard.press('ArrowRight');
    const slider = scope.locator('input[type="range"]').first();
    await slider.focus();
    const before = Number(await slider.inputValue());
    await page.keyboard.press('ArrowLeft');
    expect(Number(await slider.inputValue())).toBeLessThan(before);
    await page.keyboard.press('ArrowUp');
    await expect(slider).not.toBeFocused();
});

test('nested theme editor keeps categories left and restores parent focus on Back', async ({ page }) => {
    await openSettings(page, 'themePark');
    const scope = page.locator('[data-folia-tv-scope="theme"]');
    await expect(scope.locator('[data-tv-sidebar] button')).toHaveCount(4);
    for (const button of await scope.locator('[data-tv-sidebar] button').all()) {
        await button.focus();
        await page.keyboard.press('ArrowRight');
        await expect(button).toHaveAttribute('aria-current', 'page');
        await expect.poll(() => scope.locator('[data-tv-content]').evaluate(node => node.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(scope).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.activeElement !== document.body)).toBe(true);
});

test('540p layout keeps a long parameter form scrollable and returns to its selected sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 540 });
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    const menu = scope.locator('[data-tv-sidebar] button').nth(4);
    await menu.focus();
    await page.keyboard.press('ArrowRight');
    const controls = scope.locator('[data-tv-content] button, [data-tv-content] input:not(:disabled)');
    const last = controls.last();
    // Move with the production helper; virtual geometry includes controls below the viewport.
    for (let index = 0; index < 40; index++) await page.keyboard.press('ArrowDown');
    expect(await scope.locator('[data-tv-content]').evaluate(node => node.scrollTop)).toBeGreaterThan(0);
    await last.focus();
    await page.keyboard.press('ArrowUp');
    await expect(last).not.toBeFocused();
    await menu.focus();
    await page.keyboard.press('ArrowRight');
    for (let index = 0; index < 8; index++) await page.keyboard.press('ArrowLeft');
    await expect(menu).toBeFocused();
    await page.screenshot({ path: 'test-results/tv-settings-540p.png' });
});

test('custom dropdown consumes its own directions and returns focus when dismissed', async ({ page }) => {
    await openSettings(page);
    const menu = page.locator('[data-tv-section="general"]');
    await menu.focus();
    await page.keyboard.press('ArrowRight');
    const select = page.locator('[data-folia-settings-content] [role="combobox"]').first();
    await select.focus();
    await page.keyboard.press('Enter');
    await expect(select).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(select).toHaveAttribute('aria-expanded', 'false');
    await expect(select).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(select).not.toBeFocused();
});

test('rapid separate presses move one step each without measuring the content pane', async ({ page }) => {
    await openSettings(page);
    const nav = page.locator('[data-tv-sidebar="settings"]');
    await nav.locator('button').first().focus();
    const result = await page.evaluate(() => {
        const sidebar = document.querySelector('[data-tv-sidebar="settings"]')!;
        const buttons = Array.from(sidebar.querySelectorAll('button'));
        const content = document.querySelector('[data-tv-content]')!;
        const original = Element.prototype.getClientRects;
        let reads = 0;
        Element.prototype.getClientRects = function () {
            if (content.contains(this) && this.matches('button, input')) reads++;
            return original.call(this);
        };
        const dispatch = (type: string, repeat = false) => window.dispatchEvent(
            new KeyboardEvent(type, { key: 'ArrowDown', bubbles: true, cancelable: true, repeat }),
        );
        try {
            const indexes = [];
            for (let i = 0; i < 2; i++) {
                dispatch('keydown');
                indexes.push(buttons.indexOf(document.activeElement as HTMLButtonElement));
                if (i < 1) dispatch('keyup');
            }
            const lastButton = document.activeElement;
            for (let i = 0; i < 5; i++) dispatch('keydown', true);
            dispatch('keyup');
            return { indexes, same: lastButton === document.activeElement, reads };
        } finally {
            Element.prototype.getClientRects = original;
        }
    });
    expect(result.indexes).toEqual([1, 2]);
    expect(result.same).toBe(true);
    expect(result.reads).toBe(0);
});

test('TV theme editing can reach header Save and apply the theme using only remote keys', async ({ page }) => {
    await openSettings(page, 'themePark');
    const scope = page.locator('[data-folia-tv-scope="theme"]');
    const first = scope.locator('[data-tv-sidebar] button').first();
    await first.focus();
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => scope.evaluate(node => {
        const active = document.activeElement;
        return Boolean(active && node.contains(active) && !active.closest('[data-tv-sidebar], [data-tv-content]'));
    })).toBe(true);
    const save = scope.getByRole('button', { name: /保存.*应用|保存到当前歌曲/ }).last();
    for (let i = 0; i < 8 && !(await save.evaluate(node => node === document.activeElement)); i++) await page.keyboard.press('ArrowRight');
    await expect(save).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(scope).toHaveCount(0);
});

test('font picker traps focus and Back closes it before the underlying editor', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'queryLocalFonts', { value: undefined, configurable: true }));
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    await scope.locator('[data-tv-sidebar] button').nth(3).focus();
    await page.keyboard.press('ArrowRight');
    await scope.getByRole('button', { name: '自定义字体', exact: true }).focus();
    await page.keyboard.press('Enter');
    const picker = page.locator('[data-folia-tv-scope="font-picker"]');
    await expect(picker).toBeVisible();
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
    await expect.poll(() => picker.evaluate(node => node.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(picker).toHaveCount(0);
    await expect(scope).toBeVisible();
});

test('home carousel keeps its native remote selection and opens the selected collection', async ({ page }) => {
    await installBaseState(page, { neteaseMode: 'logged-in', preserveNativeMediaQueries: true });
    await page.addInitScript(() => localStorage.setItem("i18nextLng", "zh-CN"));
    await mockNeteaseApi(page, 'logged-in');
    await page.route(/\/__mock_netease__\/user\/cloud\?/, route => route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, count: 2, data: [
            neteaseFixtures.cloudSongs[0], { ...neteaseFixtures.cloudSongs[0], id: 7002, name: 'Second cloud track' },
        ] }),
    }));
    await page.goto('/?tv=1');
    await waitForAppMounted(page);
    const carousel = page.locator('[data-grid3d-slider]');
    await expect(carousel).toBeVisible();
    await expect(carousel).toBeFocused();
    await expect(carousel).toHaveCSS('outline-style', 'none');
    await expect(carousel).toHaveCSS('box-shadow', 'none');
    await expect(carousel.locator('[data-tv-card-current]')).toHaveCount(1);
    await expect(carousel.locator('[data-tv-card-current]')).toHaveCSS('outline-color', 'rgb(255, 224, 102)');
    const title = page.locator('[data-grid3d-slider] + div h3');
    const bar = page.locator('.tv-home-bar');
    await expect(bar.getByRole('button', { name: '设置' })).toBeVisible();
    await page.addStyleTag({ content: '[data-testid="dev-library-renderer-switch"] { display:none }' });
    for (const width of [960, 1920, 1280]) {
        await page.setViewportSize({ width, height: width * 9 / 16 });
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await page.screenshot({ path: `test-results/library${width}.png` });
        const frame = (await carousel.boundingBox())!;
        const card = (await carousel.locator('[data-tv-card-current]').boundingBox())!;
        expect(card.y - frame.y).toBeGreaterThan(7);
        expect(frame.y + frame.height - card.y - card.height).toBeGreaterThan(7);
        expect(await bar.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(bar.locator('button:focus, input:focus')).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(carousel).toBeFocused();
    const before = await title.textContent();
    await page.keyboard.press('ArrowRight');
    await expect(title).not.toHaveText(before!);
    await page.keyboard.press('Enter');
    const collection = page.locator('[data-library-renderer="grid"]');
    await expect(collection).toBeVisible();
    const scene = collection.locator('[data-tv-native-navigation="grid"]');
    await expect(scene).toBeFocused();
    await expect(scene).toHaveCSS('outline-style', 'none');
    await expect(scene.locator('[data-tv-card-current]')).toHaveCount(1);
    await expect(scene.locator('[data-tv-card-current]')).toHaveCSS('outline-color', 'rgb(255, 224, 102)');
    await expect(scene.locator('.tv-counter')).toHaveText('1 / 2');
    await page.keyboard.press('ArrowRight');
    await expect(scene.locator('.tv-counter')).toHaveText('2 / 2');
    await page.keyboard.press('ArrowUp');
    await expect(scene.locator('.tv-counter')).toHaveText('1 / 2');
    await page.keyboard.press('ArrowDown');
    await expect(scene.locator('.tv-counter')).toHaveText('2 / 2');
    await page.keyboard.press('Escape');
    await expect(scene).not.toBeFocused();
    await expect(collection).toHaveCount(0);
    await expect(carousel).toBeVisible();
});


test('background choices are entered directly and every type is selectable with remote keys', async ({ page }) => {
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    const menu = scope.locator('[data-tv-sidebar] button').nth(2);
    await menu.focus();
    await page.keyboard.press('ArrowRight');
    const choices = scope.locator('[data-tv-focus-group="background"] [data-tv-choice]');
    await expect(choices).toHaveCount(7);
    await expect(choices.first()).toBeFocused();
    const order = [0, 1, 2, 5, 4, 3, 6];
    const keys = ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowDown'];
    for (let step = 0; step < order.length; step++) {
        const choice = choices.nth(order[step]);
        await expect(choice).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(choice).toHaveAttribute('aria-pressed', 'true');
        const mode = await choice.getAttribute('data-tv-choice');
        await expect(scope.locator('[data-tv-live-preview]')).toHaveAttribute('data-preview-background', mode!);
        await expect.poll(() => page.evaluate(async () => {
            const path = '/src/stores/useVisualizerSettingsStore.ts';
            const { useVisualizerSettingsStore } = await import(path);
            return useVisualizerSettingsStore.getState().visualizerBackgroundMode;
        })).toBe(mode);
        await expect.poll(() => choice.locator('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
        if (keys[step]) await page.keyboard.press(keys[step]);
    }
    await page.screenshot({ path: 'test-results/tv-background-choice-previews.png' });
});

test('TV animation selection retains its visible effect preview', async ({ page }) => {
    await openSettings(page, 'visualizer');
    await expect(page.locator('[data-tv-live-preview]')).toBeVisible();
});


test('all fourteen animation cards retain images and can be confirmed with only directions', async ({ page }) => {
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    await scope.locator('[data-tv-sidebar] button').first().focus();
    await page.keyboard.press('ArrowRight');
    const choices = scope.locator('[data-tv-focus-group="animation"] [data-tv-choice]');
    await expect(choices).toHaveCount(14);
    const order = [0, 1, 2, 5, 4, 3, 6, 7, 8, 11, 10, 9, 12, 13];
    const keys = ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
    for (let step = 0; step < order.length; step++) {
        const choice = choices.nth(order[step]);
        await expect(choice).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(choice).toHaveAttribute('aria-pressed', 'true');
        const mode = await choice.getAttribute('data-tv-choice');
        await expect(scope.locator('[data-tv-live-preview]')).toHaveAttribute('data-preview-mode', mode!);
        await expect.poll(() => page.evaluate(async () => {
            const path = '/src/stores/useVisualizerSettingsStore.ts';
            const { useVisualizerSettingsStore } = await import(path);
            return useVisualizerSettingsStore.getState().visualizerMode;
        })).toBe(mode);
        await expect.poll(() => choice.locator('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
        if (keys[step]) await page.keyboard.press(keys[step]);
    }
    await page.screenshot({ path: 'test-results/tv-animation-choice-previews.png' });
});

test('every enabled control in each lyrics category has a directional path', async ({ page }) => {
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    for (const menu of await scope.locator('[data-tv-sidebar] button').all()) {
        await menu.focus();
        await page.keyboard.press('ArrowRight');
        await expect.poll(() => scope.locator('[data-tv-content]').evaluate(node => node.contains(document.activeElement))).toBe(true);
        const unreachable = await page.evaluate(async () => {
            const path = '/src/services/tvRemoteDom.ts';
            const { tvControls, tvNextControl } = await import(path);
            const root = document.querySelector('[data-folia-tv-scope="visualizer"]') as HTMLElement;
            const nodes: HTMLElement[] = tvControls(root);
            const menu = root.querySelector('[data-tv-sidebar] [aria-current]') as HTMLElement;
            const reached = new Set<HTMLElement>([document.activeElement as HTMLElement]);
            const queue = [...reached];
            while (queue.length) {
                const node = queue.shift()!;
                for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
                    if (node.matches('input[type="range"], [role="slider"]') && (key === 'ArrowLeft' || key === 'ArrowRight')) continue;
                    const next = tvNextControl(root, node, key, menu);
                    if (next && !reached.has(next)) { reached.add(next); queue.push(next); }
                }
            }
            return nodes.filter(node => node.closest('[data-tv-content]') && !reached.has(node))
                .map(node => node.getAttribute('aria-label') || node.textContent?.trim().slice(0, 60) || node.outerHTML.slice(0, 100));
        });
        expect(unreachable).toEqual([]);
    }
});

test('TV confirm pauses/resumes real audio and returning through Now Playing preserves its position', async ({ page }) => {
    await openSettings(page);
    // A minute of local PCM audio exercises the real media element without an account or network.
    const pcm = Buffer.alloc(44 + 8000 * 60 * 2);
    pcm.write('RIFF'); pcm.writeUInt32LE(pcm.length - 8, 4); pcm.write('WAVEfmt ', 8);
    pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
    pcm.writeUInt32LE(8000, 24); pcm.writeUInt32LE(16000, 28); pcm.writeUInt16LE(2, 32);
    pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(pcm.length - 44, 40);
    await page.evaluate(async source => {
        const playbackPath = '/src/stores/usePlaybackStore.ts';
        const settingsPath = '/src/stores/useSettingsModalStore.ts';
        const { usePlaybackStore } = await import(playbackPath);
        const { useSettingsModalStore } = await import(settingsPath);
        useSettingsModalStore.getState().closeSettings();
        usePlaybackStore.setState({
            currentSong: { id: 87654, name: 'TV local audio', artists: [{ id: 1, name: 'TV test' }], album: { id: 1, name: 'Test' }, durationMs: 60000 },
            audioSrc: source,
            playerState: 'PAUSED',
        });
    }, `data:audio/wav;base64,${pcm.toString('base64')}`);
    const entry = page.locator('[data-tv-now-playing]');
    await expect(entry).toBeVisible();
    await entry.focus();
    await page.keyboard.press('Enter');
    const surface = page.locator('[data-tv-player-surface]');
    await expect(surface).toBeFocused();
    await expect(page.locator('[data-folia-keyboard-window="true"]')).toHaveCount(0);
    await expect(page.locator('[data-tv-toggle-play]')).toBeEnabled();
    await page.waitForFunction(() => Array.from(document.querySelectorAll('audio')).some(node => node.getAttribute('src')?.startsWith('data:audio') && node.readyState >= 2));
    await page.keyboard.press('Enter');
    const audioState = () => page.evaluate(() => {
        const audio = Array.from(document.querySelectorAll('audio')).find(node => node.getAttribute('src')?.startsWith('data:audio'))!;
        return { paused: audio.paused, time: audio.currentTime, source: audio.currentSrc.length };
    });
    await expect.poll(async () => (await audioState()).paused).toBe(false);
    await page.evaluate(() => {
        const audio = Array.from(document.querySelectorAll('audio')).find(node => node.getAttribute('src')?.startsWith('data:audio'))!;
        audio.currentTime = 23;
    });
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await audioState()).paused).toBe(true);
    const position = (await audioState()).time;
    expect(position).toBeGreaterThanOrEqual(23);
    await page.keyboard.press('Escape');
    await expect(entry).toBeVisible();
    await page.evaluate(async () => {
        const path = '/src/stores/useSettingsModalStore.ts';
        const { useSettingsModalStore } = await import(path);
        useSettingsModalStore.getState().openSettings('options', 'visualizer');
    });
    const editor = page.locator('[data-folia-tv-scope="visualizer"]');
    await editor.locator('[data-tv-sidebar] button').nth(3).focus();
    await page.keyboard.press('ArrowRight');
    await editor.getByRole('button', { name: '自定义字体', exact: true }).focus();
    await page.keyboard.press('Enter');
    const picker = page.locator('[data-folia-tv-scope="font-picker"]');
    await expect(picker).toBeVisible();
    await expect(entry).toBeHidden();
    await picker.locator('button').last().focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => picker.evaluate(node => node.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(picker).toHaveCount(0);
    const sidebarLast = page.locator('[data-folia-tv-scope="visualizer"] [data-tv-sidebar] button').last();
    await sidebarLast.focus();
    await page.keyboard.press('ArrowDown');
    await expect(entry).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tv-toggle-play]')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(entry).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(sidebarLast).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-folia-tv-scope="visualizer"]')).toHaveCount(0);
    await expect(surface).toBeFocused();
    const returned = await audioState();
    expect(returned.paused).toBe(true);
    expect(returned.time).toBeCloseTo(position, 1);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await audioState()).paused).toBe(false);
    expect((await audioState()).time).toBeGreaterThanOrEqual(position);
});

test('TV focus uses a contrasting yellow ring while the chosen category keeps its own selection', async ({ page }) => {
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    const category = scope.locator('[data-tv-sidebar] button').first(); await category.focus();
    await expect(category).toHaveCSS('outline-color', 'rgb(255, 224, 102)');
    await expect(category).toHaveCSS('outline-width', '4px');
    await expect(category).toHaveCSS('background-color', 'rgb(23, 34, 54)');
    await expect(category).toHaveCSS('color', 'rgb(255, 255, 255)');
    await page.keyboard.press('ArrowRight');
    const choice = scope.locator('[data-tv-choice]').first(); await expect(choice).toBeFocused();
    await expect(choice).toHaveCSS('outline-color', 'rgb(255, 224, 102)');
    await expect(category).not.toBeFocused(); await expect(category).toHaveAttribute('aria-current', 'page');
    await expect(scope).toHaveCSS('opacity', '1');
    await expect(scope.locator('[data-ponder="vis-playground"]')).toHaveCSS('opacity', '1');
    await page.screenshot({ path: 'test-results/tv-high-contrast-focus.png' });
});
test('soft-cover keeps square, portrait and landscape artwork inside the preview and saves its controls', async ({ page }) => {
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    await scope.locator('[data-tv-sidebar] button').nth(2).focus();
    await page.keyboard.press('ArrowRight');
    const choice = scope.locator('[data-tv-choice="soft-cover"]');
    await choice.focus();
    await page.keyboard.press('Enter');
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await expect(scope.locator('[data-complete-cover]').last()).toHaveCSS('filter', 'blur(1px)');
    await expect(scope.locator('[data-background-mode="soft-cover"] img:not([data-complete-cover])').last()).toHaveCSS('filter', 'blur(12px)');
    await scope.getByRole('button', { name: '自定义图片', exact: true }).click();
    for (const [width, height] of [[800, 800], [600, 1200], [1800, 600]]) {
        await page.evaluate(async ({ width, height }) => {
            const assetPath = '/src/stores/useVisualizerAssetStore.ts';
            const { useVisualizerAssetStore } = await import(assetPath);
            const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
            const context = canvas.getContext('2d')!;
            context.fillStyle = '#314589'; context.fillRect(0, 0, width, height);
            const size = Math.min(width, height) / 8;
            for (const [x, y, color] of [[0, 0, 'red'], [width - size, 0, 'lime'], [0, height - size, 'blue'], [width - size, height - size, 'yellow']] as const) {
                context.fillStyle = color; context.fillRect(x, y, size, size);
            }
            useVisualizerAssetStore.getState().setMonetBackgroundImage({ id: `test-${width}`, name: 'Four corners', url: canvas.toDataURL() });
        }, { width, height });
        const image = scope.locator('[data-tv-live-preview] [data-complete-cover]').last();
        await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth)).toBe(width);
        const bounds = await image.evaluate(node => {
            const image = node.getBoundingClientRect(), frame = node.parentElement!.getBoundingClientRect();
            return { x: image.left - frame.left, y: image.top - frame.top, right: frame.right - image.right,
                bottom: frame.bottom - image.bottom, ratio: image.width / image.height, transform: getComputedStyle(node).transform };
        });
        for (const inset of [bounds.x, bounds.y, bounds.right, bounds.bottom]) expect(inset).toBeGreaterThanOrEqual(-0.5);
        expect(bounds.ratio).toBeCloseTo(width / height, 2);
        expect(bounds.transform).toBe('none');
    }
    const blur = scope.getByRole('slider', { name: '背景模糊', exact: true });
    await blur.focus();
    await page.keyboard.press('ArrowRight');
    const value = await blur.inputValue();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('soft_cover_tuning')!).blur)).toBe(Number(value));
    await page.screenshot({ path: 'test-results/tv-soft-cover-settings.png' });
});

test('OK enters the background choices and Left returns to the same category', async ({ page }) => {
    await openSettings(page, 'visualizer');
    const scope = page.locator('[data-folia-tv-scope="visualizer"]');
    const menu = scope.locator('[data-tv-sidebar] button').nth(2);
    await menu.focus();
    await page.keyboard.press('Enter');
    const first = scope.locator('[data-tv-focus-group="background"] [data-tv-choice]').first();
    await expect(first).toBeFocused({ timeout: 1500 });
    await page.keyboard.press('ArrowLeft');
    await expect(menu).toBeFocused();
    const reads = await menu.evaluate(button => {
        let reads = 0;
        const original = Element.prototype.getClientRects;
        Element.prototype.getClientRects = function () {
            if (this.closest('[data-tv-content]')) reads++;
            return original.call(this);
        };
        try {
            for (const type of ['keydown', 'keyup']) button.dispatchEvent(
                new KeyboardEvent(type, { key: 'ArrowRight', bubbles: true, cancelable: true }),
            );
            return { reads, focused: document.activeElement?.hasAttribute('data-tv-entry') };
        } finally { Element.prototype.getClientRects = original; }
    });
    expect(reads.focused).toBe(true);
    expect(reads.reads).toBeLessThan(4);
});

test('OK enters the requested settings subsection even across categories', async ({ page }) => {
    await openSettings(page);
    const nav = page.locator('[data-tv-sidebar="settings"]');
    const section = nav.locator('[data-tv-section="general"]');
    await section.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[data-tv-content]'))).toBe(true);
    await expect(nav.locator('[data-tv-anchor]')).toHaveCount(0);
    await nav.locator('[data-tv-section="appearance"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-tv-entry]').first()).toBeFocused();
});

test('TV home gear opens the compact directory and both visual shortcuts work', async ({ page }) => {
    await openTvHome(page);
    const gear = page.locator('[data-folia-home-header] button').first();
    await expect(gear).toBeVisible();
    await gear.focus();
    await page.keyboard.press('Enter');
    const nav = page.locator('[data-tv-sidebar="settings"]');
    await expect(nav.locator('[data-tv-section]')).toHaveCount(3);
    await expect(nav.locator('[data-tv-anchor]')).toHaveCount(0);
    const links = page.locator('.tv-quick-links button');
    await nav.locator('[data-tv-section="appearance"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(links.first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-folia-tv-scope="visualizer"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(links.first()).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(links.last()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-folia-tv-scope="theme"]')).toBeVisible();
});

test('TV layout choices persist and select the player instead of the collage', async ({ page }) => {
    await openSettings(page);
    await page.locator('[data-tv-section="general"]').focus();
    await page.keyboard.press('Enter');
    const choices = page.locator('.tv-layout-options button');
    await expect(choices).toHaveCount(8);
    await choices.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(choices.nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await expect(choices.nth(4)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(choices.nth(5)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(choices.nth(5)).toHaveAttribute('aria-pressed','true');
    const colors = page.locator('[data-tv-palette]');
    await expect(colors.first()).toHaveAttribute('aria-pressed','true');
    await page.keyboard.press('ArrowDown');
    await expect(colors.last()).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await expect(colors.nth(1)).toHaveAttribute('aria-pressed','true');
    expect(await page.evaluate(()=>localStorage.getItem('tv_view_palette'))).toBe('aurora');
    expect(await page.evaluate(()=>['tv_view_browse','tv_view_player','playback_entry_view'].map(key=>localStorage.getItem(key))))
        .toEqual(['list','hifi','player']);
});

test('vinyl guest home keeps search, navigation and music services accessible', async ({ page }) => {
    await openTvHome(page);
    const root = page.locator('.tv-welcome');
    const search = root.locator('input');
    await expect(root).toBeVisible();
    await expect(root.locator('.tv-sources')).toHaveAttribute('aria-busy', 'false');
    await page.screenshot({ path: 'test-results/vinyl.png' });
    await expect(search).toBeFocused();
    await expect(search).toHaveJSProperty('readOnly', true);
    await page.keyboard.press('Enter');
    await expect(search).toHaveJSProperty('readOnly', false);
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowDown');
    const cards = root.locator('[data-source]');
    // Bodian needs the native Android bridge and is absent in browser fixtures.
    await expect(cards).toHaveText(['网易云音乐', '酷狗音乐', 'QQ 音乐']);
    await expect(cards.first()).toBeFocused();
    const enabled = root.locator('[data-source]:enabled');
    for (let i = 1; i < await enabled.count(); i++) {
        await page.keyboard.press('ArrowRight');
        await expect(enabled.nth(i)).toBeFocused();
    }
    await page.keyboard.press('ArrowUp');
    await expect(search).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(root.locator('nav button:focus')).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await expect(search).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: /网易云.*扫码/ })).toBeVisible();
});
