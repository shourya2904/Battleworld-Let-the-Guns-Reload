# BATTLEWORLD LET THE GUN'S RELOAD

A single-player browser shooter with jetpacks. Choose one of four fighters, pick a battleworld and press **Battle**. Fight the three remaining pilots in a free-for-all. The first to ten eliminations wins. At three minutes, the highest score wins. A tie for first is a draw.

## Game gallery

### Battleworlds

![Sky Citadel, Eclipse Forge, Jade Ruins and Neon Rift](assets/worlds.png)

### Fighters

| Carry | Mythpat | Techno | Total Gaming |
| --- | --- | --- | --- |
| ![Carry](assets/0-poster.webp) | ![Mythpat](assets/1-poster.webp) | ![Techno](assets/2-poster.webp) | ![Total Gaming](assets/3-poster.webp) |

## Play

Open `dist/index.html` directly in a current browser. The build contains the code, skies, fighters, fonts and third-party notices. No backend, account or network connection is needed. Landscape orientation gives a wider view on a phone.

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Run | A / D or left / right arrows | Drag on the left |
| Fly | Hold W, Space or up | Drag up on the left |
| Drop through a platform | S or down | Drag down on the left |
| Aim and fire | Move mouse, hold left click | Drag on the right |
| Throw grenade | G or right click | Grenade button |
| Reload | R or empty magazine | Empty magazine |
| Pause | Esc or P | Pause button |

The camera follows your fighter as you run, fly and drop. Colored arrows point toward opponents outside your view.

Let go of thrust to recharge fuel. Landing recharges it faster. Green kits restore health. Grenades replenish over time. Adjust difficulty, aim assist, sound and screen shake in Settings.

The original instrumental **Rift Flight** starts with your first click, tap or keypress. Its 52.5-second loop plays more quietly in combat and pauses when the match is paused or the tab is hidden. Toggle music with **M**, in Settings, or from the pause menu. The speaker button mutes all audio.

## Fighters and worlds

| Fighter | Equipment | Style |
| --- | --- | --- |
| Carry | Pulse rifle | Mid-range, balanced |
| Mythpat | Arc SMG | Fast movement, high fire rate |
| Techno | Scattergun | Durable, close range |
| Total Gaming | Railgun | Slow, powerful long-range shots |

Sky Citadel has open sightlines. Eclipse Forge has a central elevated platform. Jade Ruins has staggered climbing routes. Neon Rift has tiered firefights around a raised center.

## Develop

Use a current Node.js and Python 3 installation. Run `npm ci`, then `npm run build` and `npm start`. The local server listens on port 3000. Run `npm test` for deterministic match simulations on all four maps.

The WebGL 2 renderer draws articulated Three.js models with textured metal and painted armor. Repeated deck details use instancing. The selection deck uses a planar reflection. On devices with floating-point render targets, a two-pass blur adds bloom before color grading and ACES tone mapping. During a match, the renderer draws the four posed fighters into one orthographic texture for the side-view canvas. The fallback uses pre-rendered views of the same models, including separate weapons and movement frames. Lobby rotation needs WebGL. Reduced motion disables continuous idle animation.

The build uses the checked-in files in `assets`. To regenerate the model images after changing a fighter, install Playwright for Python with Chromium, then run `python bake.py` after `npm ci`. Run `npm run build` again to include the updated images.
