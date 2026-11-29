
import frappe


no_cache = True


def get_context(context):
    """Prepare the authenticated Haleel Home page."""

    if frappe.session.user == "Guest":
        frappe.local.flags.redirect_location = (
            "/login?redirect-to=/home"
        )
        raise frappe.Redirect

    context.no_cache = 1
    context.title = "Haleel"
    context.user = frappe.session.user
    context.full_name = frappe.utils.get_fullname(
        frappe.session.user
    )

    # User profile information
    context.user_image = frappe.db.get_value(
        "User",
        frappe.session.user,
        "user_image"
    )

    return context
