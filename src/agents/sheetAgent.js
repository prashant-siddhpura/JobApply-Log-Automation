const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const SHEET_CONFIG_PATH = path.join(__dirname, '../../sheet_config.json');

/**
 * Get existing spreadsheet ID or create a new one.
 * @param {google.auth.OAuth2} auth
 * @returns {Promise<string>} Spreadsheet ID
 */
async function getOrCreateSheet(auth) {
    if (fs.existsSync(SHEET_CONFIG_PATH)) {
        const config = JSON.parse(fs.readFileSync(SHEET_CONFIG_PATH));
        if (config.spreadsheetId) {
            console.log(`Using existing Spreadsheet: ${config.spreadsheetId}`);
            return config.spreadsheetId;
        }
    }

    // Create new sheet
    const sheets = google.sheets({ version: 'v4', auth });
    const resource = {
        properties: {
            title: 'Job Applications Tracker (AI)',
        },
    };

    console.log('Creating new Google Sheet...');
    const response = await sheets.spreadsheets.create({
        resource,
        fields: 'spreadsheetId,spreadsheetUrl',
    });

    const spreadsheetId = response.data.spreadsheetId;
    console.log(`Created new Sheet: ${response.data.spreadsheetUrl}`);

    // Save ID for future use
    fs.writeFileSync(SHEET_CONFIG_PATH, JSON.stringify({ spreadsheetId, url: response.data.spreadsheetUrl }));

    return spreadsheetId;
}

/**
 * Ensure headers exist in the sheet.
 * @param {google.auth.OAuth2} auth
 * @param {string} spreadsheetId
 */
async function ensureHeaders(auth, spreadsheetId) {
    const sheets = google.sheets({ version: 'v4', auth });

    // Check first row
    const res = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: 'Sheet1!A1:D1',
    });

    const headers = ['Date', 'Company', 'Subject'];

    if (!res.data.values || res.data.values.length === 0) {
        console.log('Adding headers to Sheet...');
        await sheets.spreadsheets.values.update({
            spreadsheetId,
            range: 'Sheet1!A1:D1',
            valueInputOption: 'RAW',
            resource: {
                values: [headers]
            }
        });
    }
}

/**
 * Append job rows to the sheet.
 * Checks for duplicates based on Company and Date (simple check).
 * @param {google.auth.OAuth2} auth
 * @param {string} spreadsheetId
 * @param {Array} jobs
 */
async function appendJobRows(auth, spreadsheetId, jobs) {
    const sheets = google.sheets({ version: 'v4', auth });

    // Read existing data to avoid duplicates
    const res = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: 'Sheet1!A:C', // Check Date, Company, Subject columns
    });

    const existingRows = res.data.values || [];
    // Create signature set: Date|Company
    const existingSignatures = new Set(existingRows.map(row => `${row[0]}|${row[1]}`));

    const newRows = [];
    for (const job of jobs) {
        const signature = `${job.date}|${job.company}`;
        if (!existingSignatures.has(signature)) {
            newRows.push([job.date, job.company, job.subject, job.status]);
            existingSignatures.add(signature); // prevent duplicates within batch
        }
    }

    if (newRows.length === 0) {
        console.log('No new jobs to append.');
        return;
    }

    console.log(`Appending ${newRows.length} new jobs to Sheet...`);
    await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: 'Sheet1!A1',
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        resource: {
            values: newRows
        }
    });
}

module.exports = { getOrCreateSheet, ensureHeaders, appendJobRows };
