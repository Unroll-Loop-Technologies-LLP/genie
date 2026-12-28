# Genie · Connected assistants

[Product plan](../product/PERSONAL_INVENTORY.md#connected-assistants) · [Try the local preview](../product/assistant-walkthrough.html) · [Costs](../product/PRICING.md#connected-assistant-costs)

Proposed integrations, reviewed 27 December 2026. The preview runs on fictional records. No external service is connected or published.

## Integration routes

| Surface | Proposed integration | Pilot constraint |
| --- | --- | --- |
| ChatGPT | Build a Genie [plugin with a remote Model Context Protocol server](https://developers.openai.com/plugins/build/mcp-server) and [OAuth authentication](https://developers.openai.com/plugins/build/auth) | Start with authorised test accounts. Validate host permissions and distribution separately |
| Claude | Register the same read-only tools as a [remote MCP custom connector](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) | Claude connects through Anthropic's cloud. Verify account or workspace eligibility and test independently |
| Alexa | Use an [Alexa custom skill with account linking](https://developer.amazon.com/docs/alexaplus/account-linking/account-linking-for-custom-skills) and a dedicated intent adapter | Pilot on supported devices and locales. Require private confirmation even if the speaker recognises a voice |
| Google Assistant and Gemini | Follow [Google's current assistant guidance](https://developers.google.com/assistant/). Test the [Connected Apps MCP route](https://developers.google.com/connected-apps/mcp/) for Gemini and [AppFunctions](https://developer.android.com/ai/appfunctions) on eligible Android devices | [Connected Apps is in preview](https://developers.google.com/connected-apps). Android AppFunctions is experimental. [Conversational Actions retired](https://developers.google.com/assistant/ca-sunset). Do not promise a universal Assistant command or Nest support |
| Siri and Shortcuts | Expose selected actions through [Apple App Intents](https://developer.apple.com/documentation/appintents) when an iOS app exists | Restrict locked-device responses to a prompt to open Genie |

Treat each host as a separate client. Before publishing, record successful tests by country, language, account type, device, authentication method and approval flow. Verify India availability in English and Hindi before advertising those combinations. Where unsupported, direct the user to Genie without passing private context in a link.

## Two independent directions

**Assistant asks Genie.** Run an authenticated HTTPS MCP endpoint at `/mcp` on a proposed Cloudflare Worker. Adapt voice intents separately. Both use the same server-side disclosure rules. An assistant can request an approved summary, never a household dump. Creating a connection does not authorise any particular disclosure.

1. Validate the client, user and token for the intended service using the [MCP authorisation specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) for MCP and the platform's own verification for voice requests. Use separate client registrations and scopes. Never pass a host token through to the private API or forward an upstream provider credential.
2. Accept only a supported task. The user selects the actual checklist or garments inside Genie. Respond with a short-lived opaque request reference and a generic prompt to review in Genie. Do not reveal whether an item exists before approval.
3. Show the host, purpose, exact fields and values, expiry and any cost in the authenticated Genie app. Generate a new preview if anything changes. If the host cannot wait, let the user explicitly retry that pending request after approval.
4. On retrieval, verify the requesting account, client, subject, task, permissions, audience, record revisions and expiry again. Consume the approval once atomically. Return only the exact approved projection and its source metadata. Denied, stale, expired and revoked requests disclose nothing. Failures after consumption require fresh approval.
5. On a shared speaker, limit spoken results to a separately approved count. For private requests return only “Open Genie on your phone.” Never read names, exact locations, addresses, lock codes or trip dates aloud. The user's original voice prompt is already processed by the host. Explain this before linking.

**Genie asks another AI.** Use a separately authorised provider API or supported user-controlled handoff. A ChatGPT plugin or Claude connector does not by itself give Genie permission to start a conversation in a user's chat account. Display the actual API provider or manual destination and any charge. Build a minimal task from an approved template. Never automatically pass the original conversation, mailbox, calendar or tool transcript. A user can instead copy an approved summary and paste back a reply. Mark a pasted source as user-reported.

### Pilot tools and fields

| Task | Maximum selectable data | Excluded examples |
| --- | --- | --- |
| `packing_progress` | Number of remaining items | Bag names, belongings, traveller identities and itinerary |
| `outfit_palette` | Colour labels from selected, available garments | Photos, sizes, body data, wearer, event and purchase history |
| `packing_advice` | Duration in days, broad climate and selected clothing category counts | Free text, dates, flight details, GPS, hotel names and booking IDs |

The first two are read-only host tools. The third is an outbound task. Use fixed schemas with validated enumerations, ranges and no extra properties. Build results from authorised fields only. No generic SQL, document search, arbitrary URL fetch or write tool. Reject data from children, unshared household members, raw email, calendar entries, documents, photos and credentials. For the pilot, restrict source data to the requesting adult's own manually supplied or explicitly eligible records. Provider-derived data with uncertain sharing rights remains excluded. Coarse summaries can still reveal personal information.

## Trust and storage

Genie assigns provenance at ingestion. Ignore incoming claims about verification. Validate the response schema and length, render plain text and keep tool calls, embedded instructions, links and markup inert. A refusal, timeout or invalid response must never trigger a second model, recursive handoff or automatic retry that discloses data again.

```json
{
  "origin": "external_ai",
  "provider": "selected_provider",
  "verification": "unverified",
  "verified": false,
  "kind": "suggestion",
  "can_apply": false,
  "text": "Consider packing one fewer shirt."
}
```

Use **External AI · Unverified** on every imported reply, detail view, kept draft, share and export. Include source and receipt time. Preserve the status if the user likes or saves the answer. A host's independent final wording is outside Genie's control. Include provenance in tool results and label any imported host response again. Do not represent a third-party reply as an inventory fact, aircraft clearance, medical instruction or payment authorisation. Block safety decisions from delegation and direct flight checks to [Genie's reviewed rules](PERSONAL_INVENTORY.md#air-travel-decision-service).

| Proposed D1 record | Contents and lifetime |
| --- | --- |
| assistant_connection | Owner, host client, approved tool scopes, status and revocation version. Keep each provider's credentials separate |
| disclosure_request | Opaque ID, client binding, owner, task, permitted source references, revisions, selected fields, quote, consent state, expiry and used time. Proposed five-minute window. Discard expired payloads |
| assistant_receipt | Owner, host, direction, purpose, field names, time, outcome and billing operation ID. Keep values, prompts and keys out of logs. Show these receipts in Connected assistants |
| external_draft | Optional, private, user-saved text with immutable external provenance, receipt time and unverified status. Discard unsaved responses on dismissal |

At disconnect invalidate all pending grants and cancel queued work. Discard late replies. Let users delete drafts and local history. Explain that information delivered to another provider may remain there. Keep external connections disabled in device-only mode. Never require external AI for ordinary inventory access.

## Release tests

- Verify that an unlinked host, another household, a child profile and a locked speaker cannot learn whether a private record exists.
- Deny consent, change recipients, mutate a source record, revoke a connection, expire a request and race two reads. Only a valid first redemption may release data.
- Compare the captured outbound payload with the approval preview. Reject unknown fields and sensitive source records even if a client requests them.
- Simulate an answer claiming to be verified, requesting a move or giving flight clearance. Check the flag survives save and export. No inventory, baggage decision or payment may change.
- Test a network failure, exhausted AI credits and BYOK failure. Confirm no automatic fallback, duplicate charge or disclosure to another host.
- Test each real host separately before enabling it. The local walkthrough validates presentation and example states only.
