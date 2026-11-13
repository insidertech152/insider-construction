PHASE 4: ESTIMATING & PRICING (section 2), PART 1.

Assumes the round 6 fixes are applied. Reuse the existing shell, tokens,

patterns (ListPage, DataTable, EditableItemsTable, DocumentView, PermissionGate)

and components. Do NOT add new visual styles. Same anti-bloat rules: no

arbitrary Tailwind values, no !important, no duplicated components; report

lines added vs removed.

NO database, NO Firebase. Build a data-access layer (repository interfaces

\+ a service layer) with an in-memory + localStorage implementation and

realistic Arabic mock data, so a real backend can replace it later. Do not

choose a database.

CORE DECISIONS (do not change)

\- A quote ("مقايسة / عرض سعر") is ONE document with two faces. Internal face:

cost + margin (permission view\_cost, owner and project manager only).

Client face (print/PDF): prices only. The sidebar items "المقايسات" and

"عروض الأسعار" are two views (draft / sent) of the same list.

\- Money is stored as integer piastres. Display with thousands separators and

2 decimals, Western digits.

\- Cost and margin are stripped IN THE SERVICE LAYER for roles without

view\_cost (the DTO has no such fields), not only hidden in the UI.

\- Every item has a REQUIRED work type. Optional sections (one level only)

with a subtotal each. No per-item discount: one document-level discount %.

VAT 14% with an on/off switch. Optional items ("بند اختياري") appear to the

client with an "optional" tag and are EXCLUDED from totals.

\- Item fields: name (required), description, work type (required), section

(optional), unit (required: م², م.ط, نقطة, عدد, مقطوعية, كجم, طن, يوم عمل),

quantity (required, fractions allowed), unit price (required), line total

(computed), estimated unit cost (view\_cost), margin (computed, view\_cost),

internal note (never shown to the client), attachment, optional flag.

\- Document fields: number + version (QT-2025-0842 · v1), status, client (from

a mock parties list), project name, site, issue date, valid until,

execution days, payment terms, currency, client notes, internal notes.

LIFECYCLE AND RULES

Statuses: draft, in\_review, approved\_internal, sent, accepted, rejected,

expired (computed from valid until), superseded.

\- draft -> in\_review: the document owner clicks "request approval".

Validation errors (incomplete rows) block it.

\- in\_review -> approved\_internal: the project manager approves if within the

thresholds. The OWNER must approve if discount % > max discount, or margin %

< min margin, or any item has unknown cost, or total > optional amount

threshold. Thresholds are company settings (defaults: 5% and 15%).

\- Rejection returns the document to draft and REQUIRES a comment, shown to

the document owner.

\- approved\_internal -> sent: sales sends. On send the document is FROZEN and a

snapshot of exactly what the client sees is stored.

\- sent -> accepted (acceptance proof note/attachment required), rejected

(reason required), or expired automatically after valid-until.

\- Any change after "sent" = "New version": copy to a new draft (v2),

mark the old one "superseded" (read-only). Only one active draft per quote.

\- "Create simplified contract" button on accepted quotes: render it DISABLED

with a tooltip "available in the next phase". Do not build contracts.

\- Sales role sees the status "needs owner approval" WITHOUT any cost or

margin numbers.

\- Role switcher from the shell decides permissions (owner, project manager,

site engineer, accountant, sales). Site engineer has no access to this

section.

SCREENS (routes)

1\. /estimating List page. Title "المقايسات وعروض الأسعار". Split primary

button "مقايسة جديدة": from scratch, from template (disabled), import from

Excel (opens the paste/import dialog). Export button. 4 stat cards: open

drafts; sent awaiting reply (count + value); acceptance rate this month;

expiring within 7 days. A "needs follow-up" card: sent quotes with no

reply after N days (default 5, company setting) with a notification for

the owner; no automatic message is ever sent to the client. Tabs with

counts: all, drafts, in review, sent, accepted, rejected/expired.

DataTable columns: number+version, client+project, created / valid until

(highlight when close), value (client-face total), margin % (view\_cost

only), status badge, owner, row actions. Filters: client, owner, period,

status. Search by number or name.

2\. /estimating/new and /estimating/:id Editor.

Header: number+version, status badge, client and project, ONE primary

button that changes with the status (save, request approval, approve,

send), a "⋮" menu (new version, duplicate, export, delete draft),

autosave with "saved N seconds ago".

Body: document data card; items table (EditableItemsTable pattern: inline

editing on desktop, expandable cards on phones); section header rows with

subtotals; "add item" and "add section"; Enter in the last cell adds a row.

PASTE FROM EXCEL: pasting tab-separated rows into the table creates rows

mapped to columns (name, description, work type, unit, quantity, unit

price, optional cost). Incomplete rows get a red border and a list of

errors, and block "request approval" and "send".

Totals card (sticky on desktop): subtotal, discount %, VAT, grand total.

Internal card (view\_cost only): estimated cost, expected profit, margin %

colored against the threshold, plus a line "needs owner approval" when a

threshold is exceeded. Notes: client notes + internal notes. Approval

timeline/history with comments.

3\. /estimating/:id/client-view Client-face preview and print (DocumentView

pattern, A4 RTL print stylesheet). A switch "show by: sections / work

type". It contains NO internal fields. Buttons: print/PDF, mark as sent

(when approved).

4\. /estimating/library Item library (basic): table + dialog to add/edit

name, unit, price, estimated cost (view\_cost), work type, last cost update

date with a warning when older than 90 days (setting). Excel import button

(UI only).

5\. A small settings panel (owner only): max discount %, min margin %, optional

amount threshold, follow-up days, VAT, default validity days.

MOCK DATA (realistic Arabic, finishing company): 5 clients, 12 library items

(دهان بلاستيك, نقطة كهرباء, تركيب سيراميك, أسقف جبس بورد...), 8 quotes across

all statuses including a v2 with a superseded v1, one near expiry, one needing

owner approval.

TESTS (Vitest): money math in piastres, margin and threshold logic, status

transition permissions, cost stripping for roles without view\_cost, the Excel

paste parser (valid and invalid rows), optional items excluded from totals.

RULES: tokens only, logical Tailwind classes, Western digits, focus rings,

4.5:1 contrast, loading / empty / error / no-permission states, Arabic-only in

Arabic mode, reduced motion, signed and percent numbers inside the BidiNumber

helper, IDs nowrap. Verify Arabic RTL and English LTR at 1920, 1366 and

phone widths.

WHEN DONE: stop. Report what you built, the test results, what you could not

do, and any decision you had to make that is not specified above.