/**
 * Haleel Design
 * Header actions: Calendar · ToDo · Notifications bell
 *
 * The bell is Frappe's own notification centre (frappe.ui.Notifications in
 * popover mode): unread count, All / Events / settings tabs, mark all as
 * read, and live updates over Frappe's realtime "notification" event.
 * Nothing about notifications is reimplemented here.
 *
 * One instance, one counter. Frappe normally builds its bell inside the
 * sidebar and dock, which Haleel hides; those would keep their own unread
 * counters that drift from ours (e.g. after "Mark all as read"). So the
 * user's Notifications desk setting is read here, at load, and then turned
 * off for the rest of the Desk before Frappe builds its sidebar. Haleel
 * then shows the single bell itself, moving it between the launcher header
 * and the navbar, whichever is on screen.
 */

frappe.provide("frappe.haleel");

frappe.haleel.notifications = {

    // The user's own Notifications desk setting (User / Role > Desk Settings).
    enabled:
        !!frappe.boot?.desk_settings?.notifications &&
        frappe.session?.user !== "Guest",

    group: null,
    bell: null,
    todoBadge: null,
    todoTimer: null,
    lastTodoRefresh: 0,

    // -----------------------------------------------------------------
    // Setup
    // -----------------------------------------------------------------

    canRead(doctype) {
        return !!frappe.model?.can_read?.(doctype);
    },

    /**
     * Calendar · ToDo · Bell, built once and moved between screens.
     */
    getGroup() {
        if (this.group) return this.group;

        const group = document.createElement("div");

        group.className = "haleel-header-actions";

        if (this.canRead("Event")) {
            group.appendChild(
                this.iconLink({
                    icon: "calendar",
                    label: __("Calendar"),
                    className: "haleel-header-calendar",
                    href: "/desk/event/view/calendar/default",
                    onClick: () => this.openCalendar()
                })
            );
        }

        if (this.canRead("ToDo")) {
            const todo = this.iconLink({
                icon: "list-checks",
                label: __("My ToDos"),
                className: "haleel-header-todo",
                href: "/desk/todo",
                onClick: () => this.openTodos()
            });

            this.todoBadge = document.createElement("span");
            this.todoBadge.className = "haleel-header-badge hidden";
            todo.appendChild(this.todoBadge);
            group.appendChild(todo);
        }

        if (this.enabled) {
            group.appendChild(this.buildBell());
        }

        this.group = group;

        return group;
    },

    iconLink({ icon, label, className, href, onClick }) {
        const link = document.createElement("a");

        link.className = `haleel-header-icon ${className}`;
        link.href = href;
        link.title = label;
        link.setAttribute("aria-label", label);
        link.appendChild(frappe.haleel.icon(icon));

        link.addEventListener("click", (event) => {
            // Ctrl/Cmd/middle click: let the browser open a new tab.
            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) {
                return;
            }

            event.preventDefault();
            onClick();
        });

        return link;
    },

    buildBell() {
        const wrapper = document.createElement("span");

        wrapper.className = "haleel-header-bell";

        // Frappe's popover looks for .desktop-notification-icon as its
        // trigger and updates every .notification-count badge.
        const trigger = document.createElement("button");

        trigger.type = "button";
        trigger.className = "haleel-header-icon desktop-notification-icon";
        trigger.title = __("Notifications");
        trigger.setAttribute("aria-label", __("Notifications"));
        trigger.appendChild(frappe.haleel.icon("bell"));

        const count = document.createElement("span");

        count.className = "notification-count haleel-header-badge hidden";
        count.setAttribute("aria-live", "polite");
        trigger.appendChild(count);

        wrapper.appendChild(trigger);

        this.bell = { wrapper, trigger };

        return wrapper;
    },

    /**
     * Create Frappe's notification centre once the bell is in the page
     * (its count badge is found with a page-wide query).
     */
    startBell() {
        if (!this.enabled || !this.bell || this.instance) return;
        if (!document.body.contains(this.bell.wrapper)) return;

        try {
            this.instance = new frappe.ui.Notifications({
                popover: true,
                wrapper: $(this.bell.wrapper)
            });
        } catch (error) {
            console.error("[Haleel] Notifications could not start:", error);
            return;
        }

        frappe.realtime.on("notification", () => {
            // A new notification can also be a new assignment.
            this.refreshTodoCount(true);
            this.ring();
        });
    },

    /** Short ring animation on the bell for a new notification. */
    ring() {
        const trigger = this.bell?.trigger;

        if (!trigger) return;

        trigger.classList.remove("haleel-bell-ringing");
        // Restart the animation if it is already running.
        void trigger.offsetWidth;
        trigger.classList.add("haleel-bell-ringing");

        setTimeout(() => trigger.classList.remove("haleel-bell-ringing"), 1000);
    },

    // -----------------------------------------------------------------
    // Placement: launcher header or navbar, whichever is showing
    // -----------------------------------------------------------------

    /**
     * Put the actions into the visible screen's slot. Called when the
     * launcher or navbar is drawn and when the shell switches view.
     */
    place() {
        const view = document.getElementById("haleel-shell")?.dataset.view;
        const selector = view === "launcher"
            ? "#haleel-launcher .haleel-header-slot"
            : "#haleel-navigation .haleel-header-slot";

        const slot = document.querySelector(selector);

        if (!slot) return;

        const group = this.getGroup();

        if (group.parentElement !== slot) {
            this.instance?.close_panel?.();
            slot.appendChild(group);
        }

        this.startBell();

        // Badge elements were out of the page while moving: repaint.
        const view_ = this.instance?.tabs?.notifications;
        view_?.update_count_badge?.(view_.unread_count || 0);

        this.refreshTodoCount();
    },

    /** An empty slot for the actions, placed by the launcher / navbar. */
    createSlot() {
        const slot = document.createElement("span");

        slot.className = "haleel-header-slot";

        return slot;
    },

    // -----------------------------------------------------------------
    // Calendar and ToDo
    // -----------------------------------------------------------------

    openCalendar() {
        frappe.set_route("List", "Event", "Calendar", "default");
    },

    openTodos() {
        frappe.route_options = {
            status: "Open",
            allocated_to: frappe.session.user
        };
        frappe.set_route("List", "ToDo");
    },

    /**
     * Open ToDos assigned to the user. Refreshed on page changes, at most
     * every 30 seconds, and straight away when a notification arrives.
     */
    refreshTodoCount(force = false) {
        if (!this.todoBadge) return;

        const now = Date.now();

        if (!force && now - this.lastTodoRefresh < 30000) return;

        this.lastTodoRefresh = now;

        frappe.db
            .count("ToDo", {
                filters: { status: "Open", allocated_to: frappe.session.user }
            })
            .then((count) => {
                const badge = this.todoBadge;

                badge.textContent = count > 99 ? "99+" : String(count);
                badge.classList.toggle("hidden", !count);
                badge.setAttribute("aria-label", __("{0} open ToDos", [count]));
            })
            .catch(() => {});
    },

    /**
     * Phones: Calendar and ToDo move into the profile menu. Adds the two
     * entries (shown by CSS on narrow screens only) before `before`.
     */
    addMenuItems(menu, before, makeItem) {
        if (!menu || menu.querySelector(".haleel-menu-phone-only")) return;

        const items = [];

        if (this.canRead("Event")) {
            items.push(makeItem("calendar", __("Calendar"), () => this.openCalendar()));
        }

        if (this.canRead("ToDo")) {
            items.push(makeItem("list-checks", __("My ToDos"), () => this.openTodos()));
        }

        items.forEach((item) => {
            item.classList.add("haleel-menu-phone-only");
            menu.insertBefore(item, before || null);
        });
    }
};

// Turn off Frappe's own (hidden) sidebar/dock bells before the Desk is
// built, so only the Haleel bell keeps an unread counter.
if (frappe.boot?.desk_settings) {
    frappe.boot.desk_settings.notifications = 0;
}

$(document).on("page-change", () => frappe.haleel.notifications.refreshTodoCount());
