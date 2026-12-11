# Service Menu — multi-level prototype (XYPOS-2200, Golden Goose)

Clickable prototype of the Stylist POS **Add Service** flow, extended from 2 fixed levels to a hierarchy that can be any depth.

## Current build (v5) — live link
**https://service-menu-prototype.vishal-veigas.workers.dev** (open link for now, not indexed by search engines; setting a password turns the gate on).
The published prototype is `v5-pos-type.html` (localhost:5204): 3 service cards per row with Price and Note on every card, the live POS type system and the POS system font. The gear button (bottom left) switches the **Version** (Design | QA) and jumps to 14 scenarios.
- **Design**: colours from the Figma design.
- **QA**: the same flow, recoloured with the exact live POS colours (page #1d1d26, cards #24252d, bars #393a3d, labels #6d6d72, green #30d158, red #ff453a). The choice is remembered; `?mode=qa` opens QA directly.
- **Locked design**: git tag `v5-design-lock`, local copy `v5-design-lock.html` (localhost:5206).

```bash
npm run dev        # http://localhost:5204 (no password)
npm run build      # writes dist/index.html — one self-contained file (data.js inlined) + _headers + robots.txt
npm run dev:gate   # build, then try the password gate locally on http://localhost:8787 (needs .dev.vars)
npm run deploy     # build, then deploy to Cloudflare Workers (wrangler.jsonc)
```

### Password gate (same as the add-ons flow)
`worker/index.js` runs before every request and only serves `dist/` after the password is checked on the server. The screen is `worker/gate.html`.
- The password is the `GATE_PASSWORD` Cloudflare secret. It is not in the repository. Without it the link is open (still `noindex`); once it is set, every visitor gets the password screen.
- Set or change it: `npx wrangler secret put GATE_PASSWORD` (it asks for the value). Changing it signs every visitor out.
- Local test: put `GATE_PASSWORD="..."` in `.dev.vars` (git-ignored, see `.dev.vars.example`), then `npm run dev:gate`.

## Run older versions
```bash
node scripts/dev-server.mjs   # http://localhost:5200 (v2)
```
Use **Prototype** (top-right, in the staging strip) to switch between Tablet and Phone, and between tablet layouts **A · Drill-down** and **B · Category rail**.

## Data
`data.js` is generated from the customer's workbook: sheet `LIST `, only the 210 rows marked **ON**.
Hierarchy: `CATEGORY XY › SUBCATEGORY 1 XY › SERVICE TYPE 1 XY › SERVICE TYPE 2 XY`. The deepest filled level is the service, so one level can hold services and groups side by side (e.g. Co-Creation › Application).
```bash
python3 scripts/build-data.py "/path/to/SERVICES MENU NEW 1.xlsx"   # needs openpyxl
```
Cleaning applied: Title Case names, "TC - " and " n.d." removed, SKUs "new code" / "XXXX" shown as "SKU to be assigned", trailing ".*" removed from SKUs. NOTE column hidden (decision).

## Versions
- `v5-locked.html` → http://localhost:5205 (launch config `service-menu-v5-locked`): frozen copy of v5 as of Dec 11 (cards and review fixes, before the POS type pass). Do not edit.
- `v5-pos-type.html` (:5204) now uses the live POS type system: Light 300 by default, 1.4 line height, 17px names in Regular 400 (service names uppercase), 14px secondary with +0.3px tracking, 13/13 section labels, 10px toolbar subtitle and tab labels, and a 24px Light Pay amount.
- `v5-pos-type.html` → http://localhost:5204 (launch config `service-menu-v5-pos-type`): v4 plus the design-review fixes. Text follows the live POS type scale: 17/24 primary, 16 inputs, 14/20 secondary, 13/18 labels (nothing smaller), 24 pay amount. Contrast is raised to AA everywhere except the POS green Pay button, and every tap target is at least 44px. One commit label is used everywhere (Add to Cart (n), or Update Cart when editing). Back names its destination, the tray warns when a price is missing, the rail shows the selected count next to the total, the Review dialog fits its content, Keep Selecting is the primary action in the Discard dialog, and list width is capped on wide screens. v4 at :5203 is unchanged.
- `v4-figma.html` → http://localhost:5203 (launch config `service-menu-v4-figma`), **latest**: built 1:1 from the designer's Figma section "Service Menu - Multi-level (XYPOS-2200)" (frames 01 Cart, 02 Select Service, 03 selected row, 06 Review sheet). Colours, sizes, spacing, strokes, type (SF Pro + DM Sans/DM Mono) and icons are all read from the Figma nodes, and positions were measured against the frames. The orange SCENARIOS tab on the left edge jumps to 14 states and switches between Tablet and Phone, and `?sc=N&embed` opens a scenario directly. http://localhost:5203/compare.html shows each Figma frame next to the live prototype. Reference PNGs are in `figma-ref/`.
- `v3a-live-fixed.html` → http://localhost:5201 (launch config `service-menu-v3a-live-fixed`): the live-POS look (v2) plus the UI/UX Pro Max review fixes: blue checkbox and selected edge, 3:1 field borders, no placeholder tiles on group rows, pressed/focus states, 44px up button, "Done (n)", errors linked to fields, helpful empty search.
- `v3b-ios-native.html` → http://localhost:5202 (launch config `service-menu-v3b-ios-native`): polished iOS-native. Same shell, plus large level titles with a back button showing the parent level (phone: in the navbar), inset grouped lists, round blue checks, category line icons, Frequently Used (simulated), selection tray + Review sheet, suggested sections in The Cobbler (needs Golden Goose sign-off), search highlighting, slide transitions, reduced-motion support.
- `index.html` (v2, current): matched to the live Stylist POS (stylistdev, Framework7 iOS theme). Sizes, weights, colours and radii were read from the production DOM: 64px navbar, 17px/300 text, 202px category rail with "n of N" counts, 80px service cards (#24252d, 1px #3d3e43), grey 20px checkboxes, uppercase service names, SKU at 70% opacity, 43px price/note fields (r4), Done in the navbar, Cancel in the search bar. New parts only: breadcrumb and group cards (styled like the existing rail cards).
- `v1-design-md.html`: first version, with spacing and type sizes from `Desktop/Claude/DESIGN.md` (Fabryx) and a bottom selection bar.

## Behaviour
- Drill down one level at a time. The breadcrumb jumps back to any level, and ‹ goes up one.
- Auto-skip: a level whose only child is another group is passed straight through (The Cobbler › The Cobbler › Boots/Shoes takes one tap). The breadcrumb still shows the skipped levels, greyed out.
- Search covers every level (name, SKU or path) and each result shows its path. × or Esc clears the search and returns you to where you were.
- Barcode button simulates a scan of a real SKU: the service is added and the menu opens at its level.
- Ticking a service shows the price (prefilled from the file in $, editable) and a note field, as in the live POS.
- Done (navbar) is blocked until every selected service has a price. Missing ones are listed under "Selected services" with a red field.
- Back discards changes. Done writes the services to the cart, and **Edit Service** reopens the picker with them selected and at the last level visited.
- Tablet layouts: **A · Category rail** (default, today's layout with levels added on the right) and **B · Full width**.
