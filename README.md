# Red Pill

A turn-based money game for web, Android and iOS, for one to six players.
You start in the Matrix: a job, a stack of bills and payday after payday.
Build enough investment income to live without the salary and you can
quit. Outside is the Real World: whole businesses, good times and
slumps, and a dream that you pay for in three stages. All prices and rates
are fictional game mechanics, not investment advice.

The game was called Capital Bay until December 2026. The Cloudflare
Workers, database, save keys and release header still use that name.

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
assets instead. A game saved as Capital Bay opens under the new rules:
`src/upgrade.ts` keeps the Matrix as it was and moves anyone who had reached
the Harbor Club onto the road at the same distance from their dream.
Online tables are upgraded the same way when somebody next opens them.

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

### When someone leaves

- **Take a break:** use the menu button, then **Rejoin**. Your seat waits.
- **Leave for good:** open **Leave table** in the lobby or under Players. In
  a lobby the seat reopens and the next player becomes host if needed. In a
  game a bot plays on and the old seat ticket stops working.
- **Someone goes quiet:** after three minutes any other player can choose
  **Let a bot play**. The absent player sees **Take back my seat** on return.
  In a quiet lobby, any player can start after three minutes.
- **Nobody is present:** the table waits for an away player for up to seven
  days instead of letting bots finish. It ends when everyone has left.

### Table chat

For a local live table, run `npm run build` and `npm run preview:cloud`.
Open `http://127.0.0.1:14175` in two browser profiles. Create a private
or listed room in one and join it in the other. Live codes start with
the digit **1**. Use a suggested nickname or the table gives you an animal. Local games, practice and the Node server don't use chat.

- Open **Chat** beside Players. Choose a quick reply or switch to **Deal
  talk**. Everyone seated can see quick replies unless they block a sender.
  There are no direct messages. A mute hides the unread badge.
- Try **Discuss this deal** when working out a purchase or referral fee.
  Return to the same offer with your private numbers intact. The chat
  can show a card's name, never your draft. Agreeing on a fee in chat
  doesn't make an offer, take out a loan or stop the clock. Use the board
  to confirm. An expired decision cannot be reopened.
- Use the shield or a message's options to block a player or report a
  message or nickname. Hosts can pause a seat's posting without changing
  the game. Reports in local development only go to the local test queue.
- Rejoin with your original seat to read the conversation since you joined,
  including earlier pages. After the game, **Good game!** and **Play again?**
  replace the deal replies. Leaving a lobby deletes your messages there. Removed messages and
  blocked senders are hidden. The room becomes read-only **for chat only**
  at 5,000 messages, rather than silently losing early discussions.

### Local Wi-Fi

For a Wi-Fi playtest, replace the example IP below with this computer's
LAN address. Use a trusted network: this example uses HTTP, not HTTPS.

```sh
npm run build
ROOM_DB=:memory: HOST=0.0.0.0 PORT=5183 INVITE_ORIGIN=http://192.168.1.20:5183 npm start
```

The host can now open `http://127.0.0.1:5183` and the QR code points
to the Wi-Fi address. These test rooms disappear when the server stops.
Without `INVITE_ORIGIN`, open the Wi-Fi address directly on the host.
A loopback address only works on that device, so the game hides the QR
code for loopback links.

### At the table

Choose **Quick** or **Full**, then one of eight dreams from its picture.
A quick game starts with $15,000 saved and two dice, and dreams cost half
as much. The times shown come from simulated games at 10 to 20 seconds a
decision. Each player gets a profession card from a pool of 17, with
their own salary, bills, loans and childcare costs. For solo practice,
pick a profession under **Game options**. Starting cash is one net payday
plus savings. In multiplayer, the highest opening roll starts, with a
random tie-break.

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
**Money changes** shows moves that changed the acting player's cash or
monthly cashflow, plus purchases where another player accepted the fee.
The detailed log also works for older saves without timeline entries.

Every roll, landing, deal, bill, sale and win has its own sound. Other
players' moves are quieter than yours and a chime marks your turn. The
first tap of a visit wakes the speaker, so its own click is silent. On
an iPhone, sound follows the ring/silent switch.
The sliders button opens **Game settings** for sound, volume, optional music,
vibration on supported browsers and local bot pace (Quick, Normal or
Relaxed). Online bots play on the server. A catch-up shows new moves
received while watching. Rejoining keeps past moves in History without
replaying the recap. Reduced motion skips the cash count and victory
animation.

In multiplayer, tap **Players** to compare cash, net worth and progress
in both worlds. Select a player to open their statements. The turn strip
shows who is deciding, even if someone else rolled. A red dot on **Board**
means it's your move. Tap the turn button to return. When the game
ends, open any player's final statements and balance history.

### Work it out

Standard play goes straight to the review. To try the numbers first,
switch on **Work it out** in **Game settings** or on the guided solo
profession card. It applies to ordinary property and business deals
that start paying next payday. Shares, special projects and the
businesses outside the Matrix keep their own reviews. The setting is local, per seat in pass-and-play.

1. Read the price, cash due, any fee, rent or payout and loan terms. If
   cash falls short, estimate the smallest bank loan. Otherwise estimate
   the cash left. Choose **Down**, **Same** or **Up** for the change in
   monthly cashflow, not the new household total.
2. **Check my numbers** compares your work with the calculation. Retry or
   use **Show me how** to skip the arithmetic. Neither sends a move.
   Answers are not saved or shared. You can go back, pass or offer an
   eligible deal without filling anything in. Online play does not pause.
3. **Visit bank** opens a preview. Compare **Loan only** with **If you
   also buy**. Only **Borrow** takes credit. Return to the offer to make
   a separate purchase. Passing, a declined counteroffer or an expired
   decision does not cancel a confirmed loan.
4. Open the **Decision receipt** on the board or in **History**. Compare
   the whole decision with the purchase alone, inspect the entries or
   try **Check the books**. The game posts the real amounts only once.

### Practice table

Choose **Practice table** on the menu. You don't need a particular roll
or a new save. Leaving resets the exercise. Your local game, saved seat
and regular Work it out setting stay intact.

- **Open three-bed house:** start with $3,000. Try the same house with
  $4,000 and $15,000. What changed about the risk? What stayed the same?
- **A referral for Ben:** play both seats. Try **Suggest a lower fee**,
  **Show financing** and **Compare both fees** before borrowing. Compare
  the two receipts if Ana accepts. Replay and decline instead.
- **Buy or repay?** Compare the vending machines, clearing bank credit
  and keeping cash under **What else could I do?**
- **First train:** read the notice, choose an evening out and investigate
  the listings. Revisit the notice in History. Replay with different
  terms or try applying the idea to the power cuts.
- **Leaving the job:** see what one broken car wash does to Ana's month
  without a salary. Then choose between two businesses that earn the same
  until sales fall by a tenth.
- **More situations:** try a morning shift or negotiate a partnership.
  Joint ownership and the station story are exercises, not match rules.

See [the worked examples](REALISM.md#example-the-three-bed-house) after
trying the cases.

### The Matrix

It is night over the city in the middle of the board. The sun comes up as
your investments cover more of your bills.

- **Board:** roll one die around 24 spaces, or two in a quick game. Every second space is a Deal.
  The others are three Paydays, three Spending and three Market spaces,
  plus Community, New arrival and Laid off.
- **Payday:** collect income minus expenses each time you pass or land on
  a payday. If the amount is negative, you pay it.
- **Deal:** pick local or major before seeing the card. Local deals cost
  $5,000 or less. Major deals need a down payment of $6,000 or more, so
  no card falls in the $1,000 between. The local deck has 56 cards:
  24 share cards and 32 deals. Twelve are condos, flats and houses. The
  rest are vending machines, food carts, kiosks, an arcade, parking,
  fixer-uppers, start-ups, certificates of deposit, a partnership and
  ten acres of land. The major deck has 42: houses, cottages, duplexes,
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
  afford. Every player who owns units may sell at that price, even while
  missing turns or after quitting. Sales use the oldest purchases first. Two cards
  split a stock or fund: units double while the price and dividend halve.
  The next time it reverses and pays odd half units in cash.
- **Offer to another player:** pass an eligible deal to one player in the Matrix
  for a fee of $0 to $5,000. They can buy, decline or propose a lower fee
  they can afford. They must have the cash to cover the purchase and fee
  before sending a binding counteroffer. Acceptance completes both
  payments at once. A refusal closes the deal without a purchase or fee.
- **Spending:** the bill is mandatory. There are 42 cards and most are a
  few hundred dollars. The largest, a $4,500 motorbike, can go on credit
  instead, as can 13 others.
- **New arrival:** adds monthly childcare for up to three children.
- **Laid off:** pay one month of total expenses and miss two turns. This
  also ends any favours. You can still sell when a card names something
  you own.
- **Community:** give 10% of total monthly income, rounded up, and people
  owe you three favours: choose your dice on each of your next three rolls,
  with one more die available than usual.
- **Quitting:** the board asks one question. What would be left each month
  without the job? Salary and payroll tax stop, a 10% tax on what your
  investments make after interest starts, and every other bill stays. If
  the answer is above zero, you owe the bank nothing, no contract is open
  and cash is not negative, you can quit before any roll. Or keep the job
  and roll. The choice comes back every turn.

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

### The Real World

You keep your investments, your debts, your bills and your statement.
There is no salary and the bank gives no new credit.

- **The road:** roll two dice along 20 spaces, five to a **Payout**. Each one you pass or land on pays twelve months of cashflow at once. If your
  cashflow is negative, it costs you twelve months.
- **Businesses:** twelve, from a corner bakery ($14,000 down) to a packaging
  plant ($110,000 down). Each has normal sales, costs that include a
  manager, and a loan at 1% a month. Costs move half as far as sales, so
  thin margins are fragile. There is one of each. Its owner can open one
  more branch.
- **Run it yourself:** before any roll, take over one place, keep its
  manager's pay and roll one die instead of two. Illness then costs you six
  months of cover. Hire a manager again whenever you like.
- **News:** sales for one kind of business rise or fall by 10% to 25%, for
  good, up to 30% in total. Other cards move the whole economy or bring a
  buyer who pays 25% to 40% over market value. The four-round market index
  also moves sales.
- **Life:** bills, windfalls, illness and three offers you can refuse. Say
  yes and you get three favours: a choice of dice.
- **Before you quit:** the game shows how many payouts the dream would take
  at today's income. In simulated casual games, waiting until it was within
  25 cut the slowest tenth of quick games from 44 turns outside to 25.
- **The dream:** three stages, one a turn, on any turn you can afford one.
  In total they cost $160,000 to $300,000, half that in a quick game. The
  last stage also needs enough cashflow to carry the dream's monthly cost.
  Paying for it wins.
- **Going back to work:** possible when cash or cashflow is negative. The
  salary and the Matrix start again. Investments, debts and paid stages stay.

### House rules

The shape of the Matrix, paydays, deal sizes, share cards, giving, layoffs,
bank loans and bankruptcy follow the rules that players of classic
rat-race board games expect. These parts are Red Pill's own:

- Everything after quitting: the road, payouts, businesses with
  sales and costs, running one yourself, news, life offers, dreams in
  stages and going back to work.
- The quick game.
- Every card is original. The four decks are the size of the classic
  board game's: 56 local deals, 42 major deals, 42 Market cards and 42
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
- Bankruptcy also halves the bank loan and writes off the unpaid balance.
- The game keeps the official books. Practising a posting is optional.

### Follow the money

**Finances** and the board guide show monthly **Income** and **Expenses**
and today's **Assets** and **Liabilities**. Assets are cash and
investments only. Your home and car are not listed as assets because
they pay nothing, but their loans are liabilities, so most players start
with a negative net worth. On phones, tap **Details** for
individual amounts and arithmetic. Gold marks changed rows. When a
purchase follows financing, switch between **Whole decision** and
**Last move only**. Only the comparison changes, not the balances.
Use **Highlights** to hide it.
Duplicate investments share a statement row. The statement is the same
before and after quitting. Outside, its monthly figures are paid twelve
at a time.
See [game mechanics vs. real life](REALISM.md) for worked examples and limits.

## Architecture and hosting

React and TypeScript render the board. `src/game.ts` is the shared rules
engine. `src/economy.ts` calculates the statements and credit limits.
`src/exchange.ts` handles trades and settlements. `src/landing.ts` selects
the route and draws from `src/tales.ts` and `src/listings.ts`. `src/world.ts`
holds the businesses, news and life cards outside the Matrix and `src/dreams.ts`
the dreams. Deal decks
are shared and drawn without replacement until exhausted.
The chosen story, receipt and any negotiation travel with the turn so
refreshing or joining from another device does not redraw the result.
Each move records what happened in `game.last` as a list of events from
`src/events.ts`, such as `rolled`, `payday`, `deal` or `bought`. The
screens use it for feedback, not to decide the next move. `src/audio.ts` draws all 78 sounds
with Web Audio oscillators and filtered noise, so there are no audio
files to download and sound works offline. The compiler requires a sound
for every event and a test checks that every event can happen.
Local games run entirely on the device. The online client sends
commands, never replacement state. `server/room-core.ts` owns random rolls,
seat and turn checks, the host start rule and seat-specific board views.
`server/room-service.ts` applies versioned SQLite/D1 writes for standard rooms.
`server/game-room.ts` commits live rooms to the SQLite storage of one Durable
Object per code. It pushes committed snapshots over a hibernating WebSocket.
Standard rooms and live clients without a healthy socket poll every 1.8
seconds while visible. A seated opponent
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
   doesn't replay old audio. Catch-up works with polling and live updates.
4. To experiment with pacing, change a multiplier in `paces` in
   `src/session.ts` and play against two bots. Travel time comes from the
   same `moveTiming` as the pawn; the multiplier only changes reading time.
   No changes to bot strategy or online commands are needed.
5. Inspect `git diff` and `git status --short`. Test with `npm run lint`,
   `npm test`, `npm run build` and `npm run test:cloud`. The room tests
   exercise the server; the browser tests also simulate a jump of several
   moves in one response. Use a normal and private browser window to
   try two seats yourself. The local Worker does not use production D1.

### Trace a deal from the card to the books

1. `practiceDeal(3000)` in `src/practice.ts` selects the $8,000-down
   listing in `src/listings.ts`. It uses the same `play` moves as a match.
   `src/session.ts` keeps this game in memory instead of the save slot.
2. In `src/game.ts`, `draw` records the player's opening balances with
   `openingSide`. `refer` adds the recipient's own starting point.
   `src/useDealWork.ts` keeps guesses outside that shared game state.
3. `src/DealSheet.tsx` and Bank in `src/Board.tsx` use `dealPreview` in
   `src/investments.ts`. `purchasePreview` models a purchase from **now**.
   Subtract the **opening** household cashflow from the projected one
   for the combined result. After borrowing, the interest is already in
   expenses. Subtracting it again would charge it twice.
4. On a confirmed move, `logChange` records the posting. `resolveDeal` in
   `src/deals.ts` attaches each side's result to the closing move before
   the turn advances. `src/DecisionReceipt.tsx` and `src/Worksheet.tsx`
   read those changes, never replay them. Older offers without an opening
   balance compare from now rather than guessing what happened earlier.

Run `node --test tests/deals.test.ts tests/practice.test.ts` to follow
these examples without a browser.

### Live room operations

The root Wrangler config defaults to **off** for all three switches. The
local preview turns them on with quick replies. Do not use the isolated
`integration` test environment for hosting. Keep the original D1 binding.

| Server setting | Effect |
| --- | --- |
| `LIVE_ROOMS=on` | New Cloudflare rooms use a `GameRoom`. Turning it off changes only new room creation. |
| `LIVE_SOCKETS=on` | Advertise live board delivery. When off, use the same object's HTTP API. |
| `TABLE_CHAT=preset` | Allow approved quick replies. `off` removes chat, independently of the board. |

`POST /api/room` is the only game command path. A seat requests a 20-second
single-use socket pass from `/api/pass`. The upgrade uses subprotocols,
not the seat token or a room URL query. Never log authorisation headers,
WebSocket protocol headers, message bodies or room codes. A disconnect
falls back to sync, never automatic repetition of an uncertain game action.
Chat uses `/api/chat`, independent sequence numbers, per-seat send IDs and
50-message pages. The server limits sends to five per seat and 20 per room
in ten seconds. Closing a table clears local drafts. Message history is
not a game save or a PWA asset.

D1 still owns pre-existing rooms. For live rooms, D1 holds **only** listed
lobby summaries, a separate report queue and daily game totals.
`0002_live_lobbies.sql`, `0003_chat_reports.sql` and `0004_quick_games.sql`
are additive. Discovery merges both directories;
only the authoritative room admits a join. Unlisting is versioned. The
object's alarm retries pending directory updates and purges the game and
chat seven days after the last game or lobby change. Chat and presence
do not extend this period. A daily sweep prunes old D1 rooms, stale listings
and reports (29-30 days). Provider backups may outlive active rows; agree
and disclose their retention and deletion process before launch.

**Supervised testing only.** Local Playwright uses a disposable operator
credential and synthetic players. Free text needs `TABLE_CHAT=text`,
`CHAT_PILOT=supervised`, a server-only `REVIEWER_SECRET` of at least 32
characters, a per-seat invitation and acceptance of the rules. No guest
or host can grant invitations. The pilot's basic text filter and operator
secret are not a child consent system or a production moderation service.
Never use a real operator credential in tests, a `VITE_` variable or a URL.

The operator API is `POST /api/moderate`, JSON with a separate bearer
credential. `queue` returns up to 50 open reports. `dismiss`, `remove`
and `restrict` take a report `id`; `remove` needs a reported message.
`invite` and `revoke` take the live `code` and zero-based `target` seat.
The queue keeps evidence and disposition separately from the conversation.
Restrictions are table-specific, not cross-room bans. Test a report
through resolution with `npm run test:cloud -- tests/live.spec.ts`.

**Reports today:** quick replies and approved nicknames limit what can go
wrong, but still check `npm run reports` weekly. It lists open reports using
your own Cloudflare login. Close one with `npm run reports -- close <id>`.

**Are people playing?** `npm run games` shows how many games started, how
many had someone leave the Matrix and how many finished, per day and kind of
game. `src/tally.ts` decides what counts. The table holds a day, a kind of
game and a number, and nothing about a player, device or room. Add
`TARGET=staging` in front to read the test site.

**Release gate:** keep public free text off. Before enabling it, assign
reviewers and escalation coverage, add verified staff identity and audit,
publish support, privacy and community policies, review regions and age
requirements, verify adult-managed child controls and test moderation
failures. An unknown seat receives presets at most. Test with adult volunteers
on an isolated staging Worker, D1 database and object namespace. Check
store disclosures and ratings separately for native releases.

### Cloudflare production

Release the web/PWA from `web-production`. Keep `mobile/bay-exchange` as
the pre-Durable Object checkpoint and leave `main` alone. The `capital-bay`
Worker serves `dist/` and runs the API in `server/worker.ts`. The
`capital-bay-rooms` D1 database and `GameRoom` objects hold their respective
tables separately from the code and assets. Local games are not copied to Cloudflare. Local
browser saves and room seats are specific to the device and site origin.

Follow the [web release walkthrough](WEB-RELEASE.md) for the commands,
checks and stop conditions. `npm run deploy` requires an explicit phase.
`staging` publishes the pushed candidate to a separate public test site.
`prepare` provisions the class on production without enabling new live
tables. `live` publishes the staged source from `web-production`
with live creation, sockets and quick replies. Never deploy `integration`.

Provision the class in a separate approved release with creation disabled.
Class lifecycle changes cannot use a gradual deployment or be crossed by a
Worker rollback. Establish a known-good object-aware version first. Check
the private and listed paths, a legacy seat, restart and HTTP fallback on
staging before enabling new rooms. `/health` checks that the Worker can
query the required D1 tables. Its `X-Capital-Bay-Release` header identifies
the deployed commit and phase. It does not exercise the object or a socket.

If a release breaks play, first disable chat, sockets or new creation as
appropriate. Codes starting with `1` must still route to their original
object, never an empty D1 row. Use `npx wrangler deployments list` and
`npx wrangler rollback <previous-version-id>` **only for compatible versions
after class provisioning**. This does not revert D1, objects, Git or browser saves.
Fix the branch before the next deploy. Do not replace the database binding
on updates. Keep Wrangler credentials out of the repository.

Monitor [Workers](https://developers.cloudflare.com/workers/platform/pricing/)
and [D1](https://developers.cloudflare.com/d1/platform/pricing/) usage.
The free plan allows 100,000 dynamic requests daily across the account.
Four visible players polling every 1.8 seconds use up to 8,000 per hour
before moves. Healthy live connections avoid recurring board polls, but
[object requests, duration and storage](https://developers.cloudflare.com/durable-objects/platform/pricing/)
have separate limits. Set budget alerts before the pilot and watch failed
joins, reconnects, stale moves, delivery time and the report queue.
Static assets do not use that allowance. Online play can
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
expired records are pruned on room creation. There is no account recovery. Use nicknames; other players can see statements.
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
on an emulator. Check the menu, roll once offline, terminate the app and
resume the same turn. Repeat cold launches on iOS: a successful first
launch alone missed a WebView stall fixed by the Capacitor 8.7.1 update.
Keep the npm and Swift package versions in sync. Try the house with the
keyboard open and check both the active field and **Check my numbers**
remain visible. Repeat on physical phones before distribution.

Every card shows its own picture over the middle of the board: a pay slip on payday, the
car wash on the car wash deal, a nursery on New arrival. `src/tales.ts` and
`src/world.ts` name the picture for each story and a test checks that each
one matches and exists.

Run `npm run art` to redraw everything, or one picture by name, such as
`node scenes.mjs carwash`. `art.mjs` makes the logo and app icons,
`scenes.mjs` the everyday cards, `businesses.mjs` the places outside the Matrix
People are
drawn once, in `poster-kit.mjs`. `stories.mjs` draws one picture per card, named after
its title, from the figures in `ink-kit.mjs` and the props in
`ink-props.mjs`. A new card needs a drawing there, and a test checks it.
`tokens.mjs` draws one coin per profession. The city, the board icons and
the dreams were cut from the retro arcade concept images, and only the
finished files are kept.

The look is a toy box: cream card, thick ink and chunky keys. The colours
and the `--key` edge are at the top of `src/styles.css`. It is night until
you quit and daylight after. The token is the player's profession, and the
colour and number on its rim are the seat.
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
npm run test:cloud
```

`npm run test:ui` starts an isolated Node server with an in-memory database
on port 4175. `npm run test:cloud` runs the same suite plus live checks
against a local Worker, D1 and SQLite Durable Objects on port 14176. Its
separate local environment allows both browser projects to create seats
on one IP without changing production limits. `npm run preview:cloud` uses
port 14175 with presets only. With two browser profiles and two bots,
check that one profile can practise without polling the room, rejoin its
seat and find past bot moves in History without a duplicate recap.

The previous game, scratch script and Firebase hosting
workflows are preserved as inactive historical files in `legacy/`. They
are not part of the app, checks or deployment. This branch does not
change any previously deployed site or Firebase rules.

### Balance check

`npm run balance` runs five seeded solo full games for each profession and
dream pair. It counts **rolls**, not clicks, minutes or turns shared across
seats. All 680 games ended with a dream paid in full.

| Milestone | 10th percentile | Median | 90th percentile |
| --- | ---: | ---: | ---: |
| Quits the job, in rolls | 33 | 48 | 80 |
| Finishes the dream, in rolls | 43 | 60 | 89 |
| Payouts outside | 9 | 12 | 19 |
| Businesses owned at the end | 1 | 2 | 4 |

Six players went back to work and 30 bankruptcies were declared. In
Capital Bay, 554 of 679 wins came from income alone,
without the player ever paying for the dream.

A quick game takes about a third as many decisions: a median of 58 instead
of 165 alone, and 175 instead of 470 with four players. The physician is
the slowest profession, because a month of that household's expenses on
Laid off is the largest bill in the game. All of this measures one bot
strategy, not fairness between people or how long they really take.
