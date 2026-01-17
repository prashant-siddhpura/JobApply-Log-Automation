# Job Application Tracker (AI Automation)

An agent-driven Node.js automation system that scans Gmail for job application confirmation emails and automatically logs them into Google Sheets.

This is a standalone automation project — no external LLM APIs, no manual data entry, and no UI dependency.

---

## Overview

When applying to multiple jobs, tracking applications manually becomes error-prone and time-consuming.

This project solves that problem by:

- Reading emails from Gmail (last 3 months)
- Detecting job application confirmation messages
- Extracting structured data (company & date)
- Persisting everything into Google Sheets automatically

The system runs as a backend automation pipeline powered by multiple logical agents.

---

## Architecture

The workflow is fully agent-based:

Gmail Ingestion Agent  
→ Job Understanding Agent  
→ Sheet Writer Agent

| Agent | Responsibility |
|------|----------------|
| Gmail Agent | Fetch relevant emails using Gmail API |
| Job Agent | Identify job-related emails and extract fields |
| Sheet Agent | Store clean, deduplicated records in Google Sheets |

---

## Tech Stack

- Language: Node.js (JavaScript)
- APIs: Gmail API, Google Sheets API
- Libraries:
  - googleapis
  - dotenv
  - open
- Authentication: Google OAuth2

---

## Features

- Reads historical emails (not only future ones)
- Smart keyword-based filtering
- Heuristic information extraction (no external AI services)
- Duplicate prevention in Sheets
- Secure OAuth handling
- Fully automated execution

---

## Project Structure

job-ai-tracker/
├── src/
│   ├── agents/
│   │   ├── gmailAgent.js
│   │   ├── jobAgent.js
│   │   └── sheetAgent.js
│   ├── auth.js
│   └── index.js
├── credentials.json
├── token.json
├── jobs.json
├── .env
└── package.json

---

## How It Works

1. Authentication
   - OAuth2 flow authorizes Gmail & Sheets access.

2. Email Ingestion
   - Gmail API is queried with:
     ("thank you for applying" OR "application received" OR "we received your application") newer_than:3m

3. Understanding Layer
   - Emails are classified and parsed.
   - Only confident job confirmations are processed.

4. Persistence
   - Structured records are appended into Google Sheets.
   - Headers are created automatically if missing.

---

## Setup & Usage

1. Install Dependencies
   npm install

2. Add Google OAuth Credentials
   Place your downloaded OAuth file as:
   credentials.json

3. Run the Automation
   node src/index.js

On the first run, a browser window will open for Google authorization.
Subsequent runs use the saved token.

---

## Output

- Console Logs: Processing status and extracted counts
- Local Backup: jobs.json
- Google Sheet:
  Job Applications Tracker (AI)

---



## Author

Prashant Siddhpura  
Software Engineer 
