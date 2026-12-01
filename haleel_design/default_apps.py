"""Ready-made applications (Nav Groups) for a new site.

Created once when Haleel is installed on a site that has no Nav Groups,
or from the launcher's empty state ("Add default applications", admins).
Never touches a site that already has applications.

Each item is skipped when its DocType / Report / Page does not exist, so a
site without ERPNext only gets the Frappe parts. Admins can edit, reorder,
hide or delete everything afterwards in Nav Group.
"""

import frappe
from frappe import _

# (title, Lucide icon, [(label, type, destination, show under dropdown)])
# Reports without a dropdown label go under "Reports" automatically.
DEFAULT_APPLICATIONS = [
	(
		"Selling",
		"shopping-cart",
		[
			("Sales Invoice", "DocType", "Sales Invoice", ""),
			("Sales Order", "DocType", "Sales Order", ""),
			("Quotation", "DocType", "Quotation", ""),
			("Delivery Note", "DocType", "Delivery Note", ""),
			("Customer", "DocType", "Customer", ""),
			("Payment Entry", "DocType", "Payment Entry", ""),
			("Customer Group", "DocType", "Customer Group", "Setup"),
			("Price List", "DocType", "Price List", "Setup"),
			("Sales Taxes Template", "DocType", "Sales Taxes and Charges Template", "Setup"),
			("Sales Register", "Report", "Sales Register", ""),
			("Item-wise Sales Register", "Report", "Item-wise Sales Register", ""),
			("Sales Analytics", "Report", "Sales Analytics", ""),
			("Accounts Receivable", "Report", "Accounts Receivable", ""),
			("Gross Profit", "Report", "Gross Profit", ""),
		],
	),
	(
		"Buying",
		"shopping-bag",
		[
			("Purchase Order", "DocType", "Purchase Order", ""),
			("Purchase Receipt", "DocType", "Purchase Receipt", ""),
			("Purchase Invoice", "DocType", "Purchase Invoice", ""),
			("Material Request", "DocType", "Material Request", ""),
			("Supplier", "DocType", "Supplier", ""),
			("Supplier Group", "DocType", "Supplier Group", "Setup"),
			("Purchase Register", "Report", "Purchase Register", ""),
			("Purchase Analytics", "Report", "Purchase Analytics", ""),
			("Accounts Payable", "Report", "Accounts Payable", ""),
		],
	),
	(
		"Stock",
		"package",
		[
			("Item", "DocType", "Item", ""),
			("Stock Entry", "DocType", "Stock Entry", ""),
			("Stock Reconciliation", "DocType", "Stock Reconciliation", ""),
			("Warehouse", "DocType", "Warehouse", ""),
			("Item Price", "DocType", "Item Price", ""),
			("Item Group", "DocType", "Item Group", "Setup"),
			("UOM", "DocType", "UOM", "Setup"),
			("Stock Balance", "Report", "Stock Balance", ""),
			("Stock Ledger", "Report", "Stock Ledger", ""),
			("Stock Projected Qty", "Report", "Stock Projected Qty", ""),
		],
	),
	(
		"Accounting",
		"calculator",
		[
			("Chart of Accounts", "DocType", "Account", ""),
			("Journal Entry", "DocType", "Journal Entry", ""),
			("Payment Entry", "DocType", "Payment Entry", ""),
			("Sales Invoice", "DocType", "Sales Invoice", ""),
			("Purchase Invoice", "DocType", "Purchase Invoice", ""),
			("Mode of Payment", "DocType", "Mode of Payment", "Setup"),
			("Cost Center", "DocType", "Cost Center", "Setup"),
			("Bank Account", "DocType", "Bank Account", "Setup"),
			("Fiscal Year", "DocType", "Fiscal Year", "Setup"),
			("General Ledger", "Report", "General Ledger", ""),
			("Trial Balance", "Report", "Trial Balance", ""),
			("Balance Sheet", "Report", "Balance Sheet", ""),
			("Profit and Loss", "Report", "Profit and Loss Statement", ""),
			("Cash Flow", "Report", "Cash Flow", ""),
			("Accounts Receivable", "Report", "Accounts Receivable", ""),
			("Accounts Payable", "Report", "Accounts Payable", ""),
		],
	),
	(
		"Point of Sale",
		"store",
		[
			("POS", "Page", "point-of-sale", ""),
			("POS Invoice", "DocType", "POS Invoice", ""),
			("Opening Entry", "DocType", "POS Opening Entry", ""),
			("Closing Entry", "DocType", "POS Closing Entry", ""),
			("POS Profile", "DocType", "POS Profile", "Setup"),
			("Mode of Payment", "DocType", "Mode of Payment", "Setup"),
		],
	),
	(
		"Settings",
		"settings",
		[
			("Users", "DocType", "User", ""),
			("Roles", "DocType", "Role", ""),
			("Company", "DocType", "Company", ""),
			("Applications", "DocType", "Nav Group", ""),
			("App Access", "DocType", "Nav Access", ""),
			("Haleel Settings", "DocType", "Haleel Settings", ""),
			("Data Import", "DocType", "Data Import", ""),
			("Print Format", "DocType", "Print Format", "More"),
			("Notification", "DocType", "Notification", "More"),
			("Email Account", "DocType", "Email Account", "More"),
			("System Settings", "DocType", "System Settings", "More"),
		],
	),
]

_EXISTS_IN = {"DocType": "DocType", "Report": "Report", "Page": "Page"}


def _destination_exists(item_type, destination):
	return bool(frappe.db.exists(_EXISTS_IN[item_type], destination))


def create_default_applications(force=False):
	"""Create the default Nav Groups.

	Skips everything if any Nav Group exists, unless `force`; even then,
	groups whose title is already taken are left alone. Returns the titles
	created.
	"""
	if not force and frappe.db.count("Nav Group"):
		return []

	created = []

	for title, icon, items in DEFAULT_APPLICATIONS:
		if frappe.db.exists("Nav Group", title):
			continue

		rows = [
			{
				"name1": label,
				"item_type": item_type,
				"destination": destination,
				"group_label": group_label,
				"is_visible": 1,
			}
			for label, item_type, destination, group_label in items
			if _destination_exists(item_type, destination)
		]

		# Without ERPNext, most groups end up empty: don't create them.
		if not rows:
			continue

		frappe.get_doc(
			{
				"doctype": "Nav Group",
				"group_title": title,
				"group_icon": icon,
				"is_active": 1,
				"navigation_items": rows,
			}
		).insert(ignore_permissions=True)

		created.append(title)

	return created


def after_install():
	"""hooks.after_install: a new site starts with ready-made applications."""
	try:
		create_default_applications()
	except Exception:
		# Never fail the app install over sample navigation.
		frappe.log_error(title="Haleel default applications could not be created")


@frappe.whitelist()
def add_default_applications():
	"""Launcher empty state > "Add default applications" (admins only)."""
	frappe.only_for("System Manager")

	created = create_default_applications(force=True)

	if not created:
		frappe.msgprint(_("The default applications already exist."))

	return created
