const { getAuthenticatedClient } = require('./auth');
const { fetchRecentEmails } = require('./agents/gmailAgent');
const { processEmail } = require('./agents/jobAgent');
const { getOrCreateSheet, ensureHeaders, appendJobRows } = require('./agents/sheetAgent');
const fs = require('fs');
const path = require('path');

async function main() {
    try {
        console.log('--- Job Application Tracker Started ---');

        // 1. Authentication
        const auth = await getAuthenticatedClient();
        console.log('Authentication successful.');

        // 2. Fetch Emails
        // Query as requested: ("thank you for applying" OR "application received" OR "we received your application") newer_than:3m
        const query = '("thank you for applying" OR "application received" OR "we received your application") newer_than:6m';
        const rawEmails = await fetchRecentEmails(auth, query);

        // 3. Process Emails
        console.log('Processing emails...');
        const jobs = [];
        for (const email of rawEmails) {
            const job = await processEmail(email);
            if (job) {
                jobs.push(job);
            }
        }
        console.log(`Extracted ${jobs.length} job applications.`);

        // 4. Save to Local JSON
        const jobsPath = path.join(__dirname, '../jobs.json');
        fs.writeFileSync(jobsPath, JSON.stringify(jobs, null, 2));
        console.log(`Job data saved to ${jobsPath}`);

        if (jobs.length === 0) {
            console.log('No jobs found to write to sheet.');
            return;
        }

        // 5. Write to Sheet
        const spreadsheetId = await getOrCreateSheet(auth);
        await ensureHeaders(auth, spreadsheetId);
        await appendJobRows(auth, spreadsheetId, jobs);

        console.log('--- Workflow Completed Successfully ---');

    } catch (error) {
        console.error('Error running workflow:', error);
    }
}

main();
