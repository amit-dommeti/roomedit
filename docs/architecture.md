# Roomedit architecture

[Open the studio](https://amit-dommeti.github.io/roomedit/) · [Design research](design.md) · [Product decisions](decisions.md)

**How can a shopper change the room without losing track of the price?** Each angle has its own picture and pin positions. They all share one selection of priced products. A second photo of the desk never adds a second desk to the bill.

## What happens to a photo?

GitHub Pages serves [static files](../build.mjs), including the detector. The remaining work happens in the browser.

```mermaid
flowchart TD
    Photos["Choose, drop or paste room photos"] --> Read["Check size and file signature"]
    Product["Choose a product photo"] --> Read
    Read -->|Supported image| Local["Browser decode and scaled canvas"]
    Local --> Check["Check for faces on a small preview"]
    Check -->|Face or check failure| Skip["Skip this file"]
    Check -->|Room| Signals["Check detail, light and straight edges"]
    Signals -->|Unsuitable| Skip
    Signals -->|Review each angle| Review["Confirm selected rooms"]
    Review --> Session["Current tab"]
    Check -->|Product| Trim["Trim near-white borders"]
    Trim -->|Lock item| Session
    classDef source fill:#e5efff,stroke:#436999,color:#153453
    classDef result fill:#e0f5ea,stroke:#35745b,color:#153f30
    classDef stop fill:#fdefe7,stroke:#b46644,color:#74361d
    class Photos,Product source
    class Review,Session result
    class Skip stop
```

- [File handling](../src/photos.mjs) rejects empty files, unsupported signatures and files over 25 MB before decode. It uses a temporary object URL and revokes it even on errors.
- [Photo checks](../src/photo-check.mjs) load the [pico evaluator](../src/faces.mjs) on demand and inspect a preview up to 448 pixels on its longest side. A face detection blocks that file. No identity comparison runs. Product photos bypass the room checks because an isolated object on white is useful there.
- [The review dialog](../src/app.mjs) processes up to eight room files per batch. A failed file gets a reason and no thumbnail. Uncertain angles start unchecked. Up to four confirmed photos enter the editor. The checks can miss faces or mistake other scenes for rooms. Inspect mirrors and personal details before confirming.

## How does a decision reach the picture and list?

```mermaid
flowchart TD
    Catalog["Priced catalog and custom finds"] --> Search["Enumerate eligible sets"]
    Intent["Layout, budget, taste and locks"] --> Search
    Search --> Rank["Check footprint and rank combinations"]
    Space["Usable space and activity needs"] --> Rank
    Rank --> Picks["One selected product list"]
    Picks --> Display["Match scene or draw layers"]
    Angle["Active photo and pin positions"] --> Display
    Picks --> Design["Scaled plan and styling advice"]
    Picks --> Buy["Itemized list and subtotal"]
    Display --> Picture["Image exports"]
    Buy --> Export["CSV and copied list"]
    Design -->|Placement tips| Buy
    classDef source fill:#e5efff,stroke:#436999,color:#153453
    classDef result fill:#e0f5ea,stroke:#35745b,color:#153f30
    classDef core fill:#fff0d6,stroke:#a77027,color:#633a0b
    class Intent,Catalog,Space,Angle source
    class Picks core
    class Design,Buy,Picture,Export result
```

1. [The planner](../src/plan.mjs) reserves locked items, works in integer cents and explores one item or a skip per remaining category. [The composition rules](../src/composition.mjs) compare combinations against usable space. A locked conflict stays visible for the shopper to resolve.
2. [The renderer](../src/scene.mjs) uses a furnished illustration only for a matching sample, product set, light and unmodified placement. Uploaded rooms, moved pieces, mismatches and unavailable illustrations use composited layers. Dragging a pin affects that angle only.
3. [The design guide](../src/guide.mjs) draws the same footprint the planner checked. [Advice](../src/advice.mjs) follows the selected products. It supplies the shopping list and copied tips. The CSV uses catalog placement notes. Store visits and file exports are explicit actions.

The app keeps room images, custom products and saved looks in memory until refresh or close. The photo view estimates perspective. The top-down view uses catalog dimensions and the shopper’s measurements for one suggested arrangement. Neither can verify an open door, a clear path or a moving chair in the actual room.

## Verify a change

Run `node --test tests/*.test.mjs` and `node build.mjs`. Start with the [photo decisions](../tests/guard.test.mjs), [layout constraints](../tests/composition.test.mjs), [advice](../tests/advice.test.mjs) and [scene matching](../tests/scenes.test.mjs). For a manual check, open the [office](https://amit-dommeti.github.io/roomedit/?layout=desk&vibe=dark), lock the desk and lower the budget to $300. The five selected items should total $294.86. Move one pin and verify the subtotal stays fixed.
