# Marine Drive — Mumbai

A sunset driving and crash game set on Mumbai's Marine Drive, running in a browser tab.
Drive a kaali-peeli Premier Padmini along the Queen's Necklace, from Nariman Point past the Art Deco row and Girgaon Chowpatty to the Gateway of India, weaving through auto-rickshaws, taxis, Nanos, Ambassadors and bullock carts.

> **Based on Low Sun by [Lovis Odin](https://github.com/lovisdotio)** (MIT licence; the original repository, github.com/lovisdotio/low-sun, is no longer public).
> The engine, renderer, physics, crash system and most of the code are his work. This project is a fork that re-themes the game to Mumbai.
> The original game: https://low-sun-five.vercel.app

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

**Sounds, music and 3D characters from Low Sun are used with the permission of their author, Lovis Odin.**
They are not covered by the MIT licence: the sound effects in `sons/` (engine, impacts, glass, skids, horns, explosions), the radio music in `sons/radio/` (the "Low Sun FM" station) and the eight scanned pedestrian characters in `persos/` (shown by default, dressed in Indian clothes by `src/habits.js`) remain © Lovis Odin. Ask him before reusing them anywhere else.

If those files are missing, the game falls back to replacements made in code in this repository:

- **Pedestrians** (`src/persos_gen.js`): eight Indian characters built and animated in code (kurta-pyjama, saree with pallu, salwar kameez, office, jeans, lungi, dabbawala). By default the game uses the original scanned characters dressed by `src/habits.js` (sarees with pallu, kurtas, a Gandhi topi); add `?persos=inde` to use these code-built characters instead.
- **Sound effects** (`src/sfx.js`): all effects synthesised at load time, with the engine from a physical waveguide model adapted from [engine-sound-generator](https://github.com/Antonio-R1/engine-sound-generator) by Antonio-R1 (MIT, © 2021-2022 Antonio-R1), based on Baldan et al., *Physically informed car engine sound synthesis* (2015).
- **Radio** (`src/raga.js`): five beat-driven stations with Indian melodies, synthesised live.

Not used and not included: the original coupe model (the player drives a ray-traced Premier Padmini) and the original English voice (replaced by Ajzz).

Ajzz's voice lines in `sons/ajzz/` were generated with [AI4Bharat Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts) (Apache-2.0), voices Rohit (Hindi) and Sanjay (Marathi).

## Licence

The code is released under the MIT licence, see `LICENSE`. Original code © 2026 Lovis Odin; Mumbai modifications © 2026 their contributors, under the same licence.
The engine-sound model in `src/sfx.js` is adapted from engine-sound-generator, Copyright (c) 2021-2022 Antonio-R1, MIT licence.
