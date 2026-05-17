# FinTrack · v3.0.0

> Futuristic freelance finance OS — projects, expenses, payments & partner transactions, all in one dark-mode dashboard.

![FinTrack screenshot placeholder](https://placehold.co/1100x600/050810/00D4FF?text=FINTRACK+v3)

---

## ✨ Features

| Module | What it does |
|---|---|
| **Dashboard** | Animated stat cards, partner balance, 6-month bar chart |
| **Projects** | Track budget, expected vs received, P&L per project |
| **Expenses** | Log costs by type, payer, reimbursement status |
| **Payments** | Record company income by project & payment method |
| **Partners** | Split costs with a business partner, track who owes what |
| **Timeline** | Chronological feed of every event across all modules |
| **Summary** | Full P&L table + one-click CSV export for accounting |

**Design:** Cyberpunk / holographic dark theme — `Space Mono` + `Rajdhani` fonts, glowing cyan/green/red palette, scanline overlay, animated counters.

**Storage:** Everything lives in `localStorage` — no backend, no signup, no data leaves your device.

---

## 🚀 Quick start

```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/fintrack.git
cd fintrack

# 2. Install
npm install

# 3. Dev server
npm run dev
# → http://localhost:5173

# 4. Production build
npm run build
```

Requires **Node 18+**.

---

## 🗂 Project structure

```
fintrack/
├── index.html          # HTML entry point
├── vite.config.js      # Vite + React config
├── package.json
└── src/
    ├── main.jsx        # React root mount
    └── App.jsx         # Entire application (single-file)
```

---

## 🌐 Deploy to GitHub Pages

```bash
npm install --save-dev gh-pages
```

Add to `package.json` scripts:
```json
"predeploy": "npm run build",
"deploy": "gh-pages -d dist"
```

Add to `vite.config.js`:
```js
export default defineConfig({
  base: '/fintrack/',   // ← your repo name
  plugins: [react()],
})
```

```bash
npm run deploy
```

---

## 📦 Deploy to Vercel / Netlify

Just connect the repo — both platforms auto-detect Vite and build with `npm run build` / `dist`.

---

## 🔒 Data & privacy

All data is stored in your browser's `localStorage` under the key `fpt_v3`. Nothing is sent anywhere. Use the **Export CSV** buttons in the Summary tab to back up your data.

To reset everything: click the **Reset** button in the top-right corner of the app.

---

## 🛠 Built with

- [React 18](https://react.dev)
- [Vite 5](https://vitejs.dev)
- [Space Mono](https://fonts.google.com/specimen/Space+Mono) + [Rajdhani](https://fonts.google.com/specimen/Rajdhani) (Google Fonts)
- Zero external UI dependencies

---

## 📄 License

MIT — do whatever you want with it.
