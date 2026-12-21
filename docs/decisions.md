# From a good-looking room to a shopping decision

I wanted a music corner in a room that also had to work as an office. One mockup made the speakers look enormous. Another put light in the wrong place. I could spend an evening finding a sofa that looked close to the picture and then discover it was too wide.

My test for Roomedit is simple. After lowering a budget, can someone tell which pieces changed, which ones still fit and what to buy?

[Try the office example](https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark) · [Studio guide](../README.md)

## A picture with an itemized cost

Generating a beautiful room first leaves an awkward second task. Someone has to find the products depicted. Roomedit starts with a limited set of priced items. Each record has a product ID, an illustration, a listing, measurements and a placement tip. The planner returns one array of records. The scene, shopping list, subtotal and exports consume that array.

The cost is visual fidelity. Generated cutouts approximate the product. If a particular finish matters, the shopper can replace a layer with their own product photo and keep the link and measurements. The listing remains the reference.

## Make depth visible without losing the shopping list

The first sample looked like a flat wall. A view from the doorway gives the eye three reference points. The window is close, the furniture sits in the middle, and a hallway continues behind it. **Split** lets a shopper check that perspective against the original room.

[![A split view of the empty and furnished reading nook](images/split.jpg)](https://amit-dommeti.github.io/roomedit/)

I staged each sample with the planner’s six products, then made a lighting pass so the shadows and reflections belong to the same space. A [scene lookup](../src/scene.mjs) checks the selected product IDs, lighting and position overrides before using that illustration. Even a different rug invalidates it. The $900 lounge and its $1,097.26 counterpart have separate illustrations because their plants and rugs differ.

Moving a piece, swapping in a new product or uploading a photo calls for editable layers. That can make the lighting less convincing. It also lets the shopper see the exact selection change immediately, keeps uploaded images local and allows the same drawing code to produce saved looks and exports. A missing finished illustration falls back to those layers.

## Let the shopper protect the important piece

A single budget change can replace a favorite chair. A lock reserves that product first. The planner counts money in cents and searches the remaining eligible combinations including skipping a category. A width limit applies to the main piece. Optional floor measurements apply to the entire group. The planner prioritizes the main piece, then weighs how the room will be used, the style, the way finishes work together and the optional lower price target. A lower subtotal breaks ties. See [the search](../src/plan.mjs) and [the design research](design.md).

If locks exceed the ceiling or conflict with a measurement, the application exposes that conflict and keeps the explicit selection. If unlocked items cannot fit, it names what was left out. This is small enough to check every combination locally. A larger catalog would need candidate filtering before search.

## Keep the original room

The editor samples contrast to suggest an open region and uses the product dimensions for initial relative size. A human can see the actual walking path and move a piece. Layouts are per photo. The priced products are shared across angles. This avoids counting the same chair twice. The preview cannot guarantee an unobstructed door, true scale, accurate lighting or a sleeper’s open clearance.

Choosing several files on a phone can accidentally include a selfie. The [local checks](architecture.md) can skip that image without throwing away the other angles. A check for straight lines can also mistake a street for a room or flag a real loft. Every import therefore ends with a review, and ambiguous views start unchecked.

A local-only editor also leaves no server copy of a home photo. The tradeoff is that closing the tab ends the session. Saving a picture or shopping board is an explicit export.

## What I would measure next

| Task | Signal | Failure to watch |
| --- | --- | --- |
| Keep one favorite and take $150 out of a plan | Time to first affordable list with the favorite intact | A user misses an over-budget warning |
| Check a sofa against a measured opening | Correct accept or reject decision using the listing | The preview is mistaken for a tape measure |
| Find each proposed item at its store | Share of entries whose listing, finish and price still match | Variant changes and expired promotions |

These are proposed usability studies. The [automated tests](../tests/) check implementation behavior. They cannot establish whether people like the results.

## Release checklist

Refresh price snapshots against the exact retailer variants, review generated cutouts for large discrepancies and date changes individually. Keep all personal photos and exports out of the repository. Run the tests and static build. Check the sample, a multi-photo import, a narrow layout, locks, a product swap and both export formats. Confirm that the Pages branch matches the built files.
