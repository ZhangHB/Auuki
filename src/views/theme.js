//
// Theme Manager
//
// Two independent layers:
// - colorScheme: per-theme palette ('dark' | 'light' | 'auto')
//   applied to <body> as dark-theme / white-theme / auto-theme classes.
// - uiTheme: interface theme ('classic' | 'modern')
//   applied to <body> as data-theme="<uiTheme>".
//
// Also provides the settings page toggle elements:
//   <color-scheme-layout>  - DARK / LIGHT / AUTO
//   <ui-theme-layout>      - CLASSIC / MODERN
//

import { xf } from '../functions.js';

const colorSchemeClasses = {
    dark:  'dark-theme',
    light: 'white-theme',
    auto:  'auto-theme',
};

const allColorSchemeClasses = Object.values(colorSchemeClasses);

function applyColorScheme(scheme) {
    const className = colorSchemeClasses[scheme] ?? colorSchemeClasses.dark;

    document.body.classList.remove(...allColorSchemeClasses);
    document.body.classList.add(className);
}

function applyUiTheme(theme) {
    document.body.dataset.theme = theme ?? 'classic';
}

xf.sub('db:colorScheme', applyColorScheme);
xf.sub('db:uiTheme', applyUiTheme);

class ColorSchemeLayout extends HTMLElement {
    connectedCallback() {
        this.abortController = new AbortController();
        this.signal = { signal: this.abortController.signal };
        this.state = 'dark';

        xf.sub('db:colorScheme', this.onUpdate.bind(this), this.signal);
        this.addEventListener('pointerup', this.onEffect.bind(this), this.signal);
    }
    disconnectedCallback() {
        this.abortController.abort();
    }
    onUpdate(scheme) {
        this.state = scheme;
        this.render();
    }
    onEffect() {
        xf.dispatch('ui:color-scheme-switch');
    }
    render() {
        this.textContent = this.state.toUpperCase();
    }
}

class UiThemeLayout extends HTMLElement {
    connectedCallback() {
        this.abortController = new AbortController();
        this.signal = { signal: this.abortController.signal };
        this.state = 'classic';

        xf.sub('db:uiTheme', this.onUpdate.bind(this), this.signal);
        this.addEventListener('pointerup', this.onEffect.bind(this), this.signal);
    }
    disconnectedCallback() {
        this.abortController.abort();
    }
    onUpdate(theme) {
        this.state = theme;
        this.render();
    }
    onEffect() {
        xf.dispatch('ui:ui-theme-switch');
    }
    render() {
        this.textContent = this.state.toUpperCase();
    }
}

customElements.define('color-scheme-layout', ColorSchemeLayout);
customElements.define('ui-theme-layout', UiThemeLayout);

export { applyColorScheme, applyUiTheme };
