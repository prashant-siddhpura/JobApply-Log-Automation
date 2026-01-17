/**
 * Parse email to extract job application info.
 * @param {object} email Raw email object from Gmail API
 * @returns {object|null} Job object { company, date, subject } or null
 */
async function processEmail(email) {
    const headers = email.payload.headers;
    const subjectHeader = headers.find(h => h.name === 'Subject');
    const fromHeader = headers.find(h => h.name === 'From');
    const dateHeader = headers.find(h => h.name === 'Date');

    const subject = subjectHeader ? subjectHeader.value : '';
    const from = fromHeader ? fromHeader.value : '';
    const date = dateHeader ? dateHeader.value : new Date(parseInt(email.internalDate)).toDateString();
    const snippet = email.snippet;

    // Skip if subject clearly indicates rejection or other (optional refinement)
    // For now, we assume query did the heavy lifting ("thank you for applying")

    let company = null;

    // Heuristics to find Company Name

    // Pattern 1: "Thank you for applying to [Company]"
    const applyToRegex = /applying to\s+([^.!]+)/i;
    const match1 = snippet.match(applyToRegex) || subject.match(applyToRegex);
    if (match1) {
        company = match1[1].trim();
    }

    // Pattern 2: "Your application to [Company]"
    if (!company) {
        const appToRegex = /application to\s+([^.!]+)/i;
        const match2 = snippet.match(appToRegex) || subject.match(appToRegex);
        if (match2) {
            company = match2[1].trim();
        }
    }

    // Pattern 3: "received your application for [Role] at [Company]" (more complex)
    if (!company) {
        const atRegex = /at\s+([^.!]+)/i;
        // Search in "Application received at [Company]" context
        if (subject.toLowerCase().includes('application received') || snippet.toLowerCase().includes('application received')) {
            const match3 = snippet.match(atRegex) || subject.match(atRegex);
            if (match3) {
                company = match3[1].trim();
            }
        }
    }

    // Fallback: Extract from "From" header (e.g., "Google Careers <noreply@google.com>")
    if (!company) {
        // Remove email address <...>
        const namePart = from.replace(/<.*>/, '').trim();
        // Remove quotes
        company = namePart.replace(/["']/g, '');

        // Remove common generic words
        const genericTerms = ['Careers', 'Talent', 'Recruiting', 'Team', 'HR', 'Jobs'];
        const regexGeneric = new RegExp(`\\b(${genericTerms.join('|')})\\b`, 'gi');
        company = company.replace(regexGeneric, '').trim();

        if (company.length < 2) {
            // If name is too short or empty, try domain from email
            const emailMatch = from.match(/<.*?@(.*?)>/);
            if (emailMatch) {
                company = emailMatch[1].split('.')[0]; // google.com -> google
                company = company.charAt(0).toUpperCase() + company.slice(1);
            }
        }
    }

    // Cleanup Company Name
    if (company) {
        // excessive cleanup
        if (company.toLowerCase().includes('thank you')) {
            company = company.replace(/thank you/i, '').trim();
        }
    }

    // If still no company, mark as Unknown but keep record
    if (!company) company = "Unknown Company";

    return {
        id: email.id,
        date: date,
        company: company,
        subject: subject,
        status: 'Applied' // Default status
    };
}

module.exports = { processEmail };
