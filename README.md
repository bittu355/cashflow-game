# Capital Bay

An original turn-based financial strategy game for web, Android and iOS.
Choose a career and a dream, balance interest payments against investment
returns and reach financial freedom. All prices and interest rates are
fictional game mechanics, not investment advice.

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
assets instead. Previous Firebase saves are not imported. To compare
editions, use different ports and `ROOM_DB` paths and start fresh games.
Older games can contain different prices, payout rates and board positions.

## How to play

Play solo, race Marina (a rule-based opponent), pass a device between two
to four people, or share an eight-character private room code. Each player
chooses one of 12 professions and one of eight dreams.

Tap a space to learn about it. Tap the die or **Roll dice** to move. An
illustrated story appears with the result and choices. **Roll details**
or **See what changed** opens the receipt. It records the original roll,
not later trades. Paydays settle before the landing event, even when a
roll crosses two paydays. Check **History** to revisit a story.

### Rat Race

- The daytime board has 20 spaces. Every five steps you collect salary
  and investment income minus expenses. Deal and Payday offer two of 20
  investments. Open either to review its full price, debt, monthly income,
  downside and potential resale proceeds. Buying ends the turn. Looking,
  borrowing and paying off a loan do not.
- Life brings one-time bills or windfalls. Family adds $240 per month per
  child, up to three. A $600 Community workshop adds $500 to each of the
  next two paydays. A negative cash balance blocks rolling. Raise cash by
  selling or borrowing; after liquidation, restructuring clears negative
  cash and bank credit but costs a turn and any remaining bonuses.
- **Escape:** investment income alone must cover all expenses, including
  mortgage interest, for two consecutive paydays. Salary, workshop bonuses
  and sales do not count. Losing coverage resets the streak. Finish a turn
  with at least one month of expenses in cash **plus outstanding bank
  credit** so a new loan cannot fill the reserve.

### Risks and sales on both boards

- **Risk** targets a type of investment you own. Pay for protection now or
  take a 50% chance of losing half that category's gross income on the next
  payday only. Interest remains due. With no investments you get a household
  bill instead. **What if income falls?** on an investment is a separate,
  consequence-free calculator.
- **Buyer** favours properties. **Market** can bring a bid on any investment.
  If there is no eligible investment, tour two properties for sale. A bid
  applies to one specific purchase until the turn ends. Counter once: the
  buyer either adds eight percentage points to the premium or walks away,
  with equal odds. A counteroffer never commits you to selling.
- **Finances** lets you review a sale on your turn even without a bid.
  The shared market index updates every four rounds. The full purchase
  price moves in proportion to the change since purchase. Apply any buyer
  premium, subtract 2% closing costs for property and pay off the mortgage.
  Cash received is not profit: compare it with the original cash invested.

### Harbor Club

The new circuit has 16 spaces around a night harbour. Each player changes
boards independently. Salary and salary tax stop, new bank credit closes
and investments pay every four spaces. Other debts still cost interest.

- Venture and Payout pair a business with a development or fund. The 12
  Club investments require $8,500 to $38,000 in cash. Contract pays $1,500
  once plus $500 for each type you own: property, business and shares.
- **Fund a dream:** own a Club investment through two payouts, then pay for
  your dream with the reserve intact. Selling your last Club investment
  resets the payout count.
- **Or grow income:** increase monthly investment income after mortgage
  interest by $5,000 over your entry amount. The first player to meet
  either win condition wins. A sale that breaks ongoing coverage ends your
  turn, brings back your salary and tax and returns you to the Rat Race.

### Follow the money

**Finances** and the board guide show monthly **Income** and **Expenses**
and today's **Assets** and **Liabilities**. On phones, tap **Details** for
individual amounts and arithmetic. Gold marks the most recent financial
change, not every action this turn. Use **Highlights** to hide it.
Duplicate investments share a statement row but can be sold separately.
See [game mechanics vs. real life](REALISM.md) for worked examples and limits.

## Architecture and hosting

React and TypeScript render the board. `src/game.ts` is the shared rules
engine. `src/landing.ts` selects the route and draws from `src/tales.ts`
and `src/listings.ts`. Each player has a short history to reduce repeats.
The chosen story, receipt and any negotiation travel with the turn so
refreshing or joining from another device does not redraw the result.
Local games run entirely on the device. The online client sends
commands, never replacement state. `server/rooms.ts` owns random rolls,
seat and turn checks, the host start rule and versioned SQLite writes.
Room updates are polled every 1.8 seconds while visible. A seated opponent
can skip a turn after three minutes of inactivity. The last 100 actions
are a player-facing feed, not an immutable accounting ledger.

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
All 480 games finished. The comparison uses the same starting seeds and
each version's own bot; changing the decks changes the subsequent draws.

| Milestone | Previous median (`18da215`) | New median | New 10th to 90th percentile |
| --- | ---: | ---: | ---: |
| First Rat Race escape | 15 | 30 | 23 to 41 |
| Win | 21 | 43 | 36 to 52 |

249 games ended with a dream and 231 with income growth. Profession medians
range from 24 to 42 rolls to escape and 39 to 48 to finish. A physician
typically spends longer in the Rat Race but starts the Club with more room
to invest. These results measure one strategy, not competitive fairness
or human play time. Next, compare first-time and experienced players in
two- and four-player matches, especially time spent on the second board.
