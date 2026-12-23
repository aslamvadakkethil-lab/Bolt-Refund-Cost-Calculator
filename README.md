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
