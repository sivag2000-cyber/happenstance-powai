# Happenstance — Landing Page & Host Desk

A static landing page and host desk admin portal for **Happenstance** (Asian Restaurant | Powai, Mumbai), built with plain HTML, CSS, and JavaScript, and connected to Google Sheets via Google Apps Script.

## Files

- `index.html` — Restaurant story, Chef Jj profile, filterable menu highlights, location, timings, seating spaces (90 covers), and reservation form.
- `admin.html` & `admin.js` — Passcode-protected Host Desk dashboard to view reservations from Google Sheets, filter by guest/date/status, update booking statuses (`Pending`, `Confirmed`, `Seated`, `Cancelled`), and export CSV.
- `styles.css` — Brand styling using Happenstance colours (`#2D6A6A` Teal Door, `#F5EDD8` Aged Paper, `#C9922A` Lantern Gold, `#2B2B2B` Charcoal Ink, `#A0522D` Monsoon Clay) and Google Fonts (`Playfair Display`, `Cormorant Garamond`, `Lato`).
- `config.js` — Shared configuration file for `GOOGLE_SHEET_WEBAPP_URL`.
- `script.js` — Mobile navigation, menu category tabs, Monday closure & form validation, and `POST` submission to Google Sheets.
- `google-apps-script.js` — Apps Script code (`doGet` and `doPost`) to read, append, and update reservations in a Google Sheet.

## Connecting Reservations & Admin Page to Google Sheets

1. Create a new Google Sheet (e.g. **Happenstance Reservations**).
2. In the Google Sheet, open **Extensions → Apps Script**.
3. Replace the default code in `Code.gs` with the contents of `google-apps-script.js`.
4. Update `ADMIN_PASSCODE` at the top of `google-apps-script.js` (default is `happenstance2026`) and save.
5. *(Optional)* Run `setupSheet` once from the editor to create the `Reservations` tab and bold header row (it also auto-creates on the first submission).
6. Click **Deploy → New deployment**:
   - **Select type**: Web app
   - **Execute as**: Me
   - **Who has access**: Anyone
7. Authorize the script when prompted and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
8. Open `config.js` and replace `'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL'` with your copied URL.

## Preview Locally

Open `index.html` or `admin.html` directly in a browser, or serve the folder with any static server:

```bash
python -m http.server 8000
```

> **Note:** Until `config.js` is updated with your Web App URL, `admin.html` runs in **Preview Mode** with sample reservations (passcode: `happenstance2026`).
