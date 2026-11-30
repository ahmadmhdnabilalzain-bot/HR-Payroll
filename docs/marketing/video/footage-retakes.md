# Footage retakes: prompts ready to paste (Higgsfield, Seedance 2.5, 720p, no audio)

For the owner. The generation trial ends on **3 Dec, 14:50 UTC**. Two takes of each are enough. Every prompt
below ends with the same style block as the first 38 clips; it is written once here and marked [STYLE].

**[STYLE]** Premium corporate film in the Gulf. Restrained, cinematic, calm and precise. Cool ink-blue and grey shadows, soft paper-white highlights, a single warm amber accent from practical lights only. Shallow depth of field, slow deliberate camera movement, natural light, anamorphic feel, fine film grain. Modern UAE office and city; mixed, professional team. No readable text, no logos, no brand names, no landmark close-ups, no faces looking into the camera, no screens with legible content, no stock-footage cliches (no thumbs-up, no handshakes at the camera, no high-fives, no people pointing at charts).

**The manager.** First make one still picture of him and use it as the character or start-image reference for
every prompt marked (manager): "the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie". Suggested still: "Portrait from the side of a man in his late
forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, standing by a tall office window
at dusk, looking out, not at the camera. [STYLE]"

## A. Wide 16:9 retakes (content faults in the first set)

| Id | Replaces | Seconds | Prompt |
|---|---|---|---|
| R02b | F02b | 5 | (manager) Seen from behind, the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, walks along a glass corridor of an office tower at first light, city beyond the glass, steady follow shot. [STYLE] |
| R05a | F05a | 6 | (manager) Seen from behind at a desk late in the evening, the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, rubs the back of his neck; papers on the desk, a desk lamp, monitors switched off; another colleague far away out of focus. Slow push-in. [STYLE] |
| R05b | F05b | 6 | (manager) In profile at the same desk, the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, on a phone call, turning over a printed page with the other hand; city lights out of focus through the window. [STYLE] |
| R05c | F05c | 6 | (manager) Over his shoulder, the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, reads one printed page at the desk at dusk; a closed laptop beside him; no screens lit, no monitors; warm desk lamp. Slow push-in. The page is not readable. [STYLE] |
| R09 | F09 | 6 | (manager) Morning, bright soft daylight: the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, seen from behind, sits down at a tidy desk with a coffee, unhurried, colleagues arriving far behind him out of focus. [STYLE] |
| R19 | F09 take 2 | 5 | (manager) Dusk: the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, in profile at the desk, studies one printed page, then nods slightly; calm, not worried. [STYLE] |
| R27 | F27 | 6 | (manager) the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, sits at a small table in a calm office corner explaining something to a younger colleague, who nods; both in profile, a small table lamp between them. [STYLE] |
| R31a | F31a | 7 | (manager) Evening: the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, seen from behind, closes a laptop, picks up his jacket from the chair and walks out past the windows; city at dusk beyond. [STYLE] |
| R14a | F14a | 6 | Close-up of two pairs of hands passing a plain dark-blue passport booklet across a dark wooden desk; the cover is completely blank: no emblem, no crest, no lettering; a slim grey folder underneath; soft window light, city out of focus behind; slow push-in. [STYLE] |
| R24a | F24a | 6 | A warehouse or retail employee in a plain polo shirt, early thirties, stands outside at dusk in a quiet UAE residential street with low-rise buildings and palm trees, takes a phone from a pocket; the screen lights the face softly; a small relieved smile; the phone screen is never visible; gentle handheld. [STYLE] |
| R31b | F31b | 7 | Start image: the last frame of F01 take 1. The same skyline from the same camera position, now at dusk, city lights coming on; slow pull-back. [STYLE] |

## B. Vertical 9:16 versions (for the Reels cut; set the aspect to 9:16)

Checked by cropping the middle frame of every chosen clip to 9:16. Fifteen of nineteen crop well (the subject
stays in frame). These four lose their subject and need a vertical take; the cropped version is used meanwhile.

| Id | Replaces in 9:16 | Seconds | Why the crop fails | Prompt (9:16) |
|---|---|---|---|---|
| V10b | F10b | 6 | Two people stand far apart; only one fits | Vertical frame. In a bright open office, a manager welcomes a new colleague: they stand close, facing each other in profile, one gestures towards the floor behind; team at desks out of focus beyond; no handshake at the camera. [STYLE] |
| V17 | F17 | 6 | Calendar on the left, colleague on the right | Vertical frame. Foreground top: a wall planner out of focus with no readable text and a round wall clock; below it, in focus, a finance colleague at a desk looks up from work with a thoughtful expression, not at the camera; slow push-in. [STYLE] |
| V27 | F27 (or R27) | 6 | Two people across a table; only one fits | Vertical frame. (manager) Over the shoulder of a younger colleague, we see the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, across a small table, explaining calmly; the colleague's shoulder and head soft in the foreground. [STYLE] |
| V31a | F31a (or R31a) | 7 | He leaves the centre of frame | Vertical frame. (manager) Evening: the same man as the reference image: late forties, short dark hair, light stubble, charcoal suit, white shirt, no tie, seen from behind, full figure, puts on his jacket in front of a tall window and walks away from the camera; city at dusk beyond. [STYLE] |

Optional vertical takes that would look better than a crop but are not required: F01 (skyline, tall composition with sky above), F02a (the office floor).

## How the clips are named when they come back

Save as `<Id>_take1.mp4`, `<Id>_take2.mp4` in `media/footage/higgsfield/` on the film branch, with their prompts
and job numbers added to `manifest.json`. The cut list picks them up by id.

## Screen shots (added 30 Nov, evening): shots that can carry the real product

The owner asked for the product to be seen inside the scenes. The real screen is composited in afterwards, so
each shot needs a device whose screen faces the camera, is bright and completely blank, and barely moves.
Use the same style block and the same "manager" reference character as above. Add to every prompt:
"locked-off camera on a tripod, no camera movement, the screen is a plain evenly lit pale grey rectangle with
no content, no text, no logo, no reflections, all four corners of the screen visible and unobstructed".
Six seconds each, 16:9, two takes. Trial ends 3 Dec 14:50 UTC.

| ID | Prompt |
|---|---|
| S01 | Over the shoulder of the manager seated at a desk in a Gulf high-rise office at dusk, a large desktop monitor fills the right half of the frame facing the camera, his shoulder and head soft in the left foreground, city lights beyond the glass |
| S02 | A slim laptop open on a dark wooden desk, seen straight on at screen height, the screen fills the centre of the frame, a coffee cup and a pen beside it, a hand rests on the trackpad and moves once, morning light, Gulf skyline soft behind |
| S03 | A meeting room in a Gulf office, a large wall-mounted display seen square-on, four colleagues at the table in the foreground with their backs or profiles to the camera, one points at the display, daylight |
| S04 | A hand holds a phone upright facing the camera at chest height, the phone screen fills the middle third of the frame, soft office background, the thumb moves once near the bottom edge, evening light |
| S05 | A tablet lying flat on a boardroom table seen from directly above, two pairs of hands either side, one finger taps the tablet once, papers and a glass of water at the edges, cool daylight |
| S06 | The manager standing at a window with a tablet held in both hands, three-quarter view from behind so the tablet screen faces the camera, city at first light beyond |
| S07 | Two colleagues at a desk, one seated and one leaning in, both looking at a desktop monitor that faces the camera at the right of frame, the seated one points at it, daytime office |
| S08 | A finance desk with two monitors side by side facing the camera, a woman in a blazer seated in profile at the left edge reading them, late afternoon light |
