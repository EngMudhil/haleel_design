# Copyright (c) 2026, Haleel Technology and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document


class NavAccess(Document):
	def validate(self):
		self.remove_items_outside_their_group()

	def get_invalid_rows(self):
		"""Rows whose Nav Item is missing or is not a row of the selected Nav Group.

		Such rows never grant anything: access is matched against the
		group's own rows only.
		"""
		invalid = []

		for row in self.get("workspaces") or []:
			if not row.nav_item:
				continue

			parent = frappe.db.get_value("Nav Item", row.nav_item, "parent")

			if parent != row.nav_group:
				invalid.append(row)

		return invalid

	def remove_items_outside_their_group(self):
		invalid = self.get_invalid_rows()

		if not invalid:
			return

		for row in invalid:
			self.remove(row)

		frappe.msgprint(
			_("Removed {0} item(s) that do not belong to their selected group: {1}").format(
				len(invalid),
				", ".join(frappe.bold(f"{row.nav_group} / {row.nav_item}") for row in invalid),
			),
			title=_("Navigation access cleaned up"),
			indicator="orange",
		)
