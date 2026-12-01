# Marine Drive — Mumbai

A sunset driving and crash game set on Mumbai's Marine Drive, running in a browser tab.
Drive a kaali-peeli Premier Padmini along the Queen's Necklace, from Nariman Point past the Art Deco row and Girgaon Chowpatty to the Gateway of India, weaving through auto-rickshaws, taxis, Nanos, Ambassadors and bullock carts.

> **Based on [Low Sun](https://github.com/lovisdotio/low-sun) by [Lovis Odin](https://github.com/lovisdotio)** (MIT licence).
> The engine, renderer, physics, crash system and most of the code are his work. This project is a fork that re-themes the game to Mumbai.
> Play the original: https://low-sun-five.vercel.app

## What this fork adds

- **Marine Drive, Mumbai**: the C-shaped arc with the bay inside it, a black-and-yellow median with the "Queen's Necklace" lamps, the sea wall, tetrapods, the Art Deco row (curved corners, eyebrow sunshades, central fins, compound walls, rooftop water tanks), Nariman Point towers, Wankhede Stadium floodlights, Girgaon Chowpatty beach with bhel puri stalls, and Colaba with the Taj Mahal Palace.
- **Gateway of India**, ray-traced: pointed arches, niches, cornices, jali attic, domed turrets.
- **Indian traffic**: ray-traced black-and-yellow Mumbai auto-rickshaws (they crash and crumple like the cars), Premier Padmini kaali-peeli taxis (also the player car), Tata Nanos, Maruti 800s, Ambassadors, bullock carts, flying cars crossing over junctions, pedestrians crossing on the zebras.
- **Ganpati Visarjan surprise**: a procession with a ray-traced Ganesh idol takes over a junction now and then (the idol can never be damaged).
- **Weather and time of day** (key **T**): morning, sunset, night, monsoon rain, thunderstorm with lightning and waves crashing over the sea wall.
- **Ajzz**, the on-board voice, a Mumbai tapori talking Bambaiya Hindi and Marathi.
- **Indian radio**: sitar, tabla, tanpura, bansuri, shehnai, harmonium and dhol-tasha, synthesised live in ragas and talas (no audio files).
- **Camera views** (key **V**): chase, far, low, bonnet, bumper, cinematic, drone, and Explore (auto-drive with a free 360° orbit and zoom).
- **Material 3 Expressive** frosted-glass HUD with a speedometer.

## Controls

| | |
|---|---|
| Steer | Left / Right, or A / D |
| Accelerate | Up, or W |
| Brake | Down, S or Space |
| Camera view | V, or the camera button |
| Weather and time | T, or the weather button |
| Crash mode on / off | C |
| Next radio track | R |
| Mute | M |
| Leaderboard | L |
| Phone | tilt to steer, one finger to accelerate, two fingers to brake |

URL options: `?mode=normal` calm drive without crashes, `?meteo=night|monsoon|thunder|morning`, `?visarjan=1` start the Ganpati procession right away.

## Run it locally

No build step and no dependencies. Serve the folder with any static server:

```
python -m http.server 8000
```

then open `http://localhost:8000`.

## About the assets

The original Low Sun repository ships its 3D characters (`persos/`), car model (`car/`) and sound effects, music and voice (`sons/`). Those assets are **not** covered by the MIT licence and their author asks that they not be reused elsewhere, so **they are not included in this repository**.

Without them the game still runs: distant-style silhouette crowds instead of 3D pedestrians, and no engine or impact sounds. The radio, thunder, rain and Ajzz's voice work. To play with the original assets, copy `persos/`, `car/` and the `sons/*.mp3` files with `sons/sons.json` from [the original repository](https://github.com/lovisdotio/low-sun) into this folder for your own local play.

Ajzz's voice lines in `sons/ajzz/` were generated with Microsoft Edge's neural text-to-speech voices (hi-IN Madhur, mr-IN Manohar) through the `edge-tts` tool. Check Microsoft's terms before any commercial use.

## Licence

The code is released under the MIT licence, see `LICENSE`. Original code © 2026 Lovis Odin; Mumbai modifications © 2026 their contributors, under the same licence.
