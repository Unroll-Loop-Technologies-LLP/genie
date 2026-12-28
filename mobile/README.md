# Genie mobile

[View nine screens](previews/screens.png) · [Preview accessories](previews/accessories.png)

Genie uses React Native, TypeScript and Expo. Home, Spaces, Add, Ask AI and Profile keep the original curved dock. Home also links to All features. The four shortcuts open Purchases, Wardrobe, Trips and Pantry. Counters are derived from the local inventory.

## Android prerelease

Use the Android prerelease workflow from main with the repository variables `EXPO_PUBLIC_API_BASE_URL` (an HTTPS origin without a trailing slash) and `EXPO_PUBLIC_API_PUBLIC_KEY` (Base64 of the server?s public SPKI PEM). These are public build inputs. Private keys and signing credentials must stay outside the source tree. Only the signing step reads the Actions secrets `GENIE_SIGNING_STORE` and `GENIE_SIGNING_PASSWORD`.

Android 10 and later support **Profile ? Privacy & backup ? Sync now**. Confirm once per upload. This sends an encrypted snapshot of the collection including photos, history and preferences. Use Review synced copy to retrieve it and check its contents before confirming replacement. Same-installation restore requires the original Android Keystore keys. Uninstalling or clearing the app loses access. Remove the synced copy first if it is no longer needed. Local app storage and exported JSON are not encrypted by Genie. Use sample data for evaluation.

The workflow builds a standalone APK, signs it and tests upload, a cold restart, download and removal on an Android emulator using the sample collection. A failed test prevents publication. No connected services are needed to use the local inventory.

## Local 3D and pixel previews

Try **Wardrobe → Accessories → 3D**. Drag the avatar or use Front, Side and Back. Switch to Pixel to see the same scene rendered at 64 × 128. The renderer uses bundled Three.js in a local frame on web and a WebView on native. It needs WebGL 2. Custom photos and placements remain in 2D. The stylised models use approximate colours and shapes. The app sends no personal photos to the renderer.

When changing the mobile studio-renderer.js or `studio-wearables.js`, run `node build-studio.cjs` from this folder to refresh the offline renderer in `assets/studio.json`. Cloud sync requires an Android build with the two public environment variables.

## Language settings

Open **Profile → Settings → Language**. Filter by India or International, or type a name in English or a supported local script. Tap a choice to save it immediately. If the language is missing, enter its full name to save a custom preference. Exported backups include the selection.

The 156 entries include India’s 22 scheduled languages, other regional choices, English, Hinglish, Russian, Japanese and both Chinese writing systems. The catalogue uses the [Census of India language tables](https://censusindia.gov.in/nada/index.php/catalog/42458/download/46089/C-16_25062018.pdf#page=6) as a starting point. Some grouped names are searchable as aliases.

Globe icons indicate 25 choices with localized home greetings, counters, search prompts and basic inventory results. Search suggestions include camera, passport and milk. Other choices retain the preference with English fallback. Detailed screens, stored names and actions remain in English or the original user text. This is partial localization. Native-speaker review and testing on physical devices are pending.

[Language picker](previews/language.png) · [International choices](previews/international.png)

[Dresses and shoes](previews/wardrobe-pieces.png) · [Tops, trousers and shoes](previews/wardrobe-separates.png)

Each wardrobe card uses the item's own photo when present. The 16 illustrated sample pieces use the product sheets from the original fitting room. The blue checkmark identifies the selected piece.

## Try a complete flow

- **A purchase** — Open Purchases → Import a receipt → Gmail sample. Review three lines. The existing adapter starts unchecked. Confirm the two new items, review their suggested rooms, then open an item to record a return, refund or replacement.
- **An outfit and a trip** — Open Wardrobe → Wedding reception, change an outfit and use Save & add to trip → Goa. Open an item and confirm packing. Planning alone keeps its original location. At a stay, give the charger a location such as Bedside socket. Open Checkout to see outstanding items, repack and confirm the return home.
- **Accessories** — Open Wardrobe → Accessories. Tap an item to wear or remove it. Use Close-up to see jewellery and Switch side to move supported pieces. Tap a piece in Wearing now to inspect it. Watches and smartwatches share one slot, as do hats and caps, chains and necklaces, and handbags and clutches. Save the outfit or send it to a trip. [See a layered outfit](previews/accessories.png) or [inspect a ring](previews/ring-detail.png).
- **Your own accessories** — Choose Add accessory and upload a transparent front-facing cutout. Preset types use a labelled sample when you skip the photo. For other pieces such as a brooch or anklet, select Other, add a photo and pick one of 13 positions and three preview sizes. Each custom position can hold one piece. Choose 2D for front-view photo overlays or 3D and Pixel for rotatable preset styles. These previews do not simulate draping or measure fit. [View 3D](previews/studio-3d.png) or [Pixel](previews/studio-pixel.png). Demo inventories include the samples. An empty personal wardrobe uses a display outfit and saves only the selected items.
- **Your own clothes** — Wardrobe → My clothes lets you add a clothing photo, choose a layer and adjust its placement over a base outfit. Use a front-facing garment cutout for best results. Saving stores item references, positions and scale.
- **A household shop** — Pantry → Add batch keeps each pack separate. Update the remaining quantity, check the printed date and add a low item to Shopping list. Identical names with different case or spacing at either end appear once.
- **A question** — Try “Adapter kahan hai?” or “मेरा पासपोर्ट कहाँ है?” in Ask AI. Search can use inventory names, codes, locations, a small set of aliases and user-saved phrases. Follow-up actions require taps.
- **Recovery** — Profile → Privacy & backup offers local export and restore. Back up before replacing the sample data. Activity provides an in-session undo history of up to twelve changes.

## What works locally

| Area | Scope |
| --- | --- |
| Capture and ownership | Manual records, photos, QR and barcode input on supported devices, TXT or simple CSV bills, review, return and replacement history, loans, missing items, warranty raised and selective handover |
| Spaces | Rooms, shelf and container paths, search, group moves and shopping duplicate checks |
| Wardrobe | Manual events, occasion presets, eight illustrated upper-body options across dresses and separates, four bottoms, four shoe options, front and back views, personal photo layers, 16 accessory types, custom wearables, laundry and saved outfits |
| Travel | Vacations, outings, bag and stay assignment, flight legs, checkout and home confirmation. Flight checks are manual, with a link to [Air India’s restrictions](https://www.airindia.com/in/en/travel-information/baggage-guidelines/restricted-baggage.html). No route or item is automatically cleared |
| Household | Member labels, private and family visibility labels, manual pantry, reminder dismissal and a shopping list on this device |
| Plans | Five plan previews, local provider preferences, a sample quarterly usage calculator and a spending limit |
| Controls | Local history and undo, phrase preferences, feedback tasks, unverified external replies, JSON backup and restore |

## Boundaries

The app keeps a local collection and offers explicit Android sync. The development server and the file preview use separate storage. Private and family labels simulate visibility on one device. They do not provide user authentication or enforce separate household accounts. Backups include photos and history in plain JSON. Use sample data for evaluation. Browser storage limits apply. Restore replaces the collection after confirmation.

Inbox and calendar connections, receipt OCR, inbound OS sharing, cross-device accounts and recovery, live AI, provider keys, published assistant plugins, push notifications, billing and household sync still need service integrations. Voice uses keyboard dictation. The sample receipt buttons do not read mail. Automated grocery imports remain a Day 10 preview. The illustrated fitting room and manual photo overlay do not estimate size or fit. The camera uses a floating image with touch tilt. Feedback and warranty actions stay local.

## Develop

From this directory, run the following commands with Node.js and npm installed.

```sh
npm ci
npm run web -- --localhost --port 8081
```

Use `npm start` for Expo SDK 58, `npm run android` with Android tooling, or `npm run ios` on macOS with Xcode.

- `npm run typecheck` checks TypeScript.
- `npm test` runs nine isolated Chrome scenarios against http://localhost:8081. Keep the development server running and have Google Chrome installed.
- `npm run preview` exports web assets and builds the standalone HTML one directory above this project.
- `npm run export:native` produces iOS and Android JavaScript bundles in `dist-native`. Native device and simulator testing remains outstanding.

`App.tsx` owns navigation, queued persistence and undo. `src/model.ts` defines the data schema and local samples. `src/ui.tsx` and `src/parts.tsx` implement shared glass surfaces, icons, dock, fields and animation. Each feature area has a screen module in `src`. The avatar uses Genie’s existing wardrobe assets and registered SVG paths.

## Artwork

The app icon uses the Genie Pocket logo proposal. Material Symbols Outlined paths and the local fonts Mulish, Instrument Sans and Source Code Pro have license files in `assets`.

The supplied camera URL redirected to sign-in. The bundled [camera illustration](assets/camera.png) was generated with OpenAI ImageGen for this demo. It floats and tilts like the reference image. It is a two-dimensional illustration and does not contain a 3D model.

<details>
<summary>Image generation prompt</summary>

Create a single high-end studio product photograph for an inventory app, landscape 3:2 ratio. The subject is one Sony Alpha A7 IV black full-frame mirrorless camera with a Sony FE 24-70mm F2.8 GM II lens ATTACHED. Near-frontal three-quarter perspective slightly from above, the hand grip at the viewer's left and the large round glass of the lens pointing a little toward the viewer's right and toward us. Filling 82% width, whole body, viewfinder, lens and grip intact inside frame with margin. The top front of the camera has the small white SONY camera brand. Accurate textured black magnesium camera body, realistic knobs, engraved tiny details, gentle blue-violet and teal reflections in deep black optic, soft realistic ambient occlusion shadow below it. Minimal floating product hero, seamless very pale icy cool blue studio background (#E7F2FC) and surface with no visible horizon. Cool soft light. Crisp tactile detail, subtle rim lights. No people, no straps, no caps, no other equipment, no camera bag, no text outside camera, no watermarks, no UI.

</details>

<details>
<summary>Accessory artwork and generation prompt summary</summary>

The built-in OpenAI image generation tool created [the accessory sheet](assets/accessories.png). The original prompt is summarized below.

Create one square fashion catalogue sprite sheet for Genie's Indian wardrobe app. Arrange exactly 16 isolated photographic product cutouts in four rows of four on a transparent background. Keep each piece entirely visible, without people, labels or packaging. Use a straw hat, navy cap, black sunglasses and gold jhumkas across the first row. Follow with an emerald chain, pearl necklace, classic watch and silver bracelet. The third row contains a diamond ring, red bangles, a black belt and a gold clutch. Finish with a silk scarf, long rose dupatta, tan handbag and smartwatch. Use consistent lighting and clear edges for a small mobile preview.

</details>