
/**
 * Haleel Design
 * Horizontal Application Navigation
 *
 * Layout:
 * [ H LOGO ] [ Navigation links ... ] [ User profile ]
 *
 * Features:
 * - Native Frappe routing
 * - Active navigation state
 * - Reports dropdown
 * - User profile dropdown
 * - My Profile & Settings
 * - Change Password
 * - Logout
 */

frappe.provide("frappe.haleel");

frappe.haleel.navbar = {

    currentData: null,

    elements: {},

    // Top-level entries in navbar order: { item, element }.
    entries: [],

    resizeObserver: null,

    eventsRegistered: false,

    initialize() {
        if (this.eventsRegistered) return;

        // Close menus on a click elsewhere or on Escape.
        document.addEventListener("click", (event) => {
            if (
                !event.target.closest?.(
                    ".haleel-navbar-dropdown, .haleel-navbar-profile"
                )
            ) {
                this.closeDropdowns();
            }
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                this.closeDropdowns();
            }
        });

        this.eventsRegistered = true;

        console.info("[Haleel] Navbar module initialized.");
    },

    // =========================================
    // RENDER NAVBAR
    // =========================================

    render(data) {
        const container = document.getElementById("haleel-navigation");

        if (!container) {
            console.error("[Haleel] Navigation container not found.");
            return;
        }

        if (!data || !Array.isArray(data.navigation)) {
            console.error("[Haleel] Invalid navigation data.");
            return;
        }

        this.currentData = data;

        container.replaceChildren();

        const bar = this.createElement("div", "haleel-navbar");

        // H LOGO

        const logo = this.createElement(
            "button",
            "haleel-navbar-logo",
            "H"
        );

        // Brand logo from Haleel Settings (navbar is a dark surface).
        frappe.haleel.branding?.renderLogo(logo, "dark");

        logo.type = "button";
        logo.title = "Return to applications";
        logo.setAttribute("aria-label", "Return to applications");

        logo.addEventListener("click", () => {
            frappe.haleel.navigation?.showLauncher();
        });

        bar.appendChild(logo);

        // NAVIGATION LINKS

        const navigation = this.createElement(
            "nav",
            "haleel-navbar-links"
        );

        navigation.setAttribute(
            "aria-label",
            "Application navigation"
        );

        this.entries = data.navigation.map((item) => {
            const element = item.type === "dropdown"
                ? this.createDropdown(item)
                : this.createNavigationLink(item);

            navigation.appendChild(element);

            return { item, element };
        });

        // Holds whatever does not fit (see fitLinks).
        const more = this.createDropdown(
            { label: __("More"), items: [] },
            "haleel-navbar-more"
        );

        more.hidden = true;
        navigation.appendChild(more);

        bar.appendChild(navigation);

        // USER PROFILE

        // Calendar · ToDo · Bell (haleel_notifications.js moves them in)
        bar.appendChild(frappe.haleel.notifications.createSlot());

        bar.appendChild(this.createUserProfile());

        container.appendChild(bar);

        this.elements = {
            container,
            bar,
            navigation,
            more,
            moreMenu: more.querySelector(".haleel-navbar-dropdown-menu")
        };

        this.watchWidth();
        this.fitLinks();

        this.setActiveRoute(
            frappe.router?.current_route || []
        );

        frappe.haleel.notifications.place();

        console.info(
            "[Haleel] Navbar rendered:",
            data.application
        );
    },

    // =========================================
    // NAVIGATION LINK
    // =========================================

    createNavigationLink(item) {
        const link = this.createRouteLink(
            "haleel-navbar-link",
            item.label,
            item.route
        );

        link.dataset.route = JSON.stringify(item.route || []);

        return link;
    },

    // =========================================
    // ROUTE LINK
    // Real <a href="/desk/..."> so the URL shows on hover and
    // Ctrl/Cmd/middle-click opens a new tab. A plain click is
    // routed through Frappe without a page reload.
    // =========================================

    createRouteLink(className, label, route) {
        const link = this.createElement("a", className, label);

        link.href = frappe.haleel.routing
            ? frappe.haleel.routing.urlFor(route)
            : "#";

        link.addEventListener("click", (event) => {
            if (
                event.button !== 0 ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            this.navigate(route);
        });

        return link;
    },

    // =========================================
    // "MORE" MENU
    // Links that do not fit on one line move into "More",
    // starting from the right. Re-checked whenever the navbar
    // changes width.
    // =========================================

    watchWidth() {
        this.resizeObserver?.disconnect();

        if (typeof ResizeObserver !== "function") return;

        let frame = null;

        this.resizeObserver = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => this.fitLinks());
        });

        this.resizeObserver.observe(this.elements.bar);

        // Widths change once the web font has loaded.
        document.fonts?.ready?.then(() => this.fitLinks());
    },

    fitLinks() {
        const { navigation, more, moreMenu } = this.elements;

        if (!navigation || !more || !moreMenu) return;

        const overflows = () =>
            navigation.scrollWidth > navigation.clientWidth + 1;

        // Start with everything visible.
        this.entries.forEach(({ element }) => {
            element.hidden = false;
        });

        more.hidden = true;
        moreMenu.replaceChildren();

        if (!overflows()) return;

        more.hidden = false;

        const moved = [];

        for (let index = this.entries.length - 1; index >= 0; index--) {
            if (!overflows()) break;

            this.entries[index].element.hidden = true;
            moved.unshift(this.entries[index].item);
        }

        moved.forEach((item) => {
            if (item.type !== "dropdown") {
                moreMenu.appendChild(this.createMenuLink(item));
                return;
            }

            // A dropdown inside More: its title, then its items.
            moreMenu.appendChild(
                this.createElement(
                    "div",
                    "haleel-navbar-menu-label",
                    item.label || __("Reports")
                )
            );

            (item.items || []).forEach((child) => {
                moreMenu.appendChild(this.createMenuLink(child));
            });
        });

        this.setActiveRoute(frappe.router?.current_route || []);
    },

    createMenuLink(item) {
        const link = this.createRouteLink(
            "haleel-navbar-dropdown-item",
            item.label,
            item.route
        );

        link.dataset.route = JSON.stringify(item.route || []);

        return link;
    },

    // =========================================
    // DROPDOWN (Reports, custom groups, More)
    // =========================================

    createDropdown(item, extraClass = "") {
        const wrapper = this.createElement(
            "div",
            `haleel-navbar-dropdown ${extraClass}`.trim()
        );

        const trigger = this.createElement(
            "button",
            "haleel-navbar-link haleel-navbar-dropdown-trigger"
        );

        trigger.type = "button";
        trigger.setAttribute("aria-expanded", "false");

        const label = this.createElement(
            "span",
            "",
            item.label || "Reports"
        );

        const arrow = frappe.haleel.icon(
            "chevron-down",
            "haleel-navbar-dropdown-arrow"
        );

        trigger.append(label, arrow);

        const menu = this.createElement(
            "div",
            "haleel-navbar-dropdown-menu"
        );

        menu.hidden = true;

        (item.items || []).forEach((child) => {
            menu.appendChild(this.createMenuLink(child));
        });

        trigger.addEventListener("click", (event) => {
            event.stopPropagation();

            const isOpen = !menu.hidden;

            this.closeDropdowns();

            menu.hidden = isOpen;

            trigger.setAttribute(
                "aria-expanded",
                String(!isOpen)
            );
        });

        wrapper.append(trigger, menu);

        return wrapper;
    },

    // =========================================
    // USER PROFILE
    // =========================================

    createUserProfile() {
        const profile = this.createElement(
            "div",
            "haleel-navbar-profile"
        );

        const fullName =
            frappe.boot?.user?.full_name ||
            frappe.session?.user_fullname ||
            frappe.session?.user ||
            "User";

        // Profile button

        const trigger = this.createElement(
            "button",
            "haleel-profile-trigger haleel-navbar-profile-trigger"
        );

        trigger.type = "button";

        trigger.setAttribute("aria-haspopup", "true");
        trigger.setAttribute("aria-expanded", "false");

        const initial = String(fullName)
            .trim()
            .charAt(0)
            .toUpperCase();

        const avatar = this.createElement(
            "span",
            "haleel-profile-avatar",
            initial
        );

        // User photo when set (Frappe Settings > Profile).
        frappe.haleel.profile?.renderAvatar(avatar);

        const name = this.createElement(
            "span",
            "haleel-profile-name",
            fullName
        );

        const arrow = frappe.haleel.icon(
            "chevron-down",
            "haleel-profile-arrow"
        );

        trigger.append(avatar, name, arrow);

        // Profile dropdown

        const menu = this.createElement(
            "div",
            "haleel-profile-menu"
        );

        menu.hidden = true;

        // Dropdown heading

        const heading = this.createElement(
            "div",
            "haleel-profile-menu-heading"
        );

        heading.append(
            this.createElement(
                "span",
                "haleel-profile-menu-name",
                fullName
            ),
            this.createElement(
                "span",
                "haleel-profile-menu-caption",
                "Signed in"
            )
        );

        menu.appendChild(heading);

        menu.appendChild(
            this.createElement(
                "div",
                "haleel-profile-menu-divider"
            )
        );

        // Profile settings

        menu.appendChild(
            this.createProfileMenuItem(
                "user-round-cog",
                "My Profile & Settings",
                "profile"
            )
        );

        // Branding (admins only)
        if (frappe.haleel.profile?.isAdmin()) {
            menu.appendChild(
                this.createProfileMenuItem(
                    "palette",
                    __("Haleel Settings"),
                    "branding"
                )
            );
        }

        // Phones: Calendar and My ToDos live here instead of the bar.
        frappe.haleel.notifications.addMenuItems(menu, null, (icon, label, onClick) => {
            const item = this.createProfileMenuItem(icon, label, "");

            delete item.dataset.profileAction;
            item.addEventListener("click", () => {
                this.closeDropdowns();
                onClick();
            });

            return item;
        });

        menu.appendChild(
            this.createElement(
                "div",
                "haleel-profile-menu-divider"
            )
        );

        // Logout

        menu.appendChild(
            this.createProfileMenuItem(
                "log-out",
                "Log Out",
                "logout",
                true
            )
        );

        // Toggle menu

        trigger.addEventListener("click", (event) => {
            event.stopPropagation();

            const isOpen = !menu.hidden;

            this.closeDropdowns();

            menu.hidden = isOpen;

            trigger.setAttribute(
                "aria-expanded",
                String(!isOpen)
            );
        });

        // Menu actions

        menu.addEventListener("click", (event) => {
            const button = event.target.closest(
                "[data-profile-action]"
            );

            if (!button) return;

            this.handleProfileAction(
                button.dataset.profileAction
            );
        });

        profile.append(trigger, menu);

        return profile;
    },

    // =========================================
    // PROFILE MENU ITEM
    // =========================================

    createProfileMenuItem(icon, label, action, danger = false) {
        const className = danger
            ? "haleel-profile-menu-item haleel-profile-logout"
            : "haleel-profile-menu-item";

        const button = this.createElement(
            "button",
            className
        );

        button.type = "button";
        button.dataset.profileAction = action;

        const iconElement = this.createElement(
            "span",
            "haleel-profile-menu-icon"
        );

        iconElement.appendChild(frappe.haleel.icon(icon));

        const labelElement = this.createElement(
            "span",
            "",
            label
        );

        button.append(iconElement, labelElement);

        return button;
    },

    // =========================================
    // PROFILE ACTIONS
    // =========================================

    handleProfileAction(action) {
        this.closeDropdowns();

        if (action === "profile") {
            frappe.haleel.profile.openSettings("profile");
            return;
        }

        if (action === "branding") {
            frappe.set_route("Form", "Haleel Settings");
            return;
        }

        if (action === "logout") {
            if (frappe.app?.logout) {
                frappe.app.logout();
            } else {
                frappe.call({
                    method: "logout",
                    callback: () => {
                        window.location.href = "/login";
                    }
                });
            }
        }
    },

    // =========================================
    // ROUTING
    // =========================================

    navigate(route) {
        if (!Array.isArray(route) || !route.length) {
            console.error(
                "[Haleel] Invalid navigation route:",
                route
            );
            return;
        }

        this.closeDropdowns();

        frappe.set_route(...route);
    },

    // =========================================
    // CLOSE ALL DROPDOWNS
    // =========================================

    closeDropdowns() {
        document.querySelectorAll(
            ".haleel-navbar-dropdown-menu, .haleel-profile-menu"
        ).forEach((menu) => {
            menu.hidden = true;
        });

        document.querySelectorAll(
            ".haleel-navbar-dropdown-trigger, .haleel-navbar-profile-trigger"
        ).forEach((trigger) => {
            trigger.setAttribute("aria-expanded", "false");
        });
    },

    // =========================================
    // ACTIVE NAVIGATION
    // =========================================

    setActiveRoute(currentRoute) {
        if (!this.elements.navigation) return;

        const current = this.routeTarget(currentRoute);

        // Direct links and dropdown items carry data-route.
        this.elements.navigation
            .querySelectorAll("[data-route]")
            .forEach((link) => {

                let route = [];

                try {
                    route = JSON.parse(
                        link.dataset.route || "[]"
                    );
                } catch (error) {
                    route = [];
                }

                const active =
                    !!current &&
                    route.length > 0 &&
                    this.routeTarget(route) === current;

                link.classList.toggle("active", active);

            });

        // A dropdown is active when one of its items is.
        this.elements.navigation
            .querySelectorAll(".haleel-navbar-dropdown")
            .forEach((dropdown) => {
                const trigger = dropdown.querySelector(
                    ".haleel-navbar-dropdown-trigger"
                );

                trigger?.classList.toggle(
                    "active",
                    !!dropdown.querySelector(
                        ".haleel-navbar-dropdown-item.active"
                    )
                );
            });
    },

    // =========================================
    // ROUTE TARGET
    // What a route opens, ignoring the view and document:
    // ["List", "Item"], ["Form", "Item", "ITEM-1"] and
    // ["List", "Item", "Report"] all target "doctype:item".
    // =========================================

    routeTarget(route) {
        if (!Array.isArray(route) || !route.length) return "";

        const kind = String(route[0]).toLowerCase();
        const target = String(route[1] || "").toLowerCase();

        if (["list", "form", "tree"].includes(kind) && target) {
            return `doctype:${target}`;
        }

        if (kind === "query-report" && target) {
            return `report:${target}`;
        }

        return `page:${kind}`;
    },

    // =========================================
    // DOM HELPER
    // =========================================

    createElement(tag, className = "", text = "") {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined && text !== null) {
            element.textContent = String(text);
        }

        return element;
    }

};

frappe.haleel.navbar.initialize();
