# How Roomedit makes design decisions

[Try the office](https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark) · [Architecture](architecture.md) · [Studio guide](../README.md)

A photo can suggest a mood. A floor plan can catch a rug that is wider than the usable floor. Roomedit uses both views and shows which choices changed the shopping list.

## Try the same office three ways

Start fresh for each row. These are reproducible examples using the December 20, 2026 catalog, before tax, delivery and printing.

| After dark office | What changes | Subtotal |
| --- | --- | ---: |
| Original $900 ceiling | Walnut desk, adjustable lamp, black tray table, patterned rug, plant and framed print | $447.74 |
| Lock the desk and lower the ceiling to $300 | Keep the desk, lamp and table. Switch rug and frame, leave out the plant. | $294.86 |
| Set a 72″ × 80″ usable area, select an adjustable light and a rolling chair, keep the $900 ceiling | Drop the rug because the shortest long edge is 84″ and the plan runs it along the wall. Use the slimmer plant. | $308.93 |

<img width="360" alt="Five-item office with a measured floor layout and a dashed square for pulling back the chair" src="images/plan.jpg">

The third plan spans **71.63″ × 62″**. Its width comes from an 8″ plant, a 42.13″ desk, a 17.5″ strip for the lamp and table, plus two 2″ gaps. The desk is 20″ deep and the chair gets 42″ in front. The chair is assumed to be one the shopper owns. The print goes on the wall. With less than half an inch to spare across, tape out the actual products before buying.

## From research to a recommendation

| Decision | What the research suggests | How the studio uses it |
| --- | --- | --- |
| Clear a route first | [Emily Henderson’s living room guide](https://stylebyemilyhenderson.com/living-room-rules-know) separates traffic paths from the seating group. | Measure a usable rectangle after reserving space for walking, doors and drawers. A 30–36″ path is a starting point. Allow more for mobility needs and follow local requirements. |
| Keep the desk usable | [Architect Steven Randel on Houzz](https://www.houzz.com/magazine/key-measurements-to-help-you-design-the-perfect-home-office-stsetivw-vs~25890012) suggests about 42″ square for moving the chair, outside the space under the desk. | The floor plan reserves that square and keeps the side table outside it. A smaller desk can win if the larger one would leave too little room to roll back. |
| Control glare | [OSHA’s monitor guide](https://www.osha.gov/etools/computer-workstations/components/monitors) and [workstation environment guidance](https://www.osha.gov/etools/computer-workstations/workstation-environment) address viewing distance, height and reflections. | The office guide suggests a screen at right angles to the window, about 20–40″ from the eyes with the top at or below eye level. Test it from the chair. |
| Light the task | [IKEA’s lighting guide](https://www.ikea.com/us/en/rooms/living-room/how-to/making-the-most-of-your-living-room-lighting-pxm75352e80eae611ec99d51ff9786fe36f/) distinguishes general light from directed task lighting. | Selecting an adjustable light favors the [swing-arm lamp](https://www.target.com/p/-/A-92357129). A diffuse shade still earns a reminder to light the page or desk separately. The evening preview is illustrative. |
| Size the rug for the group | [Room & Board](https://www.roomandboard.com/design/inspiration/rugs/how-to-choose-a-rug-size) suggests 8–12″ past each sofa end and front legs on the rug. [Emily Henderson](https://stylebyemilyhenderson.com/living-room-rug-size) allows a tighter margin. | The list shows the actual extension per end. Below 6″, the planner discounts that pairing and suggests a wider rug. For a swivel chair, check that the whole base sits level. |
| Let casters roll | [Ruggable’s office rug guidance](https://ruggable.com/collections/office-rugs) favors lower pile for movement. | For rolling chairs, thicker piles lose preference. The plan shifts the rug to cover chair travel when possible. Try the actual wheels with the rug and pad. |
| Reach a drink easily | [Emily Henderson’s side-table guidance](https://stylebyemilyhenderson.com/living-room-rules-know) puts the top close to the height of the arm. | When arm height is known, the guide calculates the difference. A gap over 3″ lowers preference and prompts a reach check. The back height never stands in for a missing arm measurement. |
| Give artwork the right scale | [Art.com](https://www.art.com/blog/where-to-hang-art) relates art width to furniture. [Framebridge](https://www.framebridge.com/blogs/how-tos/how-to-hang-a-personalized-one-of-a-kind-gallery-wall) covers gallery height and spacing. | A narrow print can sit off center. For a group, start near two-thirds of sofa width with 2–3″ gaps and a lower edge 7–10″ above the furniture. Check the outside of the frame. The catalog lists print size. |
| Tie the palette together | [Sherwin-Williams](https://blog.sherwin-williams.com/color/color-guidance/how-to-build-a-color-palette-in-5-simple-steps/) describes color roles. [Homes & Gardens](https://www.homesandgardens.com/interior-design/repetition-in-interior-design) explains repetition. | The planner rewards specific recurring finishes, lines and colors. For example, the black reading lamp echoes the tray table. Swatches describe illustrated products. An unknown replacement gets no invented finish. |

## Which rules can change the cart?

**Constraints.** A lock protects the shopper’s choice. The planner then considers at most one item per enabled category and can skip any unlocked category. It checks the price ceiling, the main piece’s width and the supplied sides of the usable rectangle. If the locked set already exceeds the space, the studio reports the conflict and stops adding items.

**Preferences.** The main piece comes first. For a reading nook the lamp matters more than another accent. For a lounge the rug and a reachable surface carry more weight. Style, matching finishes and a lower spending target influence the remaining choices. The lower subtotal wins ties. The weights, 0.35″ pile threshold and 2″ gaps are product choices. They can be adjusted in [the composition rules](../src/composition.mjs).

**Checks for the shopper.** The [guide](../src/guide.mjs) draws one arrangement with the wall at the back, plant on the left, lamp behind the table on the right and rug centered on the main piece. It uses rectangular product bounds, some estimated from overall widths. It does not search rotations or infer walls from photos. A sleeper uses its seated footprint and a separate open-depth warning. Inspect door swings, swivel clearance, cords, outlets and the actual route through the room. Pin positions only affect the picture.

## Reproduce the results

See [the planner](../src/plan.mjs), [product measurements and advice](../src/advice.mjs), [rug listings](../src/rugs.mjs), [layout tests](../tests/composition.test.mjs) and [styling tests](../tests/advice.test.mjs). The tests check calculations and behavior. How comfortable a layout feels still needs a real-room trial.
