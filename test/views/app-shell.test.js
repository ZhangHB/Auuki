/**
 * @jest-environment jsdom
 */

import { xf } from '../../src/functions.js';
import { detectLayout } from '../../src/views/app-shell.js';

let mediaMatches = true;
let mediaListeners = [];

function mockMatchMedia(matches) {
    mediaMatches = matches;
    mediaListeners = [];

    window.matchMedia = jest.fn(() => ({
        get matches() { return mediaMatches; },
        addEventListener: (type, fn) => { mediaListeners.push(fn); },
        removeEventListener: jest.fn(),
    }));
}

function fireMediaChange(matches) {
    mediaMatches = matches;
    mediaListeners.forEach(fn => fn({ matches }));
}

function dispatchUiTheme(theme) {
    xf.dispatch('db:uiTheme', { uiTheme: theme });
}

const shellPage = `
    <div id="home-page">
        <app-shell layout="auto">
            <template data-template="modern-desktop">
                <div class="tpl-desktop">desktop</div>
            </template>
            <template data-template="modern-mobile">
                <div class="tpl-mobile">mobile</div>
            </template>
        </app-shell>
        <div id="home-page-wrapper" data-shell-classic>classic</div>
    </div>`;

describe('AppShell', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        document.body.dataset.theme = 'classic';
        mockMatchMedia(true);
    });

    test('detectLayout follows matchMedia', () => {
        mockMatchMedia(true);
        expect(detectLayout()).toBe('desktop');
        mockMatchMedia(false);
        expect(detectLayout()).toBe('mobile');
    });

    test('classic theme hides the shell and keeps classic markup visible', () => {
        document.body.innerHTML = shellPage;

        const shell = document.querySelector('app-shell');
        const wrapper = document.querySelector('#home-page-wrapper');

        expect(shell.style.display).toBe('none');
        expect(shell.dataset.theme).toBe('classic');
        expect(shell.dataset.layout).toBe('desktop');
        expect(shell.children.length).toBe(0);
        expect(wrapper.style.display).toBe('');
    });

    test('modern theme mounts the template matching the layout', () => {
        document.body.innerHTML = shellPage;

        const shell = document.querySelector('app-shell');
        const wrapper = document.querySelector('#home-page-wrapper');

        dispatchUiTheme('modern');

        expect(shell.style.display).toBe('');
        expect(shell.dataset.theme).toBe('modern');
        expect(shell.querySelector('.tpl-desktop')).not.toBeNull();
        expect(shell.querySelector('.tpl-mobile')).toBeNull();
        expect(wrapper.style.display).toBe('none');
    });

    test('auto layout switches templates on media change', () => {
        document.body.innerHTML = shellPage;
        dispatchUiTheme('modern');

        const shell = document.querySelector('app-shell');
        expect(shell.querySelector('.tpl-desktop')).not.toBeNull();

        fireMediaChange(false);

        expect(shell.dataset.layout).toBe('mobile');
        expect(shell.querySelector('.tpl-mobile')).not.toBeNull();
        expect(shell.querySelector('.tpl-desktop')).toBeNull();
    });

    test('manual layout attribute overrides media query', () => {
        document.body.innerHTML = `
            <div id="home-page">
                <app-shell layout="mobile">
                    <template data-template="modern-desktop">
                        <div class="tpl-desktop">desktop</div>
                    </template>
                    <template data-template="modern-mobile">
                        <div class="tpl-mobile">mobile</div>
                    </template>
                </app-shell>
                <div id="home-page-wrapper" data-shell-classic>classic</div>
            </div>`;

        dispatchUiTheme('modern');

        const shell = document.querySelector('app-shell');
        expect(shell.dataset.layout).toBe('mobile');
        expect(shell.querySelector('.tpl-mobile')).not.toBeNull();

        fireMediaChange(true);
        expect(shell.dataset.layout).toBe('mobile');
        expect(shell.querySelector('.tpl-mobile')).not.toBeNull();
    });

    test('switching back to classic unmounts and restores classic markup', () => {
        document.body.innerHTML = shellPage;
        dispatchUiTheme('modern');

        const shell = document.querySelector('app-shell');
        const wrapper = document.querySelector('#home-page-wrapper');
        expect(shell.querySelector('.tpl-desktop')).not.toBeNull();

        dispatchUiTheme('classic');

        expect(shell.style.display).toBe('none');
        expect(shell.children.length).toBe(0);
        expect(wrapper.style.display).toBe('');
    });

    test('missing template falls back to classic markup', () => {
        document.body.innerHTML = shellPage;

        const shell = document.querySelector('app-shell');
        const wrapper = document.querySelector('#home-page-wrapper');

        dispatchUiTheme('unknown');

        expect(shell.style.display).toBe('none');
        expect(shell.children.length).toBe(0);
        expect(wrapper.style.display).toBe('');
    });

    test('mounts modern template when the page starts with a modern theme', () => {
        document.body.dataset.theme = 'modern';
        document.body.innerHTML = shellPage;

        const shell = document.querySelector('app-shell');
        expect(shell.style.display).toBe('');
        expect(shell.querySelector('.tpl-desktop')).not.toBeNull();
    });
});
