# Genie - ask anything and get it

## Plans and billing for India

[Try the cost calculator](pricing.html) · [Product features](PERSONAL_INVENTORY.md) · [Billing architecture](../architecture/PERSONAL_INVENTORY.md#plans-and-metering)

Every user can manage their full inventory for free. Personalise the recommendation by collection size, how many items need processing, AI usage and household size. Users see the same published rates for the same work and choose whether to change plans.

| Plan | Genie price | What the customer gets |
| --- | --- | --- |
| **Free** | ₹0 | Full inventory support and limited Genie AI. No item-count paywall |
| **Free + BYOK** | ₹0 to Genie | Bring your own provider access for OpenAI GPT, Anthropic Claude or Google Gemini. Contact us for a custom provider. Providers may charge separately |
| **Pro** | ₹199 per month | Individual plan with the Plus feature set and a higher included AI allowance |
| **Pay as you go** | Actual billable usage only | No base fee or minimum spend. Pay once per quarter. Choose a yearly commitment for 20% off eligible usage |
| **Familia** | ₹2,000 per year | One household with up to four adults and four children. Proposed shared AI allowance and adult-managed billing |

### How features map to plans

- **Always included.** Add, edit, organise, search and export belongings, record purchases and returns, track locations and quantities, plan trips and wardrobes manually, and access existing records. No charge simply for keeping more items. AI exhaustion must never lock someone out of their inventory.
- **Free + BYOK.** The user selects an eligible model and connects provider access through a supported integration. Keep the provider and possible external cost visible before use. Provider failure must never silently start a paid Genie request. Do not request consumer login credentials. [OpenAI API billing](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform) and [Claude API billing](https://support.claude.com/en/articles/9876003-why-is-claude-api-usage-billed-separately-from-my-paid-claude-plan) are separate from chat subscriptions. [Gemini API access](https://ai.google.dev/gemini-api/docs/get-started) uses a provider project.
- **Pro.** Include automatic email purchase imports, calendar suggestions, advanced wardrobe recommendations, cloud backup and monthly try-on credits at launch. Show remaining allowances before a job. No automatic paid overage.
- **Pay as you go.** Offer the paid capabilities individually. Proposed units include successful AI answers, inventory items extracted and accepted, and completed model-based try-ons. Show an upfront quote for batches. Previously stored items, manual updates, repeated imports, failed work, retries and the local 2D preview cost ₹0. Do not charge twice for one operation under two different labels.
- **Familia.** Include a shared household inventory, shared plans and private items per member. Proposed design gives the household one pooled allowance with adult-configured limits. Children cannot authorise charges or see payment credentials. The billing adult can see usage totals without access to private prompts, photos or purchases.

### Connected assistant costs

All plans include the privacy controls for [assistant sharing](../architecture/ASSISTANTS.md). Linking an assistant never grants access to the payer's AI credits. The proposal leaves read-only, approved summary lookups unmetered by Genie. ChatGPT, Claude and other hosts may have separate access requirements.

For a second opinion started inside Genie, show the recipient and route before sending. Free uses only available included calls on supported routes. Free + BYOK uses the selected provider account. Pro and Familia use included allowances, with external handoffs disabled for child profiles in the pilot. Pay as you go requires an accepted quote and available spending room. Never charge for a denied, expired, failed or replayed request. Do not switch from a linked chat account to paid API usage automatically.

### Personal recommendation

Show inventory size alongside billable activity. Someone with 5,000 manually catalogued items and no paid operations can stay on Free. Someone with 150 items and frequent image processing might spend less with Pro. Compare the same work against a published rate card and included allowances before recommending a subscription. A BYOK comparison should show external provider cost as unknown unless supplied by the user. Never switch plans automatically.

### Quarterly AutoPay

The proposed checkout registers an AutoPay mandate once. Each three-month period starts on the enrolment anniversary for that quarter. Collect one usage invoice in arrears. For a yearly commitment, apply the 20% discount once to each of four quarterly invoices. A zero-usage quarter costs ₹0 and triggers no collection. The yearly option does not create a fixed annual fee.

| Example usage before discount | Flexible | Yearly option |
| --- | ---: | ---: |
| Month 1 · ₹80, month 2 · ₹120, month 3 · ₹100 | ₹300 | ₹240 |
| No paid activity | ₹0 | ₹0 |
| ₹750 over three months | ₹750 | ₹600 |

These amounts illustrate billing arithmetic. They do not establish unit prices. Pro costs ₹597 for three months. Discounted Pay as you go reaches the same total at ₹746.25 of eligible usage before discount, assuming Pro covers all that work.

Show this quarter's accrued total, estimated next debit, debit date, mandate ceiling and a user-set spending cap. Warn before the cap. Stop paid work at the cap unless an adult payer explicitly increases it. Offer a statement and mandate controls. Confirm variable quarterly collections, registration authorisation amounts, notice requirements and revocation behaviour with the selected payment provider before launch. [Razorpay's UPI recurring payments guide](https://razorpay.com/docs/payments/recurring-payments/upi/integrate) is one implementation reference.

### Pilot billing checks

These checks cover [R3, R5 and R7](PERSONAL_INVENTORY.md#launch-risks). Test them with simulated payments before charging anyone. A pricing preview, mandate registration or upgrade click does not count as paid conversion.

| Plan | Failure to simulate | Expected customer outcome |
| --- | --- | --- |
| Free | Large inventory, no AI remaining | Keep adding, finding, moving and exporting items. Show when AI is available again |
| Free + BYOK | Invalid key, unsupported model or provider outage | Explain the error, offer manual actions and show no Genie inference charge. Never silently route to another provider |
| Pro | Included credits exhausted or plan expires | Explain the limit and next reset or downgrade. Retain inventory and existing records without an automatic overage |
| Pay as you go | Retry an accepted import, reach a cap, revoke a mandate or use nothing for a quarter | Deduplicate the charge, stop further paid work at the cap, suspend unauthorised collection and skip zero debits. Verify the yearly discount once per eligible quarter |
| Familia | Concurrent adult jobs near the shared cap or a child requests a paid action | Reserve the remaining pool once. Reject excess work and child spending approval. Show usage totals without revealing private records |

**Value report.** Invite users to confirm an avoided purchase, a recovered belonging or time saved. Keep estimated savings, confirmed avoided spend and refunds received separate. Count a benefit once per underlying action. A merchant returning the customer's money is not automatically a saving attributable to Genie. Never turn an estimated saving into a charge.

**Cost review.** Compare provider charges, retries, storage and processing cost per completed task against the proposed allowances for each plan. Include a high-usage household and a large first import. If a feature exceeds its budget, pause new expensive work, explain the fallback and revisit the allowance before widening access. Do not increase an existing quote silently.

### Decisions before launch

1. Publish the Free and Pro AI allowances, Familia pool, storage allowances and per-operation prices after measuring cost. Keep the rate card generous enough that occasional users benefit from metering.
2. Confirm the 20% yearly choice applies to Pay as you go, along with early cancellation terms, renewal, refunds and tax presentation. The proposal assumes no separate Genie mandate registration fee.
3. Check the household economics. Twelve Pro payments cost ₹2,388, so Familia costs ₹388 less even for a single adult. A shared allowance avoids promising eight separate Pro allocations. Make the difference visible before checkout.
4. Validate provider-specific BYOK support, privacy requirements and billing flows. Never send raw mailbox content or personal photos to a provider simply because a key is connected.
