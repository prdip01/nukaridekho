# NaukriDekho 🚀

A simple, direct React web app that parses and showcases job listings from the latest monthly Hacker News **"Who is Hiring?"** threads. No extra styling frameworks, just handwritten CSS and minimal state logic.

## Why I Built This
I was job hunting myself, so I thought of making a tool that would be useful. Browsing the massive monthly Hacker News "Who is Hiring?" thread can be incredibly overwhelming. It's just a wall of plain text, and search filters on the main site are practically non-existent. I wanted a neat, super-fast visual interface where I could search jobs, filter by target keywords (like Frontend, Backend, or Remote), and easily "Save" the ones I wanted to check out later—without needing a bulky database or a complicated sign-up flow.

## Features
- **Dark Mode Support**: Click the "☀️ Light" / "🌙 Dark" toggle to quickly adjust color systems using custom CSS variables.
- **Search Bar**: Real-time text searches across Company name, Role, Location, and Description.
- **Filter Pills**: Single-select filter pills ("Remote", "Frontend", "Backend", "Fullstack", "All").
- **Sub-filters**: Multi-select filters ("Entry Level", "Intern", "Senior") to narrow down matching jobs.
- **Sorting**: Instantly sort jobs by "Newest First" or "Oldest First".
- **Local Bookmarked Lists**: Save listings with the heart button ("Save") and easily remove them ("Remove").
- **Notes System**: Add notes under each card instantly, persisted via localStorage.
- **Mark Applied**: Log your application status using the "Applied" check toggle.
- **Export Utility**: Download all saved bookmarks as a `.txt` file containing your local note logs.
- **Copy Utility**: Quick copy support for Y Combinator listing URLs ("Copy Link").

## Quick Setup

1. Open a terminal inside the project directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the local development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:5173/](http://localhost:5173/) in your web browser.

## Tech Stack
- **Framework**: React (Vite)
- **Styling**: Handwritten CSS utilizing CSS custom variables.
- **API**: Hacker News Algolia Search API
- **Deployment**: Fully optimized for Vercel deployment!
