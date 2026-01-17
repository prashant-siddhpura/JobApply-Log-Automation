const { google } = require('googleapis');

/**
 * Fetch emails matching the query from the last 3 months.
 * @param {google.auth.OAuth2} auth
 * @param {string} query
 * @returns {Promise<Array>} List of email objects with id, threadId, snippet, internalDate, payload.
 */
async function fetchRecentEmails(auth, query) {
    const gmail = google.gmail({ version: 'v1', auth });

    // Calculate date 3 months ago for "newer_than:3m" usage in query logic 
    // (though user prompt said use "newer_than:3m" in query directly)
    // The query provided by user is: ("thank you for applying" OR "application received" OR "we received your application") newer_than:3m

    console.log(`Fetching emails with query: ${query}`);

    // Initial request
    const res = await gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: 50 // process in batches if needed, but 50 is a good start
    });

    const messages = res.data.messages;
    if (!messages || messages.length === 0) {
        console.log('No messages found.');
        return [];
    }

    console.log(`Found ${messages.length} messages. Fetching details...`);

    const fullMessages = [];
    for (const message of messages) {
        const details = await gmail.users.messages.get({
            userId: 'me',
            id: message.id
        });

        fullMessages.push({
            id: details.data.id,
            threadId: details.data.threadId,
            snippet: details.data.snippet,
            internalDate: details.data.internalDate, // timestamp string
            payload: details.data.payload // contains headers and body
        });
    }

    return fullMessages;
}

module.exports = { fetchRecentEmails };
