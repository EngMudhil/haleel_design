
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

    initialize() {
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

        data.navigation.forEach((item) => {

            if (item.type === "dropdown") {
                navigation.appendChild(
                    this.createReportsDropdown(item)
                );
                return;
            }

            navigation.appendChild(
                this.createNavigationLink(item)
            );

        });

        bar.appendChild(navigation);

        // FLEXIBLE SPACE

        bar.appendChild(
            this.createElement("div", "haleel-navbar-spacer")
        );

        // USER PROFILE

        bar.appendChild(this.createUserProfile());

        container.appendChild(bar);

        this.elements = {
            container,
            bar,
            navigation
        };

        this.setActiveRoute(
            frappe.router?.current_route || []
        );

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
    // REPORTS DROPDOWN
    // =========================================

    createReportsDropdown(item) {
        const wrapper = this.createElement(
            "div",
            "haleel-navbar-dropdown"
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

        const arrow = this.createElement(
            "span",
            "haleel-navbar-dropdown-arrow",
            "▾"
        );

        trigger.append(label, arrow);

        const menu = this.createElement(
            "div",
            "haleel-navbar-dropdown-menu"
        );

        menu.hidden = true;

        (item.items || []).forEach((report) => {

            const link = this.createRouteLink(
                "haleel-navbar-dropdown-item",
                report.label,
                report.route
            );

            link.dataset.route = JSON.stringify(report.route || []);

            menu.appendChild(link);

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

        const arrow = this.createElement(
            "span",
            "haleel-profile-arrow",
            "▾"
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
                "♙",
                "My Profile & Settings",
                "profile"
            )
        );

        // Change password

        menu.appendChild(
            this.createProfileMenuItem(
                "♧",
                "Change Password",
                "password"
            )
        );

        menu.appendChild(
            this.createElement(
                "div",
                "haleel-profile-menu-divider"
            )
        );

        // Logout

        menu.appendChild(
            this.createProfileMenuItem(
                "↪",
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
            "haleel-profile-menu-icon",
            icon
        );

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

        if (action === "password") {
            window.location.href = "/update-password";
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
