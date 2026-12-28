# Genie · Day 0 launch plan

**Launch goal.** A first-time user should be able to solve one real problem within two minutes. A returning user should be able to finish a task across purchases, storage, wardrobe and travel in one conversation. Automatic grocery inventory and intelligent stock tracking are scheduled for [Day 10](DAY_10.md).

**Current status.** Product design and local walkthroughs. No row below has passed production acceptance. The [delivery phases](PERSONAL_INVENTORY.md#delivery-plan) describe internal development before public launch.

## Confirmed priorities

Day 0 covers these 11 capabilities at the scope described below. Consumables start with manual records. Both priority levels are launch requirements.

| Capability | Priority | What a user must be able to do |
| --- | --- | --- |
| Conversational actions | Critical | Find an item, refer to it in a follow-up and confirm multiple actions separately |
| Multimodal input | Critical | Combine text, voice, photos, screenshots and documents without restarting a task |
| Hindi and Hinglish support | Critical | Switch between English, Hindi and Hinglish while referring to the same item |
| Universal share integration | Critical | Send a supported order screenshot or bill through the device share menu and review the extracted lines |
| Proactive intelligence | Critical | Receive a relevant reminder and silence it when the underlying task is resolved |
| AI correction and undo | Critical | Correct one mistaken line, undo a change and see which records were affected |
| Consumable and expiry tracking | High | Manually record [groceries and supplies](PERSONAL_INVENTORY.md#groceries-and-household-supplies), package dates, basic reminders and a shared shopping list |
| Device migration and recovery | Critical | Restore personal data on another device without duplicating stock or reopening resolved tasks |
| Accessibility and low-connectivity support | High | Update a checklist offline and use core tasks with a screen reader or keyboard |
| Ownership transfer | High | Share selected product history during resale and keep private evidence out of the handover |
| AI feedback and personalisation | High | Choose whether a correction applies once or becomes a saved preference, then inspect or forget it |

## The first two minutes

Open directly to **Ask Genie** with text, voice, camera and file inputs. Keep an **All features** entry available. Show one suggested next action based on the user's input. Offer optional permissions at the moment a task needs them.

| Starting point | First useful result | Next action |
| --- | --- | --- |
| Share an offline shop bill or order screenshot | Identify individual items, flag possible duplicates and show any stated return deadline with its source | Confirm selected items and set a reminder |
| Add a milk packet manually | Save its printed date and storage location | Choose a reminder or add milk to the shopping list |
| Photograph a drawer | Suggest visible objects, distinguish possible existing records and let the user name the drawer once | Confirm the group. Search by description or in Hinglish |
| Say “Maine travel adapter blue pouch mein rakha hai” | Preview the item and place. Ask which pouch only if ambiguous | Confirm, then ask “Adapter kahan hai?” |
| Start with a trip and an empty inventory | Create an editable packing list with unknown availability clearly marked | Match items as they are scanned or added |

Do not count onboarding screens, sample data, permission grants or starting an import as first value. Time each entry path separately in the [100-user pilot](PERSONAL_INVENTORY.md#pilot-scorecard).

## The conversation that ties Genie together

**User** — “Do I already have a travel adapter? If yes, add it to my Goa trip.”

**Genie** — “You have one confirmed adapter. It was last seen in the blue pouch on 18 December. A second one was returned. Add the first adapter to the Goa packing list?”

**User** — “Yes, and remind me the night before.”

**Genie** — “Added to the checklist. It’s still recorded in the blue pouch. Your reminder is set for Thursday at 8 pm.”

This example assumes a known departure date, time zone and saved evening preference. Ask for missing details. If notifications are off, offer an in-app task and state what was actually saved. Keep the source receipt, confirmation date, reminder and **Undo** accessible from the answer. A packing suggestion, confirmed pack and observed arrival remain distinct.

## Launch coverage

Each row belongs in the first public release. Availability still depends on the [selected plan](PRICING.md), user consent and verified platform coverage. Publish a compatibility list for merchants, languages, devices, airlines and providers.

| Area | Launch requirement | Evidence of readiness |
| --- | --- | --- |
| Capture and search | English, Hindi and Hinglish text and voice, camera, barcode, QR box labels, manual entry and OS sharing from shopping apps, photos and messaging apps | A user can share a receipt without inbox access and correct a misheard item without re-entering the whole request |
| Purchase history | Gmail, Outlook, supported forwarded receipts and file uploads, returns, exchanges, replacements, refunds and duplicate detection | Replay the same order across inbox and PDF sources. Preserve the correct quantity, ownership and net expenditure |
| Inventory and spaces | Nested storage, photos, evidence age, stock counts, loans, consumables, expiry, lost items, bulk moves and shopping duplicate checks | A household can locate an item by description and distinguish a returned, depleted or loaned item from an available one |
| Groceries | Manual entries, separate batches, user-entered label dates, basic reminders and shared shopping lists | Two milk packets with different dates keep separate reminders. Two people adding atta produce one list entry |
| Warranty and handover | [Brand warranty information](PERSONAL_INVENTORY.md#brand-warranty-information), official support link, **Warranty raised**, optional email tracking and redacted ownership handover | The tap works offline and never submits a claim. A matching brand email updates the same record. Handover excludes private correspondence |
| Wardrobe | Calendar and manual occasions, availability, outfit options, laundry, repeat preferences, local and opt-in model-based try-on | Exclude a returned dress. Save an outfit without retaining a body photo. Avoid duplicate packing entries |
| Trips | Day outings, vacations, nested bags, stays, hotel checkout, flight rules per leg, offline checklists and home reconciliation | Catch a forgotten item at the hotel and recheck a gate-checked bag. Unknown flight coverage never yields clearance |
| Family | Private and shared records, up to four adults and four children on Familia, shared checklists and member removal | A member can help pack without seeing private receipts. A removed member loses future access |
| Assistants | ChatGPT plugin, Claude connector, Alexa, eligible Google surfaces, Siri and approved outbound requests | Test each supported route live. Show the exact approved data and preserve **External AI · Unverified** on imported answers |
| Control and recovery | Device-only use, export, restore, optional sync, account recovery, revocation, deletion, action history and undo | Restore on a second device without duplicates. Make a local-only user's backup requirements clear before data loss |
| Pricing and limits | Free, Free + BYOK, Pro, Pay as you go and Familia, visible allowances, usage quotes, spending limits and billing support | Reconcile every sample bill. Exhaust AI quota while retaining access to inventory, manual corrections and exports |
| Accessibility and support | Screen-reader labels, keyboard access, scalable text, text alternatives to voice, low-connectivity states and **Report a mistake** on answers | A user can correct an answer without speaking, reading colour labels or attaching personal records to a support request |

## Launch rehearsal

Run these on the same build with consented test accounts. Record the build, device, plan, owner, expected outcome, observed outcome and unresolved defects. Keep fixtures distinct from actual provider calls.

1. **No account, no permissions.** Save a real item, search for it in another supported language, undo a mistaken move, export and restore. Confirm device-only records stay local.
2. **A purchase changes.** Import two identical units and a duplicate invoice. Return one. For the other, tap **Warranty raised** after contacting the brand. Match its acknowledgement email and then a replacement delivery. Check the active replacement, outstanding refund and duplicate-purchase response.
3. **An event becomes a trip.** Pick an outfit, pack it once, change the calendar date and move between stays offline. Leave an item at the first stay. Confirm the second stay and the return flight use the correct belongings.
4. **A shared speaker asks about private data.** Decline the request, revoke access, then repeat from another profile. Verify no disclosure. Approve a separate, minimal handoff and verify that an external reply cannot change a record.
5. **A provider fails during a paid task.** Check pending work, release any reserved charge, prevent automatic provider switching, resume safely and verify no duplicate debit. Test AI and storage limits with a large household.
6. **Two shoppers, one kitchen.** Manually record two milk batches, remove one and check that its reminder stops. Have two members add atta to the list, one offline. Sync and verify one list entry. Check that a purchase receipt alone cannot change pantry quantities.

## Launch decision

The full-scope goal is ready when all launch areas have evidence on supported configurations. Document unsupported cases and remaining approvals visibly. A working file upload does not establish Gmail access. A local illustration does not establish model-based try-on. A simulated assistant does not establish a published plugin.

If a requested integration is blocked, identify the exact dependency and keep the gap open. Decide explicitly whether to wait or change the launch promise. Rehearse the [seven risks](PERSONAL_INVENTORY.md#launch-risks) before release. Track retention and paid conversion over their actual observation windows. Neither can be established by launch-day traffic.
