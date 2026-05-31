# NaukriDekho - Vibe Hour Explainer Guide 🎨🚀

Welcome to the **NaukriDekho** presentation guide! This document is designed as a quick "cheat sheet" to help anyone instantly understand what this project is, how it works under the hood, and the cool little easter eggs we manually placed inside.

---

## 1. What is NaukriDekho?
**NaukriDekho** (translated roughly as "Look for Jobs") is a super-lightweight, high-performance job board built as a clean, single-page weekend project. 

It solves a massive, real-world developer problem: **browsing the Hacker News monthly "Who is Hiring?" thread**. 
Normally, that thread is a massive, un-filterable wall of 500+ plain text comments. NaukriDekho transforms that chaos into a structured, elegant, interactive card layout with instant sorting, filters, notes, and bookmarking.

---

## 2. Core Architecture & Data Flow ⚙️
The entire app runs **100% in the browser**—no backend server, databases, or cloud functions are required.

```mermaid
graph TD
    A[Vite App Init] --> B[Algolia API Search: Latest 'Who is Hiring' Story ID]
    B --> C[Fetch Top-Level Comments for Story ID]
    C --> D[Parse HTML Comment String via Header Delimiters]
    D --> E[Render Structured Jobs List]
    E --> F[Handle UI Actions: Search, Filter, Notes, Export]
```

### The API Strategy
1. **Parent Story Query**: On render, the app searches the Hacker News Algolia Search API for the latest active monthly story created by the official author `whoishiring` containing `"Who is hiring"` in the title.
   - `https://hn.algolia.com/api/v1/search?tags=story,author_whoishiring&query=Who+is+hiring&hitsPerPage=1`
2. **Comment Query**: It extracts the `objectID` (parent thread ID) and queries the top 100 top-level replies (which represent actual job postings):
   - `https://hn.algolia.com/api/v1/search?tags=comment,story_${storyId}&hitsPerPage=100`

### Parsing Delimiters via Regex
Since HN comment authors format headers arbitrarily (e.g. `Stripe | Backend Engineer | SF & Remote` or `Vercel - Senior Frontend - Remote`), the app uses a custom parser:
- It strips raw HTML and decodes symbols (`&amp;` to `&`, etc.).
- Splits header texts using delimiters like pipes (`|`), hyphens (`-`), or semi-colons (`;`).
- Separates strings into distinct properties: **Company**, **Role**, and **Location**.
- Auto-analyzes keywords to assign primary search categories (e.g., "Fullstack", "Frontend", "Backend", "Remote").

---

## 3. High-Quality Technical Features 💡
Despite having **zero external libraries** (no Axios, no Tailwind, no Framer Motion, no Redux, no React Router), the app packs a comprehensive developer toolset:

1. **Instant Search**: Updates matching lists in real-time by querying matches across Company name, Role, Location, and Description.
2. **Double Filter Matrix**:
   - *Single-select buttons*: Filters jobs instantly by "Remote", "Frontend", "Backend", "Fullstack", or display "All".
   - *Multi-select sub-filters*: Filters concurrently by experience tags ("Entry Level", "Intern", "Senior").
3. **Double Sort Engines**: Toggle dropdown to sort by `Newest First` (descending indices) or `Oldest First` (ascending indices).
4. **Local Storages**:
   - Bookmark listings using the heart "Save" / "Remove" buttons (saved to `localStorage`).
   - Flag applied listings using the "Applied" toggle (turns green, saved to `localStorage`).
   - Write custom notes on the spot inside textareas on each job card (saved instantly to `localStorage` on change).
5. **Notes Exporter**: Under the "Saved" tab, click `Download .txt` to compile your bookmarks, job application links, and personal notes into a single structured text file.
6. **Dynamic Theme Engine**: Click "☀️ Light" / "🌙 Dark" to trigger color variables. The app swaps body themes instantly by updating CSS color tokens under `body.dark`.
7. **Clipboard Copier**: Click "Copy Link" to instantly grab the direct Hacker News comment URL for pasting elsewhere.

---

## 4. Design & Aesthetics 💅
- **Sticky Blur Header**: The navigation header remains pinned at the top with a subtle backdrop filter blur (`backdrop-filter: blur(8px)`) and a light `#e5e7eb` bottom border.
- **Elevation Shadows**: Job cards feature soft rounded corners (`12px`) and subtle shadows (`0 4px 12px rgba(0, 0, 0, 0.08)`).
- **Smooth Elevations**: On hover, cards smoothly elevate up (`translateY(-2px)`) and deepen their shadows (`0 8px 24px rgba(0, 0, 0, 0.12)`) using pure vanilla CSS transitions.
- **Typography**: Strictly maps system font hierarchies (`-apple-system, BlinkMacSystemFont...`) for a clean native appearance.

---

## 5. Human Touches & Easter Eggs (Perfect for Vibe Hour!) 🤫
To make the project feel personal, human, and authentic, we added some manual details:

- **Slight Padding Misalignment**: Look closely at the second job card in your list—we manually offset its padding using the `.misaligned-card` CSS class to create a `2px` misalignment (`19px 20px 21px 18px` instead of `20px`). It's a fun, intentional design imperfection!
- **Manually Tweaked Orange Pill**: The "Featured" tag on the mock featured card uses a slightly different, manually adjusted custom orange shade (`#ff4500` instead of `#ff6600`) to represent custom engineering overrides.
- **Fake "Banned" Mock Post**: The very top of the list renders a custom mock post from `"Dream Company"` seeking a `"Banned: Pradeep"` role based in `"Internet"`. The description notes: *"This is a joke featured position. Pradeep is banned for being too good at pair programming."*
- **Authentic Git typo**: Check our Git commit log—we made an intentional typo `"fix filter bgu"` in our second commit and immediately followed it with a corrected `"fix filter bug"` commit!
