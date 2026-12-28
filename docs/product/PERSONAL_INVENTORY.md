# Genie - ask anything and get it

## Personal inventory, wardrobe and trip planning

Product proposal · India-first launch · 27 December 2026

The [Day 0 launch plan](DAY_0.md) includes manual grocery records. The [Day 10 release](DAY_10.md) adds automatic grocery inventory and intelligent stock tracking. All production implementation and live provider checks remain pending.

[Try an event outfit](outfit-walkthrough.html) · [Try the trip walkthrough](trip-walkthrough.html) · [Engineering architecture](../architecture/PERSONAL_INVENTORY.md)

## Product promise

Find something you own, take it with you and bring it back. Genie connects purchase records to the physical places where people last confirmed their belongings. It should help even when someone has no receipt, no internet or no idea what the product is called.

The first audience is people who shop online and offline, share storage with family or flatmates, and move belongings between home, work and trips. A student going on a day outing should be able to use the planner without connecting email or cataloguing a whole home.

**The key product decision** is to keep four questions separate. What did I buy? What do I still have? Where did I last see it? Where do I plan to take it? Buying a kettle, suggesting the kitchen and adding it to a holiday checklist are three different events. Only a confirmed move changes its recorded location.

## What people see

| Screen | Main action | Useful result |
| --- | --- | --- |
| Home | Ask a question, speak, scan or paste an item | See matches, last confirmation, a location photo and who has it, within sharing permissions |
| Purchases | Connect Gmail, import a bill or enter a purchase | See each order line, return window, replacement chain and any pending refund |
| Item details | Open an item from search, a receipt or a room | See its location, invoice, brand warranty information and latest claim update |
| Review | Confirm a group, correct exceptions or defer | Turn likely purchases into belongings and suggested rooms into confirmed locations |
| Spaces | Open a room, shelf, box, bag or stay | Browse contents, attach a photo, move a container or correct its contents |
| Pantry | Review groceries and household supplies from Home or Spaces | Track dated packs and coordinate the next shop. Day 10 adds imports and stock suggestions |
| Wardrobe | Pick a calendar event, compare outfits and try one on | Save an outfit made from your belongings, see where each piece is and add it to a trip |
| Trips | Start **Vacation** or **Outing** | Build a checklist from owned items, assign bags, check travel constraints and reconcile each stop |
| Activity | Review changes, deadlines and unresolved items | Correct an import, find a loan, follow up on a refund or investigate a missing item |

The mobile navigation uses Home, Spaces, Add, Trips and Purchases. Review and Activity are reachable from Home. Each screen offers a manual action if voice, scanning or AI is unavailable.

### First session and everyday use

Start with one input for text, voice, camera and files. On an empty account offer **Remember something**, **Scan a space** and **Check a receipt**. If asked to find an unrecorded item, explain the gap and offer to record its location when found. A user can save “Travel adapter, blue pouch” without signing in. As soon as records exist, show recent items, search and relevant tasks. Keep the full feature list accessible from Home. A long import runs in the background while available records remain searchable.

Home shows the next relevant task. A delivery opens review, an upcoming event opens the wardrobe and a departure opens the packing list. People can dismiss a suggestion without losing the underlying feature. Avoid asking for calendar, mailbox or notification permissions during first launch.

**Privacy Centre.** Start with a device-only option. Explain that local records can be lost if device data is cleared and offer export and restore. Cloud sync, individual providers, AI processing, notifications and family sharing have separate controls. Preview which records and photos would leave the device before enabling sync. Let people revoke access, inspect sharing, export records and request deletion on every plan. Never sell inventory data or use it for advertising.

**Reminders.** Let users choose categories, quiet hours, a daily limit and immediate or digest delivery. Default to in-app tasks. Opted-in reminders can cover delivery confirmation, return deadlines, unresolved refunds, outfit preparation and hotel checkout. Combine duplicates, stop when the task is resolved and offer **Snooze**, **Done** and **Mute this category**. Keep lock-screen text generic.

## Build the inventory with minimal typing

1. **Start anywhere.** Add a tool, borrowed book, gifted sari, grocery pack or family document without a purchase. Attach a camera photo, local shop bill, forwarded receipt, screenshot or PDF. Let the user choose how far back to import. Start with 90 days and offer older batches.
2. **Connect an inbox.** Build Gmail first and Outlook next under the same prelaunch import contract. Request separate read-only consent, explain the scope and let users select merchants. Look for order, dispatch, delivery, cancellation, reverse pickup, replacement, exchange and refund messages. Show coverage gaps and the last successful sync. Never promise complete history from email.
3. **Review by exception.** Group likely belongings by room with a count and expandable list. Keep ambiguous matches, gifts, old purchases and quickly consumed supplies apart. “Confirm I own these” and “Confirm this room” are independent actions. Show a preview, support exclusions and allow undo.
4. **Add location evidence.** Suggest Kitchen for cookware or Wardrobe for shirts, prioritising the user's confirmed habits. Accept a room without demanding a shelf. Photograph a drawer, review possible existing matches, then confirm them together. One photo may describe more than one item. A new photo never silently deletes things missing from view.
5. **Keep it current.** Record a voice move, scan a box label, mark a loan or correct an old location. Moving a suitcase moves the contents still inside. Items already unpacked stay where they were put. Recording a usual storage spot is optional and independent of the latest confirmed location.

### How purchase history becomes inventory

| Evidence | Physical effect | Financial effect |
| --- | --- | --- |
| Order or dispatch, followed by cancellation | Pending until delivered. Cancel only affected quantities | Track payment or reversal separately |
| Delivered | Create a likely holding once per delivered unit or quantity, pending owner confirmation | Record cost once, including currency |
| Return requested or withdrawn | Keep current possession until handover. Clear the pending flag on withdrawal | Track expected refund if stated |
| Return collected | Remove the collected quantity from available stock. Keep its history | Await separate refund evidence |
| Refund without pickup | Preserve possession unless other evidence changes it | Record partial or full refund once. Distinguish merchant confirmation from bank credit |
| Replacement or exchange | Link a successor with its own variant and serial. Both units can physically coexist until pickup | Avoid a second purchase expense. Record any actual difference |
| Sold, gifted, consumed or lost | Exclude from available packing choices, retain history | Record sale proceeds separately if supplied |

**Example.** Two bottles arrive in one order. One is collected for return, the other goes to Goa. Genie should show one bottle in the backpack, one return pending refund and one original order. A second copy of the same invoice changes none of those counts.

## Groceries and household supplies

**Day 0** includes manual grocery entries, dated batches, basic expiry reminders and a shared shopping list. General purchase history remains available. Grocery receipts do not automatically populate the pantry at launch.

**[Day 10](DAY_10.md)** adds the grocery automation below. [Try the sample pantry](pantry.html) for a preview of stock updates and a single-device shopping list.

**“Ghar mein atta hai ya khareedna hai?”** Genie could answer “The kitchen jar was marked low yesterday. One 5 kg pack is already on your household list. Riya is picking it up.” Use the last confirmed update. Never invent an amount from the time since purchase.

1. **Bring purchases in.** Support Blinkit, Zepto, Swiggy Instamart and BigBasket receipts, kirana bills, supermarket invoices, refrigerator and kitchen photos, shared screenshots, authorised purchase emails and voice commands. Review grocery lines in bulk. Handle loose produce, multipacks, substitutions, partial deliveries and returns. Only confirmed received quantities become available. An old grocery order is purchase history until someone confirms what remains.
2. **Find what is at home.** Match common names across languages and scripts, such as atta, आटा and whole wheat flour. Keep variants such as rice flour separate. Search only permitted rooms and households. Show kg, g, L, mL, pieces or packs as appropriate. Ask for pack size before converting packs to weight or volume.
3. **Keep updates easy.** Use **In stock**, **Running low**, **Finished** or **Check quantity**. Exact amounts are optional. A household can track rice, dal, oil, milk, detergent and toiletries without logging each use. Separate consumption from disposal, transfers and returns. Support undo.
4. **Check package dates.** Keep dates per batch, including the exact printed label such as best before, use by or expiry. Ask the user to confirm a scanned date. A bill date or typical shelf life cannot establish a package date. Group opt-in reminders, stop them for depleted batches and let users mute a category. Report the label and date without making a food safety judgement.
5. **Shop together.** Suggest a list entry when an item runs low. Let the user choose the needed amount, assign a shopper and see who is picking it up. Warn about similar stock before adding a duplicate. Keep ordered, bought and received distinct. A list entry never places an order. Close it only after confirmed receipt of the requested amount or explicit dismissal.
6. **Learn by permission.** When a user corrects “atta goes in the steel dabba”, offer **Just this time** and **Remember for next time**. Explain why Genie suggests the location next time. Let the user edit or forget the preference. An individual's correction never silently becomes a family-wide rule.

**Pilot check.** Measure the time to confirm a grocery bill, corrections per receipt, stale stock reports and user-confirmed duplicate purchases avoided. A dismissed suggestion alone does not count as money saved.

## Brand warranty information

1. **View brand support.** Show the invoice, purchase date and applicable warranty information for the brand, model and purchase country. Link to the official support page and show the source for any expiry estimate. When the terms are unclear, show **Check with brand**. The customer contacts the brand directly.
2. **Warranty raised.** After contacting the brand, the owner taps this button on the item. Show “Recorded in Genie. The brand handles your claim.” Allow an optional case number and undo. The tap records a user report. It sends nothing to the brand and does not establish approval.
3. **Track updates.** With authorised email sync, show the latest matching brand update, its date and a link to the source email. Ask before linking uncertain matches. A matching email that arrives before the tap can suggest the same action. Without sync, keep the manual marker and let the owner mark the issue closed.

Keep **Raised by you** distinct from **Acknowledged by brand**. No email means no new information. A brand's replacement offer alone does not establish delivery, restart coverage or remove the original item. Genie does not file claims, arrange repairs or manage maintenance.

### Ownership handover

For sale, gift or transfer, offer a redacted record with selected product details. Exclude addresses, identifiers, payment details, warranty correspondence and original documents by default. A shared record cannot confer legal title or transfer warranty coverage. Closing ownership removes the item from active searches, outfit choices and packing availability while preserving authorised history.

### Search that explains its answer

Show the source and age of each result. **Confirmed** means a person verified the location. **Detected** means a photo provided a possible match. **Suggested** means a rule or AI proposed it. Use **Unknown** when there is no evidence. Add **Outdated** when a confirmation needs review and **Missing** when someone reports a failed search. A stale record can still explain where to look first. Never turn it into a current claim. Offer a one-tap correction and preserve the previous location in history.

- “Mera travel adapter kahan hai?” should match descriptions and aliases across languages. Show the last confirmed path, photo and time. Distinguish “Usually in the desk” from “Last confirmed in the hotel socket”. Offer **Found it**, **Move** and **Still missing**.
- “Do we already have this?” can use a shared product screenshot or a shop barcode. Show exact and similar matches separately, who can use them, quantities and whether they are lent out. An empty result means no recorded match.
- “What should we take for four days in Goa?” builds editable requirements from duration, travellers, activities, laundry access and transport. Match available items first. Mark gaps as **Check at home**, **Borrow**, **Provided by stay** or **Buy**. An AI suggestion never records a physical action.

## What should I wear?

[Open the fitting room](outfit-walkthrough.html). Choose an event to start with a suggested outfit on one avatar. On desktop, scroll over either row or the corresponding half of the avatar. The row loops while the other stays put. Tap, drag or use the arrow keys to choose a piece. On mobile, swipe horizontally across the upper or lower half of the avatar, or browse the scrollable lists below. The browser's reduced-motion setting skips transitions. [Watch the demo](try-on/scroll-demo.webm). Switch between separates and dresses, change shoes, and turn the avatar around. Open **Wardrobe** to search by item, location or store and mark pieces in the laundry. Save the combination for an event or use the suitcase button to send it to the Goa packing list.

The [generated sample images](try-on/ASSETS.md) support 64 combinations of tops, bottoms and shoes plus 16 dress or set combinations with shoes. **My photo** lets you swap pieces over a fully clothed photo using adjustable 2D layers. Closing that preview clears the photo. **+** adds a wearable image to the tab. Transparent cutouts work best. These layers need manual positioning over a sample outfit and support front view only. Added pieces reach the packing list by category, keeping their photos and custom names out of the URL. Reloading resets the wardrobe. The prototype has no live inventory sync, calendar connection or automatic body fitting.

**Example.** Ananya has a wedding reception in Goa on Friday evening. Two days before departure she sees a suggestion to wear her teal anarkali and gold flats. She can see the wardrobe shelf and shoe rack, switch to another look, try it on and add the pieces to the suitcase checklist. While in Goa the assistant offers only items confirmed to have arrived or acquired locally. If the flats are still at home, it explains the gap.

### From invitation to outfit

1. **Choose events.** Enable Google Calendar separately from Gmail or add an occasion manually. Allow any event to open the planner. Offer optional advance reminders for accepted events, with quiet hours, per-calendar controls and a skip action. Default to no automatic nudges for declined meetings, focus blocks or ambiguous entries. Use a generic lock-screen message.
2. **Confirm the occasion.** Interpret the event title, local time, optional venue type and explicit dress code. A wedding, interview, picnic and team dinner call for different choices. Let the wearer correct the occasion, formality or preferences. For a vague entry like “Meet Sam”, ask or offer neutral choices. Never infer a person's religion, gender or body type from an invitation.
3. **Use real clothes.** Prioritise the wearer's confirmed, retained purchases. Allow manually added garments too. Keep size, colour and replacement variant attached to the physical garment. Filter out returned, loaned, missing, in-laundry and conflicting pieces. Separate uncertain availability and show a way to confirm it. A shared cupboard does not imply permission to wear another person's clothes.
4. **Explain the choices.** Show up to three distinct looks, each with a reason and the exact inventory items, availability and location. Include single garments, coordinated sets, separates, footwear and optional accessories. Respect comfort, coverage, climate if supplied and preferences about repeating an outfit. Let users swap a piece, hide an option or mark a garment unavailable. If nothing works, identify the missing piece and let them relax a preference.
5. **Try it on.** Start with an illustration or a private, fully clothed photo supplied by the wearer. Show which pieces the preview covers. Use actual garment images when available and label approximate stand-ins. Support repositioning, comparison and immediate photo removal. A visual preview cannot establish size, fit, fabric behaviour or precise colour. Saving an outfit saves item references. Saving a photo requires a separate decision.
6. **Plan without moving anything.** Save one choice per occurrence. Add preparation tasks such as collecting an outfit from the laundry. For a linked trip, reuse an existing packing entry for each shared piece. Confirm packing separately. If the event changes, flag conflicts. If it is cancelled, release only its reservation and ask before removing trip entries. Mark clothing as worn only on confirmation.

**Success criteria.** A user can go from an event to a complete available outfit without buying anything or sharing a personal photo. Track outfit acceptance, swaps, unavailable suggestions and packing omissions using counts. Keep calendar titles, garment photos and body images out of analytics.

## Vacation and outing plan

### One trip, several places

| Decision | Outing | Vacation |
| --- | --- | --- |
| Minimum input | Name and destination or activity. Default to today | Name, dates and destination. Add more stops later |
| Example | Cricket practice, picnic, college event | Bengaluru → Goa hotel → serviced apartment → Bengaluru |
| Packing | One day bag by default. Allow pockets, shared gear and loose items | Multiple travellers, backpacks, cabin bags, checked suitcases and nested pouches |
| During the visit | A ground, locker or friend's house can be a temporary place | Each stay has its own rooms, storage photos and check-in and checkout times |
| Leaving | One “Take everything back” check | Check each stop independently, then reconcile everything at home |

Either type can include flights. Only flight legs trigger aviation checks. A day outing can become an overnight trip without rebuilding the checklist.

### A worked vacation

1. **Plan.** Ananya adds a flight, two nights in a hotel, three nights in a serviced apartment and a return flight. She assigns the family's shared charger to herself. Her brother can tick off shared gear without seeing her private purchases.
2. **Choose and pack.** Select the actual charger from Study → Drawer. Planning it for the blue backpack leaves it in the drawer. Tapping **Packed** moves it into the backpack. Pack a toiletry pouch once and see its contents inside the suitcase. Keep a “carried on person” option.
3. **Check the flight.** Choose the operating airline, airports, travel date and baggage assignments for this leg. Show items needing a different bag, items to leave behind and questions requiring more information. Recheck after edits, including a last-minute gate check.
4. **Arrive at the hotel.** Confirm which bags arrived. Move the charger to Hotel → Bedside socket and the shirts to Hotel → Wardrobe. Leave everything else inside its bag. A temporary place can have a private reference photo without storing a room number.
5. **Go out for the day.** Start a beach outing inside the vacation. Take sunglasses from the suitcase and a bottle from the hotel into a day bag. The hotel remains the return point. The parent trip sees the same objects.
6. **Check out.** Highlight the charger by the bed and any bag still at reception. Record each as repacked, carried, handed over or missing. Show a final sweep of sockets, safe, bathroom, wardrobe and under the bed. Keep missing items linked to the last stay even after departure.
7. **Move to the apartment.** Confirm arrival, add shelves or a laundry area, and record a new souvenir with a photo. Mark borrowed towels as belonging to the property. Return them before checkout. Include the souvenir in the return flight check.
8. **Return home.** Compare the departure list plus additions against what came back, was consumed, was left intentionally, was returned to someone or is missing. Suggest original shelves for unpacking. Confirm the physical moves before updating them. Archive the trip with unresolved issues still accessible.

### The bag and checkout screens

- **Plan view** shows needed quantity, available matches, selected traveller, intended bag and gaps. Multiple people can need the same type of item. A shared item counts once. Warn if the same physical unit is reserved on overlapping trips.
- **Bag view** shows each bag's actual contents, packed versus planned counts, missing weight data and measured weight if supplied. Compare against the user's ticket allowance when known. Do not treat an estimate as an airline allowance. Separate transport role from bag identity. A cabin suitcase may be checked on a later leg.
- **Stay view** shows what is inside each bag, what has been unpacked, who last moved it and when. Filters include **Still here**, **Lent out**, **Missing** and **Added on trip**.
- **Checkout view** starts with all belongings that arrived or were acquired at that stop. Find loose items and entire forgotten bags. Confirm what actually leaves. Allow departure with unresolved issues and keep a follow-up list. Never silently mark everything returned.

## Flight packing assistant

Ask for the operating carrier and route for **each flight**, including connections and return travel. Look up applicable regulator, security authority, airport and airline guidance. Each result shows the item, actual bag, suggested action, conditions, official link and date checked. Applicability can depend on the exact model, quantity per passenger, capacity, packaging, route and date.

| Display | Example action |
| --- | --- |
| Hand baggage only | Move an eligible power bank out of the checked suitcase. Show the airline's storage and use conditions |
| Checked baggage only | Move a cricket bat to an appropriate checked sports bag when the operating airline permits it |
| Either, subject to conditions | Show both permitted placements only when the rules actually cover both |
| Do not bring | Remove a prohibited model from the journey, including every nested pouch |
| Approval required | Provide the airline contact and record the applicable approval and conditions separately |
| Needs verification | Ask for a label photo, capacity, airline or missing route information. Keep unresolved or outdated cases visible |

For an Air India example, its [restricted baggage guide](https://www.airindia.com/in/en/travel-information/baggage-guidelines/restricted-baggage.html) lists cricket bats for check-in and limits eligible power banks to hand baggage with additional conditions. The [DGCA notice on the MOBIKINS MK-PB-04](https://www.dgca.gov.in/digigov-portal/Upload?attachId=b9or7WY1kaxO7X%2Ff%2Fk%2FI3Q%3D%3D&flag=iframeAttachView) rules that model out on flights to, from or within India. A general battery recommendation would miss the exception.

The app offers packing assistance. It cannot guarantee carriage or clearance. Recheck before departure with the operating airline and relevant authorities. The [engineering design](../architecture/PERSONAL_INVENTORY.md) specifies rule provenance and how to handle missing or conflicting guidance.

## Connected assistants

[Try the private sharing walkthrough](assistant-walkthrough.html) · [Integration design and acceptance tests](../architecture/ASSISTANTS.md)

In **Settings → Connected assistants**, users choose an assistant, review pending requests, inspect recent disclosures and disconnect. All connections start off. Connecting an account identifies the user. Each disclosure in the pilot still requires a separate decision inside Genie.

| Where the user starts | Example | What Genie does |
| --- | --- | --- |
| Alexa, supported Google Assistant or Gemini surfaces, and Siri | “How many things do I still need to pack?” | Offer a count for an approved checklist. A shared speaker directs the user to the phone for private details |
| ChatGPT plugin or Claude connector | “Ask Genie which outfit colours I can choose from.” | Show the exact requested palette in Genie. Send only approved colours for this request, without names, body photos, prices or storage locations |
| Genie | “Ask Claude for a lighter packing plan.” | Preview a short task with optional duration and clothing counts. Request a second opinion only after approval. Show the reply as **External AI · Unverified** |

Users can edit the fields, deny the request or approve once. A changed recipient, changed data or expired approval requires another preview. Show any external provider and possible cost before approval. Never resend through a different provider on failure. The recipient may retain prior disclosures after disconnection.

Keep every external reply in a separate suggestion card with its source and time. Users may dismiss it or keep a private draft. The unverified label stays with the draft. A suggestion cannot confirm a location, mark a bag packed, override a flight warning, make a purchase or approve a payment. To act on a suggestion, the user opens the relevant Genie screen and makes a separate decision against their actual records.

## Plans and usage

Every plan includes the full inventory workflow. A larger collection never forces a paid upgrade. Genie should show personal usage and estimated costs before suggesting another plan. Free includes limited AI, Free + BYOK connects a user's AI provider, Pro costs ₹199 per month, Pay as you go bills actual usage quarterly and Familia costs ₹2,000 per year for up to four adults and four children.

See [plans and billing](PRICING.md) and the [interactive cost comparison](pricing.html) for proposed allowance boundaries and annual savings.

## Launch risks

These seven risks determine what to test before widening each release. The roles below identify responsibility for the pilot. All checks are pending. See the [technical safeguards](../architecture/PERSONAL_INVENTORY.md#operating-safeguards) and [pricing checks](PRICING.md#pilot-billing-checks).

| Risk | Owner and first phase | Control and response if it fails |
| --- | --- | --- |
| R1 · Too much manual work | Product and imports · 1 | Measure the first useful result, then automatic coverage. If setup is slow, remove required steps. If one merchant's parser fails, route those lines to review and preserve manual entry |
| R2 · Wrong inventory or location | Inventory engineering · 1 | Compare confirmed finds and audited imports with reality. If matches are unreliable, show the last confirmed evidence, suspend the affected automatic match and request corrections |
| R3 · Loss of privacy or trust | Privacy and engineering · 1 | Test with every optional permission denied and with a separate household. Any unauthorised disclosure stops the affected sync, provider or sharing feature until fixed and retested |
| R4 · Too many features | Product design · 1 | Test saving and finding an item without coaching. If people get lost, simplify Home and defer the next feature entry point |
| R5 · Uncertain willingness to pay | Product and billing · 2 | Test confirmed savings and actual paid conversion separately. If either is weak, review value and pricing before expanding paid features. Preserve free inventory access |
| R6 · Users stop returning | Product and notifications · 2 | Measure useful repeat actions alongside mute and dismissal rates. If retention is weak, investigate missed tasks. If nudges annoy users, narrow the triggers or revert to a digest |
| R7 · AI costs or quotas grow too quickly | Platform and billing · 1 | Track cost per completed task and spend by plan. If a budget is exhausted, pause the affected AI work and preserve search, editing, checklists and export without a paid fallback |

## Delivery plan

The numbered phases are internal checkpoints for [Day 0](DAY_0.md). The final row covers the separate [Day 10 grocery release](DAY_10.md). Start external approvals, provider tests and cost measurement early. Record any unavailable integration as an open dependency for its release.

| Phase or release | Scope | Evidence to collect |
| --- | --- | --- |
| 1 · Remember and find | Local inventory, spaces, manual and bill entry, location history, search, photo references, export and restore. Begin Gmail approval work in parallel | R1–R4, R7. Time the first find with integrations off. Verify a stale location, a denied permission and a zero-AI session |
| 2 · Automate purchases | Supported invoices, bulk room review, import undo, returns, replacements, refunds, brand warranty information, **Warranty raised**, email updates, ownership handover and optional reminders. Run pricing previews before collecting money | R1–R3, R5–R7. Audit merchants, replay duplicates, test manual and email warranty updates, check handover privacy, withdraw consent mid-import and compare estimates with usage |
| 2b · Manual pantry | Manual entries, dated batches, basic reminders and shopping lists. Test shared edits with household roles in phase 5 | R1–R4, R6. Correct a manual quantity, merge duplicate list additions and preserve separate batch reminders |
| 3 · Wardrobe and travel | Manual events, local try-on, packing, bags, stays, outings and offline checkout. Add calendar reminders and limited flight coverage independently after review | R2–R4, R6–R7. Pack a saved outfit once, catch a charger left in the hotel and suppress a cancelled reminder. Pause affected rules on a false baggage permission |
| 4 · Personalisation | Voice and image suggestions, repeat preferences, duplicate purchase checks and optional model-based try-on | R1–R3, R5, R7. Compare effort saved and cost with manual alternatives. Keep the local preview and test photo removal |
| 4b · Assistant pilot | Read-only ChatGPT and Claude tools, then opt-in second opinions from Genie | R2, R3, R7. Test exact disclosure, denial, revocation, costs and persistent unverified labels before enabling real providers |
| 5 · Household and provider expansion | Familia, household roles, lending, shared checklists, QR labels, Outlook and further providers and airlines | R2–R7. Verify private items stay private, children cannot approve spending and concurrent jobs respect the shared limit before selling Familia |
| 5b · Voice integrations | Alexa skill, supported Google surfaces and Siri. Check device, account, language and India availability separately | R2, R3, R4. Test shared speakers, locked phones and restricted profiles. Keep the in-app flow available |
| 6 · Whole-product rehearsal | Run [Day 0 journeys](DAY_0.md#launch-rehearsal) with fresh accounts, established households, offline devices and each pricing plan | R1–R7. Record actual outcomes and open dependencies. Keep test fixtures distinct from live provider evidence |
| Day 10 · Grocery automation | Automatic grocery inventory and intelligent stock tracking | Run the [Day 10 release checks](DAY_10.md#release-checks), especially duplicate imports against existing manual stock |

## Pilot scorecard

Recruit 100 first-time users. The targets below are hypotheses from planning. Record the release, dates, numerator, denominator and exclusions for every result. Mark unavailable features and empty denominators **unmeasured**. Review weekly and after each cohort completes its observation window. Use observed tasks or voluntary, minimal measurement. Local-only use sends no telemetry.

| Measure | Definition | Proposed target |
| --- | --- | --- |
| First value · R1, R4 | Median time from first open to retrieving a real saved item, confirming a correctly imported item or saving a supported receipt deadline. Include incomplete attempts in a separate abandonment count and report the unaided completion rate by entry path | Under 2 minutes |
| Automatic coverage · R1 | Unique supported purchase lines populated without manual typing divided by all eligible lines in a consented reference set, including missed lines | At least 80% |
| Extraction accuracy · R2 | Correct product, variant, quantity, amount and lifecycle status divided by all generated lines in that audit. Extra duplicates count as errors | Above 95% |
| Successful finds · R2 | Items physically found divided by all assigned pilot searches for items confirmed in the previous 30 days. Count unresolved attempts as failures and report older records separately | Above 90% |
| Retention · R6 | Participants completing a real task on day 30 divided by all starters whose day 30 has elapsed. Opening a notification alone does not qualify | Above 30% |
| Confirmed savings · R5 | Participants confirming a time or money saving within 30 days divided by all starters observed for that period. Report time and money separately | Above 25% |
| Paid conversion · R5 | Eligible free adult accounts with a first settled Genie payment divided by free adult accounts offered live pricing over a complete billing quarter. Exclude test payments, BYOK provider bills and additional family seats | Above 5% |

For R3, test revocation, export, deletion and cross-household access before each release. For R7, replay a quota outage and check the cost report against the approved plan budget. Privacy failures, unapproved charges and incorrect flight permissions require immediate containment even if the pilot meets every adoption target.

**Outside the initial scope.** Live physical tracking, airline ticketing, hotel reservations, bank reconciliation and a marketplace are separate products. The assistant can function without any of them.
