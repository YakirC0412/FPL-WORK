// The QA rule list. Every rule says where it comes from and how it is checked:
//   auto    - free check on the files            browser - free check in your installed Chrome/Edge
//   agent   - judged by a Claude agent           manual  - only a person can do it
const rule = (id, type, severity, title, source, extra = {}) => ({ id, type, severity, title, source, ...extra });

export const RULES = [
  // Files and build
  rule("AG-01", "auto", "high", "Calculation rule tests pass", "AGENTS.md"),
  rule("AG-02", "auto", "high", "Website builds and every public URL exists", "docs/DEPLOYMENT.md"),
  rule("AG-03", "auto", "high", "No machine-specific or repository-name paths", "AGENTS.md"),
  rule("AG-04", "auto", "high", "Page links to local files all resolve", "AGENTS.md"),
  rule("AG-05", "auto", "medium", "Legacy files are unchanged", "AGENTS.md"),
  rule("AG-06", "auto", "medium", "No generated PNGs or workbooks are committed", "README.md"),
  rule("AG-07", "auto", "high", "Inline page scripts have no syntax errors", "AGENTS.md"),
  rule("AG-08", "auto", "medium", "Browser storage keys are unchanged (saved drafts stay readable)", "AGENTS.md"),
  rule("AG-09", "auto", "high", "React and TypeScript code compiles", "PRODUCT.md"),
  rule("SEC-01", "auto", "critical", "No private keys or tokens in the repository", "docs/LIVE_LEAGUE_API.md"),
  rule("SEC-02", "auto", "high", "Local server listens on this computer only by default", "docs/LIVE_LEAGUE_API.md"),
  rule("CALC-01", "auto", "critical", "Published snapshots store no manager IDs or raw squads", "docs/FPL_DATA_SYNC.md"),
  rule("DEP-01", "auto", "medium", "V1 pages are not linked from public pages and are noindex", "docs/DEPLOYMENT.md"),
  rule("DEP-02", "auto", "high", "Published site has a live data proxy configured", "docs/LIVE_LEAGUE_API.md"),

  // In the browser, with an invented league
  rule("PG-01", "browser", "high", "Home page, guest entry and league loading work", "docs/PROJECT_GUIDE.md"),
  rule("PG-02", "browser", "high", "No JavaScript errors or missing files", "docs/PROJECT_GUIDE.md"),
  rule("PG-03", "browser", "high", "A draft can be saved and is still there after reload", "docs/PROJECT_GUIDE.md"),
  rule("PG-04", "browser", "high", "Gameweek Data PNG is 3240 x 4050", "docs/PROJECT_GUIDE.md"),
  rule("PG-05", "browser", "high", "Gameweek Summary PNG is 3240 x 4050", "docs/PROJECT_GUIDE.md"),
  rule("PG-06", "browser", "medium", "Download is held while a story panel is a placeholder", "docs/PROJECT_GUIDE.md"),
  rule("PG-07", "browser", "medium", "Unfinished gameweek offers previous gameweek and drafts", "docs/FPL_RECAP_SYNC.md"),
  rule("RB-02", "browser", "high", "Home page (rebuilt): guest sign-in, league check and links to both tools carrying the league id", "docs/PRODUCT_OVERVIEW.md"),
  rule("RB-03", "browser", "high", "Home page tells the user when FPL is updating the game (503) and that it takes 30 to 60 minutes", "docs/PRODUCT_OVERVIEW.md"),
  rule("UI-01", "browser", "high", "No horizontal scrolling at 390, 768, 1366 and 1920 px", "docs/PRODUCT_OVERVIEW.md"),
  rule("UI-02", "browser", "high", "Visible buttons and fields are not covered by other elements", "docs/PRODUCT_OVERVIEW.md"),
  rule("UI-03", "browser", "low", "Interface text is at least 10 px", "docs/PRODUCT_OVERVIEW.md"),
  rule("UI-04", "browser", "medium", "Long names are not cut off on posters", "docs/PRODUCT_OVERVIEW.md"),
  rule("DS-01", "browser", "high", "Design system text colours reach 4.5:1 and the gallery has no errors", "PRODUCT.md"),
  rule("DS-02", "browser", "high", "Interface text is at least 12px, inputs 16px, buttons 44px tall", "PRODUCT.md"),
  rule("DS-03", "browser", "high", "Player search works with the keyboard and opens above everything", "PRODUCT.md"),
  rule("DS-04", "browser", "high", "Dialogs trap focus, close with Escape and toasts stay visible", "PRODUCT.md"),
  rule("DS-05", "browser", "medium", "Poster text shrinks, wraps, then reports when it cannot fit", "docs/PRODUCT_OVERVIEW.md"),
  rule("DS-06", "browser", "high", "Design system poster export is 3240 x 4050", "docs/PROJECT_GUIDE.md"),
  rule("DS-07", "browser", "high", "Editor layout is right at phone, tablet, laptop and wide widths", "docs/PRODUCT_OVERVIEW.md"),

  // Judged by agents
  rule("CALC-10", "agent", "high", "Calculations match the documented rules, including edge cases", "docs/FPL_DATA_SYNC.md, docs/FPL_RECAP_SYNC.md", { agent: "calculations" }),
  rule("UX-10", "agent", "medium", "User flow has no dead ends, lost work or unclear messages", "docs/PROJECT_GUIDE.md", { agent: "ux" }),
  rule("UX-11", "agent", "medium", "Design is consistent and usable across pages and screen sizes", "docs/PRODUCT_OVERVIEW.md", { agent: "ux" }),
  rule("SEC-10", "agent", "high", "No injection, open proxy or data leak risks", "docs/LIVE_LEAGUE_API.md", { agent: "security" }),
  rule("DOC-10", "agent", "low", "Documentation matches how the code behaves", "AGENTS.md", { agent: "docs" }),

  // Only a person can check these
  rule("AUTH-01", "manual", "high", "Google sign-in works on the live site", "docs/GOOGLE_AUTH_SETUP.md"),
  rule("AUTH-02", "manual", "medium", "Session survives reload and sign-out returns to Guest", "docs/GOOGLE_AUTH_SETUP.md"),
  rule("DEV-01", "manual", "high", "Load, edit and download on a real iPhone", "docs/GOOGLE_AUTH_SETUP.md"),
  rule("DEV-02", "manual", "high", "Load, edit and share on a real Android phone", "docs/GOOGLE_AUTH_SETUP.md"),
  rule("DEV-03", "manual", "medium", "Downloaded PNG looks the same as the preview", "AGENTS.md")
];
