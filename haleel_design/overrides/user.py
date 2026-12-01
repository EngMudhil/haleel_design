"""Limits on what users without System Manager can change for themselves.

Frappe lets every user edit their own User record, and its Settings
window offers desk switches (bulk actions, sidebars, timeline, ...) and
Session Defaults (default Company). In Haleel Design those are decided by
administrators: the Settings window shows other users only Profile, Email
and Appearance (public/js/haleel_profile.js), and the checks below keep
the values from being changed any other way (e.g. through the API).
"""

import frappe
from frappe import _
from frappe.core.doctype.session_default_settings import session_default_settings
from frappe.core.doctype.user.user import desk_properties


def _is_admin(user=None):
	user = user or frappe.session.user
	return user == "Administrator" or "System Manager" in frappe.get_roles(user)


def keep_admin_desk_settings(doc, method=None):
	"""User.validate: undo changes to desk settings made by non-admins.

	New users, installs, migrations and patches are left alone; so are
	changes made by Administrator or a System Manager (including Role
	desk settings being applied to users).
	"""
	if doc.is_new():
		return

	flags = frappe.flags
	if flags.in_install or flags.in_migrate or flags.in_patch or flags.in_import:
		return

	if _is_admin():
		return

	before = doc.get_doc_before_save()
	if not before:
		return

	changed = [field for field in desk_properties if doc.get(field) != before.get(field)]
	if not changed:
		return

	for field in changed:
		doc.set(field, before.get(field))

	frappe.msgprint(
		_("Only an administrator can change these settings: {0}").format(
			", ".join(_(doc.meta.get_label(field)) for field in changed)
		),
		title=_("Not changed"),
		indicator="orange",
	)


@frappe.whitelist()
def set_session_default_values(default_values):
	"""Session Defaults (e.g. default Company) are for administrators only."""
	if not _is_admin():
		frappe.throw(
			_("Only an administrator can change session defaults."),
			frappe.PermissionError,
		)

	return session_default_settings.set_session_default_values(default_values)
