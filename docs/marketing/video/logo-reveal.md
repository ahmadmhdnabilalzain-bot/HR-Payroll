# Logo reveal: three directions, and the one to build

30 Nov 2026. The current reveal (the wordmark fading up over a thin line) is plain. The owner asked for a
signature reveal: a reusable sting of 4 to 6 seconds that ends every video, a 1.5 second bug, real light and
depth, ink, paper and grey with the one warm accent, sound designed to the frame, English and Arabic, 16:9 and
9:16. The spelling and the rule that the Latin wordmark is kept in Arabic come from `apps/web/src/brand.ts`.

These are stills of each direction at its resolved frame. Nothing is animated yet.

| | Direction | The idea | The move |
|---|---|---|---|
| A | ![A](logo/direction-A.png) **The line of light** | The flow line, which runs through every film, arrives as light | Dark glass floor. A warm line of light travels in from both edges, dips under the name and meets. As it meets, the name is lit from below, a sweep of light crosses the letters once, and the reflection settles on the floor. The line cools from warm to paper and holds as a hairline |
| B | ![B](logo/direction-B.png) **Built from the product** | The name stands where the screens met | The real screens seen in the film fall back into depth and blur; the name resolves in front of them; the short warm rule draws under it |
| C | ![C](logo/direction-C.png) **Ink on paper** | The frame turns from ink to paper; the name is struck in ink | A sheet tilts into a raking light; the name is pressed into it; the warm rule draws |

## Critique

- **A is the strongest mark.** It is built from the brand's own idea (flow, the line), it looks expensive in
  one frame, and it needs nothing from the video before it, so it works as a bug, on a website and at the end
  of any reel. Its risk is looking like every "light streak" logo; the guard is restraint: one line, one
  sweep, no particles for their own sake, no lens flare.
- **B says the most about the product** but depends on screens, so it dates with the interface and is busy at
  small sizes. It is weak as a 1.5 second bug.
- **C is the most distinctive** and the only one on paper, but every film ends on ink; cutting to white in the
  last four seconds is a jolt on a phone at night, and the tilted sheet reads as a business card.

## Decision

Build **A**, with B's idea as its first second inside films: the last screens of the film fall back into depth
and go dark, and the line of light arrives over them. The bug is A alone.

Specification for the build:

| | Sting | Bug |
|---|---|---|
| Length | 5.0 s (150 frames at 30) | 1.5 s (45 frames) |
| 0.0 to 0.8 | Screens fall back and dim (in films); dark glass floor fades up | Line meets under the name |
| 0.8 to 2.0 | The line of light travels in from both edges, with real motion blur | Name lit, sweep |
| 2.0 | **Impact**: the lines meet; the name is lit; low hit and the first of the three notes | Hold |
| 2.0 to 3.2 | Light sweep crosses the letters; reflection settles; second and third notes | |
| 3.2 to 5.0 | Brand line fades up; "Book a meeting with us." where the video calls for it; the line cools to a hairline | |
| Sound | Rise (air and a soft reversed tone) into the impact; the existing three-note mark; a low resolve | The impact and one note |
| Versions | English; Arabic (Latin wordmark kept, brand line and call to action in Arabic, right to left); 16:9 and 9:16 | Same |
| Made with | Blender for the floor, light and reflection (real depth of field and motion blur), Remotion for type and timing | |

Open point for the owner: the Arabic brand line needs his wording or a native reviewer's; I will draft it and
mark it as a draft.
