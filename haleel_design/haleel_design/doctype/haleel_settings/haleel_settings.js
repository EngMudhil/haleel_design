// Copyright (c) 2026, Haleel Technology and contributors
// For license information, please see license.txt

// Haleel Settings — a customizer in the style of WordPress:
// fields on the left, a live preview on the right. Edits change only
// the preview; nothing changes for anyone until Save.

frappe.ui.form.on("Haleel Settings", {
	refresh(frm) {
		frm.add_custom_button(__("Reset to Haleel Default"), () => {
			frm.set_value({
				brand_name: "",
				logo: "",
				logo_dark: "",
				brand_color: "",
				accent_color: "",
			});
			frappe.show_alert({
				message: __("Defaults shown in the preview. Press Save to apply."),
				indicator: "blue",
			});
		});

		haleel_customizer.mount(frm);
	},

	brand_name: (frm) => haleel_customizer.render(frm),
	logo_letters: (frm) => haleel_customizer.render(frm),
	login_style: (frm) => haleel_customizer.render(frm),
	login_headline: (frm) => haleel_customizer.render(frm),
	login_tagline: (frm) => haleel_customizer.render(frm),
	login_footer: (frm) => haleel_customizer.render(frm),
	logo: (frm) => haleel_customizer.render(frm),
	logo_dark: (frm) => haleel_customizer.render(frm),
	brand_color: (frm) => haleel_customizer.updateColours(frm),
	accent_color: (frm) => haleel_customizer.updateColours(frm),
	font_family: (frm) => haleel_customizer.updateColours(frm),
	text_size: (frm) => haleel_customizer.updateColours(frm),
	heading_weight: (frm) => haleel_customizer.updateColours(frm),
	heading_color: (frm) => haleel_customizer.updateColours(frm),
	text_color: (frm) => haleel_customizer.updateColours(frm),
	navbar_text_color: (frm) => haleel_customizer.updateColours(frm),
	accent_text_color: (frm) => haleel_customizer.updateColours(frm),
	login_panel_text_color: (frm) => haleel_customizer.updateColours(frm),

	after_save(frm) {
		// Saved: apply it to this page's real navbar and buttons too.
		frappe.call({
			method: "haleel_design.branding.get_current_branding",
			callback({ message }) {
				if (!message) return;

				frappe.boot.haleel_branding = message;
				frappe.haleel?.branding?.apply();
				frappe.haleel?.branding?.refresh();

				frappe.show_alert({
					message: __("Branding saved. Other users see it after reloading."),
					indicator: "green",
				});
			},
		});
	},
});

const haleel_customizer = {
	// Preview state, kept across form refreshes.
	state: {
		mode: "light", // light | dark
		device: "desktop", // desktop | phone
		screen: "launcher", // launcher | app
	},

	palette: null,
	warnings: [],
	apps: null,

	// -----------------------------------------------------------------
	// Layout: fields and preview side by side
	// -----------------------------------------------------------------

	mount(frm) {
		const $layout = $(frm.layout.wrapper);

		// Built once. refresh() runs again after every Save, so check for
		// an existing customizer around the form (the form sits one level
		// down, inside .haleel-customizer-fields).
		let $wrap = $layout.closest(".haleel-customizer");

		if (!$wrap.length) {
			$wrap = $('<div class="haleel-customizer"></div>');

			$layout.before($wrap);
			$wrap.append($('<div class="haleel-customizer-fields"></div>').append($layout));
			$wrap.append(this.buildPane());
		}

		this.$pane = $wrap.children(".haleel-customizer-preview").first();
		this.bindToolbar(frm);

		this.loadApps().then(() => this.updateColours(frm));
	},

	buildPane() {
		const button = (group, value, label) =>
			`<button type="button" class="haleel-customizer-toggle" data-group="${group}" data-value="${value}">${label}</button>`;

		return $(`
			<aside class="haleel-customizer-preview" aria-label="${__("Preview")}">
				<div class="haleel-customizer-head">
					<div class="haleel-customizer-title">${__("Live preview")}</div>
					<div class="haleel-customizer-note">${__("Only you see this until you Save.")}</div>
				</div>
				<div class="haleel-customizer-toolbar">
					<div class="haleel-customizer-group">
						${button("screen", "launcher", __("Launcher"))}
						${button("screen", "app", __("App"))}
						${button("screen", "login", __("Login"))}
					</div>
					<div class="haleel-customizer-group">
						${button("mode", "light", __("Light"))}
						${button("mode", "dark", __("Dark"))}
					</div>
					<div class="haleel-customizer-group">
						${button("device", "desktop", __("Desktop"))}
						${button("device", "phone", __("Phone"))}
					</div>
				</div>
				<div class="haleel-customizer-warnings"></div>
				<div class="haleel-customizer-stage">
					<div class="hp-frame"></div>
				</div>
			</aside>
		`);
	},

	bindToolbar(frm) {
		this.$pane.off("click.haleel").on("click.haleel", ".haleel-customizer-toggle", (event) => {
			const { group, value } = event.currentTarget.dataset;

			this.state[group] = value;
			this.render(frm);
		});
	},

	// -----------------------------------------------------------------
	// Data
	// -----------------------------------------------------------------

	loadApps() {
		if (this.apps) return Promise.resolve();

		return frappe
			.call({ method: "haleel_design.api.navigation.get_applications" })
			.then(({ message }) => {
				this.apps = (message || []).slice(0, 8);
			})
			.catch(() => {
				this.apps = [];
			});
	},

	updateColours(frm) {
		clearTimeout(this.timer);

		this.timer = setTimeout(async () => {
			const { message } = await frappe.call({
				method: "haleel_design.branding.preview_palette",
				args: {
					brand_color: frm.doc.brand_color || null,
					accent_color: frm.doc.accent_color || null,
					font_family: frm.doc.font_family || null,
					text_size: frm.doc.text_size || null,
					heading_weight: frm.doc.heading_weight || null,
					text_colors: {
						heading_color: frm.doc.heading_color || null,
						text_color: frm.doc.text_color || null,
						navbar_text_color: frm.doc.navbar_text_color || null,
						accent_text_color: frm.doc.accent_text_color || null,
						login_panel_text_color: frm.doc.login_panel_text_color || null,
					},
				},
			});

			this.palette = message?.palette || null;
			this.typography = message?.typography || null;
			frappe.haleel?.branding?.loadFont(this.typography?.font_url);
			this.warnings = message?.warnings || [];
			this.render(frm);
		}, 200);
	},

	// -----------------------------------------------------------------
	// Render
	// -----------------------------------------------------------------

	render(frm) {
		if (!this.$pane) return;

		const { device, screen } = this.state;
		// The real login page is always light, so its preview is too.
		const mode = screen === "login" ? "light" : this.state.mode;

		// Toolbar state
		this.$pane.find(".haleel-customizer-toggle").each((_, el) => {
			el.classList.toggle("active", this.state[el.dataset.group] === el.dataset.value);
		});

		// Readability warnings
		this.$pane.find(".haleel-customizer-warnings").html(
			this.warnings
				.map((w) => `<div class="haleel-customizer-warning">${frappe.utils.escape_html(w)}</div>`)
				.join("")
		);

		const frame = this.$pane.find(".hp-frame").get(0);

		// The preview reads the same theme variables as the real screens:
		// data-theme selects light/dark defaults, inline variables are the
		// unsaved palette.
		frame.setAttribute("data-theme", mode);
		frame.className = `hp-frame hp-${device}`;
		frame.removeAttribute("style");

		const vars = this.palette ? this.palette[mode] : null;
		const light = this.palette ? this.palette.light : null;

		// Heading/body text colours are light-mode only; the login page
		// is always light, so it gets them in either mode.
		const lightOnly =
			mode === "light" || screen === "login" ? this.palette?.light_only || {} : {};

		Object.entries({
			...(mode === "dark" ? light : {}),
			...(vars || {}),
			...lightOnly,
			...(this.typography?.vars || {}),
		}).forEach(([name, value]) => frame.style.setProperty(name, value));

		// Light-only values that the dark palette leaves out (gradient,
		// icon colour) come from the light palette above.

		const screens = {
			launcher: () => this.launcherHtml(frm, mode),
			app: () => this.appHtml(frm, mode),
			login: () => this.loginHtml(frm),
		};

		frame.innerHTML = (screens[screen] || screens.launcher)();
	},

	logoHtml(frm, surface, className) {
		const dark = surface === "dark";
		const url = dark ? frm.doc.logo_dark || frm.doc.logo : frm.doc.logo;

		if (url) {
			return `<span class="${className} has-logo"><img src="${encodeURI(url)}" alt=""></span>`;
		}

		const letters = frappe.haleel.branding.monogram({
			letters: frm.doc.logo_letters,
			brandName: frm.doc.brand_name,
			companyAbbr: frappe.boot.haleel_branding?.company_abbr,
		});

		return `<span class="${className}" data-letters="${letters.length}">${frappe.utils.escape_html(letters)}</span>`;
	},

	iconUrl(app) {
		const launcher = frappe.haleel?.launcher;
		const configured = launcher?.normalizeIconName?.(app.icon) || "";
		const name = configured || launcher?.resolveApplicationIcon?.(app.title) || "layout-grid";

		return `/assets/haleel_design/icons/${name}.svg`;
	},

	userName() {
		return frappe.user_info?.(frappe.session.user)?.fullname || frappe.session.user;
	},

	// Calendar · ToDo · Bell, with sample counts.
	headerIconsHtml(extraClass = "") {
		const icon = (name, badge) => `
			<span class="hp-header-icon">
				<i style="--haleel-icon: url('/assets/haleel_design/icons/${name}.svg')"></i>
				${badge ? `<b>${badge}</b>` : ""}
			</span>`;

		return `<span class="hp-header-icons ${extraClass}">
			${icon("calendar")}${icon("list-checks", 2)}${icon("bell", 3)}
		</span>`;
	},

	avatarHtml() {
		const initial = String(this.userName()).trim().charAt(0).toUpperCase();

		return `<span class="hp-avatar">${frappe.utils.escape_html(initial)}</span>`;
	},

	launcherHtml(frm, mode) {
		const esc = frappe.utils.escape_html;
		const name = (frm.doc.brand_name || "").trim();
		const apps = this.apps && this.apps.length
			? this.apps
			: [{ title: __("Sales") }, { title: __("Stock") }, { title: __("Accounts") }];

		const tiles = apps
			.map(
				(app) => `
				<div class="hp-tile">
					<span class="hp-tile-icon"><i style="--haleel-icon: url('${this.iconUrl(app)}')"></i></span>
					<span class="hp-tile-title">${esc(app.title || app.name)}</span>
				</div>`
			)
			.join("");

		return `
			<div class="hp-launcher">
				<div class="hp-launcher-header">
					<div class="hp-brand">
						${this.logoHtml(frm, mode, "hp-logo")}
						${name ? `<span class="hp-brand-name">${esc(name)}</span>` : ""}
					</div>
					${this.headerIconsHtml()}
					<div class="hp-profile">
						${this.avatarHtml()}
						<span class="hp-profile-name">${esc(this.userName())}</span>
					</div>
				</div>
				<div class="hp-welcome">
					<div class="hp-welcome-title">${__("Welcome, {0}!", [esc(this.userName())])}</div>
					<span class="hp-accent-bar"></span>
				</div>
				<div class="hp-tiles">${tiles}</div>
			</div>`;
	},

	// Login page as login.py + haleel_login.css draw it.
	loginHtml(frm) {
		const esc = frappe.utils.escape_html;
		const doc = frm.doc;
		const name = (doc.brand_name || "").trim();

		const form = `
			<div class="hp-login-card">
				<div class="hp-login-title">${__("Sign In")}</div>
				<div class="hp-login-sub">${__("Welcome! Please sign in to continue.")}</div>
				<span class="hp-field"><i></i><b></b></span>
				<span class="hp-field"><i></i><b></b></span>
				<span class="hp-login-forgot">${__("Forgot password?")}</span>
				<span class="hp-btn hp-btn-primary hp-login-btn">${__("Continue")}</span>
				<span class="hp-btn hp-login-btn">${__("Login with Email Link")}</span>
			</div>`;

		if (doc.login_style === "Frappe Default") {
			return `<div class="hp-login hp-login-default">${form}</div>`;
		}

		const logo = doc.logo_dark || doc.logo;
		const letters = frappe.haleel.branding.monogram({
			letters: doc.logo_letters,
			brandName: doc.brand_name,
			companyAbbr: frappe.boot.haleel_branding?.company_abbr,
		});

		const mark = logo
			? `<img class="hp-login-logo" src="${encodeURI(logo)}" alt="">`
			: `<span class="hp-login-mark" data-letters="${letters.length}">${esc(letters)}</span>`;

		const footer = (doc.login_footer || "").trim() || (name ? `© ${name}` : "");

		return `
			<div class="hp-login">
				<div class="hp-login-panel">
					<span class="hp-login-shape-top"></span>
					<span class="hp-login-shape-bottom"></span>
					<div class="hp-login-brand">${mark}${name && !logo ? `<span>${esc(name)}</span>` : ""}</div>
					<div class="hp-login-copy">
						${doc.login_headline ? `<div class="hp-login-headline">${esc(doc.login_headline)}</div>` : ""}
						${doc.login_tagline ? `<div class="hp-login-tagline">${esc(doc.login_tagline)}</div>` : ""}
					</div>
					<div class="hp-login-footer">${esc(footer)}</div>
				</div>
				<div class="hp-login-main">${form}</div>
			</div>`;
	},

	appHtml(frm) {
		const esc = frappe.utils.escape_html;
		const app = (this.apps || [])[0];
		const items = (app?.items || []).filter((i) => i.type !== "report").slice(0, 4);
		const links = items.length
			? items.map((i) => i.label)
			: [__("Sales Invoice"), __("Customer"), __("Item")];

		const linkHtml = links
			.map((label, index) => `<span class="hp-link${index === 0 ? " active" : ""}">${esc(label)}</span>`)
			.join("");

		return `
			<div class="hp-app">
				<div class="hp-navbar">
					${this.logoHtml(frm, "dark", "hp-logo hp-navbar-logo")}
					<div class="hp-links">
						${linkHtml}
						<span class="hp-link hp-has-menu">${__("Reports")} ▾
							<span class="hp-menu">
								<span class="hp-menu-item active">${__("Sales Register")}</span>
								<span class="hp-menu-item">${__("Accounts Receivable")}</span>
								<span class="hp-menu-item">${__("Gross Profit")}</span>
							</span>
						</span>
					</div>
					${this.headerIconsHtml("hp-navbar-icons")}
					<div class="hp-navbar-profile">${this.avatarHtml()}</div>
				</div>
				<div class="hp-page">
					<div class="hp-page-head">
						<span class="hp-page-title">${esc(links[0])}</span>
						<span class="hp-page-actions">
							<span class="hp-btn">${__("Actions")}</span>
							<span class="hp-btn hp-btn-primary">${__("Save")}</span>
						</span>
					</div>
					<div class="hp-form">
						${[1, 2, 3, 4].map(() => '<span class="hp-field"><i></i><b></b></span>').join("")}
					</div>
				</div>
			</div>`;
	},
};
