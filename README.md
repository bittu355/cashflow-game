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
after refreshing. Starting a replacement asks for confirmation. Clearing
site data loses the local game and online seat. The web build precaches
the app after the first successful visit; the native build bundles the
assets instead. Bay Exchange uses separate save keys and an `exchange_rooms`
table. It leaves Harbor Stories saves and rooms alone. Start a new game
rather than importing a turn from an older edition.

## How to play

Play solo or with up to six players, including bots. Pass a device around,
share an eight-character private room code or find an open room. Rooms are
private unless the host chooses to list them. The host can fill empty seats
with bots before starting.

Choose one of eight dreams. Each player gets a profession card from a
pool of 17, with their own salary, bills, loans and childcare costs. For
solo practice, pick a profession under **Game options**. Starting cash is
one net payday plus savings. In multiplayer, the highest opening roll
starts, with a random tie-break.

Tap a space to learn about it. Tap the die or **Roll dice** to move. An
illustrated story appears with the result and choices. **Roll details**
or **See what changed** opens the receipt. It records the original roll,
not later trades. All paydays settle before the landing event. Check
**History** for recent stories and a chart of net worth or monthly cashflow.

### Rat Race

- **Payday:** roll one die around 20 spaces. Collect income minus expenses
  at each of three paydays, whether you pass or land on it. On Community,
  give one twelfth of monthly income, rounded up, to choose one or two dice
  for each of your next two rolls.
- **Deal:** pick small or big before seeing the offer. The decks have 14
  listings each. Small deals need up to $4,200 or open the exchange; big
  deals need up to $16,200. Some prices vary by 20% without a change in
  income. Check the down payment, attached debt and monthly return. Looking
  or visiting the bank does not commit you to buying.
- **Offer to another player:** pass an eligible deal to one city player
  for a fee of $0 to $5,000. They can buy, decline or propose a lower fee
  they can afford. Acceptance completes both payments at once. A refusal
  closes the deal without payment.
- **Household:** Life brings bills or windfalls. Spending costs cash once;
  some bills can go on credit instead. Family adds monthly childcare for
  up to three children. A layoff pauses salary and tax, charges the month's
  shortfall, cancels your pass and costs two turns. Retrain for $850 to
  save one turn. You can still respond to shared opportunities.
- **Escape:** passive income must be **higher than** monthly expenses,
  including interest. Salary, sale gains and loans do not count. With
  non-negative cash, join before rolling or keep playing in the city.
  A layoff, debt recovery or an unsettled contract delays entry. There is
  no longer a two-payday streak or a separate cash reserve requirement.

### Markets and sales

- **Exchange:** each city player gets one order or a pass at the same
  quotes. Responding to someone else's roll does not use your next turn.
  Trade whole units of two stocks, an index fund or gold. Sell part of a
  position, oldest purchases first. A split doubles units and halves price
  and dividend. A consolidation reverses this and pays odd half units in
  cash per purchase.
- **Buyer:** owners of the named property or business respond in turn.
  Negotiate once: the buyer adds eight percentage points to the premium
  or leaves, with equal odds. You still choose whether to sell. No buyer
  means no ordinary sale. Deposits redeem at face value.
- **Market:** watch for offers, exchange openings, planning approvals,
  repairs, storm damage, partnership buyouts and early startup openings.
  The shared resale index changes every four rounds. Apply it to the
  full price since purchase, add the buyer premium, then subtract 2%
  closing costs on property and pay off attached debt. Compare the cash
  left with the original cash invested to see the gain or loss.
- **Market Lab** is optional. It adds a starter investment, property swaps
  and one-opening Call, Put, Straddle and Short contracts. A contract
  replaces your order and settles at the next opening before any split.
  The ticket shows the amount at risk and example outcomes.

### Risk and recovery

- **Risk** targets a type of investment you own. Pay for protection now or
  take a 50% chance of losing half that category's gross income on the next
  payday only. Interest remains due. Without an eligible payout you get a
  household bill instead. **What if income falls?** on an investment is a
  separate, consequence-free calculator.
- **Bank:** borrow or repay in $500 steps. Bank credit costs 8% each
  payday. Repay other personal debts in full. Interest never pays down
  principal. Selling an investment clears its attached loan, not any
  separate credit used to fund the down payment.
- **Cash shortfall:** resolve negative cash before continuing. Consider
  a port shift, credit or a sale in Finances. A shift pays once and costs
  your next turn. An emergency sale recovers 60% of the original cash
  outlay unless a buyer pays more. Deposits still return their full value.
- **Debt recovery:** with no investments left and cash still negative,
  clear bank credit and halve card, store, consumer and vehicle debt. Work
  two missed turns for a cash buffer. Credit and Club entry stay closed
  for two paydays. A repeat plan that still leaves non-positive cashflow
  retires the player.

### Harbor Club

Players switch independently to a 20-space night circuit. Entry is
permanent. The trust takes over your city accounts and locks in a payout
of eight times investment income after investment loan and bank credit
interest. Keep your cash. Salary, household bills, city trades and new
borrowing stop. Collect once on entry, then collect the trust payout plus
project income at each of four ports you pass or land on.

- **Businesses:** roll two dice. The 12 sites cost $32,000 to $138,000.
  Two require a permit roll: 1 or 2 loses the entire outlay. Flags mark
  ownership. Land on your own site to expand or pay a rival up to $6,500
  on theirs. Audit, Lawsuit and Divorce take 25%, 50% and 75% of cash
  respectively, not the businesses.
- **Dreams:** land at the starred port and pay for your chosen dream to
  win. A $28,000 Community donation buys a permanent choice of one to
  three dice. Alternatively, sponsor a different dream at its port for
  $45,000 to get that pass and raise the cost of that dream by $45,000.
- **Income:** the first player to add $36,000 per month from Club projects
  also wins immediately. The trust payout and access fees do not count.

### Follow the money

**Finances** and the board guide show monthly **Income** and **Expenses**
and today's **Assets** and **Liabilities**. On phones, tap **Details** for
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
Local games run entirely on the device. The online client sends
commands, never replacement state. `server/rooms.ts` owns random rolls,
seat and turn checks, the host start rule and versioned SQLite writes.
Room updates are polled every 1.8 seconds while visible. A seated opponent
can skip the current decision after three minutes of inactivity. Other
responders keep their opportunity. Bots use `src/bot.ts` on the device
or server. The last 100 activity entries are a feed, not a full journal.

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

Run `npm run art` to regenerate the poster, icons, launch art, seven story
scenes and night board. `node postcards.mjs` regenerates just the new scenes
and board.
Before distribution, verify the application ID (`com.bittu355.cashflow`),
store branding, release version and signing identities, configure the
live room origin, publish privacy disclosures and test on physical devices.
No hosting, App Store or Play Store release is automated.

## Verification

```sh
npm run lint
npm test
npm run balance
npm run build
npx playwright install chromium webkit
npm run test:ui
```

The browser suite starts an isolated server with an in-memory database
on port 4175. The previous game, scratch script, and Firebase hosting
workflows are preserved as inactive historical files in `legacy/`. They
are not part of the app, checks or deployment. This branch does not
change any previously deployed site or Firebase rules.

### Balance check

`npm run balance` runs five seeded solo games for each profession and dream
pair. It counts **rolls**, not clicks, minutes or turns shared across seats.
All 680 games finished. The previous edition had 12 professions and 480
games. These are separate runs with different rules, decks and bot
strategies, not identical games replayed with one variable changed.

| Milestone | Harbor Stories median (`3acc8ed`) | Bay Exchange median | Bay Exchange 10th to 90th percentile |
| --- | ---: | ---: | ---: |
| First Rat Race escape | 30 | 42 | 29 to 61 |
| Win | 43 | 52 | 40 to 71 |

148 games ended with a dream and 532 with income growth. Profession medians
range from 37 to 61 rolls to escape and 47 to 68 to finish. These results
measure one strategy, not competitive fairness or human play time. Check
both win paths and first-player advantage with real groups of two and four.
