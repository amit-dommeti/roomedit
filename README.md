# Roomedit

**What would this room actually cost?** Start with a photo, pick a mood and set a limit. Every added piece in the preview has a corresponding entry in the shopping list.

**[Open the studio](https://amit-dommeti.github.io/roomedit/)** · [Try a $300 office](https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark&budget=300) · [Design research](docs/design.md) · [Architecture](docs/architecture.md) · [Product decisions](docs/decisions.md) · [Changelog](CHANGELOG.md)

[![Roomedit on desktop, with a warm reading nook and six shoppable additions](docs/images/studio.jpg)](https://amit-dommeti.github.io/roomedit/)

## Try a design decision in 30 seconds

1. Open the [After dark office](https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark). Drag **Split** across the photo to see the room change, then choose **After**. Six pieces total **$447.74** in the launch catalog.
2. Tap the walnut desk and select **Lock piece**. Lower the budget to **$300**.
3. The desk, adjustable lamp and tray table stay. The rug and frame change and the plant drops out. The new subtotal is **$294.86**. Open **Shopping list** to check the dimensions, placement advice and store links.

The [portfolio challenge](https://amit-dommeti.github.io/amit-dommeti/#roomedit) distills this into one decision. Keep the chair or the lamp.

<table><tr>
<td width="50%"><a href="https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark"><img alt="After dark home office" src="docs/images/office.jpg"></a><br><b>Home office</b> · Walnut, vinyl art and warm light</td>
<td width="50%"><a href="https://amit-dommeti.github.io/roomedit/?layout=sofa&vibe=retro"><img alt="Retro lounge with a green loveseat" src="docs/images/lounge.jpg"></a><br><b>Small lounge</b> · Check a sofa’s width before buying</td>
</tr></table>

## Will it fit?

Open a fresh [office](https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark). Choose **Design plan → Set space and lighting needs**. Try a 72″ wide by 80″ deep area, an adjustable light and a rolling chair. The rug drops out even with $900 available. The remaining **$308.93** plan includes space to roll back. [See the measurements and research](docs/design.md).

<table><tr>
<td width="59%" valign="top"><img alt="Office plan with a dashed chair movement square in front of the desk" src="docs/images/plan.jpg"><br><b>Check the layout</b> · Measure after leaving space for doors and paths. This is one suggested arrangement. Pin edits affect only the photo.</td>
<td width="41%" valign="top"><img alt="Room photo review on mobile with one photo skipped and another ready to add" src="docs/images/review.jpg"><br><b>Review before adding</b> · One skipped photo leaves the other angles available.</td>
</tr></table>

## Plan your own room

- **Start with an open corner.** Add up to four views from your phone or desktop. Drop, paste or choose photos. The shopping list is shared. Move the pins independently in each angle.
- **Choose what stays.** Select the layout under the picture. Use the sliders icon beside “Style your room” to enter a target price range, limit the main piece’s width or uncheck items you own. The original photo stays intact.
- **Pick a vibe.** The four tiles show the current angle with your budget, locks and exclusions. Hover for a subtotal. Choose **Split** and drag the divider or use the arrow keys to reveal the original room. Choose **After** to edit again.
- **Use the exact product photo.** Tap a pin and select **Use a product photo**. The form carries over the listing details. Transparent PNGs work best. **Add piece** also accepts finds from other stores with a photo, price and optional link.
- **Save, compare and export.** Save up to six looks in this tab. Download a room JPEG, before-and-after pair, priced board or CSV, or copy the linked list. Export before closing or refreshing.

<table><tr>
<td width="30%"><img alt="Roomedit mobile photo and style controls" src="docs/images/mobile.jpg"></td>
<td width="70%"><img alt="Itemized list showing products, retailer links and placement tips" src="docs/images/shopping.jpg"><br><b>Check before buying</b> · Retailer pages are the source for current offers, finishes and dimensions. A price change can be entered directly on a piece.</td>
</tr></table>

## Scope and data

The public build includes 33 US listings across Target, Walmart, Home Depot, Wayfair, IKEA and Best Buy. The shopping list shows a check date beside each spot-checked price. Use the retailer link for current offers and stock. Amazon searches are comparison links. Shipping, tax and printing are outside the estimate. Wall art includes a downloadable digital design and a priced frame. The app does not place orders.

The sample room, furnished scenes and catalog cutouts are AI-generated illustrations. A finished scene appears only for a matching sample layout, product set and lighting choice. Custom edits and uploaded rooms use separate layers drawn on the device. Lighting, perspective, fit and appearance are estimates. The editor cannot erase existing furniture or infer exact dimensions. Measure the actual space, including walking paths and door clearance.

**Photos stay in this tab.** Roomedit checks each image locally for faces and screens room photos for usable detail and room structure. Failed photos are skipped. Uncertain angles require an explicit selection. These checks can miss people or misread a room. Review each image for people, reflections and private details before adding it. The detector does no identity matching.

No account, API key, analytics or photo server. JPEG, PNG and WebP are supported. AVIF and HEIC/HEIF depend on browser decoding. The limit is 25 MB per file and eight files per review. Store links leave the app only when opened.

## Run and verify

Use Node.js 22+ and any local static server. No package installation is needed.

```sh
node --test tests/*.test.mjs
node build.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://127.0.0.1:8080). The build copies the site and its local assets into `dist/`. GitHub Pages serves those files from `gh-pages`.

| Where | Responsibility |
| --- | --- |
| [Planner](src/plan.mjs) | Enumerate eligible combinations, apply constraints and total integer cents |
| [Layout](src/composition.mjs) and [guide](src/guide.mjs) | Compare footprints, rank combinations and draw the proposed arrangement |
| [Photo checks](src/photo-check.mjs) | Screen for people and unsuitable angles, flag uncertain views for review |
| [Catalog](src/catalog.mjs) | Product IDs, size, style, price and retailer links |
| [Photo import](src/photos.mjs) | Validate signatures, scale locally and remove connected white edges on product images |
| [Scene](src/scene.mjs) | Suggest initial placement, draw layers and simulate evening light |
| [Studio](src/app.mjs) | Controls, touch and keyboard interaction, shopping list and exports |
| [Tests](tests/) | Budget, layout, rendering identity, image handling and exports |

Original interface and generated artwork for this project. DM Sans is bundled under its [SIL Open Font License](assets/OFL.txt). The pico face detector is included under the [MIT license](assets/facefinder-LICENSE.txt). Retailer names and product names identify the linked listings. No affiliate relationship is implied.
