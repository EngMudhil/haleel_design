import frappe


def execute():
	"""Remove the old "haleel-launcher" Desk page.

	The launcher is now rendered by the injected Haleel shell
	(public/js/haleel_launcher.js), so the standalone Page is unused.
	"""
	frappe.delete_doc_if_exists("Page", "haleel-launcher", force=True)
