# Copyright (c) 2026, Haleel Technology and Contributors
# See license.txt

"""Changes to applications and app access are recorded (who changed what)."""

import frappe
from frappe.tests import IntegrationTestCase


class TestTrackChanges(IntegrationTestCase):
	def test_navigation_doctypes_keep_history(self):
		for doctype in ("Nav Group", "Nav Access"):
			with self.subTest(doctype=doctype):
				self.assertTrue(frappe.get_meta(doctype).track_changes)
