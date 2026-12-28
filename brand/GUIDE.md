# Genie brand guide

Proposed identity for Genie, a standalone personal inventory assistant. Open index.html in a browser to compare three directions. The phone is a visual example using fictional data. The controls above it switch the language and appearance.

## Pocket · recommended

![Genie identity](brand-board.png)

**Everything you own, one question away.**

The two eyes are a friendly assistant. The open box connects the character to belongings. The small spark also dots the i in Genie. Use the same mark for pantry, wardrobe, household, travel and search. Pocket is the internal name of the design, and the product name remains Genie.

**Why this line.** It tells someone what they can ask about. “Ask anything and get it” is the original option. It is broad enough to suggest shopping or delivery. “Know what you own. Find where it is.” is more direct for an introduction focused on finding things.

**Other directions.** Trace puts a G inside a location pin. It works best for finding items, though it could suggest live location tracking. Wish uses a traditional lamp to connect with the name. It relies more on supporting copy to explain inventory.

## Logo use

- Use [the full logo](logos/pocket-colour.svg) on white or warm paper, and [the reversed logo](logos/pocket-reverse.svg) on a deep colour. The lettering is outlined so the art renders without a font.
- Use the [standalone symbol](logos/pocket-mark-colour.svg) for assistant messages and avatars. The [app icon](icons/pocket-1024.png) includes a solid square background. Leave corner rounding to the platform.
- Start at 24 px for the symbol, 96 px wide for the wordmark and 300 px for the [tagline version](logos/pocket-tagline-colour.svg). Leave clear space of at least one quarter of the symbol height around an unboxed logo.
- Keep the face, box and spark together. Use the mono or white files for single-colour printing. Avoid stretching, adding a drop shadow to the mark or placing it on a busy photo.

## Theme

| Colour | Hex | Suggested use |
| --- | --- | --- |
| Iris | #5037DC | Main actions, selected controls and the app icon |
| Mango | #FFD15C | The box, small highlights and selected illustration details |
| Lilac | #EFEDFF | Question bubbles and secondary surfaces |
| Paper | #FAF9F6 | Main page background |
| Ink | #1B1731 | Headings, body text and labels on mango |

Use white text on iris and ink text on mango. Keep the yellow accent for emphasis. Use words and symbols alongside colour for confirmed, suggested and unknown locations. In dark mode, use the light iris action colour on the dark surface. The [CSS variables](system/pocket.css) and [JSON tokens](system/pocket.json) contain both modes. Load one theme stylesheet and set data-theme="dark" on the root element for dark mode.

## Type

Use Plus Jakarta Sans for Latin text and Noto Sans Devanagari for Hindi. Both variable fonts and their licences are in fonts/. The browser declarations are in system/type.css. Start with 32 px bold page headings, 22 px bold section headings, 16 px medium body text and 14 px medium supporting text. For Devanagari use normal letter spacing and line height of 1.6. Keep numbers and times legible.

## Voice

Use short replies, name the item and lead with the last known location. Distinguish a suggestion from a confirmed record. Keep the user in control with actions such as “Found it” and “Move item”.

| Situation | Example |
| --- | --- |
| English | “Where’s my charger?” |
| Hindi | “मेरा चार्जर कहाँ है?” |
| Hinglish | “Mera charger kahan hai?” |
| Confirmed | “You last confirmed it was in the front pocket of your blue backpack yesterday at 8:15 pm.” |
| Uncertain | “I don’t have a confirmed location. Want to check the desk drawer?” |
| Campaign in Hinglish | “Kahan rakha tha? Genie se poochho.” |

## Handoff

Use logos/ for vector art and icons/ for square SVGs and PNGs from 24 to 1024 px. Each prefix identifies one direction. system/ contains the colour tokens, font rules and preview files. The studio runs offline. The directions are proposals, and no trademark or app-name clearance has been performed.
