const fs = require('fs');
const path = require('path');
const http = require('http');
const url = require('url');
const { google } = require('googleapis');

const CREDENTIALS_PATH = path.join(__dirname, '../credentials.json');
const TOKEN_PATH = path.join(__dirname, '../token.json');

// Scopes required for the application
const SCOPES = [
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/spreadsheets'
];

/**
 * Create an OAuth2 client with the given credentials.
 */
async function getAuthenticatedClient() {
    if (!fs.existsSync(CREDENTIALS_PATH)) {
        throw new Error('credentials.json not found. Please place it in the project root.');
    }

    const content = fs.readFileSync(CREDENTIALS_PATH);
    const credentials = JSON.parse(content);
    const { client_secret, client_id } = credentials.web || credentials.installed;

    const oAuth2Client = new google.auth.OAuth2(
        client_id,
        client_secret,
        'http://localhost:3000/oauth2callback'
    );

    // Check if we have a valid token
    if (fs.existsSync(TOKEN_PATH)) {
        const token = fs.readFileSync(TOKEN_PATH);
        oAuth2Client.setCredentials(JSON.parse(token));
        return oAuth2Client;
    }

    // If no token, get a new one
    return await getNewToken(oAuth2Client);
}

/**
 * Get and store new token after prompting for user authorization.
 */
function getNewToken(oAuth2Client) {
    return new Promise((resolve, reject) => {
        const authUrl = oAuth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: SCOPES,
        });

        console.log('Authorize this app by visiting this url:', authUrl);
        // Dynamic import for ESM 'open' package
        import('open').then(module => {
            module.default(authUrl);
        });

        // Create a temporary server to accept the code
        const server = http.createServer(async (req, res) => {
            const qs = new url.URL(req.url, 'http://localhost:3000').searchParams;
            const code = qs.get('code');

            if (code) {
                res.end('Authentication successful! You can close this tab.');
                server.close();

                try {
                    const { tokens } = await oAuth2Client.getToken(code);
                    oAuth2Client.setCredentials(tokens);
                    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
                    console.log('Token stored to', TOKEN_PATH);
                    resolve(oAuth2Client);
                } catch (err) {
                    console.error('Error retrieving access token', err);
                    reject(err);
                }
            }
        }).listen(3000, () => {
            console.log('Listening for auth callback on port 3000...');
        });
    });
}

module.exports = { getAuthenticatedClient };
