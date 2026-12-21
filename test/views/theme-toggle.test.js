/**
 * @jest-environment jsdom
 */

import '../../src/db.js';
import '../../src/views/theme.js';

function click(el) {
    el.dispatchEvent(new Event('pointerup', { bubbles: true }));
}

describe('settings theme toggles', () => {
    beforeEach(() => {
        window.localStorage.clear();
        document.body.className = 'dark-theme';
        document.body.dataset.theme = 'classic';
        document.body.innerHTML = `
            <ui-theme-layout>CLASSIC</ui-theme-layout>
            <color-scheme-layout>DARK</color-scheme-layout>`;
    });

    test('Interface toggle switches classic <-> modern and persists', () => {
        const el = document.querySelector('ui-theme-layout');

        click(el);
        expect(document.body.dataset.theme).toBe('modern');
        expect(el.textContent).toBe('MODERN');
        expect(window.localStorage.getItem('uiTheme')).toBe('modern');

        click(el);
        expect(document.body.dataset.theme).toBe('classic');
        expect(el.textContent).toBe('CLASSIC');
        expect(window.localStorage.getItem('uiTheme')).toBe('classic');
    });

    test('Color Scheme toggle cycles dark -> light -> auto', () => {
        const el = document.querySelector('color-scheme-layout');

        click(el);
        expect(document.body.classList.contains('white-theme')).toBe(true);
        expect(el.textContent).toBe('LIGHT');
        expect(window.localStorage.getItem('colorScheme')).toBe('light');

        click(el);
        expect(document.body.classList.contains('auto-theme')).toBe(true);
        expect(el.textContent).toBe('AUTO');
        expect(window.localStorage.getItem('colorScheme')).toBe('auto');

        click(el);
        expect(document.body.classList.contains('dark-theme')).toBe(true);
        expect(el.textContent).toBe('DARK');
        expect(window.localStorage.getItem('colorScheme')).toBe('dark');
    });
});
