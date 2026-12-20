# From a good-looking room to a shopping decision

I wanted a music corner in a room that also had to work as an office. One mockup made the speakers look enormous. Another put light in the wrong place. I could spend an evening finding a sofa that looked close to the picture and then discover it was too wide.

My test for Roomedit is simple. After lowering a budget, can someone tell which pieces changed, which ones still fit and what to buy?

[Try the office example](https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark) · [Studio guide](../README.md)

## A picture with an itemized cost

Generating a beautiful room first leaves an awkward second task. Someone has to find the products depicted. Roomedit starts with a limited set of priced items. Each record has a product ID, an illustration, a listing, measurements and a placement tip. The planner returns one array of records. The scene, shopping list, subtotal and exports consume that array.

The cost is visual fidelity. Generated cutouts approximate the product. If a particular finish matters, the shopper can replace a layer with their own product photo and keep the link and measurements. The listing remains the reference.

## Let the shopper protect the important piece

A single budget change can replace a favorite chair. A lock reserves that product first. The planner counts money in cents and searches the remaining eligible combinations including skipping a category. Each layout has one main piece. A width limit applies there. The planner first rewards including that piece when affordable, then weighs coverage, requested style and the optional lower price target. A lower subtotal breaks ties. See [the scoring function](../src/plan.mjs).

If locks exceed the ceiling or conflict with a measurement, the application exposes that conflict and keeps the explicit selection. If unlocked items cannot fit, it names what was left out. This is small enough to check every combination locally. A larger catalog would need candidate filtering before search.

## Keep the original room

The editor samples contrast to suggest an open region and uses the product dimensions for initial relative size. A human can see the actual walking path and move a piece. Layouts are per photo. The priced products are shared across angles. This avoids counting the same chair twice. The preview cannot guarantee an unobstructed door, true scale, accurate lighting or a sleeper’s open clearance.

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
