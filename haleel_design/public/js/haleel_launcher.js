
/**
 * Haleel Design
 * Application Launcher
 * Automatic application icons based on group names.
 */

frappe.provide("frappe.haleel");

frappe.haleel.launcher = {
    initialized: false,
    loading: false,
    eventsRegistered: false,
    elements: {},

    // Central icon mapping.
    // Add new application aliases here whenever needed.
    iconMappings: {
        sales: "shopping-cart",
        selling: "shopping-cart",
        sellingpoint: "shopping-cart",
        dev: "code-2",
        development: "code-2",

        masters: "database",
        masterdata: "database",

        user: "user-round",
        users: "users-round",

        stock: "package",
        inventory: "boxes",
        warehouse: "warehouse",

        accounts: "calculator",
        accounting: "calculator",
        finance: "wallet",

        buying: "shopping-bag",
        purchasing: "shopping-bag",
        procurement: "shopping-bag",

        hr: "users-round",
        humanresources: "users-round",
        payroll: "wallet",

        manufacturing: "factory",
        production: "factory",

        crm: "handshake",
        customers: "users-round",
        support: "headset",

        projects: "kanban",
        tasks: "clipboard-list",

        pos: "store",
        pointofsale: "store",

        quality: "clipboard-check",
        qualitymanagement: "clipboard-check",

        assets: "building-2",
        maintenance: "wrench",

        reports: "chart-no-axes-combined",
        analytics: "chart-no-axes-combined",

        website: "globe",
        settings: "settings",
        tools: "wrench"
    },

    defaultIcon: "layout-grid",

    initialize() {
        if (this.initialized) return;

        if (!frappe.haleel.shell?.initialize()) {
            console.error("[Haleel] Shell is unavailable.");
            return;
        }

        const container = document.getElementById("haleel-launcher");

        if (!container) {
            console.error("[Haleel] Launcher container not found.");
            return;
        }

        this.elements.container = container;
        this.initialized = true;

        this.registerEvents();
        this.loadLauncher();

        console.info("[Haleel] Launcher initialized.");
    },

    loadLauncher() {
        if (this.loading) return;

        this.loading = true;
        this.showLoading();

        frappe.call({
            method: "haleel_design.api.navigation.get_haleel_launcher",

            callback: (response) => {
                this.loading = false;

                const html = response.message;

                if (typeof html !== "string" || !html.trim()) {
                    this.showError("Unable to load applications.");
                    return;
                }

                this.elements.container.innerHTML = html;

                // Automatically assign icons after rendering.
                this.renderApplicationIcons();

                // User photo instead of the initial, when set.
                frappe.haleel.profile?.refreshAvatars();

                // Brand logo and name from Haleel Settings.
                frappe.haleel.branding?.refresh();

                this.mountHeaderActions();

                // Load every app's navbar now, so opening one is instant.
                frappe.haleel.navigation?.prefetchApplications?.();
            },

            error: (error) => {
                this.loading = false;

                console.error("[Haleel] Launcher request failed:", error);

                this.showError(
                    "Unable to connect to the launcher service."
                );
            }
        });
    },

    /**
     * Normalize group names for icon matching.
     * Examples:
     * "Human Resources" -> "humanresources"
     * "Point of Sale"   -> "pointofsale"
     */
    normalizeGroupName(name) {
        return String(name || "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
    },

    /**
     * Resolve an icon using the application group name.
     */
    resolveApplicationIcon(name) {
        const normalized = this.normalizeGroupName(name);

        if (this.iconMappings[normalized]) {
            return this.iconMappings[normalized];
        }

        // Keyword-based matching for additional group names.
        const rules = [
            {
                keywords: ["sales", "selling"],
                icon: "shopping-cart"
            },
            {
                keywords: ["stock", "inventory", "warehouse"],
                icon: "package"
            },
            {
                keywords: ["account", "finance", "ledger"],
                icon: "calculator"
            },
            {
                keywords: ["buying", "purchase", "procurement"],
                icon: "shopping-bag"
            },
            {
                keywords: ["humanresource", "employee", "payroll"],
                icon: "users-round"
            },
            {
                keywords: ["manufacturing", "production"],
                icon: "factory"
            },
            {
                keywords: ["customer", "crm"],
                icon: "handshake"
            },
            {
                keywords: ["project", "task"],
                icon: "kanban"
            },
            {
                keywords: ["pointofsale"],
                icon: "store"
            },
            {
                keywords: ["quality"],
                icon: "clipboard-check"
            },
            {
                keywords: ["asset"],
                icon: "building-2"
            },
            {
                keywords: ["maintenance"],
                icon: "wrench"
            },
            {
                keywords: ["report", "analytics"],
                icon: "chart-no-axes-combined"
            },
            {
                keywords: ["website", "web"],
                icon: "globe"
            }
        ];

        for (const rule of rules) {
            if (
                rule.keywords.some((keyword) =>
                    normalized.includes(keyword)
                )
            ) {
                return rule.icon;
            }
        }

        return this.defaultIcon;
    },

    /**
     * Render the correct SVG for every application card.
     */
    renderApplicationIcons() {
        const container = this.elements.container;

        if (!container) return;

        const cards = container.querySelectorAll(
            ".haleel-application-card"
        );

        cards.forEach((card) => {
            const iconContainer = card.querySelector(
                ".haleel-application-card-icon"
            );

            if (!iconContainer) return;

            const title = card.querySelector(
                ".haleel-application-card-title"
            );

            const groupName =
                title?.textContent?.trim() ||
                card.dataset.application ||
                "";

            // Nav Group "Group Icon" wins; otherwise guess from the name.
            const guessedIcon = this.resolveApplicationIcon(groupName);
            const configuredIcon = this.normalizeIconName(
                card.dataset.icon
            );

            // Try each candidate in turn when a file does not exist.
            const candidates = [
                configuredIcon,
                guessedIcon,
                this.defaultIcon
            ].filter(
                (name, index, list) => name && list.indexOf(name) === index
            );

            // A mask, not an <img>: the icon then takes any colour
            // (Haleel Settings > Text on Accent). Each candidate is tried
            // with a throwaway Image until one exists.
            const icon = document.createElement("span");

            icon.className = "haleel-application-icon";
            icon.setAttribute("aria-hidden", "true");

            const tryCandidate = (index) => {
                if (index >= candidates.length) return;

                const url = this.getIconPath(candidates[index]);
                const probe = new Image();

                probe.onload = () => {
                    icon.style.setProperty("--haleel-icon", `url("${url}")`);
                };
                probe.onerror = () => tryCandidate(index + 1);
                probe.src = url;
            };

            tryCandidate(0);

            iconContainer.replaceChildren(icon);
        });
    },

    /**
     * Turn "Shopping Cart" / "shopping_cart" / "ShoppingCart.svg"
     * into a Lucide file name ("shopping-cart"). Empty when unset.
     */
    normalizeIconName(value) {
        return String(value || "")
            .trim()
            .replace(/\.svg$/i, "")
            .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    },

    /**
     * Build a local asset path.
     */
    getIconPath(iconName) {
        return `/assets/haleel_design/icons/${iconName}.svg`;
    },

    registerEvents() {
        const container = this.elements.container;

        if (!container || this.eventsRegistered) return;

        container.addEventListener("click", (event) => {

            const profileTrigger = event.target.closest(
                ".haleel-launcher-profile-trigger"
            );

            if (profileTrigger && container.contains(profileTrigger)) {
                event.stopPropagation();

                const menu = profileTrigger.parentElement.querySelector(
                    ".haleel-profile-menu"
                );

                if (!menu) return;

                const isOpen = !menu.hidden;

                this.closeProfileMenus();

                menu.hidden = isOpen;

                profileTrigger.setAttribute(
                    "aria-expanded",
                    String(!isOpen)
                );

                return;
            }

            const launcherAction = event.target.closest(
                "[data-launcher-action='default-apps']"
            );

            if (launcherAction && container.contains(launcherAction)) {
                this.addDefaultApplications(launcherAction);
                return;
            }

            const profileAction = event.target.closest(
                "[data-profile-action]"
            );

            if (profileAction && container.contains(profileAction)) {
                this.handleProfileAction(
                    profileAction.dataset.profileAction
                );
                return;
            }

            const card = event.target.closest(
                ".haleel-application-card"
            );

            if (!card || !container.contains(card)) return;

            const applicationName = card.dataset.application;

            if (!applicationName) return;

            this.openApplication(applicationName);
        });

        document.addEventListener("click", (event) => {
            if (!container.contains(event.target)) {
                this.closeProfileMenus();
            }
        });

        this.eventsRegistered = true;
    },

    /**
     * Calendar · ToDo · Bell next to the profile button, and the phone-only
     * Calendar / My ToDos entries in the profile menu.
     */
    mountHeaderActions() {
        const container = this.elements.container;
        const profile = container?.querySelector(".haleel-launcher-profile");

        if (!profile) return;

        const notifications = frappe.haleel.notifications;

        if (!container.querySelector(".haleel-header-slot")) {
            profile.before(notifications.createSlot());
        }

        const menu = profile.querySelector(".haleel-profile-menu");
        const divider = menu?.querySelectorAll(".haleel-profile-menu-divider")[1] || null;

        notifications.addMenuItems(menu, divider, (icon, label, onClick) => {
            const item = document.createElement("button");
            const iconWrap = document.createElement("span");
            const text = document.createElement("span");

            item.type = "button";
            item.className = "haleel-profile-menu-item";
            iconWrap.className = "haleel-profile-menu-icon";
            iconWrap.appendChild(frappe.haleel.icon(icon));
            text.textContent = label;
            item.append(iconWrap, text);

            item.addEventListener("click", (event) => {
                event.stopPropagation();
                this.closeProfileMenus();
                onClick();
            });

            return item;
        });

        notifications.place();
    },

    handleProfileAction(action) {
        this.closeProfileMenus();

        if (action === "profile") {
            frappe.haleel.profile.openSettings("profile");
            return;
        }

        if (action === "branding") {
            frappe.set_route("Form", "Haleel Settings");
            return;
        }

        if (action === "logout") {
            this.logout();
        }
    },

    logout() {
        if (frappe.app?.logout) {
            frappe.app.logout();
            return;
        }

        frappe.call({
            method: "logout",

            callback: () => {
                window.location.href = "/login";
            }
        });
    },

    closeProfileMenus() {
        const container = this.elements.container;

        if (!container) return;

        container.querySelectorAll(
            ".haleel-profile-menu"
        ).forEach((menu) => {
            menu.hidden = true;
        });

        container.querySelectorAll(
            ".haleel-launcher-profile-trigger"
        ).forEach((trigger) => {
            trigger.setAttribute("aria-expanded", "false");
        });
    },

    openApplication(applicationName) {
        const navigation = frappe.haleel.navigation;

        if (!navigation?.openGroup) {
            console.error("[Haleel] Navigation controller unavailable.");
            return;
        }

        navigation.openGroup({
            name: applicationName
        });
    },

    /**
     * Empty launcher (admins): create the ready-made applications, then
     * reload the launcher to show them.
     */
    addDefaultApplications(button) {
        button.disabled = true;

        frappe.call({
            method: "haleel_design.default_apps.add_default_applications",
            freeze: true,
            freeze_message: __("Creating applications..."),

            callback: ({ message }) => {
                if (message?.length) {
                    frappe.show_alert({
                        message: __("Added: {0}", [message.join(", ")]),
                        indicator: "green"
                    });
                }

                this.loadLauncher();
            },

            error: () => {
                button.disabled = false;
            }
        });
    },

    showLoading() {
        if (!this.elements.container) return;

        this.elements.container.innerHTML = `
            <div class="haleel-launcher-loading">
                Loading applications...
            </div>
        `;
    },

    showError(message) {
        const container = this.elements.container;

        if (!container) return;

        container.innerHTML = "";

        const wrapper = document.createElement("div");
        wrapper.className = "haleel-launcher-error";

        const text = document.createElement("p");
        text.textContent = message;

        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "haleel-launcher-retry";
        retry.textContent = "Try again";

        retry.addEventListener("click", () => {
            this.loadLauncher();
        });

        wrapper.append(text, retry);
        container.appendChild(wrapper);
    }
};
