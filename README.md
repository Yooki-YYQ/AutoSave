# AutoSave Applications

A Chrome extension that uses AI to automatically extract job posting details and save to Notion in 10 seconds.

## Demo

https://github.com/user-attachments/assets/8ad97c7b-8fbb-41dd-85c3-3b7163f7df2d


## Features

- **AI-Powered Extraction** - Automatically extracts job title, company, description, requirements using OpenAI
- **One-Click Save** - Save to Notion with a single click
- **Universal Compatibility** - Works on Indeed, LinkedIn, Sunlife, and any company career site
- **Editable Before Save** - Review and edit extracted data before saving
- **Auto-Save** - Data persists even if you close the popup

## Tech Stack

- Chrome Extension (Manifest V3)
- OpenAI API (GPT-4o-mini)
- Notion API
- Node.js / Express

## Project Structure

```
AutoSave/
├── extension-save/      # Chrome Extension
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   ├── background.js
│   └── content.js
└── job-tracker-backend/ # Backend API
    ├── server.js
    ├── package.json
    └── start.bat / start.sh
```

## Setup

### 1. Backend Setup

```bash
cd job-tracker-backend
npm install
```

Create `.env` file:
```
OPENAI_API_KEY=your_openai_api_key
NOTION_API_KEY=your_notion_api_key
NOTION_DATABASE_ID=your_database_id
PORT=3000
```

Start server:
```bash
npm start
```

### 2. Notion Setup

Create a Notion database with these columns:
| Column | Type |
|--------|------|
| ID | Title |
| Position | Text |
| Company | Text |
| Date | Date |
| Status | Status |
| URL | URL |
| Company Description | Text |
| Job Description | Text |
| Job Requirements | Text |
| Notes | Text |

### 3. Chrome Extension Setup

1. Open Chrome → `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `extension-save` folder

## Usage

1. Open any job posting (Indeed, LinkedIn, company site, etc.)
2. Copy the job content (Ctrl+A, Ctrl+C)
3. Click the extension icon
4. Paste content and click "Analyze"
5. Review extracted data (edit if needed)
6. Click "Save to Notion"

## Cost

~$0.00015 per job extraction (GPT-4o-mini)

Entire job search (~500 applications) costs less than $1

## License

MIT

## Author

Built by [Yooki](https://github.com/Yooki-YYQ) during job search to solve a real problem.
