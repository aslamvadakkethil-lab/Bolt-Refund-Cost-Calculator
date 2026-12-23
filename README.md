# Bolt Driver BER: Refund & Cost Calculator

A web calculator for car sharing agents to compute refund amounts and cheapest Pay-as-you-go (PAYG) trip prices.

## Features

- **Daily rental**: Calculates days charged, charge percentage/amount, and refund amount based on booked days, trip start/end, and kilometres driven against the daily km allowance.
- **Package**: Calculates consumption percentage (higher of time used or km used), applies the matching charging band, and shows the charge and refund amount.
- **PAYG best price**: Finds the cheapest combination of minute, hour, and 24-hour rates plus distance cost, compares against single-rate options, and calculates refund or amount still owed.
- **Editable charging bands**: Collapsible settings panel to adjust band thresholds and charge percentages if policy changes.
- **Light & dark mode**: Follows system preference with a manual toggle.

## Running locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Get a public link anyone can open (free, no sign-in for visitors)

This app builds to a plain static website (the `out/` folder), so it can be
hosted for free and shared with anyone — like the original GitHub Pages site.

### Easiest: GitHub Pages

1. Create a free account at [github.com](https://github.com) and create a new
   repository, for example named `Bolt-Refund-Cost-Calculator`. The repo name
   becomes part of your public link.
2. Push this project's code to that repository's `main` branch (the included
   workflow in `.github/workflows/pages.yml` does the rest automatically).
3. In the new repository, go to **Settings → Pages** and set **Source** to
   **GitHub Actions**.
4. Wait about 2 minutes for the “Deploy to GitHub Pages” action to finish
   (see the repository's **Actions** tab).
5. Your public link looks like:

   ```text
   https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/
   ```

   Send that link to anyone — it opens in any browser with no sign-in.

Every later push to `main` rebuilds and republishes the site automatically.

### Alternative: drag-and-drop the built folder

```bash
npm install
npm run build   # creates the static site in out/
```

Then drag the `out/` folder onto a free static host such as
[Netlify Drop](https://app.netlify.com/drop) — it gives you a public link
immediately. (You can also upload `out/` to any other static host.)
