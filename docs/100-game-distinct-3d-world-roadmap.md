# Five Flagship 3D Games — Production Roadmap

## Approved game lineup

The Game Hub is curated to exactly five experiences:

1. **NEON CLASH** — non-graphic 3D fighting/timing arena.
2. **SKYFORGE** — 3D fighter-jet flight and checkpoint challenge.
3. **NIGHTRIDE GP** — 3D motorcycle racing through a night city.
4. **APEX CITY RACING** — 3D supercar racing through a cinematic city.
5. **QUEST OF KNOWLEDGE** — 3D educational exploration with class-aware learning challenges.

The former 100+ catalogue is no longer shown in the Game Hub. Class-based generated mini-game lists are also removed from that screen.

## Visual direction

The supplied video references guide the racing art direction: road-level chase camera, distinct traffic, city skyline, warm street lighting, reflective vehicle surfaces, emissive lamps, atmospheric fog and day/night lighting. The bike and car player models must remain visually distinct. Other games use their own arena, flight and educational environments rather than reusing the racing city as a generic world.

## Current implementation

- The five-game catalogue and category filters are curated in `src/data/funGamesCatalog.ts` and `src/pages/FunGamesPage.tsx`.
- Each flagship game has a dedicated logo treatment in `src/components/game/GameLogo.tsx`.
- The racing world uses a Three.js / React Three Fiber city scene with a separate motorcycle player model and a car player model.
- Fighter jet and fighting experiences use the existing 3D arcade scene.
- The educational experience uses the existing 3D learning-world preview with question challenges.
- Game-world profiles are limited to the five selected titles and declare the Three.js engine.

## Remaining production gates

1. Replace procedural placeholder meshes with reviewed original GLB assets where they materially improve the experience.
2. Add and validate game-specific physics, collisions, vehicle steering, braking, camera behavior, and level progression.
3. Complete touch, keyboard, accessibility, low-memory Android and frame-rate testing.
4. Add original sound effects and music with appropriate rights.
5. Verify all five game flows on actual supported devices.
6. Pass unit tests, lint, production build and Android debug build.
7. Verify deployment from the intended hosting provider.

## Honest status

The five-game hub and 3D prototype scenes are implemented in source. This does not yet mean five finished AAA games, authored asset packs, advanced vehicle physics, multiplayer, or production runtime validation. Each remaining gate must be completed and verified before a game is called production-ready.
