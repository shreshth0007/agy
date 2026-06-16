# BigQuery Release Notes Insights Explorer

A beautiful, premium web application built with **Python Flask** and **plain vanilla HTML, CSS, and JavaScript**. 

This application fetches BigQuery release notes directly from the Google Cloud feed, parses the updates into discrete, color-coded item cards (e.g., Features, Issues, Deprecations, etc.), and allows you to select, customize, and share them directly on Twitter/X.

---

## 🌟 Key Features

1. **Clean Segmented Feed**: Daily release feeds are parsed and split into individual update cards so you can view, filter, and share specific release items instead of a whole day's wall of text.
2. **Dynamic Live Search & Filters**: Search through release notes instantly by date, category, or keywords. Filter items with custom active chips (All, Features, Issues, Deprecations, and Others).
3. **Sidebar Stats Counter**: Real-time indicators display the count of Features, Issues, and other notes loaded dynamically from the feed.
4. **Interactive Multi-Select**: Check multiple cards to combine updates into a summarized tweet list.
5. **Mock Twitter/X Composer Modal**: Click the share icon on any card (or click "Tweet Selected" for multiple) to open an in-app, glassmorphic Twitter-style composer.
6. **Circular Character Count Progress Bar**: Replicating Twitter's composer, a circular SVG indicator counts characters dynamically, alerting you as you approach the 280-character limit and disabling the tweet trigger if exceeded.
7. **Twitter Intent Integration**: Post directly using Twitter's official Web Intent interface, pre-populating the draft in a clean popup.
8. **Toast Notifications & Clipboard Support**: Built-in clipboard copying with custom UI toast notifications.
9. **Smart Memory Cache**: Avoids hammering Google's servers by caching parsed feeds for 10 minutes in memory. Bypassing is supported via the **Refresh** button.

---

## 📁 Project Structure

```text
agy-cli-projects/
├── .venv/                      # Python Virtual Environment
├── templates/
│   └── index.html              # Core SPA HTML Document
├── static/
│   ├── css/
│   │   └── style.css           # Premium Custom Dark Mode CSS (HSL tokens)
│   └── js/
│       └── app.js              # State, Event Handlers, Modals, & Selection JS
├── app.py                      # Flask Application Server (XML/HTML parsing, routes, cache)
├── requirements.txt            # Project Dependencies
├── test_fetch.py               # Feed parsing test script (scratch helper)
└── test_api.py                 # API endpoints validation script (scratch helper)
```

---

## 🚀 How to Run the Application

### Prerequisites
- Python 3.8 or higher installed on your system.

### Running the server

1. Open your terminal in this workspace.
2. The virtual environment `.venv` is already initialized and dependencies are installed. You can activate it:
   - **Windows PowerShell**:
     ```powershell
     .venv\Scripts\Activate.ps1
     ```
   - **Windows Command Prompt**:
     ```cmd
     .venv\Scripts\activate.bat
     ```
3. Run the Flask application:
   ```bash
   python app.py
   ```
4. Open your web browser and navigate to:
   ```text
   http://127.0.0.1:5000
   ```

---

## 🛠️ Technology Highlights

- **Backend**: Python, Flask, Requests (http client), BeautifulSoup4 (HTML parser for Atom content segmentation), xml.etree.ElementTree (XML feed parser).
- **Frontend**: Plain Vanilla HTML5, CSS3 Custom Properties (Variables, grid systems, flexbox, glassmorphism, keyframe animations), Modern ES6 JavaScript.
