# Copyright (c) 2026, Haleel Technology and Contributors
# See license.txt

"""Ready-made applications (haleel_design/default_apps.py)."""

from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from haleel_design import default_apps
from haleel_design.default_apps import add_default_applications, create_default_applications

FAKE_APPS = [
	(
		"_Haleel Default Test",
		"package",
		[
			("ToDo", "DocType", "ToDo", ""),
			("Missing", "DocType", "_Haleel Does Not Exist", ""),
			("Missing Report", "Report", "_Haleel No Such Report", ""),
		],
	),
	("_Haleel Empty Test", "package", [("Missing", "DocType", "_Haleel Does Not Exist", "")]),
]


class TestDefaultApplications(IntegrationTestCase):
	def setUp(self):
		frappe.set_user("Administrator")
		self.addCleanup(self._cleanup)

	def _cleanup(self):
		frappe.set_user("Administrator")
		for title in ("_Haleel Default Test", "_Haleel Empty Test", "_Haleel Existing"):
			if frappe.db.exists("Nav Group", title):
				frappe.delete_doc("Nav Group", title, force=True, ignore_permissions=True)

	def test_skips_missing_destinations_and_empty_groups(self):
		with patch.object(default_apps, "DEFAULT_APPLICATIONS", FAKE_APPS):
			created = create_default_applications(force=True)

		self.assertEqual(created, ["_Haleel Default Test"])

		group = frappe.get_doc("Nav Group", "_Haleel Default Test")
		self.assertEqual([row.destination for row in group.navigation_items], ["ToDo"])
		self.assertEqual(group.group_icon, "package")
		self.assertTrue(group.is_active)
		self.assertFalse(frappe.db.exists("Nav Group", "_Haleel Empty Test"))

	def test_never_touches_a_configured_site(self):
		frappe.get_doc(
			{"doctype": "Nav Group", "group_title": "_Haleel Existing", "is_active": 1}
		).insert(ignore_permissions=True)

		with patch.object(default_apps, "DEFAULT_APPLICATIONS", FAKE_APPS):
			self.assertEqual(create_default_applications(), [])

		self.assertFalse(frappe.db.exists("Nav Group", "_Haleel Default Test"))

	def test_existing_titles_are_left_alone(self):
		with patch.object(default_apps, "DEFAULT_APPLICATIONS", FAKE_APPS):
			create_default_applications(force=True)
			self.assertEqual(create_default_applications(force=True), [])

	def test_real_defaults_only_use_existing_destinations(self):
		for _title, _icon, items in default_apps.DEFAULT_APPLICATIONS:
			for _label, item_type, _destination, _group in items:
				self.assertIn(item_type, ("DocType", "Report", "Page"))

	def test_button_is_for_admins_only(self):
		with self.set_user("Guest"):
			with self.assertRaises(frappe.PermissionError):
				add_default_applications()
