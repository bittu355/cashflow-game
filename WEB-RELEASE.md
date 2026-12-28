# Releasing Red Pill on the web

GitHub stores the source. Cloudflare serves a built copy of the game and
runs the room service. A Git push is not a web deployment. The public site
is `https://capital-bay.auraaa.workers.dev`. Keep that origin:
changing it leaves existing saves and seat tickets in the old browser store.
The Workers, database and release header keep the game's old name, so a
rename on screen does not strand anyone's save.

The address comes from the Worker name and the account's `workers.dev`
subdomain. The account subdomain applies to every Worker in the account and
was renamed from `azhrr-khan-3557440` to `auraaa` after the first live
release. Cloudflare does not redirect the old name. Browsers store saves,
seat tickets and the installed PWA per origin, so anything stored at the old
address stays there, and that address no longer resolves. Rooms, Durable
Objects and D1 are unaffected because no binding refers to a hostname. Before
another rename or a custom domain, keep the old address serving and plan how
players move their saves. Update the WebSocket hosts in `public/_headers`
and the hosts in `release.mjs` and `smoke.mjs`, then stage and release.

`web-production` is the release branch. Its first push runs checks, not
a deployment. For the initial cutover compare against `mobile/bay-exchange`
at `e55e264`, push only `web-production` and stage it directly. No merge
into the former production branch is needed. Keeping the old branch saves
the source, not a snapshot of Cloudflare data or a safe Worker rollback.
The commands below show the process for subsequent changes.

## 1. Change one thing locally

Start from the web branch, not the older Firebase game on `main`. In a
clean checkout with Node 24.14 or newer, for example:

```sh
git switch web-production
git pull --ff-only origin web-production
git switch -c offer-wording
npm ci
npm run dev
```

`npm ci` installs the locked dependencies. `dev` is a fast UI loop with
in-memory rooms. To test the deployed architecture instead:

```sh
npm run lint
npm test
npm run build
npx playwright install chromium webkit
npm run test:ui
npm run test:cloud
npm run preview:cloud
```

Leave the preview running and run `npm run smoke:web` in another terminal.
It defaults to localhost. It opens two independent browser profiles, creates
a private table, checks chat in both directions, rolls once and verifies
the other seat sees the same result after rejoining. A browser tab alone
does not give you a second seat. The full suites also test offline saves,
lost responses, concurrent moves and privacy. Run `npm run balance` when
changing the economy, game or bots. Never point those suites at real users.

## 2. Review the candidate

Review the diff, commit only intentional paths and check these before
publishing. The repository is public. Inspect new files as well as edits.

```sh
git status --short --branch
git diff --stat origin/web-production...HEAD
git diff --check origin/web-production...HEAD
git log --oneline origin/web-production..HEAD
git ls-remote --heads origin
```

Keep local databases, logs, credentials, generated bundles and `trailer/`
out of commits. Do not put secrets in a `VITE_` setting: Vite embeds those
values in the downloadable app. Do not set `VITE_ROOM_ORIGIN` for the web.
The web build uses its own host for all traffic. If adding a custom domain,
check the socket policy in `public/_headers` and test saved-seat continuity.

Once authorised, push the named branch without force, verify its remote
SHA and open a pull request **into `web-production`**. Check the base
before submitting. Wait for the **Checks** workflow, not a Firebase preview.

## 3. Rehearse on staging

Use `npx wrangler whoami` to check the account. Check costs, D1 quotas,
object storage, usage alerts and rollback restrictions before provisioning.
Staging is an independent **public** Worker, not an access-controlled pilot.
Use synthetic names and quick replies only. Never copy production game data.

The following commands change Cloudflare. Once only, if the staging database
does not exist, create it with `npx wrangler d1 create capital-bay-staging-rooms
--no-update-config`. The `staging` binding looks it up by name. The production
binding remains pinned to the original database ID.

From the clean, pushed candidate branch:

```sh
npm run deploy -- staging
npm run smoke:web -- staging
```

The release script rechecks the remote SHA, runs both test suites and
compiles the Worker with `--dry-run` before applying pending SQL and
deploying. Review all migrations **before** running it. The smoke check
writes one private test game on the specified site, not to any existing
table. It verifies the release tag first. Rooms expire after seven days
without a game or lobby change. Do not publish room codes or browser traces.

Check a listed game separately with two profiles. The listing should vanish
when the host starts. Sleep a phone, make a move from the other browser and
resume. Confirm one receipt, no duplicate roll and the same conversation.
Try a fresh visit, an installed PWA and a previously opened tab. Check a
blocked connection falls back to HTTP. Stop if any check fails. Fix the
candidate and stage the new commit again.

## 4. Promote the tested files

After review and approval, merge the PR, switch to `web-production`
and pull with `--ff-only`. Keep the staged commit in the local Git history.
The release script compares Git **trees**: a merge can have a different
commit ID, but must contain exactly the files that reached staging.
Record the current Worker version with `npx wrangler deployments status`
and retain the output of `npx wrangler d1 time-travel info ROOMS` privately.

**First rollout only:** review the additive lobby and report migrations.
Run the following on the web release branch. `prepare` publishes the new
web app and the object class, but leaves new rooms on D1. It is a real
production deployment, not a preview.

```sh
npm run deploy -- prepare
npm run smoke:web -- prepare
```

Record that object-aware Worker version. Test an existing D1 seat as well
as the new private table. Neither chat nor a socket is expected on D1.
Then, or on later routine releases after staging:

```sh
npm run deploy -- live
npm run smoke:web -- live
```

New codes beginning with `1` go to their own `GameRoom` with quick replies.
Old codes stay on D1. Do not set `CHAT_PILOT`, enable text or put a
reviewer secret on either public site. Neither web phase submits a mobile app.

### Before the first Red Pill release

`0004_quick_games.sql` adds one column to the lobby list and a table for
daily totals. Both are additive and the old code ignores them. Players with
the old app open keep it until they close every tab, so expect a day in
which some browsers still show Capital Bay.

## 5. Verify and recover

Check `curl -i https://capital-bay.auraaa.workers.dev/health`.
Expect `{"status":"ok"}` and the first 12 commit characters followed by
`-live` in `X-Capital-Bay-Release`. Health checks D1, not player experience.
Compare the two-browser result, Worker errors, failed joins, rate limits
and object usage with the previous version. Record actual timings; one
successful game does not establish a latency percentile.

### Watch it

- **Logs:** Cloudflare dashboard, Workers & Pages, `capital-bay`,
  Observability. We log only our own lines. Request logs stay off because
  they would include socket passes. `Room service failure` means a request
  failed on the server. `Browser crash TypeError index-abc.js:1:204` gives
  the error type, its place in the built file and the release tag. Check out
  that release and build it to find the code.
- **Alerts:** `.github/workflows/uptime.yml` checks the page, database and
  release tag twice an hour. GitHub emails the owner if it fails. Schedules
  run **only from the default branch**, can start late and stop after 60 days
  without repository activity. This finds an outage, not a slow game.
- **Cost:** set a usage notification under Cloudflare, Notifications.

If an installed copy looks old, finish the decision, close all tabs for
the site and reopen it. Do **not** clear site data. Hashed assets can be
cached for a year; the service worker and manifest are revalidated.

On a failed check, do not advance to the next phase. For a live incident,
identify a compatible post-provisioning version with `npx wrangler
deployments list`. After explicit approval, `npx wrangler rollback
<version-id>` restores compatible code and assets, not database contents.
**Red Pill cannot be rolled back to Capital Bay.** Once a table or a browser
save has been opened under the new rules, the old code cannot read it. After
this release goes live, fix forward.

Never roll back across class creation, delete the namespace or repoint a
live code to D1. A compatible `prepare` version keeps existing object rooms
playable over HTTP. If no compatible version exists, deploy a reviewed
forward fix. Treat database restoration as a separate incident: it can
discard newer moves and does not restore the matching object state.
