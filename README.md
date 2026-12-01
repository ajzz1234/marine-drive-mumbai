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

## Play online

**https://ajzz1234.github.io/marine-drive-mumbai/**

## Run it locally

No build step and no dependencies. Serve the folder with any static server:

```
python -m http.server 8000
```

then open `http://localhost:8000`.

## About the assets

The original Low Sun repository ships 3D characters (`persos/`), a car model (`car/`) and sound effects, music and voice (`sons/`). Those assets are **not** covered by the MIT licence and their author asks that they not be reused elsewhere, so **they are not included here**. Everything they did is replaced by code in this repository, with no downloads and no third-party licences:

- **Pedestrians** (`src/persos_gen.js`): eight 3D Indian characters built and animated in code, in the same baked-walk and ragdoll format as the originals: kurta-pyjama, saree with pallu, salwar kameez with dupatta, office shirt, t-shirt and jeans, lungi, a saree with the pallu over the head, a dabbawala with a Gandhi cap.
- **Sound effects** (`src/sfx.js`): engine loops, wind, tyre squeal, scrape, the sea-front ambience, steam, fire, crashes, glass, rollovers, debris, brakes, fly-bys, slow-motion swooshes, Indian two-tone horns, explosions, backfire and the chime, all synthesised at load time.
- **Engine sound** (`src/sfx.js`): a physical waveguide model of a 4-cylinder engine (valves, ignition, intake, exhaust, muffler), ported from [engine-sound-generator](https://github.com/Antonio-R1/engine-sound-generator) by Antonio-R1 (MIT, © 2021-2022 Antonio-R1), based on Baldan et al., *Physically informed car engine sound synthesis* (2015).
- **Street animals**: stray dogs, goats and zebu cows, ray-traced.
- **Radio** (`src/raga.js`): Indian music synthesised live.
- **Player car**: the ray-traced Premier Padmini (the original coupé model is not used).

If you have the original assets for your own local play, dropping `persos/` and the `sons/*.mp3` files with `sons/sons.json` into the folder makes the game use them instead; add `?persos=inde` to keep the Indian characters.

Ajzz's voice lines in `sons/ajzz/` were generated with Microsoft Edge's neural text-to-speech voices (hi-IN Madhur, mr-IN Manohar) through the `edge-tts` tool. Check Microsoft's terms before any commercial use.

## Licence

The code is released under the MIT licence, see `LICENSE`. Original code © 2026 Lovis Odin; Mumbai modifications © 2026 their contributors, under the same licence.
The engine-sound model in `src/sfx.js` is adapted from engine-sound-generator, Copyright (c) 2021-2022 Antonio-R1, MIT licence.
