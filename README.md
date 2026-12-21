# Capital Bay

An original turn-based financial strategy game for web, Android and iOS.
Choose a dream, take on a household budget and build enough investment
income to live without your salary. Then race to fund your dream or build
a business network in the Harbor Club. All prices and rates are fictional
game mechanics, not investment advice.

## Run

Use Node 24.14+ (built-in TypeScript and SQLite) with npm.

```sh
npm ci
npm run dev
```

Vite includes an in-memory room API. Use different browser profiles to
play both sides of a room; tabs on one origin share a saved seat. For
persistent rooms, run `npm run build && npm start` and open
http://127.0.0.1:3000. Do not use a static-only server for multiplayer.

Local play needs no account or server. One local game and one online
seat are saved separately per browser profile. Select Resume or Rejoin
after refreshing. Replacing a game in progress or moving to a different
online seat asks for confirmation. A finished local game stays available
under **Last local result** until you start another local game. Clearing
site data loses the local game and online seat. The web build precaches
the app after the first successful visit; the native build bundles the
assets instead. Bay Exchange uses separate save keys and an `exchange_rooms`
table. It leaves Harbor Stories saves and rooms alone. The 24-space rules
use new save keys again, so a game saved under the earlier Bay Exchange
rules no longer appears. Start a new game rather than importing a turn
from an older edition.

## How to play

Play solo or with up to six players, including bots. Pass a device around
or choose **Play online**. Rooms are private unless the host lists them.
Before starting, the host can fill empty seats with bots.

### Invite friends

1. Create a room. Show friends the QR code (tap to enlarge), copy the link
   or share the eight-character code. On supported devices, **Share** opens
   the system share menu. If copying isn't available, select the text instead.
2. Open the link or scan with a phone camera. Pick a name and dream and
   confirm **Join room**. Opening an invitation alone never takes a seat.
   The link contains only the room code, not a player's saved seat.
3. Start when everyone's in. Use **Rejoin** in the same browser profile at
   the same web address to return to a saved seat. A new device can't use
   the invitation to take over that seat or join a game already in progress.

For a Wi-Fi playtest, replace the example IP below with this computer's
LAN address. Use a trusted network: this example uses HTTP, not HTTPS.

```sh
npm run build
HOST=0.0.0.0 PORT=5183 INVITE_ORIGIN=http://192.168.1.20:5183 npm start
```

The host can now open `http://127.0.0.1:5183` and the QR code points
to the Wi-Fi address. Without `INVITE_ORIGIN`, open the Wi-Fi address
directly on the host. A loopback address only works on that device, so
the game hides the QR code for loopback links.

### At the table

Choose one of eight dreams. Each player gets a profession card from a
pool of 17, with their own salary, bills, loans and childcare costs. For
solo practice, pick a profession under **Game options**. Starting cash is
one net payday plus savings. In multiplayer, the highest opening roll
starts, with a random tie-break.

On a new solo game without bots, **Guide my first turn** on the profession
card enables tips for the actual roll and the decision you face. The guide
starts on by default, can be dismissed at any time and ends with a comparison
of cash now versus income each month. Switch it back on for a later game
to repeat the walkthrough. It never chooses your cards or moves.

Tap a space to learn about it. Tap the die or **Roll dice** to move. An
illustrated story appears with the result and choices. **Roll details**
or **See what changed** opens the receipt. It records the original roll,
not later trades. All paydays settle before the landing event. Check
**History** for a timeline and a chart of net worth or monthly cashflow.
**Money changes** filters to moves that changed the acting player's cash
or monthly cashflow. The detailed log retains the original stories, including
older saves that don't have timeline entries.

Every roll, landing, deal, bill, sale and win has its own sound. Other
players' moves are quieter than yours and a chime marks your turn. The
speaker button turns sound off or on and the choice is saved on the
device. The first tap of a visit wakes the speaker, so its own click is
silent. On an iPhone, sound follows the ring/silent switch.
The sliders button opens **Game settings** for volume, optional music,
vibration on supported browsers and local bot pace. These settings stay on
your device. Reduced motion skips the cash count and victory animation.

In multiplayer, tap **Players** to compare cash, net worth and progress
on both boards. Select a player to open their statements. The turn strip
shows who is deciding, even if someone else rolled. A gold dot on **Board**
means it's your move. Tap the gold turn button to return. When the game
ends, open any player's final statements and balance history.

### Rat Race

- **Board:** roll one die around 24 spaces. Every second space is a Deal.
  The others are three Paydays, three Spending and three Market spaces,
  plus Charity, Baby and Downsized.
- **Payday:** collect income minus expenses each time you pass or land on
  a payday. If the amount is negative, you pay it.
- **Deal:** pick small or big before seeing the card. Small deals cost
  $5,000 or less. Big deals need a down payment of $6,000 or more, so
  no card falls in the $1,000 between. The small deck has 56 cards:
  24 share cards and 32 deals. Twelve are condos, flats and houses. The
  rest are vending machines, food carts, kiosks, an arcade, parking,
  fixer-uppers, start-ups, certificates of deposit, a partnership and
  ten acres of land. The big deck has 42: houses, cottages, duplexes,
  triplexes and fourplexes, apartment blocks of 8, 12 and 24 units,
  shops, garages, self-storage, car washes, laundromats, franchises, a
  bed and breakfast, partnerships and twenty acres. Several cards share a
  name but differ in down payment, loan and income, and a few cost money
  each month until a buyer comes. Each card tells its own story. Check
  the down payment, attached debt and monthly return. Looking or visiting
  the bank does not commit you to buying.
- **Share cards:** each names one of six securities at one price: a
  robotics stock, a biotech stock, a solar cooperative, a power company's
  preferred stock, an index fund or gold. Only
  the player who drew the card may buy, as many whole units as they can
  afford. Every city player who owns units may sell at that price, even
  while missing turns. Sales use the oldest purchases first. Two cards
  split a stock or fund: units double while the price and dividend halve.
  The next time it reverses and pays odd half units in cash.
- **Offer to another player:** pass an eligible deal to one city player
  for a fee of $0 to $5,000. They can buy, decline or propose a lower fee
  they can afford. Acceptance completes both payments at once. A refusal
  closes the deal without payment.
- **Spending:** the bill is mandatory. There are 42 cards and most are a
  few hundred dollars. The largest, a $4,500 boat, can go on credit
  instead, as can 13 others.
- **Baby:** adds monthly childcare for up to three children.
- **Downsized:** pay one month of total expenses and miss two turns. This
  also ends a charity pass. You can still sell when a card names something
  you own.
- **Charity:** give 10% of total monthly income, rounded up, to choose one
  or two dice for each of your next three rolls.
- **Escape:** passive income must be **higher than** monthly expenses,
  including interest. Salary, sale gains and loans do not count. With
  non-negative cash, join before rolling or keep playing in the city.
  An unsettled contract delays entry.

### Market and sales

- **Market:** 25 of the 42 cards bring a buyer. Most buyers want one
  kind of investment: homes, small blocks, apartments, commercial
  property, businesses or land. Each card sets what the buyer pays over
  the market value, from 6% to 40%, or 120% to 220% for land with
  planning approval. If nobody owns that kind, the buyer settles for
  something else at half the premium, 12% at most. Every owner of the
  named investment responds in turn, and someone with two may sell both.
  Negotiate once: the buyer adds eight percentage points to the premium
  or leaves, with equal odds. You still choose whether to sell. The other
  cards are four repair bills of $600 to $1,400, four risks to one
  payday, three partnership buyouts at 65%, 180% or 200%, two early
  startup openings, storm damage and three good seasons that lift every
  running business's income by 10%, 15% or 25%. A card that affects
  nobody brings an ordinary buyer at 12%. With nothing for sale in town,
  the card quotes a share price instead.
- **Sale price:** the shared resale index changes every four rounds. Apply
  it to the full price since purchase, add the buyer premium, then
  subtract 2% closing costs on property and pay off attached debt. Compare
  the cash left with the original cash invested to see the gain or loss.
  No buyer means no ordinary sale. Deposits redeem at face value.
- **Risk:** this Market card targets a type of investment you own. Pay for
  protection now or take a 50% chance of losing half that category's gross
  income on the next payday only. Interest remains due. **What if income
  falls?** on an investment is a separate, consequence-free calculator.
- **Market Lab** is optional. It adds a starter investment, property swaps
  and Call, Put, Straddle and Short contracts on a share card you draw.
  A contract replaces your order and settles at the next share card,
  before any split. The ticket shows the amount at risk and example
  outcomes.

### Loans and bankruptcy

- **Bank:** borrow or repay in $1,000 steps, up to three times your salary.
  A bank loan costs 10% each payday: $100 for every $1,000. Repay other
  personal debts in full. Interest never pays down principal. Selling an
  investment clears its attached loan, not any separate credit used to
  fund the down payment.
- **Cash shortfall:** resolve negative cash before continuing. Borrow, or
  sell investments to the bank for half of the cash you put in, unless a
  buyer pays more. Deposits still return their full value.
- **Bankruptcy:** with no investments left and cash still negative, the
  bank writes off the unpaid balance and half of your bank loan, vehicle
  loan, card, store and consumer debts. The home mortgage and student loan
  stay. Miss three turns. If monthly cashflow is still not positive, you
  are out of the game.

### Harbor Club

Players switch independently to a 20-space night circuit. Entry is
permanent. The trust takes over your city accounts and locks in a payout
of 100 times investment income after investment loan and bank credit
interest. Keep your cash. Salary, household bills, city trades and
borrowing stop. Collect once on entry, then collect the trust payout plus
project income at each of four ports you pass or land on.

- **Businesses:** roll two dice. The 12 sites cost $320,000 to $1,380,000.
  Each is sold once. A flag marks the owner and nobody else can buy it.
  Two require a permit roll: 1 or 2 loses the entire outlay and leaves the
  site open.
- **Setbacks:** Audit and Lawsuit each take half your cash. Divorce takes
  all of it. The businesses stay.
- **Dreams:** land at the starred port and pay for your chosen dream to
  win. Dreams cost $1.8 million to $3.2 million. Each rival who lands at
  that port adds the dream's original price to what you must pay, once
  per rival.
- **Charity:** a $250,000 gift buys a permanent choice of one to three
  dice.
- **Income:** the first player to add $50,000 per month from Club projects
  also wins immediately. The trust payout does not count.

### House rules

The board, paydays, deal sizes, share cards, charity, downsizing, bank
loans, bankruptcy and the Club's payout, goal and setbacks follow the
rules that players of classic rat-race board games expect. These parts
are Capital Bay's own:

- Every card is original. The four decks are the size of the classic
  board game's: 56 small deals, 42 big deals, 42 Market cards and 42
  Spending cards.
- 17 professions, with bank loans capped at three times salary.
- A Market buyer pays a percentage over a shared market value, not a
  fixed price, and settles for another kind of investment at a lower
  premium when nobody owns the kind they want.
- One counteroffer on a buyer's price, a shared resale index and the
  optional Market Lab.
- A Market card that can cut one payday, and startups and restorations
  that take two paydays to open.
- A split keeps the value of a holding the same instead of doubling it.
- Dreams are funded at one of four ports on a 20-space Club board.
- Bankruptcy also halves the bank loan and writes off the unpaid balance.
- Statements are calculated for you. There is no auditor.

### Follow the money

**Finances** and the board guide show monthly **Income** and **Expenses**
and today's **Assets** and **Liabilities**. Assets are cash and
investments only. Your home and car are not listed as assets because
they pay nothing, but their loans are liabilities, so most players start
with a negative net worth. On phones, tap **Details** for
individual amounts and arithmetic. Gold marks the most recent financial
change, not every action this turn. Use **Highlights** to hide it.
Duplicate investments share a statement row. The Club statement includes
the assets and debts in trust, with the old city accounts available to
expand. They are not counted twice.
See [game mechanics vs. real life](REALISM.md) for worked examples and limits.

## Architecture and hosting

React and TypeScript render the board. `src/game.ts` is the shared rules
engine. `src/economy.ts` calculates the statements and credit limits.
`src/exchange.ts` handles trades and settlements. `src/landing.ts` selects
the route and draws from `src/tales.ts` and `src/listings.ts`. Deal decks
are shared and drawn without replacement until exhausted.
The chosen story, receipt and any negotiation travel with the turn so
refreshing or joining from another device does not redraw the result.
Each move records what happened in `game.last` as a list of events from
`src/events.ts`, such as `rolled`, `payday`, `deal` or `bought`. The
screens use it for feedback, not to decide the next move. `src/audio.ts` draws all 76 sounds
with Web Audio oscillators and filtered noise, so there are no audio
files to download and sound works offline. The compiler requires a sound
for every event and a test checks that every event can happen.
Local games run entirely on the device. The online client sends
commands, never replacement state. `server/room-service.ts` owns random rolls,
seat and turn checks, the host start rule and versioned SQLite writes.
Room updates are polled every 1.8 seconds while visible, with a refresh
when the tab becomes visible. A seated opponent
can skip the current decision after three minutes of inactivity. Other
responders keep their opportunity. Bots use `src/bot.ts` on the device
or server. The last 100 activity entries are a feed, not a full journal.

### Learning exercise: follow a turn through the code

1. Run `npm run dev`. Start solo, pick Architect in Game options, leave
   the guide on and roll. In `src/Playbook.tsx`, `lesson` chooses the hint
   from the live game. Change the first hint and save. Vite updates the
   browser without a deployment. Refreshing a saved game is not a new roll.
2. In `src/game.ts`, `play` takes the previous state and a move, applies
   the rules and returns new state. `cash` in a moment is the balance
   difference; `flow` is the difference between monthly income after bills
   before and after the move. Buying the vending machines, for example,
   costs $1,200 once and adds $75 per month. The counter animation is only
   a display in `Cash`; the full balance changes immediately.
3. Compare `game.last` with `game.moments`. For a roll, draw and pass
   between polls, `last` only knows about the pass. `moments` retains the
   most recent 24 summaries. `src/session.ts` remembers the last move
   number seen, not just the room version: several bots can play in one
   version. `src/Board.tsx` shows up to three new summaries and schedules
   the last four sounds in order. History keeps the longer list. Rejoining
   doesn't replay old audio. This is catch-up, not a WebSocket connection.
4. To experiment with pacing, change a multiplier in `paces` in
   `src/session.ts` and play against two bots. Travel time comes from the
   same `moveTiming` as the pawn; the multiplier only changes reading time.
   No changes to bot strategy or online commands are needed.
5. Inspect `git diff` and `git status --short`. Test with `npm run lint`,
   `npm test`, `npm run build` and `npm run test:cloud`. The room tests
   exercise the server; the browser tests also simulate a jump of several
   moves in one response. Use a normal and private browser window to
   try two seats yourself. The local Worker does not use production D1.

### Cloudflare production

Release the web/PWA from `mobile/bay-exchange`, not `main`. The `capital-bay`
Worker serves `dist/` and runs the API in `server/worker.ts`. The
`capital-bay-rooms` D1 database holds multiplayer games separately from the
code and assets. Local SQLite games are not copied to Cloudflare. Local
browser saves and room seats are specific to the device and site origin.

1. Branch from an up-to-date `mobile/bay-exchange`, make a small change and
   try it with `npm run dev`. For the Cloudflare runtime, use `npm run build`
   then `npm run preview:cloud` (local D1, `http://127.0.0.1:14175`).
2. Push the change and open a PR **into `mobile/bay-exchange`**. Check
   the test results before merging. Neither pushing nor merging deploys.
3. Switch back to `mobile/bay-exchange`, run `git pull --ff-only`, `npm ci`
   and `npx wrangler whoami`. Use `npx wrangler login` if needed.
4. Run `npm run deploy`. This checks the branch against GitHub, runs lint,
   rules, build and local Worker browser tests, applies pending D1 migrations
   and publishes the Worker and assets tagged with the Git commit. Review
   SQL changes **before** releasing. Keep schema and game state compatible
   with old clients, saved rooms and the previous Worker.
5. Check `/health` for `{"status":"ok"}`, then open the site on two devices,
   join a private room, roll and refresh. Existing PWA tabs may need to be
   closed and reopened for new code. Keep the same hostname for saves.

If a release breaks play, use `npx wrangler deployments list` and
`npx wrangler rollback <previous-version-id>` to restore a known good
Worker and its assets. This does **not** revert D1, Git or browser saves.
Fix the branch before the next deploy. Do not replace the database binding
on updates. Keep Wrangler credentials out of the repository.

Monitor [Workers](https://developers.cloudflare.com/workers/platform/pricing/)
and [D1](https://developers.cloudflare.com/d1/platform/pricing/) usage.
The free plan allows 100,000 dynamic requests daily across the account.
Four visible players polling every 1.8 seconds use up to 8,000 per hour
before moves. Static assets do not use that allowance. Online play can
stop until the quota resets; local games do not need the API.

### Alternative Node hosting

Deploy the built app and Node API together behind HTTPS on **one instance**
with a private persistent local disk. Install with `npm ci`, build with
`npm run build`, and run `npm start` from the project root. Only `dist/`
is served. `/health` is a process readiness endpoint. Use Node 24 LTS
or newer. Do not expose the Vite dev server as the production server.

| Setting | Purpose |
| --- | --- |
| `HOST`, `PORT` | Defaults to `127.0.0.1:3000`. Bind `0.0.0.0` inside a managed container. |
| `ROOM_DB` | Defaults to `capital-bay.sqlite`. Use an absolute path in a writable mounted directory outside `dist/`. |
| `TRUST_PROXY_HOPS` | Optional trusted reverse-proxy count for IP rate limits. Set only behind a fixed proxy chain. |
| `APP_ORIGIN` | Optional additional web origin for a separate frontend. Native localhost origins are included. |
| `INVITE_ORIGIN` | Optional server setting for the web game origin printed in invitations, without a trailing slash or path. Defaults to the browser origin or, in a native build, the room server. Use an HTTPS web address in production. |
| `VITE_ROOM_ORIGIN` | Build-time HTTPS API origin without trailing slash. Required for native online play. Web defaults to same-origin. |

`GET /api/open` lists up to 15 non-full, explicitly listed lobbies with
activity in the past ten minutes. Started games are never listed.
Room codes are invitations, not accounts. A random seat token stays on
the device; only its hash is stored server-side. Do not log authorization
headers. Games are inaccessible seven days after the last change, and
expired records are pruned on room creation. There is no account recovery
or lobby host migration. Use nicknames; other players can see statements.
Use SQLite-aware backups, test restoration, monitor latency and rate
limits, and load-test before scaling. Use a transactional managed database
and shared rate limiting before adding replicas.

## Mobile builds

Use Capacitor 8 with Xcode 26+ (Swift Package Manager) and Android Studio
with **JDK 21**, Android SDK platform 36 and build tools 35. Configure
`ANDROID_HOME` and `JAVA_HOME`. With no room origin, native builds
explicitly offer offline play only.

```sh
VITE_ROOM_ORIGIN=https://replace-with-your-host.example npm run native
npx cap open ios
npx cap open android
./android/gradlew -p android assembleDebug
```

`npm run native` rebuilds `dist/` without a service worker and syncs both
native projects. Run `npm run build` again for the web/PWA release.
Run the App scheme on an iOS simulator and launch the Android debug APK
on an emulator. Check the menu renders, start solo and roll once. A build
alone will not detect lifecycle errors at launch. The iOS scene manifest
loads the Capacitor bridge from the Main storyboard.

Every card shows one of 44 pictures of its own subject: a pay slip on payday, the
car wash on the car wash deal, a nursery on Baby. `src/tales.ts` names the
picture for each story and a test checks that each one matches and exists.
The seven harbour views are kept for the Club and its ports.

Run `npm run art` to regenerate the poster, icons, launch art, harbour
views, night board and the 44 everyday card pictures. `node scenes.mjs`
redraws just the card pictures, or only the ones you name, such as
`node scenes.mjs carwash boat`.
Before distribution, verify the application ID (`com.bittu355.capitalbay`),
store branding, release version and signing identities, configure the
live room origin, publish privacy disclosures and test on physical devices.
Web releases do not publish to the App Store or Play Store.

## Verification

```sh
npm run lint
npm test
npm run balance
npm run build
npx playwright install chromium webkit
npm run test:ui
```

`npm run test:ui` starts an isolated Node server with an in-memory database
on port 4175. `npm run test:cloud` runs the same suite against a local Worker
and local D1 on port 14175. The previous game, scratch script, and Firebase hosting
workflows are preserved as inactive historical files in `legacy/`. They
are not part of the app, checks or deployment. This branch does not
change any previously deployed site or Firebase rules.

### Balance check

`npm run balance` runs five seeded solo games for each profession and dream
pair. It counts **rolls**, not clicks, minutes or turns shared across seats.
679 of 680 games ended in a win. One ended when a bankruptcy still left
no spare income. These are separate runs with different rules,
decks and bot strategies, not identical games replayed with one variable
changed.

| Milestone | Harbor Stories median (`3acc8ed`) | 20-space Bay Exchange median (`e2214f1`) | 24-space median | 24-space 10th to 90th percentile |
| --- | ---: | ---: | ---: | ---: |
| First Rat Race escape | 30 | 42 | 49 | 33 to 78 |
| Win | 43 | 52 | 61 | 43 to 89 |

125 games ended with a dream and 554 with income growth. The bot declared
bankruptcy 27 times across 9 games. Profession medians range from 38 to
65 rolls to escape and 51 to 75 to finish. The physician is the slowest:
a month of that household's expenses on Downsized is the largest bill in
the game. These results measure one strategy, not competitive fairness or
human play time. Check both win paths and first-player advantage with real
groups of two and four.
