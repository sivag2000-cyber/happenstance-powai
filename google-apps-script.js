/**
 * Google Apps Script — Happenstance Reservation Logger & Admin API
 *
 * Paste this into your Google Sheet's Apps Script editor:
 * Extensions -> Apps Script -> Code.gs
 */

const SPREADSHEET_ID = '1FKQ3sxtWRbamDa7v7vV4Q3REYE9qc67Dn6TNNkGERuQ';
const SHEET_NAME = 'Reservations';
// Change this passcode before deploying to production
const ADMIN_PASSCODE = 'happenstance2026';

function getSpreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SPREADSHEET_ID);
}

/**
 * Optional: Run this once manually in the Apps Script editor
 * to create the Reservations tab with formatted headers.
 */
function setupSheet() {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  const headers = [
    'Timestamp',
    'Name',
    'Phone No.',
    'Email',
    'Preferred Date',
    'Preferred Time',
    'Number of Guests',
    'Seating Preference',
    'Other Information',
    'Status',
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Handles GET requests from admin.html to fetch all reservations.
 * Expects ?key=ADMIN_PASSCODE
 */
function doGet(e) {
  try {
    const key = (e && e.parameter && e.parameter.key) || '';
    if (key !== ADMIN_PASSCODE) {
      return jsonResponse({ status: 'error', message: 'Invalid admin passcode.' });
    }

    const ss = getSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      setupSheet();
      return jsonResponse({ status: 'success', reservations: [] });
    }

    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      return jsonResponse({ status: 'success', reservations: [] });
    }

    const reservations = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      reservations.push({
        rowIndex: i + 1,
        timestamp: row[0] ? new Date(row[0]).toISOString() : '',
        name: row[1] || '',
        phone: row[2] || '',
        email: row[3] || '',
        preferredDate: row[4] ? String(row[4]) : '',
        preferredTime: row[5] || '',
        guests: Number(row[6]) || 0,
        seatingPreference: row[7] || 'No preference',
        otherInfo: row[8] || '',
        status: row[9] || 'Pending',
      });
    }

    // Return newest submissions first
    reservations.reverse();
    return jsonResponse({ status: 'success', reservations: reservations });
  } catch (error) {
    return jsonResponse({ status: 'error', message: error.message });
  }
}

/**
 * Handles POST requests:
 * - New reservation from index.html
 * - Status update from admin.html (action === 'updateStatus')
 */
function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const ss = getSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);

    if (!sheet) {
      setupSheet();
      sheet = ss.getSheetByName(SHEET_NAME);
    }

    if (payload.action === 'updateStatus') {
      if (payload.adminKey !== ADMIN_PASSCODE) {
        return jsonResponse({ status: 'error', message: 'Unauthorized.' });
      }
      const rowIndex = Number(payload.rowIndex);
      const allowed = ['Pending', 'Confirmed', 'Seated', 'Cancelled'];
      if (!rowIndex || rowIndex < 2 || allowed.indexOf(payload.status) === -1) {
        return jsonResponse({ status: 'error', message: 'Invalid row or status.' });
      }
      sheet.getRange(rowIndex, 10).setValue(payload.status);
      return jsonResponse({ status: 'success' });
    }

    sheet.appendRow([
      new Date(),
      payload.name || '',
      payload.phone || '',
      payload.email || '',
      payload.preferredDate || '',
      payload.preferredTime || '',
      payload.guests || '',
      payload.seatingPreference || 'No preference',
      payload.otherInfo || '',
      'Pending',
    ]);

    return jsonResponse({ status: 'success' });
  } catch (error) {
    return jsonResponse({ status: 'error', message: error.message });
  }
}
