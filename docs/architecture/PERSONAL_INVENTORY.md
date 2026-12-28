# Genie - ask anything and get it

## Inventory, wardrobe and travel architecture

Start with the [system design](SYSTEM.md) for deployment, synchronisation, ownership boundaries and build order. This document details feature behaviour, records, routes and acceptance scenarios.

Proposed design · 27 December 2026 · [Product requirements](../product/PERSONAL_INVENTORY.md) · [Interactive scenario](../product/trip-walkthrough.html)

## Boundaries and runtime

Genie is an independent consumer product. Its first release supports device-only use. Optional connected features have a dedicated API, identity, data and deployment. A private holding can originate from any seller, a gift or a loan. No account, email connection or external product catalogue is required for manual entry.

```mermaid
flowchart TD
  U["Genie web app or mobile client"] --> L["Local records, search and checklists"]
  U -->|Opt in| A["Genie API · identity and access"]
  A --> I["Purchase import and reconciliation"]
  A --> H["Holdings, places and movements"]
  A --> T["Trips, legs, stops and checklists"]
  C["Authorised calendar or manual entry"] --> W["Event outfit planner"]
  A --> W
  W --> H
  W --> T
  U --> V["Private on-device try-on"]
  A --> Q["Permission-filtered search"]
  E["Assistant plugin, connector or voice skill"] --> G["Consent and field checks"]
  G --> A
  A --> B["Approved second opinion"]
  B --> X["External AI · Unverified draft"]
  I --> H
  T --> H
  T --> R["Versioned baggage rules"]
  S["Reviewed official sources"] --> R
  Q --> H
  Q --> M["Optional AI for intent and ranking"]
  I --> D[("D1 · records and jobs")]
  H --> D
  T --> D
  R --> D
  H --> F[("Private R2 · photos and receipts")]
```

| Proposed project path | Responsibility |
| --- | --- |
| `apps/web` | Genie PWA with Home, Purchases, Spaces, Wardrobe, Trips and an offline checklist |
| `apps/mobile` | Use the same contracts for camera capture, platform share actions, voice integrations and offline sync |
| `apps/api/src/routes` | Expose Genie’s Hono API at `/api/v1`. Authenticate protected routes and authorise every referenced object |
| `apps/api/src/services` | Parse purchases, reconcile units, move items, compute manifests, fetch reviewed rules and handle connector jobs |
| `packages/contracts`, `packages/domain`, `packages/sync`, `packages/api-client` | Share runtime schemas and derived types, deterministic calculations, sync protocols and request wrappers |
| `database/migrations` | Start a fresh D1 migration history with Genie users, sessions and households, followed by inventory and planning records |

Plan for a dedicated Cloudflare Worker, D1 database and private R2 bucket. Give development and production their own configuration, secrets, OAuth redirect URLs and storage. The free-tier pilot starts with static assets and a small API. Add scheduled imports and optional AI only when configured. These are proposed resources. The local walkthroughs run directly in the browser without cloud credentials.

Use a local profile and device storage for private mode. On first cloud sign-in, create a separate private household. Show counts and media previews before copying selected records to it. Joining a shared household requires an explicit invitation. Email and calendar connections are optional grants that users can revoke independently of signing in to Genie.

## Data contracts

Use opaque IDs. Store currency plus integer minor units, integer base quantities with a unit, UTC instants and local time zones for trip deadlines. Use a household scope and version on mutable household records. Enforce scoped foreign keys or equivalent guarded writes.

| Records | Key data and invariants |
| --- | --- |
| user, identity, session | Genie account ID, linked sign-in identities and revocable sessions. Keep connector tokens separate |
| household, member, grant | Household memberships and owner, viewer or editor grants. Private records visible only to owner until shared. Guests get selected trip entries without access to household search or receipts |
| connector, import_job, evidence | Provider account, encrypted token reference, consent, cursor, source ID, revision, parser version, confidence. Unique source key per connector and part. No mailbox body in logs |
| purchase, line, event | Merchant account, external order and line IDs, variant, quantity, timestamp, event kind, source reference, replacement link. Keep order events append-only. An order can include several independent lines |
| money_event | Charge, refund expected, merchant refund, bank confirmation or adjustment. Correlate payment references and currency. Never sum a refund and its confirmation as two credits |
| holding, line_holding | Owner, item identity, quantity, possession state, optional originating line and successor, usual place, attributes, visibility. One serialised unit per holding. Unlinked gifts and existing belongings are valid |
| brand_support, warranty_report | Brand, model, purchase market, official support URL and dated terms source. Record the holding, owner-reported time, optional case reference, latest evidenced update and closure separately from the purchase |
| handover | Holding, selected disclosure fields and confirmed disposition. Exclude private warranty reports and emails |
| place, placement, move | Place kind, parent, household, optional associated bag holding or stay, current placement, version, actor, event time, previous location and certainty. Each held unit has at most one current physical position |
| suggestion, media | Proposed match or location, evidence, confidence, review decision, private object key and access scope. Photos can belong to a place or holding. Never store a guess as a confirmed move |
| trip, participant, stop, leg | Vacation or outing, optional parent trip, dates, stop type and root place, ordered origin and destination, mode, operator, airports and local departure. Stops include home, outing site, hotel and serviced apartment |
| requirement, allocation | Desired type and quantity versus actual holding, traveller, planned bag, reservation interval and status. The same object may be referenced by a parent trip and its child outing |
| leg_bag, checkpoint, manifest_entry | Bag place, leg, custodian, role, weight, allowance source, arrival or departure, expected quantity, observed quantity and disposition. Snapshot each stop independently |
| rule_source, rule_version, assessment | Authority, URL, evidence, reviewer, validity, review deadline, jurisdiction, operator, conditions, allowed placements, decision reasons and evaluated manifest version |

Index household plus normalised item name and aliases, place parent, placement by place, event by order line and time, jobs by state and due time, reservations by holding and date, manifest by stop and status, and rules by jurisdiction, carrier and item family. Never depend on a global search followed by client filtering.

### Physical place model

The tree contains rooms, shelves, bags, packing cubes, temporary lodgings and person-carry locations. Bags are movable places with one optional link to their own inventory record. That link provides the bag's identity and empty weight. Only the place node controls its position. Reject self-parenting, descendant moves, cross-household moves and moves that expose a private subtree. Limit tree depth and calculate the current path from parents. A deliberate share exposes only approved contents.

```text
At home      Home / Study / Drawer / Charger
Packed       Home / Hall / Backpack / Pouch / Charger
In transit   Ananya / Backpack / Pouch / Charger
Unpacked     Hotel / Bedside socket / Charger
After move   Apartment / Hall / Backpack / Pouch     [charger still at hotel]
```

Separate the last confirmed physical path from the usual home location and any intended bag. Moving the backpack updates one parent link. Unpacked objects keep their independent locations. Preserve immutable move history and snapshot paths at checkpoints so a later bag move cannot rewrite the historical view. An unknown location is valid. Mark lost items as unresolved with last-known evidence.

For quantities, split a holding before moving part of it. A split conserves total units, links back to the same purchase and gives the new portion its own location. An unopened 3-pack and three individual items need a user-confirmed conversion. Never silently merge two similar serialised goods.

## Pantry and shopping lists

**Release boundary.** Day 0 supports manual batches, date reminders and shopping lists. Keep general purchase ingestion separate from pantry changes. Enable grocery receipt extraction, photo and voice capture into the pantry, restock reconciliation and intelligent status suggestions with the [Day 10 release](../product/DAY_10.md). Match new evidence against existing manual batches before applying changes. Disabling automation must preserve records and manual access.

Use the [same holdings and purchase lines](../product/PERSONAL_INVENTORY.md#groceries-and-household-supplies) for groceries, household supplies and durable items. Avoid a second stock ledger for the pantry.

| Additional record | Invariant |
| --- | --- |
| stock_batch | A quantity holding with a distinct product variant, place, source, optional pack size, label type and confirmed local calendar date. Do not merge batches with different dates |
| stock_change | Idempotent receipt, count correction, consumption, disposal or return with quantity, actor, time, reason and expected version. Never allow negative stock. A qualitative low flag never fabricates an exact remaining quantity |
| shopping_entry | Scope, list, canonical variant, requested amount and unit, assignee, state and linked fulfilment. Enforce one active request per interchangeable variant and list. Ask before changing incompatible units or quantities |
| preference | Owner, context, proposed default, explicit consent and revision. One-off corrections change only the selected record. Forgetting removes the default from future suggestions |

Normalise compatible quantities to integer base units. Distinguish mass, volume, count and unknown pack sizes. Suppress exact totals if the current quantities are uncertain. Keep date-only values in the household calendar. Reminders identify the batch and revision. Invalidate obsolete reminders on depletion, return, correction or dismissal. Never auto-consume stock from a date or a prediction.

Apply confirmed receipt changes and shopping-list reconciliation together. Deduplicate equivalent receipt evidence before increasing stock, including a manual restock later matched by an import. Leave partial quantities outstanding. A refund alone cannot reduce physical stock. Offline edits use command IDs and version checks. Merge repeated list requests, surface incompatible edits and never disclose another member's private inventory in a duplicate warning.

## Day 0 interaction contract

Use the same [launch journeys](../product/DAY_0.md) from text, voice, camera, shared files and manual forms. Convert input into one or more typed proposals. Show the source, affected records, unknown values, requested permissions, any cost and what would change. Keep the selected holding and trip IDs in the current session so follow-up requests resolve the same object. Ask when a pronoun or a similar product could refer to multiple objects. Clear context on profile change. Recheck availability and access at execution.

Keep read-only questions separate from changes. Preview a multi-step request as individual actions. Only apply the selected, confirmed changes. Require independent disclosure approval for external sharing. Issuing a reminder or recording a draft cannot move an item. Preserve operation IDs to resume interrupted workflows and report partial completion. Undo a reversible edit only if its version still matches. Explain when an export or external disclosure cannot be recalled.

Treat a photo or receipt as evidence. A proposed deadline stores its source field and effective date. Derive a date only from an explicit term and a known start date. Show the calculation and let the owner correct it. A pending refund, support claim and completed payment are distinct outcomes. Generate redacted handover exports from approved fields rather than exposing original attachments. Exclude private media and metadata by default.

## Purchase pipeline

1. Accept manual entries, local invoices and photos. Use an adapter per provider with connect, discover, fetch candidate, checkpoint, revoke and delete operations. Gmail is first. Outlook follows with delegated [Microsoft Graph mail permissions](https://learn.microsoft.com/en-us/graph/permissions-reference#mailread).
2. For Gmail request separate consent only when connecting. [Filter candidate messages](https://developers.google.com/workspace/gmail/api/guides/list-messages) by user-selected time range, senders and order terminology. Read relevant bodies and attachments only. The read-only grant technically covers the mailbox. Explain that distinction. Use [incremental history sync](https://developers.google.com/workspace/gmail/api/guides/sync), persist the cursor after durable processing, and run a bounded rescan on expired history.
3. Parse known templates and invoice fields first. Treat attachments and email text as untrusted input. Disable active content and remote loads. Optional extraction returns validated proposals only. Match merchant account, order, line, event reference and quantity. A forwarded receipt can have a new message ID for the same transaction. Store evidence separately from the business event and route uncertain matches to review.
4. Rebuild per-line fulfilment, possession, replacement and money views in effective event order. Keep corrections and original provenance. Ignore repeat delivery evidence. A return request retains possession while pickup removes only the collected units. A replacement creates a linked unit even if the old unit is awaiting pickup. A refund alone cannot consume stock. Replaying imports cannot overwrite user-confirmed storage or restore a discarded item.
5. Suggest rooms using confirmed user preferences first, then category defaults. A confirmed batch stores each decision separately with an undo reference. Rescinding a batch must not erase later independent updates. Surface conflicts for review.

**Gmail launch dependency.** [Google classifies gmail.readonly as restricted](https://developers.google.com/workspace/gmail/api/auth/scopes). Confirm approved use, verification and applicable server-side security assessment before public launch. Follow [Workspace limited-use rules](https://developers.google.com/workspace/workspace-api-user-data-developer-policy). Keep Gmail-derived records out of ads, merchant targeting and general model training. Do not send raw messages to a third-party model. The initial file import path works independently of provider approval. Disconnect stops jobs and revokes tokens. Offer deletion of connector-derived data, with clear choices about independently entered belongings.

### Warranty email matching

The **Warranty raised** command creates or reuses an open report for the selected holding. Support device-only use. Repeated taps and sync retries must not duplicate a report. A new issue after closure can create a separate report. The action never calls a brand's submission endpoint.

Reuse the authorised read-only Gmail or Outlook pipeline. Match a recognised brand sender and case reference within the owner's account. For a first message without a saved reference, offer links using the order, model or serial evidence and require owner confirmation before attaching an uncertain match. Never infer a match from the brand alone. Keep the source reference, event time and brief status. Deduplicate by message and report, and prevent late messages from overwriting newer updates.

Label the owner report and brand response independently. On revocation, stop matching and label the last update with its date. Refunds, pickups and replacement deliveries still follow the normal purchase pipeline. A claim update alone never changes inventory or money records.

## Event outfits and virtual try-on

[Local interaction example](../product/outfit-walkthrough.html) · [Product decisions](../product/PERSONAL_INVENTORY.md#what-should-i-wear)

**Calendar adapter.** Manual events work independently. Ask separately for optional Google Calendar access. Prefer the narrowest [read-only event scope](https://developers.google.com/workspace/calendar/api/auth) that covers selected calendars. Explain the extent of the grant and constrain reads to the user's selection. The pilot can read the primary calendar only. Keep the calendar connector, consent and deletion independent from purchase email. Add other providers behind the same occurrence contract.

Fetch a rolling window of [expanded events](https://developers.google.com/workspace/calendar/api/v3/reference/events/list) with pagination. Preserve local dates for all-day events, event time zone and original occurrence identity when a recurring instance moves. For the pilot, diff only a fully fetched window. A missing page or a moved event outside the window is not a verified cancellation. If switching to [incremental sync](https://developers.google.com/workspace/calendar/api/guides/sync), use compatible query parameters and restart with a full sync on an expired token. On disconnect revoke access, clear imported calendar fields and pending reminders, and offer to retain saved outfits without the event link.

| Additional record | Data and behaviour |
| --- | --- |
| event_occurrence | Owner, provider calendar and stable occurrence key, local interval and zone, revision, RSVP, status, user-corrected occasion and optional trip. Store minimal context. Discard attendee lists, meeting links and raw descriptions |
| wardrobe_piece | One confirmed holding, variant, garment role, colour, formality, comfort tags, availability interval and permitted media. No second clothing inventory |
| outfit, outfit_piece | Wearer, occurrence, chosen revision, explanation and holding IDs by role. Unique active choice per wearer and occurrence. Keep wear history separate |
| outfit_allocation | Many outfit pieces can reference one trip allocation. Link by physical holding and traveller. Removing one reference preserves other uses and confirmed moves |
| reminder | Occurrence, revision, local trigger, quiet hours and delivery key. Recheck consent, current revision, RSVP and availability before dispatch |

**Ranking.** Use scoped SQL filters for wearer, retention, possession, availability at the occurrence and access at the location. During travel restrict to arrived belongings and local additions. Before departure include packable items. Compose a dress or set, or a top plus bottom, and compatible footwear. Enforce user constraints before scoring by event match, confirmed dress code, preferences, weather when supplied and repeat preference. Diversify the shortlist and return reasons and holding IDs. Label gaps. A model may suggest tags or interpret ambiguous text, but cannot invent a garment, edit a calendar or change custody. Treat calendar text as untrusted data.

**Proposed API.** Under `/api/v1`, use GET /occurrences, POST /occurrences for manual entries, POST /occurrences/:id/suggestions, PUT /occurrences/:id/outfit and POST /outfits/:id/packing-list. Verify the wearer, grant on each piece, trip access, event revision and expected holding versions on save. Recompute on laundry, loan, return, replacement, travel or date changes. Cancel reminders and release only the affected reservation on cancellation. Trip participants receive authorised checklist fields only.

**Try-on boundary.** The browser can render garment layers over a neutral figure or local photo. The walkthrough uses a shared set of sample wardrobe IDs and a validated look key in the local trip link. It never puts a personal image, event title or real holding ID in that link. Production should retrieve approved garment cutouts by scoped ID and keep the wearer's photo in memory on their device. Offer an immediate reset. Clear image references on exit. No photo upload, background model call, face recognition or photo storage is required for this mode. Show the coverage and limits of a 2D overlay. The opt-in model-based launch renderer requires separate opt-in, provider and cost review, garment fidelity testing and a defined deletion policy before activation.

## Trip engine

**Plan** → **Pack** → **Travel** → **Arrive** → **Check out** → **Return home**. Repeat travel and stay steps per stop. A day outing can skip accommodation and a road-only leg skips flight checks. Keep actual departure recording available even when checks remain unresolved.

1. Build requirements from people, days, activities and reusable templates. Match permitted, available holdings and reserve quantities over a date interval. Conflicting reservations get a warning and require reassignment. Child outings borrow their parent's allocation without double counting.
2. Selecting an intended bag writes an allocation only. A confirmed pack or unpack command updates placement and movement history, increments the manifest version and invalidates dependent checks. Derive packed quantities from the physical tree. Sum each bag's empty weight once plus each unique descendant's weight. Show unknown weights and prefer an actual scale reading for the same content version.
3. Snapshot the actual departure manifest, including loose objects, bag identities, nested contents and custodians. Compare arrival against that snapshot. Preserve missing and delayed bags and their expected contents. A bag scanned as arrived does not independently verify every nested object. Record the confirmation level.
4. At a stay, attach arriving bags to its temporary root. Move selected items to bedside, safe, laundry, shelf or another bag. Add items bought or borrowed locally to the stay ledger. An embedded outing returns to this stop. Property-owned objects must be handed back or resolved separately.
5. At checkout reconcile each unit once. Expected units equal arrivals plus additions, including previously unresolved units carried forward for follow-up. Account for departing units, consumed items, intentional handovers, returned loans and outstanding discrepancies. A packed bag left in the room still needs a departure confirmation. A missing unit remains attached to its last known place and is never silently added to the next arrival.
6. At home compare the trip's initial manifest and all additions against observed returns and explicit dispositions. Offer restoration to the usual place or a new one. Archive the plan without deleting location history or unresolved issues.

## Air travel decision service

The service checks **intended bags while planning** and **actual bags before departure**. Label the two views. Never infer permission from a missing rule. A packing checklist cannot authorise travel. Rules require ongoing human review and a maintained source register.

**Inputs per leg.** Operating airline, flight date, departure, transit and arrival jurisdictions, airport security rules, traveller, contents of every nested bag, on-person items, item class, model, condition, capacity, quantity, packaging and applicable approval. Add dimensions and weight from the ticket separately. Evaluate lithium cells, liquids and aerosols, sharp tools, sporting equipment, dangerous goods, mobility aids and special exemptions with category-specific fields. Unsupported categories stay unverified.

**Evaluation order**

1. Resolve effective, reviewed rules for the leg. Fetch model-specific notices as well as the general class. Record which sources are missing or past review. Match every passenger and sum relevant quantities across all their bags.
2. A matching explicit prohibition blocks the item even when a broader class permits it. Intersect applicable permitted placements across authorities and carrier. Keep carry-on, checked and on-person permissions distinct. If requirements conflict, coverage is uncertain or needed attributes are missing, return **Needs verification**. Never automatically put a cabin-restricted object into the hold.
3. Evaluate special approval and handling requirements. Show the issuing authority, applicable limits, exact missing field and an official link. Keep approval pending until evidence is entered. Apply known restrictions while uncertainty remains. No AI-generated permission or inferred airline approval.
4. Compare the result with the bag's role on this leg. Offer a supported move or removal, requiring user confirmation. Keep warnings for unresolved items, unassigned bags, unclassified contents and traveller limits. Recalculate on carrier, ticket, leg, inventory, quantity, rule, bag or custodian changes, including gate checks and the return flight.
5. Store the input version, source versions, time checked and reason codes. A stale or offline result shows its age and a recheck prompt. A past-due source cannot produce a fresh positive recommendation. A user may record what happened without dismissing a safety issue as cleared.

### Reviewed examples for the design, 27 December 2026

| Scenario | Expected behaviour and authoritative evidence |
| --- | --- |
| Eligible power bank inside a pouch in an Air India checked bag | Flag the nested item. [Air India](https://www.airindia.com/in/en/travel-information/baggage-guidelines/restricted-baggage.html) specifies hand baggage only, up to two power banks per person, each at most 100 Wh, individual short-circuit protection, no overhead storage and no use or charging on board. Apply all other relevant conditions too |
| MOBIKINS MK-PB-04, even in cabin | Block both placements on flights to, from or within India per [DGCA notice of 29 September 2026](https://www.dgca.gov.in/digigov-portal/Upload?attachId=b9or7WY1kaxO7X%2Ff%2Fk%2FI3Q%3D%3D&flag=iframeAttachView) |
| Cricket bat in cabin | [BCAS](https://bcasindia.gov.in/passenger_pdf/prohibited.pdf) restricts hand carriage. [Air India](https://www.airindia.com/in/en/travel-information/baggage-guidelines/restricted-baggage.html) lists checked carriage. Confirm the carrier's sports baggage terms |
| Hand bag is gate-checked | Reclassify this bag for this leg. Surface batteries and devices even inside pouches. [IATA's gate-check advice](https://www.iata.org/en/youandiata/travelers/batteries/) calls for removing lithium batteries and devices first |

These examples are test fixtures. Prior to enabling a route, assign a reviewer, maintain current primary sources and define review deadlines. Review again on notices and retire superseded rules. Do not treat illustrative examples as a comprehensive or evergreen database.

## API surface

All paths below follow `/api/v1`. Use authenticated membership and resource grants, CSRF protection for cookie sessions, stable per-command idempotency keys and expected record versions.

| Method and path | Contract |
| --- | --- |
| POST /imports, GET /imports/:id | Start a scoped job, return progress, coverage, error summaries and review groups |
| POST /connectors/:provider/connect, DELETE /connectors/:id | Start provider consent or revoke the connection. Validate the bound callback state |
| GET /purchases/:id, POST /reviews/:id/decisions | Timeline per line, corrections, bulk confirmations and undo references |
| POST /holdings, POST /places, POST /media | Add a holding, storage location or private attachment with explicit visibility |
| GET /holdings/:id/warranty | Return applicable brand support details, dated evidence and the latest authorised update |
| POST /holdings/:id/warranty-reports, PATCH /warranty-reports/:id | Record **Warranty raised**, correct the case reference, undo or mark closed. Owner actions cannot assert brand confirmation |
| POST /holdings/:id/export-preview, POST /holdings/:id/exports | Check ownership, purpose and included fields. Revalidate approval against the preview version before generating a handover record |
| POST /moves | Holding or container, quantity, destination, expected version. Return confirmed path and changed checklist versions |
| POST /search | Return scoped inventory matches with evidence, time and possible corrections. Search is read-only |
| POST /trips, POST /trips/:id/stops, POST /trips/:id/legs | Create a trip, optional nested outing, places and ordered travel legs |
| POST /trips/:id/allocations, POST /legs/:id/bags | Reserve actual units and assign custodian and baggage role per leg |
| POST /legs/:id/checks | Evaluate a plan or actual manifest. Return each conflict, next action, source links, freshness and uncovered cases |
| POST /trips/:id/checkpoints, GET /trips/:id/reconciliation | Confirm arrival, departure or unpacking. List missing, unresolved and intentional dispositions |

Guard each write against stale versions and scope changes. Use atomic D1 batches with guarded statements or enforce invariants through database constraints and triggers. A zero-row guarded update must not commit a move event. A retried idempotency key returns the prior result only for the same actor and payload. Return a conflict with the current authorised state when someone else moved the same item.

## Assistant boundary

See [assistant integrations](ASSISTANTS.md) for read-only tools, voice access, approved outbound summaries and unverified replies. A separate consent service mediates these requests. External clients cannot use the general inventory API, and model replies have no authority to mutate records. Device-only mode keeps external handoffs disabled.

## Plans and metering

[Commercial terms and examples](../product/PRICING.md) · [Quarterly cost calculator](../product/pricing.html)

Keep Genie service billing separate from the user's purchase and refund records. A payment for Genie must never appear in the personal inventory or be counted as a retail order.

| Proposed record | Invariant |
| --- | --- |
| billing_account, plan_period | Identify the personal or household payer, term, renewal, discount and effective dates. Validate Familia adult and child counts separately, including outstanding invitations |
| entitlement, allowance | All five plans preserve inventory access. Resolve included usage, provider routing and shared allowances before authorising work |
| provider_connection | Owner-scoped, revocable provider authorisation or a protected credential reference. Keep secrets out of browser bundles, logs, analytics and household sharing. Respect each provider's [key safety guidance](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) |
| rate_card, usage_entry | Versioned unit rates, quantity, payer, origin, operation ID, status and integer paise. Deduplicate by account and operation. Record successful billable outcomes only. Capture no prompts or images in the billing ledger |
| mandate, statement, collection | Store provider references, mandate status and ceiling. One statement per payer and period. Deduplicate provider events and collection attempts. Keep reversals linked to the original statement |

Quote batch work before starting. Reserve allowance or spend atomically across concurrent users. Release it on failure and settle once per successful operation. Never bill manual inventory access or BYOK inference. For the annual usage option apply 80% to the eligible quarterly subtotal once, rounded to the nearest paise. Use a single invoice for the resulting balance. Skip debits for zero balances and pause automatic collection for revoked mandates or amounts above the approved ceiling.

Test zero usage, duplicate webhooks, out-of-order refunds, rerun imports, a fifth adult or child, a child attempting to approve spending, overlapping jobs at a shared cap, and a failed BYOK call. A plan change must preserve all belongings. The current local calculator uses hypothetical subtotals and never accepts a key or initiates a payment.

## Operating safeguards

The identifiers follow the [launch risks and pilot scorecard](../product/PERSONAL_INVENTORY.md#launch-risks). These are requirements for implementation. The walkthroughs use sample data only.

| Risk | Design decision | Test and response |
| --- | --- | --- |
| R1 · Setup | Write a minimal item and optional location immediately. Run enrichment and supported imports as resumable jobs. Separate merchant parsers with individual enable switches | Delay an import and interrupt a batch. Confirm local search works throughout, retry creates no duplicates and failed rows remain editable |
| R2 · Accuracy | Store evidence source, observation time, confirmation time and a separate missing flag. Resolve stale status from configurable review intervals. A detected match never overwrites a confirmed placement | Move a bag, process an older photo and mark one item missing. Check that search gives the last confirmed path with uncertainty. A correction invalidates dependent suggestions |
| R3 · Privacy | In device-only mode keep records and media on the device. Disable remote inference, connector jobs, telemetry and cloud writes. Offer local export, restore and erasure. Ask separately before each data transfer | Inspect outbound traffic during add, find, export and try-on. Revoke consent mid-job. Reject subsequent reads, writes and queued sends with the old grant. Disable any path that exposes private data |
| R4 · Complexity | Use the same add, find and move actions from Home, Trips and Wardrobe. Hide optional modules independently while keeping their saved records accessible | Disable each optional module and verify basic navigation, undo, search and export. Roll back the entry point if the first task needs coaching |
| R5 · Payment | Version quotes and link each billable completion to one operation. Keep voluntary savings confirmations separate from debits and retail refunds | Reconcile quote, statement and test collection. Freeze affected collection on disagreement and keep free access. Follow the [billing cases](../product/PRICING.md#pilot-billing-checks) |
| R6 · Retention | Use a reminder key per owner, source record, occurrence and purpose. Update the pending job on revision. At dispatch recheck access, consent, resolution, local quiet hours, frequency cap and the latest source version | Replay a delivery, cancel an event and check out before a scheduled alert. Suppress duplicates and obsolete sends. Keep unresolved tasks accessible in Activity when alerts are off |
| R7 · Cost | Use local lookups, indexed queries, templates and category rules first. Limit optional inference by provider, account and feature. Record internal provider cost including retries separately from successful customer charges | Simulate an exhausted quota, timeout and revoked BYOK access. Release reservations, prevent automatic provider switching, and offer local search, manual entry or deferred retry |

**Data lifecycle.** Discard raw message bodies and temporary extraction files after processing unless the user separately saves an attachment. Keep source references needed for deduplication. A deletion request covers derived search indexes, pending jobs, cached media and synced copies. Queue an erasure marker for offline devices and resolve it before replaying local writes. Track outstanding erasures. Explain that previously exported files remain under the user's control.

**Measurement.** For an opted-in pilot, capture coarse counts, durations, outcome codes, feature, plan and release. Use a study-specific identifier for cohort counts. Exclude item names, exact locations, personal photos, search text, calendar titles, itineraries, credentials and raw messages. Measure local-only sessions through voluntary observed tasks. When a check fails, record the affected version and owner, disable the narrowest failing path and repeat its acceptance case before restoring it.

## Privacy, reliability and cost controls

- Use private R2 objects through authenticated routes, scoped media links, size and type checks and metadata stripping. A room photo can expose private items. Do not inherit photo or receipt visibility from a shared trip. Avoid exact hotel addresses and room numbers by default. Offer deletion, export and device-cache clearing on logout.
- Filter search candidates by grants before sending minimal permitted fields to any optional model. Require a current record reference for every location claim. Use indexed aliases and category rules when AI is unavailable. Require explicit confirmation for physical changes.
- In connected mode, cache selected trip data on the device with user consent. Queue offline moves as pending with versions and operation IDs. Display sync conflicts rather than overwriting another traveller's changes. Revalidate aviation checks online. Device-only records stay local unless explicitly selected for transfer.
- Use short, checkpointed job batches and a D1 job table first. Use scheduled work only once configured. Cap documents per run, image sizes, retries and per-household AI use. Surface quota failures and resume progress. No scan of all households on each request.
- Budget against current [Worker](https://developers.cloudflare.com/workers/platform/limits/), [D1](https://developers.cloudflare.com/d1/platform/pricing/), [R2](https://developers.cloudflare.com/r2/pricing/) and [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) allowances. Keep AI optional for search and packing. Provider approval, security reviews and ongoing aviation data maintenance may cost money even within hosting quotas.

## Acceptance scenarios

| Test | Pass condition |
| --- | --- |
| Repeat import, out-of-order return and duplicate invoice | Same final quantities and net spending on replay. The user's later location edit survives |
| Two returned units out of five, refund still pending | Three remain available. The expected refund appears once |
| Day 0 · Manually remove one milk batch while another has a later date | Only the removed batch loses its reminder. Undo restores it once if still relevant |
| Day 10 · Two people add atta offline and a shop bill is later received twice | One active list entry and one confirmed restock. A partial delivery leaves the balance visible |
| Day 10 · An old receipt lists 10 kg of rice and the user says “running low” | Show the qualitative state and date of confirmation. Never claim that 10 kg remains |
| Replacement delivered before original pickup | Two physical units, one purchase cost, original marked awaiting collection |
| Tap Warranty raised twice offline, then receive the same acknowledgement twice | One user report and one brand update. No outbound claim, second purchase or stock change |
| Two identical products, ambiguous brand email or expired inbox grant | Ask the owner to match uncertain cases. Stop on revocation. Preserve manual status without guessing an outcome |
| Confirm room then move a bag within a bag | Nested contents follow once. Unpacked items stay put. Parent cycles fail |
| Plan a day outing with no stay and no flight | No hotel or baggage questions. Parent trip keeps one copy of each item |
| Two travellers pack the same unique item | Show a conflict unless explicitly shared. Count once under one custodian |
| Leave a charger in a hotel socket and a packed bag at reception | Both remain visible on checkout. Neither silently arrives at the apartment |
| Third power bank split across bags, banned model or unreadable label | Apply traveller aggregate, explicit prohibition or missing-information state respectively |
| New return carrier, changed gate bag, expired rule or no network | Prior positive result invalidated. Recompute or ask for verification |
| A guest searches for a hidden item by alias | No matching item, count, location, inference or media URL leaks |
| Two devices move an item offline | First accepted move survives. Second requires resolution and cannot create a duplicate |
| Gmail revoked or AI quota exhausted | Sync stops or falls back as appropriate. Manual inventory and checkout remain usable |
| Calendar disabled, vague event or declined invitation | Manual planning still works. No unsolicited event notification |
| A recurring dinner moves or is cancelled | Only that occurrence changes. No stale reminder, duplicate allocation or automatic unpacking |
| A saved dress was returned and exchanged for a different size | Flag the old holding. Require confirmation of the successor before suggesting it |
| Two looks share shoes, then one event is cancelled | One pair remains on the packing list. Another traveller cannot access private event details |
| Try-on photo removed or page closed | Original and preview are absent from persisted app state and network requests. Saving the look retains references only |
