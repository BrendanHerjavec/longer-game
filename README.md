# Longer?

A 1v1 mobile-first streak trivia game. Pass the phone, settle the argument.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000 on your phone (or Chrome devtools mobile mode).

## Stack
- Next.js 14 (App Router)
- Tailwind CSS
- Framer Motion (card flips, coin flip, winner reveal)
- 154 preloaded comparison pairs in `data/pairs.json`

## How it plays
1. Enter both names → coin flip picks who goes first
2. Card shows two items side-by-side. Tap which is longer.
3. Right answer → streak +1. Wrong → other player's turn.
4. Tap **End Round** any time to declare a winner based on best streak.
5. Confetti at streak milestones (5/10/15/20).
