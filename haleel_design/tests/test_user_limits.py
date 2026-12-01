# Copyright (c) 2026, Haleel Technology and Contributors
# See license.txt

"""What users without System Manager can change for themselves
(haleel_design/overrides/user.py)."""

import frappe
from frappe.tests import IntegrationTestCase

from haleel_design.overrides.user import set_session_default_values

USER = "haleel_limits_user@example.com"


class TestUserLimits(IntegrationTestCase):
	def setUp(self):
		frappe.set_user("Administrator")

		if frappe.db.exists("User", USER):
			frappe.delete_doc("User", USER, force=True, ignore_permissions=True)

		user = frappe.get_doc(
			{
				"doctype": "User",
				"email": USER,
				"first_name": "Limits",
				"send_welcome_email": 0,
				"bulk_actions": 1,
			}
		).insert(ignore_permissions=True)
		user.add_roles("Desk User")

		self.addCleanup(self._cleanup)

	def _cleanup(self):
		frappe.set_user("Administrator")
		if frappe.db.exists("User", USER):
			frappe.delete_doc("User", USER, force=True, ignore_permissions=True)

	def test_user_cannot_change_admin_desk_settings(self):
		with self.set_user(USER):
			doc = frappe.get_doc("User", USER)
			doc.bulk_actions = 0
			doc.first_name = "Changed"
			doc.save()

		doc = frappe.get_doc("User", USER)
		self.assertEqual(doc.bulk_actions, 1, "desk setting must be kept")
		self.assertEqual(doc.first_name, "Changed", "own profile fields still save")

	def test_admin_can_change_desk_settings(self):
		doc = frappe.get_doc("User", USER)
		doc.bulk_actions = 0
		doc.save()

		self.assertEqual(frappe.db.get_value("User", USER, "bulk_actions"), 0)

	def test_session_defaults_are_admin_only(self):
		with self.set_user(USER):
			with self.assertRaises(frappe.PermissionError):
				set_session_default_values({})

		self.assertEqual(set_session_default_values({}), "success")

	def test_override_is_registered(self):
		overrides = frappe.get_hooks("override_whitelisted_methods")
		key = "frappe.core.doctype.session_default_settings.session_default_settings.set_session_default_values"

		self.assertEqual(
			overrides.get(key), ["haleel_design.overrides.user.set_session_default_values"]
		)
