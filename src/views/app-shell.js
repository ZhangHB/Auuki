//
// App Shell
//
// Theme and layout aware shell.
//
// Templates are declared inside the element:
//
// <app-shell layout="auto">
//     <template data-template="modern-desktop">...</template>
//     <template data-template="modern-mobile">...</template>
// </app-shell>
//
// - uiTheme selects the template group: 'classic' (existing markup outside the
//   shell) or 'modern' (rendered from templates).
// - layout selects between desktop and mobile templates. By default it follows
//   the viewport (`auto`), a manual override can be passed with the `layout`
//   attribute ('desktop' | 'mobile').
// - elements marked with `data-shell-classic` are hidden while a modern
//   template is mounted and restored for the classic theme.
//

import { xf, exists, equals } from '../functions.js';

const DESKTOP_MEDIA_QUERY = '(min-width: 960px)';

function detectLayout() {
    if(typeof window.matchMedia === 'function') {
        return window.matchMedia(DESKTOP_MEDIA_QUERY).matches ? 'desktop' : 'mobile';
    }
    return (window.innerWidth ?? 1024) >= 960 ? 'desktop' : 'mobile';
}

class AppShell extends HTMLElement {
    constructor() {
        super();
        this.uiTheme = 'classic';
        this.layout = 'mobile';
        this.templates = {};
        this.mediaQuery = undefined;
        this.renderedKey = undefined;
    }
    connectedCallback() {
        this.abortController = new AbortController();
        this.signal = { signal: this.abortController.signal };

        if(Object.keys(this.templates).length === 0) {
            this.querySelectorAll('template[data-template]').forEach(template => {
                this.templates[template.dataset.template] = template.content;
            });
        }

        this.uiTheme = document.body.dataset.theme ?? 'classic';
        this.layout = this.resolveLayout();

        xf.sub('db:uiTheme', this.onUiTheme.bind(this), this.signal);

        if(typeof window.matchMedia === 'function') {
            this.mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
            this.boundOnMediaChange = this.onMediaChange.bind(this);
            if(typeof this.mediaQuery.addEventListener === 'function') {
                this.mediaQuery.addEventListener('change', this.boundOnMediaChange);
            }
        }

        this.render();
    }
    disconnectedCallback() {
        this.abortController.abort();

        if(exists(this.mediaQuery) && exists(this.boundOnMediaChange)) {
            if(typeof this.mediaQuery.removeEventListener === 'function') {
                this.mediaQuery.removeEventListener('change', this.boundOnMediaChange);
            }
        }
    }
    resolveLayout() {
        const override = this.getAttribute('layout');
        if(exists(override) && !equals(override, 'auto')) return override;
        return detectLayout();
    }
    onUiTheme(theme) {
        this.uiTheme = theme;
        this.render();
    }
    onMediaChange(event) {
        const override = this.getAttribute('layout');
        if(exists(override) && !equals(override, 'auto')) return;

        this.layout = event.matches ? 'desktop' : 'mobile';
        this.render();
    }
    templateFor(theme, layout) {
        return this.templates[`${theme}-${layout}`];
    }
    classicElements() {
        return this.parentElement?.querySelectorAll('[data-shell-classic]') ?? [];
    }
    setClassicVisible(visible) {
        this.classicElements().forEach(el => {
            el.style.display = visible ? '' : 'none';
        });
    }
    render() {
        const theme = this.uiTheme;
        const layout = this.layout;
        const template = equals(theme, 'classic') ? undefined : this.templateFor(theme, layout);
        const active = exists(template);

        this.dataset.theme = theme;
        this.dataset.layout = layout;

        const key = active ? `${theme}:${layout}` : 'classic';
        if(equals(this.renderedKey, key)) return;
        this.renderedKey = key;

        this.setClassicVisible(!active);
        this.style.display = active ? '' : 'none';

        this.replaceChildren();
        if(active) {
            this.appendChild(template.cloneNode(true));
        }
    }
}

customElements.define('app-shell', AppShell);

export { AppShell, detectLayout, DESKTOP_MEDIA_QUERY };
