/**
 * @jest-environment jsdom
 */

import { xf } from '../../src/functions.js';
import { models } from '../../src/models/models.js';
import { applyColorScheme, applyUiTheme } from '../../src/views/theme.js';
import '../../src/views/watch.js';
import '../../src/views/data-views.js';

describe('ColorScheme model', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    test('switch cycles dark -> light -> auto -> dark', () => {
        expect(models.colorScheme.switch('dark')).toBe('light');
        expect(models.colorScheme.switch('light')).toBe('auto');
        expect(models.colorScheme.switch('auto')).toBe('dark');
    });

    test('migrates legacy sources.theme DARK to dark', () => {
        window.localStorage.setItem('sources', JSON.stringify({ theme: 'DARK' }));
        models.colorScheme.migrate();
        expect(window.localStorage.getItem('colorScheme')).toBe('dark');
    });

    test('migrates legacy sources.theme WHITE to light', () => {
        window.localStorage.setItem('sources', JSON.stringify({ theme: 'WHITE' }));
        models.colorScheme.migrate();
        expect(window.localStorage.getItem('colorScheme')).toBe('light');
    });

    test('migrates legacy sources.theme AUTO to auto', () => {
        window.localStorage.setItem('sources', JSON.stringify({ theme: 'AUTO' }));
        models.colorScheme.migrate();
        expect(window.localStorage.getItem('colorScheme')).toBe('auto');
    });

    test('does not override an existing colorScheme', () => {
        window.localStorage.setItem('colorScheme', 'light');
        window.localStorage.setItem('sources', JSON.stringify({ theme: 'DARK' }));
        models.colorScheme.migrate();
        expect(window.localStorage.getItem('colorScheme')).toBe('light');
    });
});

describe('UiTheme model', () => {
    test('switch toggles classic <-> modern', () => {
        expect(models.uiTheme.switch('classic')).toBe('modern');
        expect(models.uiTheme.switch('modern')).toBe('classic');
    });
});

describe('Theme manager', () => {
    test('applies color scheme classes on body', () => {
        document.body.className = 'dark-theme';

        applyColorScheme('light');
        expect(document.body.classList.contains('white-theme')).toBe(true);
        expect(document.body.classList.contains('dark-theme')).toBe(false);

        applyColorScheme('auto');
        expect(document.body.classList.contains('auto-theme')).toBe(true);

        applyColorScheme('unknown');
        expect(document.body.classList.contains('dark-theme')).toBe(true);
    });

    test('applies ui theme data attribute on body', () => {
        applyUiTheme('modern');
        expect(document.body.dataset.theme).toBe('modern');

        applyUiTheme('classic');
        expect(document.body.dataset.theme).toBe('classic');
    });
});

describe('Scoped view queries', () => {
    test('watch-control binds buttons inside itself, not the first global id match', () => {
        document.body.innerHTML = `
            <div id="watch-start" class="decoy"></div>
            <watch-control>
                <div data-watch="start" class="control--btn"></div>
                <div data-watch="pause" class="control--btn"></div>
                <div data-watch="back" class="control--btn"></div>
                <div data-watch="lap" class="control--btn"></div>
                <div data-watch="stop" class="control--btn"></div>
                <div data-watch="save" class="control--btn"></div>
            </watch-control>`;

        let started = 0;
        const handler = () => { started += 1; };
        window.addEventListener('ui:watchStart', handler);

        document.querySelector('watch-control [data-watch="start"]')
            .dispatchEvent(new Event('pointerup', { bubbles: true }));

        window.removeEventListener('ui:watchStart', handler);
        expect(started).toBe(1);
    });

    test('power-target-control uses its own input, not a global id', () => {
        document.body.innerHTML = `
            <input id="power-target-input" class="decoy" value="" />
            <power-target-control>
                <div class="number-input">
                    <button class="number-input--dec"></button>
                    <input class="number-input--value" type="number" value="0" />
                    <button class="number-input--inc"></button>
                </div>
            </power-target-control>`;

        xf.dispatch('db:powerTarget', { powerTarget: 250 });

        expect(document.querySelector('power-target-control .number-input--value').value)
            .toBe('250');
        expect(document.querySelector('#power-target-input').value).toBe('');

        let inc = 0;
        const handler = () => { inc += 1; };
        window.addEventListener('ui:power-target-inc', handler);

        document.querySelector('power-target-control .number-input--inc')
            .dispatchEvent(new Event('pointerup', { bubbles: true }));

        window.removeEventListener('ui:power-target-inc', handler);
        expect(inc).toBe(1);
    });

    test('data-tile-switch-group toggles tiles inside its .data-tiles container only', () => {
        document.body.innerHTML = `
            <div id="data-tile--speed" class="decoy"></div>
            <div class="data-tiles">
                <div data-tile="speed"></div>
                <div data-tile="distance"></div>
                <div data-tile="slope"></div>
                <div data-tile="power-avg"></div>
                <div data-tile="smo2"></div>
                <div data-tile="thb"></div>
                <div data-tile="core-body-temperature"></div>
                <div data-tile="skin-temperature"></div>
                <data-tile-switch-group>
                    <div class="switch-item" index="0"></div>
                    <div class="switch-item" index="1"></div>
                </data-tile-switch-group>
            </div>`;

        const speed = document.querySelector('.data-tiles [data-tile="speed"]');
        const smo2  = document.querySelector('.data-tiles [data-tile="smo2"]');

        expect(speed.classList.contains('active')).toBe(true);
        expect(smo2.classList.contains('active')).toBe(false);

        xf.dispatch('db:dataTileSwitch', { dataTileSwitch: 1 });

        expect(speed.classList.contains('active')).toBe(false);
        expect(smo2.classList.contains('active')).toBe(true);

        const decoy = document.querySelector('#data-tile--speed.decoy');
        expect(decoy.classList.contains('active')).toBe(false);
    });
});
