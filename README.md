# Emergency Blood Donor Finder System (Web Application)

A complete **Emergency Blood Donor Finder System** built from scratch using **HTML5, CSS3, and Vanilla JavaScript** with `localStorage` persistence.

> **Medical Notice:** This system only connects potential donors with people seeking help. It does **not** confirm medical eligibility, blood compatibility for transfusion, or actual availability. Hospitals and blood banks must verify all clinical details.

## Modules Implemented

1. **Search Donors (`Search Donors` tab)** – Search consented donors by ABO/Rh blood group (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) and city/area (case-insensitive).
2. **Donor Registration (`Register Donor` tab)** – Auto-generates unique Donor IDs starting at `101`, validates inputs after interaction, and requires explicit consent before listing.
3. **All Donors Directory (`All Donors` tab)** – Responsive data table (adapts to mobile cards via CSS container queries) with blood-group filtering, Edit, and Delete actions.
4. **Update & Delete (`<dialog>` modals)** – Native accessible modal dialogs to edit donor details, toggle availability, withdraw consent, or delete records with confirmation.
5. **Admin Dashboard (`Admin Dashboard` tab)** – Live counts for total registered, consented, and available donors, per-blood-group bar breakdown, and buttons to load the 5 fictional sample records (`101`–`105`) or clear the database.

## How to Run

Open `index.html` directly in any modern browser, or serve the folder locally:

```bash
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.
