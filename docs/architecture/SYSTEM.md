# Genie · System architecture

**Proposed build plan, 27 December 2026.** [Interactive map and capacity estimates](system.html) · [Feature contracts](PERSONAL_INVENTORY.md) · [External assistants](ASSISTANTS.md) · [Day 0](../product/DAY_0.md) · [Day 10](../product/DAY_10.md)

**Recommendation.** Build Genie as an independent, local-first application with one modular backend. Give every physical item a stable identity. A receipt, room, outfit, suitcase and family shopping list can all refer to that item. Only inventory operations change what is present and where it was last confirmed.

The repository currently contains plans and browser walkthroughs. The stack, names, thresholds and build order below are recommendations. No production services, accounts, migrations or live connectors have been created.

## 1. Deployment

```mermaid
flowchart LR
  subgraph Device
    M["Expo + React Native"] --> S["SQLite and private files"]
    W["React + Vite PWA"] --> B["IndexedDB and local files"]
    M --> C["Shared TypeScript commands"]
    W --> C
  end
  C -->|Connected records only| A
  subgraph Cloudflare
    A["Genie Worker · Hono API"] --> D[("D1 · connected records")]
    A --> R[("Private R2 · media")]
    T["Scheduled handler"] --> J["Background jobs"]
    J --> D
    J --> R
    A --> P["Consent and usage checks"]
    J --> P
    P --> I["Optional Workers AI"]
    G["MCP and voice adapters"] --> A
  end
  H["ChatGPT, Claude and voice hosts"] --> G
  P --> E["Approved email, calendar, model and payment providers"]
```

**Client choice.** Prioritise the mobile app for camera, offline storage, voice, notifications and share-sheet entry. Use native development builds to prove Android share targets and iOS extensions early. Keep a web PWA for desktop review, account controls and browser access. Share contracts, rules and design tokens. Use platform-specific storage, permissions and accessible controls. The app must support keyboard and text alternatives when speech or camera access is unavailable.

**Deployment choice.** Start with one Worker deployment for HTTP and scheduled handlers and one D1 database and private R2 bucket per environment. Host the static PWA on Workers Static Assets. Serve the web API at the same origin under `/api/v1`. Separate inbound OAuth callbacks, verified payment webhooks, `/mcp` and voice endpoints from user routes. Use dedicated Genie identities, provider registrations, storage, secrets and billing. No runtime dependency on another product.

**Why this shape.** A confirmed move can change an inventory location, invalidate a packing check and update an activity feed. Keeping these operations together allows a single database commit. Split a worker only if profiling shows a specific bottleneck or the adapter needs separate credentials and deployment controls.

## 2. Records and authority

| Mode | Where the authoritative copy lives | What happens without a connection |
| --- | --- | --- |
| Device only | Local profile and device database | Manual entry, search, photos, lists, export and restore work locally. No cloud AI, email jobs, external assistants or telemetry. Offer offline input only when the OS can process it locally |
| Connected personal | D1 for records the owner chose to sync. Other local records stay private to that device | Read the local snapshot. Mark edits pending until accepted. Display the last successful sync |
| Familia or shared trip | D1 for authorised shared records, filtered by household, membership and individual grant | Previously authorised cached checklists remain available within the offline policy. Resolve conflicting moves on reconnect. Membership and billing changes require a connection |

On first sign-in, offer an explicit copy preview by record and media type. Never silently upload an existing private profile. Preserve the original local data until the copy is verified. Mark linked records using their stable IDs to prevent a second import. When signing out, remove connected caches, search indexes and keys while keeping separate device-only profiles intact. Warn about unsent edits before discarding them.

### One item through the system

| Action | Record that changes | Record that stays unchanged |
| --- | --- | --- |
| Email shows a delivered travel adapter | Purchase line and suggested holding | Confirmed physical location |
| User confirms that the adapter is in a blue pouch | Holding and placement with evidence and time | Purchase history |
| User adds the adapter to a Goa trip | Trip allocation referencing the holding | Current placement |
| User packs the pouch into a backpack | Parent of the pouch and affected manifest revision | Identity of every contained item |
| User unpacks the adapter at the hotel | Adapter placement and movement history | Backpack contents unrelated to the adapter |
| Checkout finds the adapter missing | Unresolved checkpoint entry and last confirmed path | Arrival count at the next stop |

## 3. Module ownership

Modules own writes to their records. Other modules request a command or read a scoped view. The API assembles responses after authorisation. The detailed schema and endpoint catalogue live in the [domain design](PERSONAL_INVENTORY.md#data-contracts).

| Module | Owns | Important boundary |
| --- | --- | --- |
| Identity and privacy | Accounts, devices, households, invitations, grants, consent and revocation | Paying for Familia never grants access to another member's private records |
| Inventory and places | Holdings, quantities, location tree, moves, loans, item history and handover | Only confirmed changes update custody. A suggestion is separate evidence |
| Purchases | Source references, order lines, lifecycle events, replacements, refunds, brand support and warranty reports | “Warranty raised” records a user report. Status emails cannot authorise repairs, payments or stock changes |
| Pantry | Batch dates, units, list entries and restock matching against inventory | Manual records on Day 0. Grocery extraction and intelligent stock suggestions behind Day 10 switches |
| Wardrobe and calendar | Clothing attributes, event occurrences, outfits and outfit-to-trip links | Saving a look never marks clothes packed or stores the wearer's photo |
| Travel | Travellers, legs, stops, allocated holdings, manifest snapshots, checkouts and reviewed rules | Expired or incomplete rules yield a verification request. AI cannot approve carriage |
| Assistant and search | Intent, scoped matches, evidence, editable preferences, proposed actions and drafts | No provider gets database access. Preserve external provenance and the unverified flag |
| Media and integrations | Private file metadata, provider authorisations, cursors and import jobs | A physical object can be shared without its receipt, address or photo |
| Reminders and activity | Due tasks, reminder deduplication and visible change history | Recheck grants, quiet hours and latest revision before dispatch |
| Plans and usage | Entitlements, reservations, operation costs, invoices and payment events | Keep Genie billing separate from retail purchases. A failed model call cannot become an undisclosed paid retry |

## 4. Data and synchronisation

Use current-state tables for queries, append-only business history where provenance matters, and a short-lived change feed for sync. Avoid reconstructing every screen from event history. Use integer minor units for money, compatible integer base units for quantities, local dates for package labels and UTC instants plus local zones for scheduled events.

### Connected write protocol

1. The device commits a pending change and a local outbox entry together. Show the optimistic placement as pending. A device-only change stays local and never enters the cloud outbox.
2. Send a domain command, never a client-supplied SQL mutation. Carry a unique operation ID, entity ID, expected revision and typed payload. The service derives the actor from the session. Recheck current membership, visibility and destination access.
3. Use a guarded [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) for the command result, state, history, change feed and any job intent. Gate related writes on the same successful revision change. A zero-row update is not an SQL failure. Test explicitly that it cannot produce a phantom move, debit or notification.
4. The same actor and operation ID with the same payload receive the original outcome after authorisation. Reject a changed payload. Return a version conflict when another accepted edit won. Keep the user's proposed destination so they can resolve it.
5. Pull changes using an opaque, account-bound cursor and bounded pages. Apply the page and advance the cursor atomically on the device. Reconcile deletions and revocations before replaying pending updates. On expired cursor, rebuild an authorised snapshot and rebase pending actions. Reject stale commands for deleted items.

| Conflict | Behaviour |
| --- | --- |
| Two devices move one adapter | Show both destinations and timestamps. One confirmed placement survives until resolved |
| Two shoppers add the same variant | Keep one active list entry. Ask before combining different quantities or units |
| An imported photo disagrees with a later confirmed move | Keep the confirmation. Offer a reviewable suggestion |
| Membership revoked while offline | Block server access immediately. On reconnect remove revoked records and derived caches before new reads or uploads. An offline device cannot be remotely erased while unreachable |
| A calendar event moves or is cancelled | Recompute affected suggestions and reminders. Never reverse a physical move |

### Minimal contracts to build first

| Endpoint under `/api/v1` | Purpose |
| --- | --- |
| `GET /sync/snapshot`, `GET /sync/changes?cursor=…` | Permission-scoped records, tombstones, access revision and next cursor. No receipt bodies or media bytes |
| `POST /places`, `POST /holdings`, `POST /moves` | Same validated commands as the device. Require an idempotency key and versions for changed records |
| `POST /search` | Return authorised matches, evidence type, source age and uncertainty. Use the same result shape for local searches |
| `POST /actions/preview`, `POST /actions/:id/confirm` | Resolve conversation into typed operations. Review individual steps, cost and permissions. Check versions again on confirmation |
| `POST /media`, `POST /media/:id/complete` | Reserve a private object and verify ownership, type and size before attachment. Expire abandoned uploads |
| `GET /capabilities` | Return plan, supported device and provider routes, rollout status and remaining allowances. Every write independently enforces these controls |

The action endpoint dispatches to the same domain handlers as direct actions. A multi-step command can have partial results. Persist the outcome of each step. Undo issues a compensating command against the latest version. A disclosed summary or completed external payment cannot be undone by changing a local record.

## 5. Imports, reminders and AI

**Background work.** Start with an indexed D1 jobs table and a scheduled handler. Record job type, due time, source ID, revision, lease expiry, attempt count and deduplication key. Claim a bounded set of due jobs. Commit a checkpoint after each small page. Retry transient failures with backoff and stop on revoked access. A failed job goes to a review list after a bounded number of attempts. Recheck current consent and entitlement before any external call. Keep only opaque references in queue messages if a queue is added.

**Purchase reconciliation.** Recognise a duplicate source message separately from a duplicate business event. Correlate order, variant, quantity and provider references. Classify documents locally where possible and ask for review when evidence conflicts. A delivered line can propose a holding. A pickup and a refund are independent events. Preserve replacements and partial returns. Catch up in small windows after an outage. Never assume a connector can access complete history.

**AI routing.** Start with a scoped local index of aliases, places and item attributes for English, Hindi and Hinglish. Use model inference only for unresolved intent, interpretation or ranking. The model returns a validated proposal with evidence references. It cannot set trusted IDs, grant access or change verified status. Apply corrections once by default. Persist a preference only by explicit choice.

**Example.** “Mera adapter kahan hai? Goa list mein daal do.” Resolve the adapter, show its last confirmed place, then propose adding the same holding to the trip. Ask which adapter if multiple match. Confirming adds an allocation. The user still has to pack it.

**Cloud AI and BYOK.** Check the user's chosen route, provider eligibility, data-sharing consent, quote and budget. Reserve cost before invoking a model and settle once on a successful billable result. Treat key material as a server-side secret with revocation and rotation. Use only supported authorisation mechanisms. No silent provider switching. Keep external advice labelled **External AI · Unverified** under the [assistant disclosure policy](ASSISTANTS.md).

**Heavy tasks.** Perform photo resizing, barcode scanning and suitable OCR locally. For work that exceeds device capability, offer an opt-in model job with an estimate and deletion policy. A browser overlay remains available without a model. Treat Gmail approval, model-based try-on fidelity, chat distribution, native voice eligibility, payment mandates and maintained flight rules as separate launch dependencies.

## 6. Free-tier capacity and failure behaviour

Use [the interactive estimator](system.html) to vary the assumptions. These are published allowances checked on 27 December 2026. Actual headroom depends on other activity in the account. Keep provider and compliance costs separate.

| Resource | Planning limit | Response to pressure |
| --- | --- | --- |
| [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) | 100,000 requests per day, 10 ms CPU time per invocation, 128 MB memory | Profile CPU separately from network waits. Bound pagination and parsing. Keep large images out of request processing |
| [D1 Free](https://developers.cloudflare.com/d1/platform/pricing/) | 5 million rows read and 100,000 rows written per day | Monitor actual rows including index writes, job leases and sync entries. Throttle historical imports before interactive work |
| [D1 storage](https://developers.cloudflare.com/d1/platform/limits/) | 500 MB per database, 5 GB total per account | Track the busiest database. Keep blobs in R2. Plan migration or a paid limit increase before exhausting space |
| [R2 Standard](https://developers.cloudflare.com/r2/pricing/) | 10 GB-month, 1 million class A and 10 million class B operations per month | Compress previews, deduplicate uploads within one owner's boundary and remove abandoned objects. Budget separately for originals |
| [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) | 10,000 neurons per day | Measure per model and feature. Fall back to local tools when exhausted. Do not equate neurons to a fixed number of messages |

**Illustrative 100-user pilot.** At 300 synced items per user and 3 kB per item including an estimated share of indexes and history, one database holds about 90 MB. At 100 stored files per user of 250 kB each, a full month uses about 2.5 GB-month. Importing all 30,000 items on one day at ten billed row writes each would require 300,000 row writes. With a proposed budget of 50,000 writes per day for backfill, this takes at least six days. Show recent purchases first and keep older history resumable. Measure real amplification before opening a cohort.

**Operational policy.** At an initial 70% of a daily quota, slow optional jobs. At 90%, pause optional background work and surface a delayed status. These are adjustable internal thresholds. A hard limit can still stop connected operations. Keep device-only tasks and permitted offline drafts usable. Never mark a queued change as synced. If profiled CPU, durable backlog or storage pressure persists, compare a paid plan with splitting work. A free pilot does not guarantee free production.

## 7. Implementation order

| Milestone | Deliverable | Exit test |
| --- | --- | --- |
| 1 · Prove local memory | Domain command schemas, SQLite and IndexedDB adapters, add, find, move, undo and export | On airplane mode, remember a charger, find it in Hinglish, move the pouch, undo and restore on a fresh profile |
| 2 · Connect two devices | Identity, grants, D1 migrations, change feed, private R2 and revocation | Two devices move one item. Reconcile the conflict. A former member cannot retrieve the record or its photo |
| 3 · Bring in evidence | Import jobs, receipt review, connectors, warranty reports, deduplication and reminders | Replay a purchase, pickup, refund and replacement out of order. Stop a connector mid-job without losing manual edits |
| 4 · Join the workflows | Calendar, wardrobe, travel, shared lists, household controls and manual pantry | An outfit becomes a packing list once. Recover a charger at checkout. No automatic grocery restock |
| 5 · Enable optional automation | AI route checks, provider adapters, billing, flight rules, native assistants, MCP and accessibility tests | Verify costs and revocation. Reject incomplete safety data, unsolicited sharing and duplicate debits. Test each supported provider live |
| 6 · Rehearse launch | Upgrade, backup restore, performance, client compatibility and pilot evidence | Run the [Day 0 checks](../product/DAY_0.md#launch-rehearsal) on the release build. Document any outstanding blockers |
| Day 10 · Enable grocery automation | Receipt extraction, photo and voice intake, status suggestions and reconciliation | Run the [grocery checks](../product/DAY_10.md#release-checks) against existing manual stock with the switches both on and off |

Milestones 1–6 are internal builds for the same Day 0 scope. Begin external approvals, live proof of integrations, cost sampling and the payment sandbox in parallel with milestone 1. Keep hardware-dependent features behind truthful availability indicators. Every optional connector has an independent disable switch.

**Release operations.** Use isolated local, staging and production environments. Test domain invariants against both device stores and local D1. Add schema fields before changing clients, support older outboxes during upgrades, and remove obsolete fields only after migration. Restore a backup into an isolated environment and check record counts, media references, access rules and duplicate billing protection. Record operational counts and latency without logging personal content. Assign responsibility for connector health, baggage source review, privacy incidents and billing reconciliation before launch.
