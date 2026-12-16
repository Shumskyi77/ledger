# Ledger — freelancer finance dashboard

A local-first money ledger for a freelancer, in PLN. Income, expenses and the
amount kept, a monthly chart, category breakdowns and an entry list. Data
lives in `localStorage` in this browser; there is no account, no server and
no sync. Open `index.html` — there is no build step. A sample year is loaded
on first run and labelled as sample wherever it appears; reset it any time
from the footer.

## Features

- Bottom line: income, expenses, kept amount and kept rate, for the full
  year or for one pinned month.
- Monthly chart drawn on a `<canvas>` (devicePixelRatio-aware, redraws on
  resize): income and expense bars per month with the kept amount as a line.
  Click or tap a month — or use the arrow keys and Enter — to pin it across
  the dashboard; Escape or "Back to full year" clears the pin. A text readout
  beside the chart reports the month being read.
- Category breakdown for money in and money out, with share bars.
- Ledger table with type filter, search and a show-all toggle.
- Add-entry form with validation. Entries persist in `localStorage` under
  `ledger.transactions.v1`.

## Design

The page is a single sheet of paper on a grey desk: near-white `#F8F9F7` on
`#DEE4DE`, ink `#1A232B`, one steel-blue accent `#1F5E7A`, and brick red
`#A63424` reserved for money out — always paired with a minus sign or the
words "Money out", never colour alone. Hairlines carry the structure instead
of boxes: sections sit in a gutter index, the bottom line is a ruled row,
and the kept figure is set large in serif over a double rule, like a total
stamped into a book. IBM Plex Serif is the display face, IBM Plex Sans does
the words and, with tabular figures, all the money. Flat colour only: no
gradients, no shadows beyond the sheet itself, no icons drawn in code.

## Run

Open `index.html` in a browser.
