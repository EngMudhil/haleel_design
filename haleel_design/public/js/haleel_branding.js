/**
 * Haleel Design
 * Branding from Haleel Settings: colours, logo and brand name.
 *
 * The palette arrives with the page data (frappe.boot.haleel_branding,
 * built in haleel_design/branding.py) and is applied before the shell is
 * drawn, so there is no flash of the default colours.
 */

frappe.provide("frappe.haleel");

frappe.haleel.branding = {

    styleId: "haleel-branding",

    get data() {
        return frappe.boot?.haleel_branding || null;
    },

    /**
     * Write the palette and typography as CSS variables. Loaded after
     * haleel_theme.css, so these win over its defaults (light and dark).
     * Nothing customised: the override is removed and defaults apply.
     */
    applyPalette(palette, typography = this.data?.typography) {
        const light = { ...(palette?.light || {}), ...(typography?.vars || {}) };
        const dark = palette?.dark || {};
        // Heading/body text colours: light mode only, never in dark mode.
        const lightOnly = palette?.light_only || {};

        if (![light, dark, lightOnly].some((vars) => Object.keys(vars).length)) {
            document.getElementById(this.styleId)?.remove();
            return;
        }

        const css = [
            this.cssBlock(":root", light),
            this.cssBlock(':root:not([data-theme="dark"])', lightOnly),
            this.cssBlock(':root[data-theme="dark"]', dark)
        ].join("\n");

        let style = document.getElementById(this.styleId);

        if (!style) {
            style = document.createElement("style");
            style.id = this.styleId;
        }

        style.textContent = css;

        // Always last in <head>, after the theme stylesheet.
        document.head.appendChild(style);

        this.loadFont(typography?.font_url);
    },

    /**
     * "selector { --var: value; ... }" for Haleel variables and Frappe's
     * --font-stack only; values are stripped of characters that could
     * end the rule.
     */
    cssBlock(selector, vars) {
        const lines = Object.entries(vars || {})
            .filter(([name]) => /^--(haleel-[a-z0-9-]+|font-stack)$/.test(name))
            .map(([name, value]) => `    ${name}: ${String(value).replace(/[;{}<>]/g, "")};`);

        return lines.length ? `${selector} {\n${lines.join("\n")}\n}` : "";
    },

    /**
     * Load a Google Fonts stylesheet once (only https://fonts.googleapis.com).
     */
    loadFont(url) {
        if (!url || !url.startsWith("https://fonts.googleapis.com/")) return;

        if (document.querySelector(`link[data-haleel-font="${CSS.escape(url)}"]`)) return;

        const link = document.createElement("link");

        link.rel = "stylesheet";
        link.href = url;
        link.dataset.haleelFont = url;
        document.head.appendChild(link);
    },

    isDarkMode() {
        return document.documentElement.getAttribute("data-theme") === "dark";
    },

    /**
     * Logo URL for a surface: "dark" for the navbar / dark mode.
     */
    logoFor(surface = "light") {
        const data = this.data;

        if (!data) return "";

        if (surface === "dark" || this.isDarkMode()) {
            return data.logo_dark || data.logo || "";
        }

        return data.logo || "";
    },

    /**
     * Letters for the logo tile when there is no logo. Same rule as
     * branding.monogram() in Python: Logo Letters, else initials of the
     * brand name, else the company abbreviation, else "H".
     */
    monogram({ letters, brandName, companyAbbr } = {}) {
        const typed = String(letters || "").replace(/\s+/g, "");

        if (typed) return typed.slice(0, 3).toUpperCase();

        const words = String(brandName || "").match(/[\p{L}\p{N}]+/gu) || [];

        if (words.length) {
            return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
        }

        const abbr = String(companyAbbr || "").replace(/\s+/g, "");

        return abbr ? abbr.slice(0, 3).toUpperCase() : "H";
    },

    /**
     * Put letters in a logo tile; data-letters lets CSS shrink 2–3 letters.
     */
    setLetters(element, letters) {
        element.textContent = letters;
        element.dataset.letters = String(letters.length);
    },

    /**
     * Fill a logo mark: the uploaded logo, or the monogram when none is set.
     */
    renderLogo(element, surface = "light") {
        if (!element) return;

        const url = this.logoFor(surface);
        const letters = this.data?.monogram || "H";

        element.replaceChildren();
        element.classList.toggle("has-logo", !!url);

        if (!url) {
            this.setLetters(element, letters);
            return;
        }

        delete element.dataset.letters;

        const img = document.createElement("img");

        img.src = url;
        img.alt = this.data?.name || "";
        img.className = "haleel-logo-image";

        img.onerror = () => {
            element.classList.remove("has-logo");
            element.replaceChildren();
            this.setLetters(element, letters);
        };

        element.appendChild(img);
    },

    renderName(element) {
        if (!element) return;

        const name = this.data?.name || "";

        element.textContent = name;
        element.hidden = !name;
    },

    /**
     * Refresh every logo and name already on screen (launcher, navbar).
     */
    refresh() {
        document
            .querySelectorAll(".haleel-launcher-brand-logo")
            .forEach((element) => this.renderLogo(element, "light"));

        document
            .querySelectorAll(".haleel-navbar-logo")
            .forEach((element) => this.renderLogo(element, "dark"));

        document
            .querySelectorAll(".haleel-launcher-brand-name")
            .forEach((element) => this.renderName(element));
    },

    apply() {
        this.applyPalette(this.data?.palette);
    }
};

// Before anything is drawn.
frappe.haleel.branding.apply();

// Dark mode switched in Settings > Appearance: swap to the dark logo.
new MutationObserver(() => frappe.haleel.branding.refresh()).observe(
    document.documentElement,
    { attributes: true, attributeFilter: ["data-theme"] }
);
