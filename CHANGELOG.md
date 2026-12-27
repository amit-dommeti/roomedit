# Changelog

## 2026-12-27 · Price checks by listing

- The shopping list, copied list and priced image board now show when an individual price was checked so you can tell which prices to confirm before ordering.
- Spot-checked the Target oak tripod lamp ($125), IKEA STRANDAD floor lamp ($19.99) and IKEA GLADOM black tray table ($19.99) on their US retailer pages. Open **Shopping list** in the default room to see the tripod lamp’s check date. Use **Edit → Update price** to enter your own amount and replace that listing’s dated price in this tab.

## 2026-12-20 · Room review and measured layouts

- Added local face detection, checks for unsuitable images and a review step for room photos. A skipped file leaves the remaining angles available.
- Added usable floor dimensions, a scaled plan, chair clearance and warnings for locked items that exceed the space.
- Updated recommendations to consider task lighting, caster travel, rug size, side-table reach and coordinated finishes. The guide and shopping list explain the selected pieces.
- Documented [design sources](docs/design.md), [architecture](docs/architecture.md) and the measured office example. Added checks for incomplete measurements, photo handling and the revised budget walkthrough.

## 2026-12-20 · A deeper room and a clearer comparison

- Replaced the flat backdrop with a view through a doorway. Fourteen furnished previews cover the three layouts, four styles and two extra budget or lighting combinations.
- Added **Split** for touch, mouse and keyboard comparison. Select **After** to resume editing.
- Updated the style tiles to follow the current photo, placements, budget and locked products. Moving furniture toward the viewer changes its apparent size and which piece appears in front.
- Fixed oversized images in product tiles, shopping lists and swap previews. Prices move below product details on narrow screens.
- Added checks for product identity, depth, image sizing and the transition from a finished illustration to editable layers.

## 2026-12-20 · First public release

- Built the [room studio](https://amit-dommeti.github.io/roomedit/) around three layouts, four styles and 33 product listings. The same selections drive the picture and the shopping list.
- Added budget and width limits, locks and swaps so a favorite can survive a lower spend. A conflicting lock shows a warning.
- Added local room photos, product cutouts, multiple angles, placement controls, evening light and tab-local comparisons.
- Added itemized CSV, linked shopping lists and image exports. A price can be updated when the retailer changes its offer.
- A mobile code review highlighted the risk of accidental drags. Movement now uses screen pixels, independent of the camera resolution. Removing a photo with saved looks prompts first.

[Try the $300 office](https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark&budget=300) · [Read the product decisions](docs/decisions.md)
