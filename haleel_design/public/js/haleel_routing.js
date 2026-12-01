/**
 * Haleel Design
 * Destination-based Desk URLs
 *
 * Frappe v16 writes the sidebar "shell" (module) into every Desk URL:
 *   /desk/accounts/journal-entry
 *   /desk/stock/item
 *
 * Haleel has no sidebar, so the shell segment carries no meaning.
 * These overrides keep URLs destination-only:
 *   /desk/journal-entry
 *   /desk/item
 *   /desk/account/view/tree
 *   /desk/query-report/General Ledger
 *
 * Old links that still contain a module segment keep working:
 * Frappe parses them as before and the segment is then removed
 * from the address bar (replaceState, no extra history entry).
 * Query parameters and hashes are preserved.
 */

frappe.provide("frappe.haleel");

frappe.haleel.routing = {
    patched: false,

    patchRouter() {
        const router = frappe.router;

        if (this.patched || !router) return;

        // Never add a module segment. If the URL arrived with one
        // (bookmark, email link), drop it from the address bar.
        router.write_shell_into_url = function () {
            if (this.current_shell) {
                this.drop_shell_from_url();
            }
        };

        // set_route("/desk/<module>/<doctype>") should not
        // re-insert the module either.
        router.keep_shell_moved_into = function (path) {
            return path;
        };

        this.patched = true;
    },

    /**
     * Build the clean Desk URL for a Frappe route array.
     * ["List", "Journal Entry"]          -> /desk/journal-entry
     * ["Tree", "Account"]                -> /desk/account/view/tree
     * ["query-report", "General Ledger"] -> /desk/query-report/General%20Ledger
     * ["my-page"]                        -> /desk/my-page
     */
    urlFor(route) {
        if (!Array.isArray(route) || !route.length) return "/desk";

        const slug = (value) =>
            String(value).toLowerCase().replace(/ /g, "-");

        const [type, target, ...rest] = route.map(String);
        const kind = type.toLowerCase();
        let parts;

        if (kind === "list" && target) {
            parts = [slug(target)];
        } else if (kind === "tree" && target) {
            parts = [slug(target), "view", "tree"];
        } else if (kind === "form" && target) {
            parts = [slug(target), ...rest];
        } else {
            parts = [type, target, ...rest].filter(
                (part) => part !== undefined && part !== ""
            );
        }

        return "/desk/" + parts.map(encodeURIComponent).join("/");
    }
};

frappe.haleel.routing.patchRouter();
