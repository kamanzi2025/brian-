# AutoParts Manager — Testing Checklist

Built from the actual code (routes in `src/App.jsx`, every page, component, hook, util, Dexie/Supabase sync, SQL schema and migrations v2–v7).

**Legend**
- `(NEW)` = part of the current **uncommitted** work on branch `glass-design`: part number / description display, search by part number, CSV import, expense (fixed monthly) formula fix, glass design, password reset, sidebar.
- `(CHECK: reason)` = looks unfinished, broken or suspicious in the code. Test these first.
- `[file]` at the end of a heading = where the code lives.
- Tick a box when the result is correct. Write the bug down when it is not.

**Money rules used below (from the code)**
- Sale: `subtotal = Σ qty × unit price`, `VAT = 18% × subtotal` (only if "Include VAT"), `total = subtotal + VAT`.
- Revenue in reports and on the Dashboard = sale **subtotal** (VAT is excluded).
- COGS = `qty × cost_price saved on the sale line` (falls back to the product's current cost if that is 0).
- Gross profit = revenue − COGS. Net profit = gross profit − one-off expenses − fixed monthly expenses.

---

## 0. Setup before testing

Create this data first (use a **test copy / test Supabase project** if you can; do not use live data).

- [ ] Product A: "Brake pads front" — part number `BP-100`, description "Ceramic, Toyota Corolla 2010–2018", cost 5,000, retail 8,000, wholesale 7,000, warehouse 20, store 10, reorder level 5
- [ ] Product B: "Oil filter" — part number `OF-200`, retail 3,000, wholesale 2,500, cost 1,500, store 10
- [ ] Product C: "Oil filter" (**same name as B**) — part number `OF-201`, retail 3,500, wholesale 3,000, cost 1,800, store 10
- [ ] Product D: "Wiper blade" — **no part number**, store 3, reorder level 5 (low stock). The form now refuses a new product without a part number, so use an existing old product, or restore it from a backup JSON where `sku` is empty
- [ ] Product E: "Spark plug" — part number `SP-9`, OEM number `90919-01253`, makes "Toyota, Honda", models "Corolla", years 2010–2020, warehouse 15, store 0 (warehouse only)
- [ ] Product F: very long name (80+ characters) with a long part number (30+ characters)
- [ ] Product G: stock 0 in store and warehouse (out of stock)
- [ ] Customer 1: "John Test", phone, credit limit 20,000
- [ ] Customer 2: "Mary Test", no phone, credit limit 0
- [ ] Supplier 1: "China Parts Ltd" with phone, email, payment terms
- [ ] Fixed monthly expenses: Rent 100,000, Salaries 200,000, start month = 3 months ago, no end month
- [ ] One one-off expense in category "Rent" in a month inside that range (to test the "logged amount replaces fixed amount" rule)
- [ ] One one-off expense in category "Fuel" dated today
- [ ] Sales on different dates. The app always dates a new sale **today** (no date field). To get other dates: change the device date for a moment, or import a backup JSON with edited dates. Need: today, yesterday, last month, and last year (CHECK: sales and purchases have no date picker, so back-dated entries are impossible in the app)
- [ ] At least one sale of each payment method (Cash, Mobile Money, On Credit), one with VAT and one without
- [ ] A CSV file for import: some matching rows, one unknown name, one duplicate-name row without id, one row reusing an existing part number
- [ ] Two devices (phone + laptop) both signed in with the same account

---

## 1. Login & access

### Sign in / out [src/pages/Login.jsx, src/hooks/useAuth.jsx, src/App.jsx]
- [ ] Open the app signed out → only the Login screen is shown, no app data visible
- [ ] Sign in with correct email + password → lands on Dashboard
- [ ] Wrong password → red error message from Supabase, stays on Login
- [ ] Empty email or password → browser blocks submit (both fields are required)
- [ ] Invalid email format → browser blocks submit
- [ ] While signing in, button shows "Signing in…" and is disabled (no double submit)
- [ ] Password field hides the characters
- [ ] Reload the page while signed in → stays signed in (spinner first, then the app)
- [ ] Sign out (Dashboard top-right button) → back to Login; reload → still signed out
- [ ] After sign out, open a deep link like `#/sales` → shows Login, not the page
- [ ] Sign in again as the same user → data is still there (local IndexedDB is not wiped on sign out) (CHECK: sign out leaves all business data in the browser; anyone using the same browser profile can see it after the next login)
- [ ] "Sign out" exists only on the Dashboard (Layout `action`); check it is not reachable from More / sidebar (CHECK: on other screens and the sidebar there is no sign-out button)
- [ ] If the app has no Supabase keys ("local mode"): it opens straight into the app as "local@device" (CHECK: in local mode Sign out sets session to null, but `signIn` does not set the session, so signing back in does nothing until a reload)

### Forgot / reset password (NEW) [src/pages/Login.jsx, src/pages/ResetPassword.jsx, src/hooks/useAuth.jsx]
- [ ] "Forgot password?" → form shows only the email field; button says "Send Reset Link"
- [ ] Enter a registered email → shows "Link sent to email"; button changes to "Resend Link"
- [ ] Enter an unregistered email → shows exactly the same "Link sent to email" (no hint whether the email exists)
- [ ] "Back to Sign In" returns to the sign-in form and clears messages
- [ ] Open the link from the email → lands on "Set a new password" (not inside the app)
- [ ] Password shorter than 6 characters → "Password must be at least 6 characters."
- [ ] Two different passwords → "Passwords do not match."
- [ ] Valid new password → goes straight into the app; then sign out and sign in with the new password works
- [ ] Old password no longer works
- [ ] Reset link opened a second time / expired → error shown, no crash
- [ ] Redirect URL of the reset email points to the live site, not localhost (CHECK: `redirectTo` is built from `window.location.origin` + `BASE_URL`; the URL must also be allowed in Supabase Auth settings)

### Roles & permissions [src/hooks/useAuth.jsx, supabase_schema.sql]
- [ ] There are no roles: every signed-in user sees every screen (Sales, Purchases, Reports, Backup). Confirm this is acceptable for your staff (CHECK: no owner/staff split — a salesperson login can see profit, supplier balances, export all data)
- [ ] There is no sign-up screen; new users can only be created in Supabase
- [ ] Not signed in: Supabase data cannot be read (RLS "authenticated" policy) — test with a signed-out request to the REST API
- [ ] Any signed-in account can read/write all rows of all tables (RLS has no per-user filter) (CHECK: policies are `auth.role() = 'authenticated'` only; fine for one shop, unsafe if a second shop ever uses the same project)

Done: 0 / 28

---

## 2. Dashboard

### Header, hero and cards [src/pages/Home.jsx, src/components/StatCard.jsx, src/hooks/useCountUp.js]
- [ ] (NEW) Hero "Today's Sales" = sum of today's non-voided sale **subtotals** (VAT excluded)
- [ ] (NEW) Hero number animates up from 0 and lands exactly on the right amount (no rounding drift)
- [ ] (NEW) "vs yesterday (X) · excl. VAT" shows yesterday's revenue; the % badge shows ▲ green-ish/▼ when yesterday > 0
- [ ] (NEW) When yesterday = 0 the % badge is hidden (no "Infinity%" / "NaN%")
- [ ] Void today's sale → hero goes down by that sale's subtotal immediately
- [ ] Cancelled/voided sales are never counted
- [ ] A sale made late evening / just after midnight lands on the correct "today" (CHECK: sale dates use the UTC date (`toISOString`), so in Kigali (UTC+2) a sale between 00:00 and 02:00 is dated yesterday and shows on yesterday's hero)
- [ ] Card "Gross Margin" = (revenue − COGS) / revenue over the last 30 days; "—" when there are no sales
- [ ] Gross Margin uses unit price × qty (before VAT) — compare with Reports → P&L for the same period (should match for a 30-day custom range)
- [ ] Card "Receivables" = sum of customers who owe money (negative balances/credit are ignored); orange when > 0; tap → opens Reports (CHECK: tapping Receivables opens Reports, but Reports no longer has an AR/Aging tab — user lands on the P&L page, not the list of debtors)
- [ ] Card "Store Stock" = total units in store; tap → Inventory
- [ ] Card "Warehouse" = total units in warehouse; tap → Inventory
- [ ] Numbers update live after a sale, purchase, transfer or void without reloading
- [ ] Large amounts (e.g. 12,345,678.90) wrap/fit on a phone and are not cut off

### Alerts [src/pages/Home.jsx]
- [ ] Yellow "N change(s) not yet synced" banner appears after saving while offline, and disappears after sync
- [ ] If the last sync failed, the banner also shows "Sync error: …"
- [ ] Banner counts only the main tables (CHECK: `supplier_tabs` and `fixed_expense_config` are missing from the banner's table list, so unsynced changes there are not counted)
- [ ] "N products running low" box lists the 3 most urgent (lowest ratio of stock to reorder level) with "X left (reorder at Y)"
- [ ] "+N more — tap to view" appears when more than 3; tapping opens Inventory
- [ ] Products with reorder level 0 never appear in the low-stock alert
- [ ] A product exactly at its reorder level counts as low (≤)
- [ ] Alert disappears when no product is low

### Shortcuts and counters [src/pages/Home.jsx]
- [ ] Quick action "New Sale" → New Sale screen
- [ ] Quick action "New Quotation" → New Quotation screen
- [ ] Quick action "New Purchase" → New Purchase screen
- [ ] Quick action "Add Expense" → Add Expense screen
- [ ] Counter "Products" → Inventory; shows the real number of products
- [ ] Counter "Customers" → Customers; shows the real number
- [ ] Counter "Sales" → Sales list; number = all sales ever (CHECK: counts voided sales too, while the Sales list hides voided ones, so the two numbers differ)
- [ ] While loading, counters show "…" not 0

Done: 0 / 30

---

## 3. New Sale

### Customer, salesman, delivery [src/pages/NewSale.jsx, src/components/SearchModal.jsx]
- [ ] Default is "Walk-in customer — tap to assign →"; sale can be completed without a customer for Cash / Mobile Money
- [ ] Tap it → customer picker opens with the search box focused
- [ ] Search customer by name and by phone; partial text and different upper/lower case work
- [ ] Picker shows "Owes: X" in yellow for customers with a balance
- [ ] Picking a customer shows name + phone and a "Remove" link; Remove goes back to walk-in
- [ ] Tap outside the picker or ✕ → closes without choosing
- [ ] "Salesman Name" text is saved with the sale and appears on the invoice
- [ ] "Delivery Address" is optional; blank means collected; saved text appears on the invoice

### Price type (retail / wholesale) [src/pages/NewSale.jsx]
- [ ] Default is Retail; added items use the product's retail price
- [ ] Switch to Wholesale → every item that was **not** hand-edited changes to its wholesale price
- [ ] Switch back to Retail → prices go back
- [ ] A hand-edited price stays when you switch the price type
- [ ] A product with wholesale price 0 / empty shows 0.00 in wholesale mode (CHECK: ProductForm falls back to retail when wholesale is empty, but older products may have wholesale 0 → free items in wholesale mode)
- [ ] The line shows "Retail: X · Wholesale: Y" under the product

### VAT toggle [src/pages/NewSale.jsx]
- [ ] Default is "Include VAT — 18% added to total"
- [ ] Items 10 × 1,000 with VAT → Subtotal 10,000.00, VAT (18%) 1,800.00, Total 11,800.00
- [ ] Switch to "No VAT" → VAT line disappears, Total = 10,000.00
- [ ] Saved sale with VAT shows the same VAT on Sale detail, invoice and Reports "VAT Collected"
- [ ] Saved "No VAT" sale shows no VAT line anywhere and has `vat_amount` 0
- [ ] Rounding: 3 × 333.33 with VAT → total is shown with 2 decimals and Sale detail shows the same total (CHECK: VAT is not rounded before saving, so the saved number can have more than 2 decimals; Supabase column is NUMERIC(12,2), so the server may round differently from the phone)

### Adding products and part number display [src/pages/NewSale.jsx, src/components/ProductInfo.jsx, src/utils/productInfo.js]
- [ ] "+ Add Product" opens the product picker
- [ ] (NEW) Picker rows show name, part number (grey box), description, "Fits: makes · models · years", retail price, "N store · N wh."
- [ ] (NEW) Product without a part number shows italic "No part number"
- [ ] (NEW) Product with OEM number shows "OEM: …" next to the part number
- [ ] (NEW) Search "BP-100" finds "Brake pads front"
- [ ] (NEW) Search by part of the part number ("BP-") works; lower case "bp-100" works
- [ ] (NEW) Search by OEM number finds the product
- [ ] (NEW) Search by words in the description ("ceramic") finds the product
- [ ] (NEW) Two products named "Oil filter" appear as two rows and are told apart by part number
- [ ] Search for something that does not exist → "No products found. Add some from the Inventory page."
- [ ] Inactive products are hidden from the picker (CHECK: ProductForm says "Inactive products are hidden from the sales screen", but NewSale loads every product, so deactivated products can still be sold)
- [ ] Out-of-stock products can still be added to the cart (then blocked by the stock check)
- [ ] Adding the same product twice increases its quantity by 1 instead of adding a second line
- [ ] Adding "Oil filter" B and "Oil filter" C gives two separate lines (different ids)
- [ ] After choosing a product the picker closes

### Quantity stepper and price [src/pages/NewSale.jsx]
- [ ] "+" increases and "−" decreases quantity; "−" stops at 1
- [ ] Typing a quantity works; typing 0, empty or text becomes 1
- [ ] Typing 2.5 becomes 2 (whole numbers only)
- [ ] Line total = qty × unit price and the order total updates immediately
- [ ] Edit the unit price → field turns amber, a "Reset to retail/wholesale price (X)" link appears
- [ ] Tap "Reset to … price" → price returns to the mode price and the amber style goes away
- [ ] Price lower than cost price is allowed (no warning) — confirm it is what you want (CHECK: no warning when selling below cost)
- [ ] Empty price field → line total 0.00; try to confirm → sale saved with 0 total? (CHECK: nothing blocks a 0 or empty price; edited prices are stored as text strings, e.g. "1200", in `sale_items.unit_price`)
- [ ] Negative price typed by keyboard → check total (CHECK: `min="0"` is only a hint; negative typed values are accepted and give a negative total)
- [ ] Remove (×) deletes only that line and updates the totals

### Stock checks [src/pages/NewSale.jsx, src/db/operations.js]
- [ ] Line shows "N in store" in grey when enough stock
- [ ] Quantity above store stock → line turns red, "Only N in store — transfer from warehouse first"
- [ ] Red warning "Some items exceed store stock. Go to More → Stock Transfer…" appears and "Confirm Sale" is disabled
- [ ] Product with stock only in the warehouse (Product E) cannot be sold until transferred
- [ ] Product with 0 stock cannot be sold
- [ ] Exactly the available quantity can be sold (stock goes to 0)
- [ ] Two devices both selling the last unit while offline (CHECK: on sync the whole product row is overwritten (last write wins), so stock can end up wrong or negative; test with phone + laptop offline)
- [ ] Stock check happens again in the database at save (change stock in another tab, then confirm → error message with product name)

### Payment method [src/pages/NewSale.jsx]
- [ ] Three buttons: Cash, Mobile Money, On Credit; Cash is the default
- [ ] Cash sale: stock goes down, customer balance unchanged
- [ ] Mobile Money sale: same as cash; label shows "Mobile Money" in lists
- [ ] Choosing On Credit with no customer opens the customer picker automatically
- [ ] On Credit without a customer → yellow warning, and "Confirm" shows the error "Select a customer for a credit sale."
- [ ] On Credit with customer → customer balance goes up by the sale **total (incl. VAT)**
- [ ] Customer with a credit limit: if balance + total > limit a red warning appears (limit and current balance shown)
- [ ] The credit-limit warning does not block the sale (CHECK: it only warns; staff can exceed the limit)
- [ ] Customer with credit limit 0 → no warning (0 means "no limit")
- [ ] Switching from Credit to Cash after choosing a customer keeps the customer but does not add debt

### Completing the sale [src/pages/NewSale.jsx, src/db/operations.js]
- [ ] Empty cart → "Confirm Sale" is disabled
- [ ] Press Confirm → "Saving…", then goes to the Dashboard (and Today's Sales goes up)
- [ ] Double-tap on Confirm creates only one sale
- [ ] The new sale appears in Sales list with the right customer, date, method, total
- [ ] Store stock of each product went down by the quantity sold
- [ ] A stock movement of type "sale" is written for each line (check in an export or Supabase `stock_movements`)
- [ ] The sale line stores the product's cost price at that moment (change the product cost afterwards; old sale profit must not change)
- [ ] Sale is dated today and has status "completed"
- [ ] Leaving the New Sale screen with items in the cart loses the cart (no draft saved) — confirm it is acceptable (CHECK: no "are you sure" when going back with items in the cart; also an automatic app reload for an update would wipe the cart)
- [ ] Customer-less VAT sale → invoice shows "Walk-in"
- [ ] Sale with 10+ different lines saves and scrolls correctly

Done: 0 / 74

---

## 4. Sales history & sale detail

### Sales list [src/pages/SalesList.jsx, src/components/DateRangeFilter.jsx]
- [ ] Opens with the last 30 days selected, newest first
- [ ] Preset "Today" shows only today's sales
- [ ] Preset "This week" starts on Monday
- [ ] Preset "This month" starts on the 1st
- [ ] Preset "Last 30d" works; the active preset pill is highlighted
- [ ] Manual From / To dates: To cannot be before From and From cannot be after To
- [ ] Preset boundaries are right around midnight (CHECK: presets use `toISOString()` (UTC), so on the 1st of the month before 02:00 "This month" can start on the previous day)
- [ ] Search box filters by customer name (case-insensitive); typing "walk" finds walk-in sales
- [ ] Search by product name or part number finds nothing (CHECK: Sales search only matches the customer name; you cannot find a sale by part number or product)
- [ ] Filter pills All / Cash / Mobile Money / Credit show only that payment method
- [ ] Blue summary shows "N sales" and the total of the filtered list (total includes VAT)
- [ ] Each row: customer (or Walk-in), date, payment method, total, "incl. VAT X" when VAT > 0
- [ ] Voided sales are not in the list (CHECK: voided sales are filtered out completely, so you cannot browse them; only reachable by a direct link)
- [ ] Empty period → "No sales match your filters."
- [ ] Tap a row → Sale detail
- [ ] Back arrow returns to the list with the same filters (CHECK: filters reset when you come back, since they are local state)

### Sale detail [src/pages/SaleDetail.jsx]
- [ ] Shows customer, date, payment method, status, and the sale id
- [ ] (NEW) Each line shows name, part number, description, fitment and "qty × price", line total
- [ ] (NEW) Product with no part number shows "No part number"
- [ ] Items sold from a product that was deleted later show "Unknown product" without crashing
- [ ] Subtotal, VAT (18%) (only if VAT > 0) and Total match what New Sale showed
- [ ] Salesman name and delivery address are saved with the sale (CHECK: not shown on this screen, only on the invoice)
- [ ] Opening a sale id that does not exist → stays on "Loading…" forever (CHECK: no "Sale not found" message)

### Void [src/components/VoidModal.jsx, src/db/operations.js]
- [ ] "Void Sale" button shows only on non-voided sales
- [ ] Modal needs a reason of at least 3 characters; shorter text shows "Reason must be at least 3 characters." and the button stays disabled
- [ ] Cancel / × closes the modal and changes nothing
- [ ] "Yes, Void Sale" → stock goes back to the **store** for every line; sale marked VOIDED with reason and date
- [ ] Voiding a credit sale reduces the customer's balance by the sale total (never below 0)
- [ ] If the customer already paid part of the debt before the void, the balance after the void is still correct (CHECK: balance is clamped to 0, so voiding after a payment can hide the customer's credit)
- [ ] Voided sale disappears from Today's Sales, Reports, Gross margin
- [ ] Voiding the same sale twice is impossible (button gone; code also blocks it)
- [ ] After voiding you are sent back to the Sales list
- [ ] Voided banner "VOIDED / Reason / date" is shown when you open the sale by link
- [ ] Void shows a "void_reversal" stock movement
- [ ] Voiding a sale of a product that was deleted → no crash (CHECK: stock add for a missing product silently does nothing)

### Refund / edit [src/pages/NewReturn.jsx]
- [ ] There is no "edit sale" feature (confirm: a wrong sale can only be voided and re-entered)
- [ ] Refunds are done through Returns (see section 12)

Done: 0 / 37

---

## 5. Customers & credit

### Customer list and form [src/pages/Customers.jsx]
- [ ] List sorted by name; each row shows name, phone, and "Owes X" (yellow) or "Credit X" (green)
- [ ] "+ Add" opens "New Customer" form: Name *, Phone, Credit limit
- [ ] Save with empty name → nothing happens (CHECK: no error message, the button silently does nothing)
- [ ] Save a valid customer → appears in the list; form closes
- [ ] Tap a customer → "Edit Customer" with current values; changing the name/phone/limit saves
- [ ] Editing a customer does not change their balance
- [ ] Credit limit accepts decimals; empty = 0 (no limit)
- [ ] Cancel closes the form without saving
- [ ] Two customers with the same name are allowed (check both appear and can be told apart by phone)
- [ ] Very long name does not break the row layout
- [ ] No delete button for customers (CHECK: customers cannot be deleted or searched; list has no search box)
- [ ] Customer list shows nothing about their sales history

### Balances and paying off credit [src/pages/RecordPayment.jsx, src/db/operations.js]
- [ ] Credit sale 5,900 for John → John "Owes 5,900.00" in Customers, picker and Dashboard "Receivables"
- [ ] More → Record Payment → "↓ Received from Customer" is the default
- [ ] Pick customer → shows "Balance owed: X" (or "Credit: X" in green if negative)
- [ ] "Use full balance (X)" link fills the amount
- [ ] Pay part (2,000) → balance becomes 3,900; payment appears in Payment History as "+2,000.00" green
- [ ] Pay the remaining → balance 0.00, customer row shows no "Owes"
- [ ] Pay more than owed → amber note "only owes X. The extra Y will be kept as credit" and customer balance goes negative → row shows green "Credit Y"
- [ ] A customer with credit: next credit sale is added on top of the negative balance (credit used up first) — check numbers
- [ ] Amount empty or 0 → "Enter a valid amount."
- [ ] No customer selected → "Select a customer."
- [ ] Method buttons Cash / Mobile Money / AliPay / Bank Transfer all save
- [ ] Date picker defaults to today and can be set to a past date; payment appears under that date
- [ ] Note field is saved and shown in Payment History
- [ ] Payment stores the customer id (needs migration v5 applied on Supabase)
- [ ] After saving you are sent to the More page (not back to the customer)
- [ ] Payment cannot be edited or deleted from the app (CHECK: the database has a `deleted` flag for soft delete (migration v6) and reports ignore deleted payments, but there is no button to delete or edit a payment)
- [ ] Payments are not linked to a specific sale: no per-sale "paid / unpaid" status (CHECK: `related_sale_id` is never set; you only see a total balance per customer)

### Credit limit and returns [src/pages/NewSale.jsx, src/db/operations.js]
- [ ] Credit limit warning appears on the sale screen when balance + new total > limit
- [ ] Customer with a negative balance (credit) never triggers the limit warning
- [ ] Return of a credit sale reduces the customer's balance by the return total (never below 0)

Done: 0 / 32

---

## 6. Inventory / Products

### Product list [src/pages/Products.jsx]
- [ ] Opens sorted by name; header shows "Import", "Transfer", "+ Add" buttons
- [ ] Header buttons are readable (CHECK: Import / Transfer / + Add use white text on a light glass header (`text-white bg-white/20`); they may be nearly invisible)
- [ ] Filter pills "All (N)" and "Low / Out (N)" show the right counts
- [ ] "Low / Out" lists products with reorder level > 0 and total stock ≤ reorder level (CHECK: a product with stock 0 and reorder level 0 is "Out of stock" on its badge, but is **not** in the Low / Out filter)
- [ ] Cards view: name, part number box, OEM, description, "Fits", category, stock badge, Cost / Wholesale / Retail, Store and Warehouse units, cost value and wholesale value
- [ ] (NEW) Part number shown in a grey monospace box; "No part number" in italic for old products
- [ ] Badge: "Out of stock" (red) at 0, "Low stock" (yellow) at/below reorder, "N in stock" (green) otherwise
- [ ] Table view: Date, Item Details, Part No., Cost, Sell Price, Total Value; footer totals
- [ ] Table "Date" column = last updated date, not created date (CHECK: column is labelled "Date" but shows `updated_at`)
- [ ] Table "Total Value" uses **wholesale** price × qty; the blue note under the table says so
- [ ] Table "Part No." falls back to OEM number, then "—" (CHECK: a product without part number but with an OEM number shows the OEM number under "Part No.")
- [ ] Table name is cut at 140px; long names are cut off (no tooltip) — check on phone
- [ ] Footer totals follow the filtered/searched list
- [ ] Cards ↔ Table toggle keeps the search and filter
- [ ] Tap a card/row → Edit Product
- [ ] Loading state shows "Loading…"; empty state "No products yet. Tap Add to create one."; no result "No products match your search."

### Search [src/pages/Products.jsx]
- [ ] (NEW) Search by part number: "BP-100" finds Brake pads
- [ ] (NEW) Search by part of the part number; case-insensitive
- [ ] (NEW) Search by OEM number
- [ ] (NEW) Search by description text
- [ ] Search by name and by category
- [ ] Search with the "Low / Out" filter on combines both
- [ ] Search for a name with extra spaces at the end ("Oil filter ") (CHECK: query is not trimmed, so a trailing space can hide results)
- [ ] Clearing the search shows all products again

### Add product [src/pages/ProductForm.jsx]
- [ ] "+ Add" opens "Add Product" with the name field focused; no "Active" toggle on new products
- [ ] Empty name → "Product name is required."
- [ ] (NEW) Empty part number on a **new** product → "Part number is required."; the label shows a red *
- [ ] Spaces only in the part number counts as empty
- [ ] Valid product saves and returns to the list; stock fields saved
- [ ] Defaults: warehouse 0, store 0, reorder level 5, warranty 0
- [ ] Category: pick from the suggestions (Engine Parts … Other) or type a new one
- [ ] Supplier dropdown lists suppliers; "— None —" allowed
- [ ] Wholesale left empty → saved as the retail price
- [ ] Cost / retail empty → saved as 0
- [ ] Negative stock or price typed → check what is saved (CHECK: only `min="0"` hints; typed negative numbers are accepted)
- [ ] Decimal in a stock field (2.7) → saved as 2
- [ ] Year From/To: accepts 1960–2050 hints only; year_from > year_to is accepted (CHECK: no check that the years make sense)
- [ ] Barcode saved (and not used anywhere else)
- [ ] Two products with the same name are allowed
- [ ] Two products with the **same part number** are allowed in the form (CHECK: no duplicate part-number check here; CSV import does warn about duplicates, this form does not)
- [ ] Very long name / part number / description wraps and does not break the list
- [ ] New product with opening stock does not create a stock movement (CHECK: stock typed into the form is not logged in `stock_movements`)

### Edit product [src/pages/ProductForm.jsx]
- [ ] Opens with all fields filled (including description, OEM, fitment)
- [ ] (NEW) Product that **already has** a part number: clearing it → "Part number is required."
- [ ] (NEW) Old product **without** a part number can be saved without one
- [ ] "Active" toggle switches on/off and saves
- [ ] Change prices → Sales already made keep their old prices; new sales use the new price
- [ ] Change cost → old sales keep old profit; new sales use the new cost
- [ ] Change store/warehouse quantity here → stock changes (CHECK: no stock movement logged, so the audit trail does not explain the change)
- [ ] Saving updates `updated_at`; the product syncs to the other device
- [ ] Opening an edit link for an id that does not exist → blank form that would create a new product with that id (CHECK: no "not found" screen)

### Delete [src/pages/ProductForm.jsx]
- [ ] "Delete this product" asks "Delete this product? This cannot be undone."; Cancel keeps it
- [ ] OK removes it from the list
- [ ] Deleted product reappears after the next sync from the server (CHECK: delete is a hard delete in the local database only; sync cannot send deletes, so the product comes back from Supabase and stays on the other device)
- [ ] Old sales / purchases of a deleted product show "Unknown product"
- [ ] Deleting a product that has stock or sales history gives no extra warning (CHECK)

### Stock adjustment and transfer [src/pages/StockTransfer.jsx, src/db/operations.js]
- [ ] No separate "stock adjustment" screen exists: the only ways to change stock are the product form, purchases, sales/returns and transfer (CHECK: no adjustment with a reason / audit)
- [ ] Transfer: only products with warehouse stock are listed; search by name or part number
- [ ] Picker shows "N wh." and "N store"; selected product shows warehouse and store boxes
- [ ] Quantity stepper cannot go below 1 or above warehouse stock; typed numbers are clamped
- [ ] Transfer 5 → warehouse −5, store +5, total unchanged; success message "Transfer complete — stock updated."
- [ ] Note (optional) is saved on the movement
- [ ] Button disabled when warehouse is 0
- [ ] Two stock movements (transfer_out and transfer_in) are written
- [ ] There is no store → warehouse transfer (CHECK: one-way only; mistakes can only be fixed by editing the product)
- [ ] Transfer screen shows "SKU:" and not "Part number" label (CHECK: wording inconsistent with the new "Part number" naming; description/OEM are not searchable here)

### Import part numbers from CSV (NEW) [src/components/ProductImportModal.jsx, src/utils/productImport.js]
- [ ] (NEW) "Import" opens "Import part numbers" with explanation and "Download template (all N products)"
- [ ] (NEW) Template downloads as `product-part-numbers-template.csv` with columns: id, product name, part number, description, retail price (info only)
- [ ] (NEW) Template has one row per product, sorted by name, current part number and description filled in
- [ ] (NEW) Template opens in Excel with accents/characters correct (UTF-8 BOM)
- [ ] (NEW) Choose the filled-in CSV → preview with colored counters (will update / no change / needs manual review / not matched / skipped)
- [ ] (NEW) Each preview row shows "Row N · product name", a status badge, the reason, and old part number struck through → new one
- [ ] (NEW) Row matched by `id` → updates that product even when two products share the name
- [ ] (NEW) Row with id but a different name → "Needs manual review: ID belongs to X, not Y"
- [ ] (NEW) Row with an unknown id → "Not matched: ID not found"
- [ ] (NEW) Row without id and a name shared by 2+ products → "Needs manual review" and lists candidates (name, part number, retail price, id)
- [ ] (NEW) Row with unknown name → "Not matched: No product with this name"
- [ ] (NEW) Row with a part number already used by another product → "Needs manual review: Part number already used by X"
- [ ] (NEW) Same product twice in the file → second row "Same product as row N"
- [ ] (NEW) Row with no part number and no description → "Skipped"
- [ ] (NEW) Row identical to existing data → "No change"
- [ ] (NEW) Blank cells never erase an existing part number/description
- [ ] (NEW) Matching by name ignores upper/lower case and extra spaces
- [ ] (NEW) Semicolon-separated CSV (some Excel locales) works; quoted cells with commas and quotes work; Windows line endings work
- [ ] (NEW) `.xlsx` / `.xls` file → message "Excel files must be saved as CSV first…"
- [ ] (NEW) Empty file → "The file is empty."; file without name/id column → "Missing a "product name" (or "id") column…"; no part number/description column → "nothing to update"
- [ ] (NEW) Button "Update N products" is disabled when nothing will update
- [ ] (NEW) Update → green "✓ N products updated." and a list of rows not imported with reasons
- [ ] (NEW) After import the Inventory list shows the new part numbers and descriptions; prices and stock are unchanged
- [ ] (NEW) Imported changes sync to the other device (needs migration v7 `products.description` in Supabase) (CHECK: if migration v7 is not applied, every product push fails and products stop syncing)
- [ ] (NEW) Choose another file after a preview replaces the preview; closing the modal discards the plan
- [ ] (NEW) Large file (500+ rows) previews without freezing the phone
- [ ] (NEW) Import does not require every product to have a part number afterwards (old rows may stay empty)

Done: 0 / 93

---

## 7. Purchases / Suppliers

### New purchase [src/pages/NewPurchase.jsx, src/db/operations.js]
- [ ] Save is disabled until a supplier and at least one item are chosen; errors "Select a supplier." / "Add at least one item."
- [ ] Supplier picker searches name and phone, shows "Balance: X" when owed
- [ ] If the supplier has an open purchase tab a blue "Open tab: since DATE" chip appears; saved purchase is attached to that tab
- [ ] Product picker searches name and SKU only (CHECK: description and OEM are not searched, and rows show "SKU:" with no description or fitment — not updated for the new part-number display)
- [ ] Adding the same product twice increases quantity
- [ ] Unit cost defaults to the product's cost price; editing it works
- [ ] "Freight / item" and "Tax / item" fields add to each unit's cost
- [ ] Line box shows "Cost: X + Y freight + Z tax" and the line subtotal
- [ ] Order total = Σ qty × (unit cost + freight + tax) + "Sea Freight / Shipping (overall)"
- [ ] After editing a unit cost by typing, the **Items subtotal and Total are still right** (CHECK: after typing, unit cost becomes a text string, and `baseCost + lineFreight + lineTax` then joins text ("12"+0+0 = "1200") — total can be 100× too big while the line subtotal looks right; the same wrong total is saved)
- [ ] RMB switch: enter prices in ¥ and a rate (default 190); local cost = ¥ × rate; summary "1 ¥ = X"
- [ ] RMB total and exchange rate saved on the purchase
- [ ] Rate 0 or empty in RMB mode → costs 0 (CHECK: no validation)
- [ ] Deposit / Advance paid: shows "Remaining after deposit" and a green "Deposit paid" line
- [ ] Payment status "Paid in Full": supplier balance unchanged
- [ ] Payment status "Pay Later": full total added to supplier balance (yellow note)
- [ ] With a deposit and "Pay Later" the supplier balance goes up by the **full** total, not total − deposit (CHECK: `deposit_paid` is stored but never reduces the balance; no "partial" status is ever created, though lists and filters show it)
- [ ] Saving adds the quantities to the **warehouse** (not the store)
- [ ] Product cost price is updated to the new unit cost (incl. freight and tax) so future margins use it
- [ ] Stock movement type "purchase" is written
- [ ] The overall sea freight is not spread into product costs (CHECK: it increases the purchase total/supplier debt but is not included in any product's cost price, so profit looks higher than reality)
- [ ] A purchase always has today's date (no date field)
- [ ] After saving → Dashboard

### Purchase list and detail [src/pages/PurchaseList.jsx, src/pages/PurchaseDetail.jsx]
- [ ] List defaults to the last 30 days; date presets work as in Sales
- [ ] Status pills All / Paid / Unpaid / Partial filter correctly
- [ ] Summary shows count and total
- [ ] Row shows supplier, date, total, colored status
- [ ] Detail shows supplier, date, status, id, items (name, "SKU: …", qty × cost, line total), total, supplier's current balance
- [ ] Detail shows the cost per unit including freight/tax; compare with what was entered
- [ ] "Record Payment to Supplier" button shows on unpaid purchases and opens Record Payment (CHECK: supplier is not pre-selected; you must pick it again)
- [ ] No edit / void / delete for a purchase (CHECK: a wrong purchase cannot be reversed — stock and supplier balance stay wrong)
- [ ] No search in the purchase list

### Suppliers [src/pages/Suppliers.jsx, src/pages/SupplierDetail.jsx]
- [ ] "+ Add" opens a form: name *, phone, email, address, payment terms (suggestions Net 7…Prepaid), notes
- [ ] Empty name → nothing happens (CHECK: no error message)
- [ ] Editing a supplier's phone/email/terms/notes after creating it (CHECK: tapping a supplier opens the detail page, which has no edit button; the edit form exists in code but cannot be reached)
- [ ] List row: name, phone, terms, "Paid in full" (green) or "Owe X"
- [ ] Detail: balance banner (green when 0, yellow when owed)
- [ ] Overview tab: phone, email, address, terms, notes (only filled ones), Total Purchases count, Total Paid (sum of "out" payments)
- [ ] "Record Payment to Supplier" on Overview opens Record Payment (CHECK: it passes `supplierId` in navigation state but Record Payment never reads it, so the supplier is not pre-selected)
- [ ] Purchase Tabs tab: "+ Open New Purchase Tab" creates a tab; a second open tab → error "Supplier already has an open tab."
- [ ] Each tab shows opened date, Open/Closed badge, its purchases and total
- [ ] "Close this tab" closes it (no confirmation) and records the close date
- [ ] Tab totals only count purchases saved while the tab was open
- [ ] Payments tab: lists payments to/from the supplier with amount, date, method, recipient, ¥ amount @ rate, note
- [ ] Proof-of-payment thumbnail opens a full-screen image; tap anywhere closes it
- [ ] Supplier that does not exist → "Supplier not found."

### Paying a supplier [src/pages/RecordPayment.jsx]
- [ ] "↑ Paid to Supplier" → pick supplier → fields Recipient Name, Proof of Payment upload appear
- [ ] RMB Currency Converter (collapsible): ¥ amount × rate fills the Amount field; changing the rate recalculates
- [ ] Paying ≥ balance shows the green "✓ PAID IN FULL — balance will be cleared" banner
- [ ] After saving, supplier balance goes down by the amount; never below 0
- [ ] Paying more than the balance silently drops the extra (CHECK: supplier balance is clamped to 0, unlike customers who keep the overpayment as credit)
- [ ] Upload a screenshot; × removes it; big photo (8 MB) saves and syncs (CHECK: image is stored as base64 text inside the payment row and pushed on every sync; large photos slow the sync)
- [ ] Switching direction clears the picked entity, recipient, image and RMB values
- [ ] Payment shows in Payment History as red "−X"

Done: 0 / 54

---

## 8. Expenses

### Add expense (one-off) [src/pages/AddExpense.jsx]
- [ ] Date defaults to today and can be changed
- [ ] Category list: Rent, Salaries, Electricity, Water, Fuel, Bank Loan, Transport, Maintenance, Advertising, Supplies, Other
- [ ] No category → "Select a category."; amount empty/0/negative → "Enter a valid amount."
- [ ] Description optional, multi-line
- [ ] Save → goes to More; expense appears in Expense History and in Reports
- [ ] Decimal amount 1234.567 is saved (CHECK: not rounded to 2 decimals before saving)
- [ ] Very large amount (1e12) / very long description do not crash
- [ ] No way to enter a custom category (only the fixed list)
- [ ] No "other (fixed)" category in this list, so a logged payment can never replace the "Other (Fixed)" amount (CHECK)

### Expense history [src/pages/ExpenseList.jsx]
- [ ] Defaults to last 30 days; date presets and manual dates work
- [ ] Category pills (built from categories that exist) filter the list
- [ ] Red summary shows count and total of the filtered list
- [ ] Row shows description (or category), date, category, amount
- [ ] "+ Add Expense" at the bottom opens the form
- [ ] No edit and no delete for an expense (CHECK: a wrong expense cannot be changed or removed from the app; `scripts/check_duplicate_expenses.sql` says duplicates exist and can only be removed in Supabase, which does not remove them on devices)
- [ ] Expenses appear on the other device after sync

### Fixed / recurring monthly expenses (NEW formula) [src/pages/FixedExpenses.jsx, src/reports/fixedExpenses.js, src/reports/compute.js]
- [ ] More → "Fixed Monthly Expenses" opens a page with Rent, Salaries, Electricity, Water, Fuel, Bank Loan, Other (Fixed)
- [ ] "Total per month" updates while typing
- [ ] (NEW) Start month / End month pickers: End cannot be before Start
- [ ] (NEW) Save → green "Saved! Reports now use these amounts."; reopen the page → values are kept
- [ ] (NEW) Rent 100,000 with start month 3 months ago: "All Time" P&L charges rent for each month from the start month up to the **current** month (4 × 100,000), never future months
- [ ] (NEW) Start month empty → starts at the month of the earliest sale or expense
- [ ] (NEW) No sales and no expenses at all and no start month → nothing is charged
- [ ] (NEW) End month set → no charge after that month
- [ ] (NEW) Month with a logged one-off "Rent" expense → the logged amount is used and the fixed Rent is **not** added again for that month
- [ ] (NEW) Logged expense in another month does not cancel this month's fixed rent
- [ ] (NEW) Logged expense with a category other than a fixed one (e.g. "Transport") does not cancel anything
- [ ] (NEW) A report range that touches part of a month (e.g. 10th–20th) still charges the **whole** month's fixed amount (CHECK: month charged in full if the range touches it, so a short custom range shows a full month of rent)
- [ ] (NEW) Monthly trend chart shows a bar for a month with fixed costs but no sales (as a loss)
- [ ] (NEW) Setting an amount to 0 removes it from reports
- [ ] (NEW) Fixed costs list in "Expenses by Category" with the same names (Rent, Salaries, …, Other (Fixed))
- [ ] Fixed expense settings are saved on this device only (CHECK: `fixed_expense_config` is not in the sync tables, so the phone and the laptop can have different fixed costs and different profit)
- [ ] Fixed expenses are not listed in Expense History (they are only calculated in reports)
- [ ] Fixed expenses are not part of Cash Flow or Balance Sheet cash (CHECK: reports differ: P&L subtracts them, cash reports ignore them)

Done: 0 / 34

---

## 9. Reports

### Report screen [src/pages/Reports.jsx, src/reports/dateHelpers.js]
- [ ] Tabs: P & L, Balance Sheet, Cash Flow, Inventory (horizontal scroll on phone)
- [ ] Date pills (This Month, Last Month, 3 Months, This Year, All Time, Custom) show only on P&L and Cash Flow
- [ ] Preset shows the exact range "from → to" below the pills
- [ ] This Month = 1st → last day of the month; Last Month and 3 Months correct across a year change (test in January)
- [ ] This Year = 1 Jan → 31 Dec; All Time = from 2000-01-01 to today
- [ ] Custom → From / To pickers (To cannot be before From), default today
- [ ] Reports use the device's local date (NEW fix) — on the 1st of a month the range starts on the 1st, not the previous day
- [ ] No export / print / share button on any report (CHECK: reports cannot be exported; only the full-data JSON backup exists)
- [ ] Removed tabs: AR Aging, AP Aging, By Part, By Category (CHECK: the files `ARAging.jsx`, `APAging.jsx`, `SalesByProduct.jsx`, `SalesByCategory.jsx` still exist but are not shown, and More says Reports include "AR/AP Aging, By Part, By Category")

### P&L [src/pages/report-tabs/PLReport.jsx, src/reports/compute.js]
- [ ] KPI cards Revenue / Expenses / Net Profit (net profit green ≥ 0, red < 0)
- [ ] Revenue = Σ sale subtotals (without VAT) of non-voided sales; "(N sales)" count is right
- [ ] Cost of Goods Sold = Σ qty × cost price saved on the sale line
- [ ] Gross Profit with % margin = revenue − COGS
- [ ] Operating Expenses = one-off expenses in range + fixed monthly expenses
- [ ] Net Profit and net margin % = gross profit − operating expenses; loss shown in brackets and red
- [ ] Work one full example by hand: 2 sales (10 × 1,000 with VAT; 5 × 2,000 no VAT), cost 600 and 1,200 → revenue 20,000, COGS 12,000, gross 8,000
- [ ] VAT Collected (18%) block shows the sum of VAT; text says it is not income/profit; block hidden when VAT is 0
- [ ] Voided sales are excluded from revenue, COGS and VAT
- [ ] Returns are subtracted from revenue / COGS (CHECK: returns are not used in the P&L at all, so refunded sales still count as revenue and profit)
- [ ] Expenses by Category: bars and amounts sorted high → low; bars scale to total expenses
- [ ] Monthly Trend chart (only when more than one month): blue Revenue, green Net Profit, red bars for losses; labels like "Jan 26"
- [ ] The footer note "COGS uses current product cost prices as an approximation" (CHECK: text is out of date: COGS uses the cost saved on each sale line; only old sales use the current product cost)
- [ ] An empty period shows zeros and no NaN / Infinity
- [ ] Change a product's cost → past P&L does not change
- [ ] "All Time" with sales from last year works and is fast with 1,000+ sales

### Balance Sheet [src/pages/report-tabs/BalanceSheet.jsx, src/reports/compute.js]
- [ ] Shows current position (no date filter)
- [ ] Cash on Hand (est.) = cash + mobile-money sales (incl. VAT) + customer payments − supplier payments − all one-off expenses − purchases marked "paid"
- [ ] Credit sales do not count as cash until the customer pays
- [ ] Inventory Value = units × wholesale price (CHECK: assets use the wholesale price, not cost; value looks higher than the Inventory tab's "Cost Value")
- [ ] Accounts Receivable = customers who owe; Accounts Payable = suppliers' balances
- [ ] "Customer Credit (overpayments)" appears as a liability only when a customer has credit
- [ ] Equity = assets − liabilities
- [ ] Cash estimate ignores fixed monthly expenses and refunds (CHECK)
- [ ] Soft-deleted payments are ignored

### Cash Flow [src/pages/report-tabs/CashFlow.jsx, src/reports/compute.js]
- [ ] Cash In = non-credit sales (total incl. VAT) + customer payments; Cash Out = supplier payments + one-off expenses; Net = In − Out
- [ ] Weekly bar chart (weeks start Monday) and a dated list of every movement with labels like "Sale · cash", "Credit collected · cash", "Paid to supplier · bank", "Expense · Rent"
- [ ] Empty period shows an empty state
- [ ] Purchases paid in full do not appear as cash out (CHECK: Balance Sheet subtracts paid purchases but Cash Flow does not — the two reports disagree)
- [ ] Payment methods "alipay" / "bank" appear as raw keys in some lists (CHECK: Payment History labels only cash / mobile_money / card / bank, so AliPay shows as "alipay")

### Inventory report [src/pages/report-tabs/InventoryReport.jsx, src/reports/compute.js]
- [ ] Top cards: Cost Value, Wholesale, Retail Value, Store and Warehouse split
- [ ] Filters All / Low Stock / Out of Stock / Slow Movers show correct products
- [ ] Slow mover = not sold in the last 60 days (and in stock)
- [ ] Sort: Cost ↓ / Retail ↓ / Qty ↓ / Name
- [ ] Each row: badges Out / Low / Slow, last sold date, cost/wholesale/retail per unit, store and warehouse stock, values
- [ ] Footer totals follow the active filter
- [ ] Shows "SKU:" for the part number, no description (CHECK: not updated to the new part-number display)

Done: 0 / 46

---

## 10. Invoices & printing

### Invoice screen [src/components/InvoicePrint.jsx, src/pages/SaleDetail.jsx]
- [ ] Sale detail → "Print / Share" opens the invoice overlay; × closes it
- [ ] Header: business name "AutoParts Store Manager" (CHECK: hard-coded business name; no logo, address, phone or TIN on the invoice)
- [ ] Invoice number = first 8 characters of the sale id in capitals; date shown
- [ ] Customer name or "Walk-in"; Salesman and "Deliver to" only when filled
- [ ] VOID banner for voided sales
- [ ] (NEW) Each line: product name, part number (monospace) or "No part number", description (or fitment if no description), qty, price, total
- [ ] Subtotal, VAT (18%) only when VAT > 0, Total, payment method
- [ ] Long names / part numbers wrap and do not overlap the price columns
- [ ] Amounts match the Sale detail exactly

### Print (A4) [src/components/InvoicePrint.jsx, src/index.css]
- [ ] "Print A4" opens the browser print dialog
- [ ] Print preview shows **only** the invoice (no sidebar, header, bottom nav, buttons)
- [ ] Print preview is not blank (CHECK: print CSS hides `body > *:not(#invoice-print-root)`, but the invoice sits inside `#root`, so `#root` itself may be hidden and the printed page can be empty — test on laptop and phone)
- [ ] Layout fits one A4 page with 15 mm margins; an invoice with 30 lines flows to a second page cleanly
- [ ] (NEW) No glass effect / colored background in print (plain white)
- [ ] Print from the phone browser / installed PWA works (or "Save as PDF")

### WhatsApp / email text [src/components/InvoicePrint.jsx]
- [ ] "WhatsApp" opens WhatsApp with the text prefilled (no phone number, you pick the chat)
- [ ] (NEW) Text lines look like `Brake pads front [BP-100]`, then the description, then `qty x price = total`
- [ ] Text includes invoice no., date, customer, salesman, delivery, subtotal, VAT, TOTAL, payment, "** VOID **" if voided
- [ ] Special characters (é, &, #, newlines) arrive intact
- [ ] "Email" opens the mail app with subject "Invoice XXXXXXXX" and the same text in the body
- [ ] Customer's phone/email are not used to pre-address the message (CHECK: you must pick the recipient manually)
- [ ] Share works for a sale with 50+ lines (very long link) (CHECK: long invoices can exceed WhatsApp/mailto link limits and be cut)
- [ ] Quotations have no print / share (CHECK: Quotation detail has no print or WhatsApp button)

Done: 0 / 23

---

## 11. Quotations

### Create and manage [src/pages/NewQuotation.jsx, src/pages/QuotationList.jsx, src/pages/QuotationDetail.jsx, src/db/operations.js]
- [ ] Quotation list: status pills All / Draft / Sent / Converted / Expired; newest first; row shows customer, date, expiry, total, status
- [ ] New quotation: optional customer, optional expiry date (not in the past), items, notes
- [ ] Product picker shows name, "SKU:", retail price, "N in store" (CHECK: not updated for part number / description; search by name and SKU only)
- [ ] Unit price editable; qty stepper works; remove (×) works
- [ ] VAT is always 18% added (CHECK: no "No VAT" option and no wholesale price option, unlike New Sale)
- [ ] Save is disabled with no items; saved quotation opens its detail page with status Draft
- [ ] Detail: items with qty, unit price, line total, subtotal, VAT, total, notes
- [ ] "Mark as Sent" changes the status to Sent
- [ ] "Convert to Sale" → choose Cash / Mobile Money / On Credit → Confirm → opens the new sale; quotation becomes Converted and links to the sale ("View Converted Sale →")
- [ ] Convert checks store stock and shows "Not enough store stock for …"
- [ ] Convert reduces stock and uses the product's **current** cost for profit
- [ ] Convert with "On Credit" for a quote that has no customer (CHECK: no check; the sale is saved as credit with nobody to owe the money, so the debt is lost)
- [ ] A converted quotation cannot be converted twice
- [ ] Expired status (CHECK: "Expired" can be filtered but no code ever sets it; quotes past their expiry date stay Draft/Sent and can still be converted)
- [ ] No edit and no delete for quotations
- [ ] Converted sale carries VAT but not the salesman / delivery fields

Done: 0 / 16

---

## 12. Returns

### Customer returns [src/pages/NewReturn.jsx, src/pages/ReturnsList.jsx, src/db/operations.js]
- [ ] Returns list: date presets, count and total (orange), each row reason, date, linked "Sale #XXXXXXXX" link, total
- [ ] "+ New Return": optional original sale — enter full id or first 8 characters → "Find"
- [ ] Unknown id → "Sale not found. Check the ID and try again."; voided sale → "This sale was already voided."
- [ ] Linked sale shows "Items from original sale" with a "Return" link per line (becomes "Added")
- [ ] Returned quantity is capped at the quantity sold on that line when added from the sale; "+ Add Item Manually" has no cap (max 9999)
- [ ] Return the same sale line twice in two separate returns (CHECK: previous returns are not tracked, so a customer can return more than they bought)
- [ ] Reason is required (at least 3 characters)
- [ ] VAT 18% is always added to the return total (CHECK: even if the original sale had no VAT)
- [ ] Return restocks the **store** with the quantity, writes a "return" stock movement
- [ ] Return of a credit sale lowers the customer's balance by the return total (never below 0)
- [ ] Return of a cash sale gives no cash refund record (CHECK: no payment out, nothing in Cash Flow/Balance Sheet/P&L)
- [ ] Return item picker searches name and SKU only and shows "SKU:" (CHECK: not part-number aware)
- [ ] No return detail screen (list rows are not tappable except the sale link)

Done: 0 / 13

---

## 13. Settings & More menu

### More page [src/pages/More.jsx]
- [ ] "Add Expense" → expense form
- [ ] "Record Payment" → payment form
- [ ] "Sales History" → Sales list
- [ ] "Purchase History" → Purchases list
- [ ] "Expense History" → Expenses list
- [ ] "Payment History" → Payments list
- [ ] "Quotations" → Quotations list
- [ ] "Returns" → Returns list
- [ ] "Financial Reports" → Reports (text promises "AR/AP Aging, By Part, By Category" (CHECK: those reports were removed))
- [ ] "Customers (N)" → Customers; count correct
- [ ] "Suppliers (N)" → Suppliers; count correct
- [ ] "Fixed Monthly Expenses" → settings page
- [ ] No "Stock Transfer" entry on the phone's More page (CHECK: the sale screen tells staff to go "More → Stock Transfer", but More has no such item; on phone it is only reachable from Inventory → Transfer button)
- [ ] No sign out, no account page, no business details settings, no VAT rate setting (CHECK: VAT 18% and the business name are hard-coded in 6+ files)
- [ ] No "Sync now" button (CHECK: sync status pill was removed from the header, so there is no way to see "synced at HH:MM" or press retry)

### Payment history [src/pages/PaymentList.jsx]
- [ ] Defaults to last 30 days; presets and dates work
- [ ] Cards "Received" (green) and "Paid Out" (red) totals for the period
- [ ] Filter pills All / Received / Paid out
- [ ] Row: In/Out badge, method, date, note, amount with + or −
- [ ] Summary cards ignore the direction filter (totals show both directions even when filtered)
- [ ] Row does not show who paid / was paid (CHECK: customer / supplier name is not displayed)
- [ ] Method "AliPay" shows as "alipay" (CHECK: label missing)

### Backup & restore [src/pages/More.jsx]
- [ ] "Export Data" downloads `autoparts-backup-YYYY-MM-DD.json` containing all tables
- [ ] Open the file: sales, items, payments, fixed expenses are all present
- [ ] "Import Data" with that file → "Imported N records successfully."; counts match
- [ ] Import file that is not JSON / wrong file → "Import failed: …" and nothing breaks
- [ ] Import onto a device with newer data silently overwrites rows with the same id (CHECK: no confirmation and no merge rule; old backup can overwrite newer edits)
- [ ] Imported rows keep their `synced` value from the file (CHECK: rows exported as synced=1 are not re-uploaded, so restoring into a fresh browser or Supabase may not upload them)
- [ ] Export is large with many payment screenshots (base64) (CHECK: file size)

Done: 0 / 29

---

## 14. Data & sync

### Phone ↔ laptop [src/sync/syncEngine.js, src/sync/useSyncStatus.js]
- [ ] Create a product on the laptop → appears on the phone after sync (open/close the app or wait ≤ 5 min)
- [ ] Create a sale on the phone → laptop shows the sale, new stock and Today's Sales
- [ ] Edit a customer on one device → other device shows the change
- [ ] Credit sale on the phone → customer balance on the laptop matches
- [ ] Payment recorded on the laptop → customer balance on the phone matches
- [ ] Void on one device → sale voided and stock restored on the other
- [ ] Stock transfer on one device → store/warehouse numbers match on the other
- [ ] (NEW) New part number / description edited on one device shows on the other (needs migration v7)
- [ ] (NEW) CSV-imported part numbers show on the other device
- [ ] Stock, balances, and totals are identical on both devices after sync (compare Inventory totals, Receivables, P&L for the same range)
- [ ] Product deleted on one device comes back (CHECK: deletes never sync; see section 6)
- [ ] Fixed monthly expenses saved on the laptop do not reach the phone (CHECK: not in the sync tables)
- [ ] Soft-deleted payment (set `deleted = true` in Supabase) disappears from lists and reports on both devices after sync
- [ ] Sync status is visible somewhere (CHECK: no indicator at all except the Dashboard banner when changes are pending)
- [ ] Sync runs when opening **each** screen, on reconnect, and every 5 minutes (CHECK: each page mounts a Layout that starts a sync, so every navigation triggers network calls)

### Offline [src/sync/useSyncStatus.js, src/sw.js]
- [ ] Turn on airplane mode, open the installed app → it loads
- [ ] Make a sale, purchase, expense and customer offline → all work and are visible
- [ ] Dashboard shows "N changes not yet synced"
- [ ] Turn the network back on → changes upload automatically; banner disappears; other device receives them
- [ ] Offline reload of the page works (service worker caches the app files)
- [ ] Sign in while offline for the first time is impossible (expected); already signed in stays signed in offline
- [ ] Sync failing for one table (e.g. missing column) → other tables still sync and the error message names the table
- [ ] Wrong/expired login while syncing → "Not authenticated" shown on the banner
- [ ] Both devices edit the same product while offline → last write wins; check which edit survives and that no sale is lost (CHECK: whole-row overwrite; stock numbers can lose a device's changes)
- [ ] Phone with the clock set wrongly still pulls correctly (server-side `updated_at` cursor)
- [ ] More than 1,000 rows in one table (e.g. stock movements) all arrive on a fresh device (paged pull)
- [ ] Child tables (sale items, purchase items…) are re-uploaded in full each sync (CHECK: `pushChildTable` and `pullChildTable` send/receive every row every time; sync gets slower as history grows)

### Reload / persistence [src/db/db.js, src/main.jsx]
- [ ] Reload after any save → data is still there (IndexedDB)
- [ ] Clear site data on one device, sign in → all data downloads again from Supabase and matches the other device
- [ ] Old database (before version 3/4) upgrades without losing data (open a device that has not been used for a long time)
- [ ] A new app version auto-reloads the page within ~30 s; test that it does not lose an unsaved sale/purchase form (CHECK: service-worker activate wipes caches and force-navigates every open tab, and a version check reloads the page — an unsaved cart is lost)
- [ ] After an update, the app does not show a mix of old and new screens
- [ ] "version.json" is served fresh (not cached)

Done: 0 / 33

---

## 15. Mobile / phone layout

### Navigation [src/components/BottomNav.jsx, src/components/GlassSidebar.jsx, src/components/Layout.jsx]
- [ ] (NEW) Bottom nav on phone: Home, Stock, New Sale (round button), Purchase, More; active tab is highlighted
- [ ] (NEW) "Stock" tab opens Inventory; "Purchase" tab opens the **New Purchase** form directly (CHECK: the Purchase tab goes to the new-purchase form, not the purchase list)
- [ ] (NEW) "Home" is highlighted only on the Dashboard, not on every page
- [ ] (NEW) On laptop (width ≥ 1024px) the glass sidebar replaces the bottom nav; groups Sell / Stock / Money / Settings; all 16 entries open the right page
- [ ] (NEW) Sidebar highlights the current page; "Sales" is not highlighted on "New Sale"
- [ ] Back arrow (‹) in the top bar goes to the previous screen on every screen that shows it
- [ ] Back from New Sale after saving does not return to a half-filled form
- [ ] Sidebar on laptop has no Sign out button and no sync status (CHECK: the only Sign out is on the Dashboard header)
- [ ] Bottom nav does not cover the last item or the Save button of any page (page has bottom padding)
- [ ] Bottom nav respects the iPhone home-bar area (safe area)
- [ ] Unknown address (e.g. `#/abc`) → redirects to the Dashboard

### Every screen at phone width (~360–390 px) [all pages]
- [ ] Dashboard, New Sale, Sales list/detail, Inventory (cards and table), Product form, Customers, Suppliers, Supplier detail, Purchases, New Purchase, Expenses, Fixed Expenses, Payments, Record Payment, Quotations, Returns, Stock Transfer, Reports (4 tabs), More → no horizontal page scroll
- [ ] Inventory table scrolls sideways inside its card only
- [ ] New Sale line: qty stepper, price field and line total fit on one row without overlap
- [ ] New Purchase line with ¥ price, freight and tax fits
- [ ] Fixed Expenses rows (emoji, label, input) fit; label "Other (Fixed)" not cut
- [ ] Product form 3-column rows (Cost / Retail / Wholesale, Warehouse / Store / Reorder) are readable and tappable
- [ ] Invoice overlay fits the phone screen and scrolls when long
- [ ] Modals (pickers, void, import) slide up from the bottom and scroll inside
- [ ] Landscape orientation does not break forms (manifest says portrait)

### Touch targets and keyboard [all forms]
- [ ] Inputs are at least ~40 px tall and tappable (stepper ± buttons are 32 px — check they are easy to hit)
- [ ] Number fields open the numeric keyboard (cost, price, quantity, amounts)
- [ ] Phone field opens a phone keyboard (CHECK: phone inputs are plain text, so the full keyboard opens)
- [ ] iOS does not zoom in when focusing fields (inputs with small font such as `text-sm` can trigger zoom on iPhone)
- [ ] Keyboard does not hide the field being typed or the Save button
- [ ] Date inputs open the native date picker
- [ ] Search boxes in pickers auto-focus and the keyboard appears
- [ ] Installed PWA (Add to Home Screen) opens full screen with the right icon and name "AutoParts Store"

Done: 0 / 28

---

## 16. Look & feel

### Glass design readability (NEW) [src/index.css, src/components/*, src/pages/*]
- [ ] (NEW) Money amounts (totals, prices, balances) are clearly readable on every glass card, in bright sunlight and at low brightness
- [ ] (NEW) Part numbers (grey monospace box) are readable on cards, pickers, invoice
- [ ] (NEW) Red and green values (profit/loss, Owes/Credit, +/− payments, low/ok stock) can be told apart and keep enough contrast on the warm background
- [ ] (NEW) Grey helper text (labels, "N in store", dates) is readable, especially `text-gray-400` text on white cards
- [ ] (NEW) White text on light glass: header action buttons on Inventory / Customers / Suppliers (CHECK: they use `text-white` on a light translucent header (`bg-white/20` over a white-ish glass bar), so the labels may be nearly invisible)
- [ ] (NEW) Hero card (coral gradient) text is white and readable for numbers up to 10 digits
- [ ] (NEW) Dense screens (New Sale, Inventory, Reports) use the more opaque cards; check they look consistent with the other pages (some pages still use plain white cards while others are glass)
- [ ] (NEW) Text in dark-mode phones stays readable (no dark theme is defined; check the phone's dark mode does not invert anything)
- [ ] (NEW) Focus ring visible on every input

### Performance on a phone [src/index.css, src/hooks/useCountUp.js]
- [ ] (NEW) Scrolling a long Inventory list (500+ products) is smooth on a mid-range phone (blur is only on header/nav)
- [ ] (NEW) Page changes feel instant; the fade-in animation is short
- [ ] (NEW) Dashboard count-up animation does not lag or flicker when data refreshes
- [ ] (NEW) With "Reduce motion" turned on in phone settings, no animations run and numbers jump straight to the value
- [ ] (NEW) Typing in New Sale search / quantity fields has no input lag
- [ ] Opening the Reports tab with 2,000+ sales finishes in a few seconds
- [ ] Battery / heat after 10 minutes of use is normal (backdrop blur on header and nav)
- [ ] Browsers without backdrop blur still show solid, readable header and nav
- [ ] (NEW) Loading spinner on first load is shown on a blue screen, while the app is cream/coral (CHECK: leftover blue login and loading backgrounds do not match the new look)
- [ ] (NEW) Inconsistent colors: some screens still use blue buttons and tabs while Home uses coral (CHECK: style mix between old and glass screens)

Done: 0 / 19

---

## 17. Edge cases & errors

### Empty states [all list pages]
- [ ] Fresh install / empty database: Dashboard shows zeros and "—", no crash
- [ ] Empty Inventory, Customers, Suppliers, Sales, Purchases, Expenses, Payments, Quotations, Returns each show a friendly empty message
- [ ] Reports with no data show zero, not NaN / Infinity / "undefined"
- [ ] Pickers with no items show their empty message

### Wrong input [forms]
- [ ] Letters in number fields are blocked or ignored
- [ ] Negative numbers in price, cost, quantity, expense, payment amount (sale price and product fields accept negatives — CHECK)
- [ ] Quantity 0, 1.5, 999999 in New Sale and New Purchase
- [ ] Price with 3+ decimals (1.005) shows and saves consistently
- [ ] Amount with a comma ("1,000") typed on a phone with a comma keyboard
- [ ] Dates: future date on an expense or payment; very old date (2000)
- [ ] Emoji and accents in names, notes, part numbers (é, ü, 💥)
- [ ] Leading/trailing spaces in name and part number are trimmed on save
- [ ] Pasting a very long text (5,000 characters) in notes / description

### Names, duplicates, big numbers
- [ ] Very long product name (80+ chars) and part number (30+ chars) in the list, picker, invoice, WhatsApp text
- [ ] Two products with the same name: pickers, Sale detail, invoice, CSV import clearly tell them apart (NEW part numbers)
- [ ] Two customers with the same name; two suppliers with the same name
- [ ] Same part number on two products (form allows it) — search and import behave sensibly
- [ ] Sale with 100 lines, total above 100,000,000: amounts format with commas and do not overflow
- [ ] Inventory with 2,000 products: search remains fast

### Failures [sync, Supabase, browser]
- [ ] Network drops during a sync → "Sync error" is shown, nothing is lost, next sync succeeds
- [ ] Supabase unreachable / project paused → app keeps working locally
- [ ] Missing migration (v5 payments.customer_id, v6 payments.deleted, v7 products.description) → error names the table; other tables keep syncing
- [ ] Storage full / private browsing: saving shows an error instead of silently failing (CHECK: several pages (Customers, Suppliers, ProductForm delete, Fixed Expenses) do not catch database errors)
- [ ] Browser back button after saving a sale / purchase does not re-submit or duplicate it
- [ ] Refresh in the middle of a sale: the cart is lost (known) and nothing half-saved is left
- [ ] Two browser tabs open at once: a sale made in one tab shows in the other, stock is consistent
- [ ] Sale saved in a transaction: simulate failure (very large data) and check stock and sale stay consistent (all-or-nothing)
- [ ] Stale service worker: after a new deploy, old tab reloads to the new version
- [ ] Deep links by hash (`#/sales/<id>`, `#/products/<id>/edit`) open the right screen after login

Done: 0 / 29
