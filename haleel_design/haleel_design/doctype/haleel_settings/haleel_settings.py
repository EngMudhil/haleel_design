# Copyright (c) 2026, Haleel Technology and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document

from haleel_design.branding import clear_branding_cache, normalize_hex


class HaleelSettings(Document):
	def validate(self):
		for field in (
			"brand_color",
			"accent_color",
			"heading_color",
			"text_color",
			"navbar_text_color",
			"accent_text_color",
			"login_panel_text_color",
		):
			value = self.get(field)
			if not value:
				continue

			normalized = normalize_hex(value)
			if not normalized:
				frappe.throw(
					_("{0} must be a hex colour such as #123C46.").format(
						_(self.meta.get_label(field))
					)
				)
			self.set(field, normalized.upper())

		if self.brand_name:
			self.brand_name = self.brand_name.strip()

	def on_update(self):
		clear_branding_cache()

		# Frappe caches each user's page data (boot), which carries the
		# branding; drop it so everyone gets the new look on their next load.
		frappe.cache.delete_key("bootinfo")

		if self.login_page_sync:
			self.sync_login_page()

	def sync_login_page(self):
		"""Use the Haleel logo and name on Frappe's login page and App Logo.

		Website Settings' App Logo wins over Navbar Settings' in Frappe, so
		it is updated too, unless someone set a different logo there.
		"""
		previous = self.get_doc_before_save()
		previous_logo = previous.logo if previous else None

		if self.logo:
			frappe.db.set_single_value("Navbar Settings", "app_logo", self.logo)

			website_logo = frappe.db.get_single_value("Website Settings", "app_logo")
			if not website_logo or website_logo == previous_logo:
				frappe.db.set_single_value("Website Settings", "app_logo", self.logo)

		if self.brand_name:
			frappe.db.set_single_value("Website Settings", "app_name", self.brand_name)

		frappe.clear_cache()
