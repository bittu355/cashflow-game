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
assets instead. Previous Firebase saves are not imported.

## Rules

- Open a deal before buying. The preview shows the cash stake, mortgage,
  monthly income, payback period and effect on your own finances. Try
  **What if income falls?** to explore a missed payout without taking a turn.
  A loan preview never borrows for you.
- Tap **See what changed** after a roll to reconcile the cash movement.
  **Finances** and the board's calculation guide use the same four totals:
  monthly **Income** and **Expenses**, plus **Assets** and **Liabilities**
  today. On smaller screens, tap **Details** to see the individual amounts
  and the arithmetic. Gold marks the player's most recent financial change,
  not the sum of all actions this turn. Use **Highlights** to hide them.
  Duplicate investments share a row but can still be sold separately.
  See [game mechanics vs. real life](REALISM.md) for the model's limitations.
- Play solo, race Marina (a rule-based opponent), pass a device between
  two to four people, or share an eight-character private room code.
- The 20-space circuit pays monthly cashflow every five steps. A roll can
  cross two paydays. The Rat Race compares gross investment income with
  all expenses, including mortgage interest. The Harbor Club growth target
  uses net passive income (investment income less mortgage interest).
- Deal and Payday offer two investments. The Harbor Club adds a venture.
  A purchase ends your turn; selling, borrowing and full repayments do not.
  Mortgages close on sale. The resale index changes every four rounds;
  Market adds 25 percentage points to the equity value.
- A community workshop costs $600 and adds $500 to each of the next two
  paydays. Family increases expenses by $240 per child (maximum three).
  Cash below zero must be covered by sales or credit. After liquidation,
  restructuring clears negative cash and bank credit at the cost of the turn.
- Cover expenses with investment income to enter the Harbor Club.
  A player must maintain coverage. Win by paying the selected dream price
  or growing net passive income by $3,000/month beyond the entry amount.
  The first winner ends the match.

## Architecture and hosting

React and TypeScript render the board. `src/game.ts` is the shared rules
engine. Local games run entirely on the device. The online client sends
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
Run `npm run art` to regenerate the original poster, icons and launch art.
Before distribution, verify the application ID (`com.bittu355.cashflow`),
store branding, release version and signing identities, configure the
live room origin, publish privacy disclosures and test on physical devices.
No hosting, App Store or Play Store release is automated.

## Verification

```sh
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run test:ui
```

The browser suite starts an isolated server with an in-memory database
on port 4175. The previous game, scratch script, and Firebase hosting
workflows are preserved as inactive historical files in `legacy/`. They
are not part of the app, checks or deployment. This branch does not
change any previously deployed site or Firebase rules.
