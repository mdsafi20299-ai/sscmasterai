# 100-Game Distinct 3D World Production Plan

## Reference direction

The supplied 15-second vertical reference shows a racing-game presentation that moves from a simple traffic prototype to a cinematic night-racing look. The visual target for this first environment is the latter: low road-level chase camera, traffic silhouettes, a deep city skyline, warm street lights, reflective vehicle paint, bright tail lamps, atmospheric fog, and a clear day/night lighting treatment. The reference is a visual direction, not a request to copy its exact assets or layout.

## Production rule

The catalog currently contains 113 games. This roadmap targets the first 100 catalog entries, not every educational class variant. Every game must receive its own reviewed environment identity and asset set; shared rendering utilities are allowed, but the city geometry, architecture language, props, vehicles/characters, signage, palette, camera, lighting and sound identity must not be recycled as a generic template.

## Delivery stages

1. **City 001 — Neon Metropolis Racing:** establish a vertical-friendly cinematic street scene with multi-storey towers, road markings, street lamps, traffic vehicles, emissive windows, fog, PBR vehicle materials and a day/night switch.
2. **World data:** create an explicit world manifest for each of the 100 games with unique city, biome, building silhouettes, road layout, signage language, landmarks, hero/character identity, vehicle/prop set, camera, weather, lighting and audio brief.
3. **Asset production:** produce original concept sheets and approved 3D GLB assets per game. Use image-to-3D for suitable single-object assets and review topology, materials, scale, licensing and performance before integration.
4. **Gameplay physics:** implement game-specific collision, movement, acceleration, gravity and interaction rules using a selected Three.js-compatible physics layer; validate deterministic input and mobile performance.
5. **Presentation:** provide consistent Back and Game Profile actions while keeping each game's HUD, camera, controls and visual language bespoke.
6. **Quality gates:** run unit tests, lint, production build, Android build, accessibility checks and visual smoke tests. A game is not marked complete until its scene and controls are actually verified.

## City 001 acceptance checklist

- [x] Dedicated Three.js / React Three Fiber scene.
- [x] Distinct city skyline and road scene for the runner/racing mode.
- [x] Multi-storey building silhouettes and emissive window treatment.
- [x] Street lights, lane markings and multiple traffic cars.
- [x] PBR-style vehicle materials and cinematic fog/lighting.
- [x] Day/night toggle.
- [ ] Dedicated physics/collision implementation and gameplay verification.
- [ ] Original reviewed GLB assets and final art pass.
- [ ] CI and Android build verification for this branch.
- [ ] Production deployment verification.

## Honest status

This is a staged production roadmap. A first scene is not evidence that 100 unique cities, characters, cars, towers, models, cinematics or physics simulations are complete. Those are delivered and checked in batches.
