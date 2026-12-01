import frappe
from frappe import _

# Per-user navigation is cached because it is read on every app switch
# and on route changes. It is cleared whenever Nav Access, Nav Group,
# users or permissions change (see hooks.py), and expires after
# CACHE_TTL seconds as a safety net for changes no hook sees.
CACHE_PREFIX = "haleel_navigation::"
CACHE_TTL = 3600

REPORTS_LABEL = "Reports"


def _enabled(value):
    return value not in (0, "0", False, None)


def _cache_key(user):
    return f"{CACHE_PREFIX}{user}"


def clear_navigation_cache(*args, **kwargs):
    """Drop cached navigation for every user.

    Accepts any arguments so it can be used directly as a doc_events
    handler and as a clear_cache hook.
    """
    frappe.cache.delete_keys(CACHE_PREFIX)


def _required_roles(parenttype, name):
    """Roles allowed on a Report / Page (its "Roles" table), without
    loading the whole document."""
    return set(
        frappe.get_all(
            "Has Role",
            filters={"parenttype": parenttype, "parent": name},
            pluck="role",
        )
    )


def _has_required_roles(parenttype, name, user):
    """Check whether the user has at least one required role."""
    required_roles = _required_roles(parenttype, name)

    if not required_roles:
        return True

    return bool(required_roles.intersection(frappe.get_roles(user)))


def _get_user_group_access(user):
    """
    Return application access for a user.

    None = all visible items in a group.
    set() = only explicitly assigned items.

    Nav Item references are stored using the unique child-row name,
    never the display label.
    """
    if user == "Administrator":
        group_names = frappe.get_all(
            "Nav Group",
            filters={"is_active": 1},
            pluck="name",
            order_by="group_title asc",
        )

        return {name: None for name in group_names}

    records = frappe.get_all(
        "Nav Access",
        filters={"user": user},
        fields=["name"],
        limit_page_length=100,
    )

    group_access = {}

    for record in records:
        access = frappe.get_doc("Nav Access", record.name)

        if not _enabled(access.get("is_active", 1)):
            continue

        for selected in access.get("workspaces") or []:
            group_name = str(selected.get("nav_group") or "").strip()
            item_name = str(selected.get("nav_item") or "").strip()

            if not group_name:
                continue

            # Empty item selection means all items in this group.
            if not item_name:
                group_access[group_name] = None
                continue

            if group_name not in group_access:
                group_access[group_name] = set()

            # None means all items are already accessible.
            if group_access[group_name] is not None:
                group_access[group_name].add(item_name)

    return group_access


def _make_route(item_type, destination, user, is_administrator=False):
    """Validate a destination and build its Frappe route."""
    item_type = str(item_type or "").strip().lower()
    destination = str(destination or "").strip()

    if not destination:
        return None

    if item_type == "doctype":
        if not frappe.db.exists("DocType", destination):
            return None

        if not is_administrator:
            if not frappe.has_permission(destination, "read", user=user):
                return None

        # Tree behavior is detected from the DocType configuration.
        is_tree = frappe.db.get_value("DocType", destination, "is_tree")

        if _enabled(is_tree):
            return ["Tree", destination]

        return ["List", destination]

    if item_type == "report":
        ref_doctype = frappe.db.get_value("Report", destination, "ref_doctype")

        if ref_doctype is None and not frappe.db.exists("Report", destination):
            return None

        if not is_administrator:
            if not _has_required_roles("Report", destination, user):
                return None

            if ref_doctype and not frappe.has_permission(
                ref_doctype, "read", user=user
            ):
                return None

        return ["query-report", destination]

    if item_type == "page":
        if not frappe.db.exists("Page", destination):
            return None

        if not is_administrator:
            if not _has_required_roles("Page", destination, user):
                return None

        return [destination]

    return None


def _get_group_items(group, user, selected_names=None):
    """
    Return authorized and visible items in a navigation group,
    in the order of the Nav Group's rows.

    Individual access selections are matched exclusively by
    Nav Item.name, the unique internal child-row ID.
    """
    is_administrator = user == "Administrator"
    items = []

    for row in group.get("navigation_items") or []:
        if not _enabled(row.get("is_visible", 1)):
            continue

        row_name = str(row.get("name") or "").strip()
        label = str(row.get("name1") or "").strip()

        if selected_names is not None:
            if not row_name or row_name not in selected_names:
                continue

        item_type = str(row.get("item_type") or "").strip().lower()
        destination = str(row.get("destination") or "").strip()

        route = _make_route(
            item_type,
            destination,
            user,
            is_administrator=is_administrator,
        )

        if not route:
            continue

        items.append({
            "name": row_name,
            "label": label or destination,
            "type": item_type,
            "destination": destination,
            "route": route,
            "group_label": str(row.get("group_label") or "").strip(),
            "is_visible": 1,
        })

    return items


def _get_accessible_groups(user):
    """Return active application groups and their authorized items.

    Cached per user; see CACHE_PREFIX.
    """
    key = _cache_key(user)
    cached = frappe.cache.get_value(key, expires=True)

    if cached is not None:
        return cached

    result = []

    for group_name, selected_names in _get_user_group_access(user).items():
        if not frappe.db.exists("Nav Group", group_name):
            continue

        group = frappe.get_doc("Nav Group", group_name)

        if not _enabled(group.get("is_active", 1)):
            continue

        result.append({
            "name": group.name,
            "title": group.get("group_title") or group.name,
            "icon": (group.get("group_icon") or "").strip(),
            "items": _get_group_items(
                group,
                user,
                selected_names=selected_names,
            ),
        })

    frappe.cache.set_value(key, result, expires_in_sec=CACHE_TTL)

    return result


def _build_navigation(items):
    """
    Turn a group's items into navbar entries.

    - Items without "Show Under Dropdown" are direct links.
    - Items sharing a "Show Under Dropdown" value become one dropdown,
      placed where its first item appears.
    - Reports without a value go into a Reports dropdown at the end.
    """
    navigation = []
    dropdowns = {}
    reports = []

    for item in items:
        label = item.get("group_label")

        if not label and item["type"] == "report":
            reports.append(item)
            continue

        if not label:
            navigation.append(item)
            continue

        dropdown = dropdowns.get(label.lower())

        if not dropdown:
            dropdown = {
                "name": frappe.scrub(label),
                "label": label,
                "type": "dropdown",
                "items": [],
            }
            dropdowns[label.lower()] = dropdown
            navigation.append(dropdown)

        dropdown["items"].append(item)

    if reports:
        existing = dropdowns.get(REPORTS_LABEL.lower())

        if existing:
            existing["items"].extend(reports)
        else:
            navigation.append({
                "name": "reports",
                "label": REPORTS_LABEL,
                "type": "dropdown",
                "items": reports,
            })

    return navigation


def _landing_route(items):
    """The first configured (visible, permitted) item opens first."""
    return items[0]["route"] if items else None


def _application_payload(group):
    items = group.get("items") or []

    return {
        "application": group["name"],
        "title": group["title"],
        "icon": group["icon"],
        "landing_route": _landing_route(items),
        "navigation": _build_navigation(items),
    }


def _require_logged_in_user():
    """Ensure the request comes from an authenticated user."""
    user = frappe.session.user

    if user == "Guest":
        frappe.throw(
            _("Please log in first."),
            frappe.PermissionError,
        )

    return user


@frappe.whitelist()
def get_navigation():
    """
    Backward-compatible API.

    Returns all accessible application groups and their items.
    """
    user = _require_logged_in_user()

    return _get_accessible_groups(user)


@frappe.whitelist()
def get_applications():
    """Return applications (with at least one item) for the current user."""
    user = _require_logged_in_user()

    applications = []

    for group in _get_accessible_groups(user):
        items = group.get("items") or []

        if not items:
            continue

        applications.append({
            "name": group["name"],
            "title": group["title"],
            "icon": group["icon"],
            "landing_route": _landing_route(items),
            "items": items,
        })

    return applications


@frappe.whitelist()
def get_application_navigation(application, silent=0):
    """
    Return navigation for one authorized application.

    Direct links keep the Nav Group row order; dropdowns are built
    by _build_navigation(). With silent=1, an application the user
    cannot open returns None instead of raising.
    """
    user = _require_logged_in_user()

    application = str(application or "").strip()

    if not application:
        frappe.throw(_("Application is required."))

    for group in _get_accessible_groups(user):
        if group["name"] == application:
            return _application_payload(group)

    if frappe.utils.cint(silent):
        return None

    frappe.throw(
        _("You do not have access to this application."),
        frappe.PermissionError,
    )


@frappe.whitelist()
def get_application_navigations():
    """Navigation for every application of the user, in one request.

    The launcher prefetches this so opening an app needs no round trip.
    """
    user = _require_logged_in_user()

    return {
        group["name"]: _application_payload(group)
        for group in _get_accessible_groups(user)
        if group.get("items")
    }


@frappe.whitelist()
def get_current_user_profile():
    """Return the current user's basic profile."""
    user = _require_logged_in_user()

    doc = frappe.get_doc("User", user)

    return {
        "name": doc.name,
        "full_name": doc.full_name or doc.name,
        "email": doc.email or "",
        "image": doc.user_image or "",
    }


@frappe.whitelist()
def get_haleel_launcher():
    """Render the launcher HTML for the current user."""
    user = _require_logged_in_user()

    return frappe.render_template(
        "haleel_design/templates/includes/haleel_launcher.html",
        {
            "data": get_applications(),
            "user_name": frappe.utils.get_fullname(user),
            "is_admin": user == "Administrator" or "System Manager" in frappe.get_roles(user),
        },
    )


def _route_target(route):
    """Map a Desk route to (item_type, destination)."""
    route_type = route[0].lower()

    if route_type in ("list", "form", "tree") and len(route) >= 2:
        return "doctype", route[1]

    if route_type == "query-report" and len(route) >= 2:
        return "report", route[1]

    return "page", route[0]


@frappe.whitelist()
def get_application_for_route(route):
    """
    Find the authorized application containing the current route.

    Supports DocType List/Form/Tree routes, Query Report routes and
    Page routes. Returns the same structure as
    get_application_navigation(), or None when no application of the
    user contains the route.
    """
    user = _require_logged_in_user()

    if isinstance(route, str):
        route = frappe.parse_json(route)

    if not isinstance(route, (list, tuple)) or not route:
        return None

    route = [str(part).strip() for part in route]
    item_type, destination = _route_target(route)

    for group in _get_accessible_groups(user):
        for item in group.get("items") or []:
            if (
                item.get("type") == item_type
                and item.get("destination") == destination
            ):
                return _application_payload(group)

    return None
