# Genie - ask anything and get it

Genie is a standalone personal inventory assistant. Find what you own, choose an outfit from your wardrobe and keep track of belongings as you travel.

## Mobile app · local prototype

Start at **Home → All features**. Purchases, locations, pantry batches, saved outfits and travel plans share one local collection.

[Explore nine mobile screens](mobile/previews/screens.png) · [Run the Expo app](mobile/README.md) · [See accessory try-on](mobile/previews/accessories.png)

With Node.js and npm installed, run these commands from the repository root.

```sh
cd mobile
npm ci
npm run web
```

To create an offline copy, run `npm run preview` in `mobile` and open `Genie-mobile-preview.html` in the repository root. The browser stores your collection locally. Use sample data for evaluation.

## Wardrobe and 3D Avatar Studio

The mobile app's **Wardrobe → Accessories** uses a front-facing 2D preview. Choose from 16 accessory types or upload a custom cutout. Save the look and send the selected pieces to a trip.

The separate [3D Avatar Studio](docs/product/avatar-lab/README.md) runs locally. Open `docs/product/avatar-lab/index.html` in a WebGL 2 browser. Rotate the avatar, change the outfit, footwear and skin tone, and export a pixel-art PNG or a static 3D model. The studio has three sample outfits and does not load the mobile wardrobe or accessories.

[Preview the studio](docs/product/avatar-lab/preview.png) · [View the 3D model](docs/product/avatar-lab/genie-avatar.glb)

## Brand proposal

[Compare three logo directions and taglines](brand/index.html) · [Brand guide](brand/GUIDE.md) · [Download the assets](brand/genie-assets.zip)

## Start with the architecture

[System design and build order](docs/architecture/SYSTEM.md) · [Explore data flows and pilot capacity](docs/architecture/system.html)

The proposal uses a local-first client, a modular Cloudflare Worker and one inventory shared across Genie's features. Device-only use works independently of connected services.

## Try Genie locally

Open the [wardrobe](docs/product/outfit-walkthrough.html), [trip planner](docs/product/trip-walkthrough.html) or [assistant sharing preview](docs/product/assistant-walkthrough.html) directly in a browser. No installation, sign-in or server is required. Keep the wardrobe and trip pages together with `wardrobe-demo.js` and the `try-on/` folder.

Open **Separates** to combine a top and trousers on one avatar. **Dresses & sets** pairs a garment with shoes. On desktop, scroll over either row or the corresponding half of the avatar to cycle through pieces. You can also drag a piece onto the avatar or use the arrow keys while a piece is focused. On a phone, swipe across the avatar’s upper or lower half, or browse the horizontal lists and tap a piece. Select the current shoes below to change them with either outfit. Use **+** to add a front-view cutout, or **My photo** to compare pieces on a private photo.

Choose **Wedding reception** from the event menu, save an outfit and use the suitcase button to open the Goa packing list. Confirm where each piece is packed. At the hotel, move the charger to the bedside socket and check the departure list.

[Watch the animated fitting room](docs/product/try-on/scroll-demo.webm) · [Desktop preview](docs/product/try-on/desktop.png) · [Mobile preview](docs/product/try-on/mobile.png) · [Wardrobe image prompts](docs/product/try-on/ASSETS.md)

## Project documents

- [Day 0 scope and launch checks](docs/product/DAY_0.md)
- [Day 10 release · Automatic grocery inventory and intelligent stock tracking](docs/product/DAY_10.md)
- [Groceries and household supplies](docs/product/PERSONAL_INVENTORY.md#groceries-and-household-supplies) · [Try the pantry and shopping list](docs/product/pantry.html)
- [Product features and release plan](docs/product/PERSONAL_INVENTORY.md)
- [Seven launch risks and the 100-user pilot](docs/product/PERSONAL_INVENTORY.md#launch-risks) · [Technical safeguards](docs/architecture/PERSONAL_INVENTORY.md#operating-safeguards)
- [Plans and billing](docs/product/PRICING.md) · [Try the quarterly cost calculator](docs/product/pricing.html)
- [Technical architecture and acceptance scenarios](docs/architecture/PERSONAL_INVENTORY.md)
- [Voice assistants, ChatGPT and Claude integrations](docs/architecture/ASSISTANTS.md)

This project currently includes interactive prototypes and design documents. The standalone walkthroughs use sample data and reset on reload. The Expo app saves changes locally. The proposed Genie backend, live integrations and cloud deployment have yet to be implemented.
