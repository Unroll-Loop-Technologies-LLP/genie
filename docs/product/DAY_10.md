# Genie · Day 10 grocery release

**Internal release target** — ten days after [Day 0](DAY_0.md). The release adds automatic grocery inventory and intelligent stock tracking to the existing manual pantry, date reminders and shared shopping list.

**Customer announcement** — “Smart grocery tracking is coming in a few days. Scan a receipt, snap a photo or use your voice to add groceries. Genie will help you spot what’s running low.”

[Preview sample stock](pantry.html) · [Product requirements](PERSONAL_INVENTORY.md#groceries-and-household-supplies) · [Technical design](../architecture/PERSONAL_INVENTORY.md#pantry-and-shopping-lists)

## 1. Automatic grocery inventory

| Input | Expected behaviour |
| --- | --- |
| Blinkit, Zepto, Swiggy Instamart and BigBasket receipts | Extract delivered line items, pack sizes and quantities from supported receipt formats. Match duplicates across shared files and authorised email imports |
| Local kirana bills and supermarket invoices | Parse packed and loose items. Flag unclear names, weights and units for correction |
| Refrigerator and kitchen photographs | Suggest visible items and match existing batches. Ask about uncertain quantities or label dates |
| Voice commands | Accept English, Hindi and Hinglish additions and corrections. Preview ambiguous products or quantities |

Group proposed changes for one confirmation. Match against manual Day 0 entries before adding stock. Respect substitutions, partial deliveries, cancellations and returns. Keep historical orders out of current stock until confirmed. Receipt support does not require direct access to a retailer account.

## 2. Intelligent stock tracking

| Product | Purchased | Current status |
| --- | ---: | --- |
| Atta | 5 kg | 🟠 Running low |
| Milk | 1 L | 🟢 Available |
| Rice | 10 kg | ⚪ Check quantity |
| Cooking oil | 2 L | 🔴 Finished |
| Curd | 400 g | 🟡 Check expiry |

Show the purchased amount separately from what remains. Use the latest confirmed count or user update. Estimates can prompt a check, but cannot silently reduce stock. **Check expiry** is a date reminder that can coexist with a stock status. Never infer a package date from a purchase date.

Offer to add low or finished products to the shopping list. Show existing entries before adding anything. A list change never places an order.

## Release checks

- Test supported examples from all four retailers, a kirana bill and a supermarket invoice. Replaying a receipt or matching a manually recorded pack must not double stock.
- Review a fridge photo with two milk packets. Keep dates independent and verify that finishing one stops only its reminder.
- Say “Atta kam hai, list mein daal do.” Confirm one list entry after a second shopper adds atta offline. Undo the change without losing another person's edits.
- Verify all five example states with text labels. An old 10 kg rice receipt alone must never produce a claim that 10 kg remains.
- Upgrade a Day 0 household and check that manual batches, reminders and list entries survive. Keep the manual workflow available when automation is unavailable.

**Status** — planned. The walkthrough demonstrates sample stock and list actions. Live imports, recognition and shared sync still need implementation and testing.
