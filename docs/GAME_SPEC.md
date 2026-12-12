# Cobs on Tour: Donostia (Game Spec)

> **Source of truth.** This file lives at `docs/GAME_SPEC.md`. Re-read the relevant sections before starting each milestone. If anything here conflicts with an earlier conversation, this file wins.

You are building a polished, single-player browser exploration game called **"Cobs on Tour: Donostia"**, to be published on **GitHub Pages**.

It celebrates discovering San Sebastián / Donostia, Spain, with four friends: Paulo, Annette, Huw and Romy. The emotional heart is exploring together, eating wonderful food, sharing silly moments and collecting memories.

The game should feel warm, funny, cosy and magical: **a travel memory you can play**.

Build a real, playable game, not a landing page, mockup or collection of disconnected demos. Prioritise smooth movement, atmosphere and meaningful interactions over feature count.

---

## 0. Release scope

Two release targets. Always finish the smaller one first.

**Minimum Lovable Release (MLR)**
- Milestones M1 to M4.
- A short ending montage built from the player's real memories.
- Working GitHub Pages deployment.
- Everything in this release must feel finished.

**Full Release**
- Milestones M5 to M7 and everything else in this spec.

If time or scope becomes a problem, ship the MLR polished rather than the Full Release half-built.

---

## 1. Platform and technology

- Vite, TypeScript and three.js.
- Compatible stable dependency versions. Commit `package-lock.json`.
- GSAP for UI transitions and cinematic camera tweening.
- Web Audio API only for procedural music and sound (no audio libraries needed).
- Accessible HTML/CSS interface layered over the 3D canvas.
- Vitest for logic tests. Playwright for browser smoke tests.
- Target desktop browsers first, with keyboard/mouse and controller support.
- Basic touch support arrives in M7 (see section 20).
- Support current Chrome, Edge, Firefox and Safari where their graphics capabilities allow.
- Run entirely in the browser.
- No Electron, installers, backend, account system, paid APIs, server database or runtime secrets.
- Bundle dependencies locally. No runtime CDN imports.
- Produce a static `dist/` folder suitable for GitHub Pages.
- **Bundle budget:** initial download under roughly 2 MB gzipped before the first playable scene.

All artwork must be procedural or built from original project assets:
- Low-poly miniature diorama scenery.
- Soft pastel palette.
- Warm lighting.
- Gentle outlines.
- A tilt-shift travel-postcard feeling.
- No copyrighted music, third-party logos or copied brand assets.

---

## 2. Architecture and project structure

Organise the project approximately as follows:

```text
.github/workflows/deploy.yml
.github/dependabot.yml
docs/
  GAME_SPEC.md
  FACT_CHECK.md
  CONTENT_GUIDE.md
public/
src/
  main.ts
  engine/
    renderer.ts
    loop.ts
    input.ts
    camera.ts
    audio.ts
    save.ts
    settings.ts
    events.ts
  world/
    map.ts
    locations.ts
    buildings.ts
    scenery.ts
    collisions.ts
    navigation.ts
    dayNight.ts
    weather.ts
    crowds.ts
    travel.ts
  crew/
    character.ts
    controller.ts
    followers.ts
    banter.ts
    needs.ts
    memories.ts
    vibe.ts
  minigames/
    pintxosCrawl.ts
    txotx.ts
    surf.ts
    wavePhoto.ts
    tortillaRush.ts
    tastingGuess.ts
  ui/
    title.ts
    hud.ts
    planning.ts
    map.ts
    journal.ts
    pintxoDex.ts
    phrasebook.ts
    photoMode.ts
    settings.ts
    ending.ts
  data/
    types.ts
    locations.ts
    foods.ts
    restaurants.ts
    crew.ts
    banter.ts
    phrases.ts
    encounters.ts
    tuning.ts
    validate.ts
  styles/
tests/
  unit/
  e2e/
CLAUDE.md
index.html
package.json
package-lock.json
tsconfig.json
vite.config.ts
README.md
```

Adjust where necessary, but keep engine code, content and UI clearly separated.

Technical requirements:
- Fixed 60 Hz simulation timestep, decoupled from rendering.
- Interpolate rendered movement for smooth results.
- Clamp accumulated time and limit catch-up steps after stalls.
- Pause simulation when the browser tab becomes hidden.
- Resume without sudden movement, time jumps or audio bursts.
- Explicit game states for exploration, menus, cinematics, travel and minigames.
- Gameplay controls never fire while navigating menus.
- Dispose of graphics and audio resources when changing zones.
- Keep decorative randomness separate from progression and saved outcomes.

---

## 3. Art direction and presentation

Make the world immediately inviting.

Visual identity:
- Pale turquoise sea.
- Cream and peach buildings.
- Terracotta roofs.
- Muted green hills.
- Golden sunlight.
- Warm amber windows at night.
- Soft shadows and restrained atmospheric effects.

Characters:
- Four visually distinct stylised friends.
- Recognisable silhouettes and clothing colours.
- Simple expressive faces.
- Rounded, friendly proportions.

Interface:
- Travel scrapbook aesthetic.
- Paper textures generated with code.
- Polaroids, tickets, handwritten-style accents and understated stamps.
- Highly readable body text.
- No clutter or tiny controls.
- Keep most of the screen available for the world.

Use subtle effects rather than heavy bloom or blur that obscures the scene.

---

## 4. Movement, camera and interaction feel

Smooth and clean beats feature count.

Movement:
- Responsive walking with gentle acceleration and deceleration.
- Consistent diagonal movement speed.
- Smooth character rotation.
- Reliable collision against buildings, cliffs and water boundaries.
- No snagging on tiny decorative objects.
- Walk bob, idle sway and small celebratory hops.
- Restrained squash and stretch for reactions.

Camera:
- Spring-damped follow.
- Smooth scroll-wheel zoom.
- Comfortable limits that preserve orientation.
- Optional rotation with a clear reset control.
- Cinematic arrival glides lasting roughly 1.2 to 1.8 seconds.
- No clipping through buildings.
- Reduced-motion alternatives for all elaborate movement.

Interaction:
- Clearly highlight the nearest usable object.
- Show a concise action label.
- Never require pixel-perfect positioning.
- Cinematics can be skipped immediately.
- Repeated interactions are faster than first-time interactions.

UI:
- Panels slide and fade with consistent easing.
- Buttons have subtle hover lift and press feedback.
- Counters animate without delaying input.
- Keyboard navigation, visible focus and controller navigation.

---

## 5. The world

A stylised, compressed map, not a geographically exact recreation.

Every major location needs:
- A distinctive silhouette.
- A first-discovery moment.
- One to three activities.
- A concise cultural or historical fact (see section 22 for fact-check rules).
- A collectible polaroid.
- Contextual crew dialogue.

City locations:
- La Concha beach and promenade, including iconic white railings.
- Isla de Santa Clara, reached by a small boat.
- Monte Igueldo, with a funicular and vintage hilltop amusement-park atmosphere.
- Monte Urgull, with castle ruins and the Sagrado Corazón statue.
- Peine del Viento, with stylised sculptures and wave-driven bursts.
- Parte Vieja, with narrow lanes and lively pintxos bars.
- Plaza de la Constitución, including numbered balconies.
- Basílica de Santa María.
- Mercado de la Bretxa.
- Gros and Zurriola beach.
- Kursaal near the river mouth.
- Miramar Palace gardens.

Day-trip zones:
- Getaria: vineyards, grilled fish and a coastal walk.
- Astigarraga: cider-house atmosphere and the "Txotx!" ritual.
- Pasai Donibane: fishing-village lanes and a boat crossing.
- Hondarribia: colourful houses and a border-town atmosphere.

Unlock day trips through natural trip progression, not repetitive grinding.

---

## 6. Ambient life and small discoveries

Make the spaces between landmarks enjoyable.

Include:
- Seagulls and gentle surf.
- Surfers at Zurriola.
- Market activity.
- Night-time crowds around old-town bars.
- Boats on the bay.
- Laundry, flowerpots, benches and shopfront details.
- Occasional weather changes.
- Reflections and puddles after rain where performance permits.

Small encounters (target 10 to 15 in the Full Release):
- A friendly dog distracting someone.
- A tucked-away courtyard.
- A street musician playing original procedural music.
- An unexpectedly beautiful reflection.
- A debate about which direction to walk.
- A bench with a particularly good view.

Use subtle visual and audio cues rather than filling the map with icons.

Include places where the crew can sit together, recover energy and have a short conversation.

Weather changes atmosphere and available moments without trapping players or cancelling essential progression.

---

## 7. Day and night

A gentle day/night cycle with:
- A long golden hour over La Concha.
- Gradual lighting and sky changes.
- Street lamps turning on.
- Warm bar windows at night.
- Area-specific ambient audio.
- Different crowd patterns across the day.

The clock pauses during:
- Menus.
- Planning.
- Important dialogue.
- Photo mode.
- Accessibility-assisted activities where timing would otherwise create pressure.

Never end the day during an active meal, scene or minigame.

Let the player choose when to finish the evening after a gentle prompt.

---

## 8. The crew

The travelling group is called **"Cobs on Tour"**.

Friends:
- Paulo, player-controlled by default.
- Annette.
- Huw.
- Romy.

Switch the controlled friend with Tab (remappable in M7).

Followers:
- Follow in a loose, natural formation.
- Never stack on top of one another.
- Occasionally investigate nearby points of interest.
- Catch up without blocking the player.
- Recover gracefully if stuck.
- Avoid visible teleportation where possible.

Editable traits in `src/data/crew.ts`:
- Favourite foods.
- Drink preferences.
- Energy tendencies.
- Catchphrases.
- Interests.
- Things that distract them.
- Clothing colours.
- Reaction styles.

Use affectionate, fictional placeholder personalities that are easy to edit. Use first names only. Do not invent sensitive personal details.

---

## 9. Banter, friendship and memory

Write at least 150 short, warm, funny lines across:
- Locations.
- Weather.
- Time of day.
- Food.
- Travel.
- Discoveries.
- Minigames.
- Earlier conversations.
- Memorable trip events.

Banter requirements:
- No repeated authored line within a session.
- Track recently used lines across saves where practical.
- Cooldowns so dialogue never becomes constant noise.
- Never overlap important dialogue.
- Allow comfortable silence once relevant unseen lines are exhausted.
- Readable bubbles plus a dialogue-history panel.

Structured memories:
- Record what happened, where, when and who was involved.
- Use these events for later callbacks.
- Never reference an event that did not happen.
- Example: a joke about Huw ordering three cheesecakes appears only if that event occurred.

Friendship scenes:
- Short optional moments between pairs of friends.
- Sharing an umbrella.
- Comparing favourite dishes.
- A quiet conversation on a bench.
- A sunset photo.
- A late-night rooftop chat.

These enrich the trip without turning friendship into a competitive score.

---

## 10. Needs and group vibe

Each friend has simple hunger, energy and fun values that gently suggest pacing:
- Hungry friends suggest food.
- Tired friends suggest sitting or a quieter activity.
- Bored friends point out something interesting.

Never:
- Lock essential activities because of needs.
- Make friends abandon the player.
- Create a failure spiral.
- Penalise players for taking photos or exploring slowly.

Group Vibe rises through:
- Shared meals.
- Discoveries.
- Sunsets.
- Rest.
- Funny moments.
- Completing optional friend wishes.

High Vibe unlocks bonus scenes:
- An impromptu beach dip.
- A group selfie.
- A spontaneous singalong.
- A late-night conversation.

Keep the meter supportive rather than judgemental.

---

## 11. Opening and five-day trip structure

**Opening (first 90 seconds)**
- The crew arrives by train and walks out onto the promenade at golden hour.
- The first gentle goal: "Find somewhere for pintxos tonight."
- Teach movement, interaction and banter naturally within 90 seconds.
- No text-heavy tutorial screens.

**The trip** lasts five in-game days.

Each morning:
- A hand-drawn-style planning map.
- Each friend offers one optional wish.
- The player can pin up to three ideas.
- Routes are suggested, never mandatory.

Plans are suggestions:
- Changing your mind never causes failure.
- No compulsory daily checklists.
- Important story moments have fallback opportunities.

Each evening:
- Assemble a scrapbook page.
- Summarise discoveries, foods and shared moments.
- The player picks a "moment of the day".
- Optional caption.

Complete one polished playable day before expanding to the full five days.

After the ending, unlock **"One More Day"** for continued exploration with collections preserved.

---

## 12. Food: the emotional heart

Pintxos bars inspired by:
- La Cuchara de San Telmo.
- Gandarias.
- Bar Nestor.
- La Viña.
- Borda Berri.
- Ganbara.

**Content target:** 15 to 20 distinct pintxos and dishes in the Full Release (6 to 8 in the MLR).

Include:
- A limited-slice tortilla encounter inspired by Bar Nestor.
- Burnt Basque cheesecake.
- Mushroom dishes.
- Seasonal pintxos.
- Shared plates.
- Distinct crew reactions.

Let the crew order food to share.

Ratings feel conversational:
- "Romy's favourite."
- "Unexpected hit."
- "Paulo would order another."
- "Worth coming back for."

Alcohol-free options get equally rich reactions and rewards.

Missing a tortilla slice triggers a funny alternate moment and another food option, never a progression failure.

Restaurant-inspired scenes are fictionalised game experiences. Keep gameplay opening times, availability and prices separate from real-world information.

---

## 13. Special tasting-menu evenings

Special set-piece dinners inspired by:
- Arzak.
- Akelarre.
- Martín Berasategui.
- Mugaritz.
- Elkano.

**Content target:** 5 courses per dinner.

Use an original, generic star icon. No Michelin logos or branding.

Do not hard-code star counts. Store any star count as content with `needsReview: true` and include this note in `docs/FACT_CHECK.md`:
**"Verify current star counts before sharing."**

Each dinner includes:
- Course-by-course presentation.
- Floating plate entrances.
- Gentle procedural steam.
- Original stylised food models.
- Crew reactions.
- Optional ingredient guesses.
- Collectible tasting cards.

Allow faster pacing or skipping of repeated presentation animations.

Make these evenings special through atmosphere and character moments rather than expensive visual effects.

---

## 14. Travel is part of the holiday

Travel modes:
- Walking.
- Rental bikes along suitable promenade routes.
- Monte Igueldo funicular.
- Boat to Santa Clara.
- Regional train journeys where geographically appropriate.
- Road travel for destinations requiring onward connections.
- Rental-car coastal drives.

Treat compressed game connections as fictional abstractions. Any real-world transport claim shown to the player follows the fact-check rules in section 22.

Each travel mode needs:
- A short, skippable animated sequence.
- Contextual crew banter.
- Distinct sound and motion.
- Clear arrival feedback.

The coastal drive includes:
- A stylised top-down road sequence.
- Sea views.
- Original procedural music.
- Affectionately terrible crew singing.

Keep travel playful and brief. It must never become repetitive waiting.

---

## 15. Minigames

Every minigame must be:
- Under two minutes.
- Skippable.
- Replayable.
- Easy to understand.
- Forgiving.
- Playable with accessible alternatives.

Minigames:

1. **Pintxos Crawl:** catch the bartender's eye, choose dishes and balance plates.
2. **Txotx!:** position and time a glass under an arc of cider. Splashes are funny, not failures.
3. **Zurriola Surf:** ride a wave with simple timing and gentle steering.
4. **Peine del Viento Photo:** capture a dramatic wave burst.
5. **Tortilla Rush:** join the list and return for a slice. Missing out leads to an alternate scene.
6. **Tasting Menu Guess:** guess a hidden ingredient from playful clues.

Provide:
- Relaxed timing.
- One-button alternatives.
- A practice option.
- Clear retry and exit controls.
- Equivalent core story progression when skipped.

Never require a high score to finish the trip.

---

## 16. Collections

**Sights journal**
- Location polaroids.
- Short facts.
- Discovery dates.
- Personal captions.
- Replayable discovery scenes.

**Pintxo-dex**
- Foods tried.
- Descriptions.
- Crew reactions.
- Favourite dishes.

**Basque phrasebook**
- Kaixo.
- Eskerrik asko.
- Txotx.
- Agur.
- On egin.
- Meanings and usage notes, flagged for review per section 22.
- No invented pronunciation audio.

**Tasting cards**
- Original course illustrations or rendered snapshots.
- Ingredients.
- Dinner memories.

Collections celebrate the journey. No pressure to reach 100%.

---

## 17. Photo mode and scrapbook

Photo mode:
- Free camera within safe scene bounds.
- Hide/show interface.
- Film, golden-hour and black-and-white filters.
- Crew poses: cheers, jump and point at the view.
- Reset-camera button.
- PNG download through the browser.

Browser requirements:
- Never promise silent writes to a local folder.
- Trigger downloads only from a clear user action.
- Keep generated images compatible with canvas export.
- Avoid unnecessary permanent high-resolution rendering buffers.

Scrapbook:
- Evening pages built from actual photos, foods and memories.
- Optional captions and favourite stickers.
- Export individual pages as PNGs.
- Store image blobs separately from lightweight game state.
- Handle storage limits without losing progression.
- Let the user remove stored photos independently of their save.

---

## 18. Ending

On the final night:
- Replay the player's own polaroids.
- Include favourite meals.
- Recall real memorable events.
- Show affectionate crew moments.
- Soft original music.
- End with **"See you next tour."**

Provide fallback images and scenes if the player took no photos or skipped optional activities.

Offer:
- Rewatch montage.
- Return to scrapbook.
- Continue with "One More Day".
- Start a new trip without accidentally overwriting the existing one.

---

## 19. Audio

Original procedural audio:
- Gentle surf.
- Wind.
- Seagulls.
- Market bustle.
- Soft crowd murmur.
- Footsteps.
- Boat and funicular sounds.
- UI feedback.
- Simple melodic ambience.

Crossfade area-specific layers for:
- Beach.
- Old town.
- Hilltop.
- Cider house.
- Special dinners.

Start audio only after a user gesture, such as pressing "Start Trip".

Settings:
- Master volume.
- Music.
- Ambience.
- Effects.
- Mute.

Pause or fade audio when the tab is hidden.

Avoid clipping, sudden volume jumps and excessive repetition.

---

## 20. Accessibility, input and settings

**From M2 onward:**
- Adjustable text size.
- High-contrast interaction prompts.
- Subtitles and dialogue history.
- Reduced motion.
- Optional camera shake, off by default.
- Relaxed minigame timing.
- One-button minigame alternatives.
- Separate audio controls.
- Graphics quality presets.
- Rendering-resolution scale.
- Optional fullscreen, requested through user interaction.
- Sensible default keyboard and controller layouts.

**Deferred to M7:**
- Remappable keyboard controls.
- Controller remapping.
- Basic touch support: on-screen joystick, tap to interact, touch-sized buttons. Full minigame touch support is optional.

Never communicate essential information through colour alone.

Menus stay usable at browser zoom and smaller window sizes.

Reduced motion removes:
- Dramatic camera orbits.
- Camera shake.
- Flashes.
- Exaggerated bounce.
- Unnecessary motion blur.

---

## 21. Browser saves and recovery

Storage:
- IndexedDB for game saves, memories and photo blobs.
- localStorage only for small preferences.

Save:
- Current day and time.
- Player and crew state.
- Discovered locations.
- Collections.
- Completed activities.
- Memories.
- Settings where appropriate.

**From M3 onward:**
- Autosave after discoveries, meals, important scenes and day transitions.
- Keep a previous valid save as a backup.
- Version the save schema from the first save.
- Handle unavailable storage and quota errors visibly.
- Explain that browser saves are local and may disappear if site data is cleared.
- Confirmation before overwriting or deleting a trip.

**Deferred to M7:**
- Separate manual save slots.
- Validation and migration of older save versions.
- Validated JSON export/import of progress (clearly state whether photos are excluded; export photos separately if needed).

Recovery action available at all times:
**"Return to the promenade."**
This safely restores the crew without resetting progress.

---

## 22. Data-driven content and fact checking

All editable content lives in typed tables under `src/data/`:
- Locations.
- Foods.
- Restaurants.
- Crew traits.
- Banter.
- Phrases.
- Encounters.
- Minigame tuning.
- Day-trip unlocks.
- Accessibility timing values.

**Fact-check fields.** Every entry that shows a real-world fact to the player (history, culture, phrase meanings, restaurant details, transport) includes:
- `source: string` (where the claim came from, or "unsourced").
- `needsReview: boolean`, default `true`.

Generate and keep updated `docs/FACT_CHECK.md` listing every entry with `needsReview: true`, its text and its source, so a human can verify it. Never describe content as verified unless a human has set `needsReview: false`.

Validate data during development and production build. Check:
- Unique IDs.
- Valid references.
- Required text.
- Valid coordinates.
- Valid unlock conditions.
- Missing fallback content.
- Impossible progression dependencies.

Show clear development errors and a friendly production error screen if startup cannot continue.

Document in `docs/CONTENT_GUIDE.md` how to add:
- A location.
- A food.
- A banter line.
- A friend preference.
- A minigame configuration.

---

## 23. Performance and robustness

Target smooth 60 fps on a documented representative desktop device. Treat this as a measured target, not a guarantee.

Use:
- Instancing for repeated buildings, trees and crowds.
- Shared geometry and materials.
- Limited shadow-casting lights.
- Capped pixel ratio.
- Adjustable shadow quality.
- Lower crowd density on lower presets.
- Lazy loading for day-trip zones and minigames.
- Bounded particles and dialogue bubbles.
- Efficient collision and follower navigation.

Avoid:
- Unnecessary allocations inside the frame loop.
- Rebuilding unchanged UI every frame.
- Expensive full-screen effects on low settings.
- Loading optional zones before the first playable scene.

Development-only performance overlay:
- Frame time.
- Draw calls.
- Triangle count.
- Active scene objects.

Handle:
- Window resizing.
- Display scaling changes.
- Tab switching.
- Lost input focus.
- Unsupported graphics capabilities.
- WebGL context loss with a recovery message.

Loading progress reflects actual loading work, not an artificial timer.

---

## 24. GitHub Pages deployment

The game must run at either:
- `https://<username>.github.io/<repository>/`
- A GitHub Pages root site or custom domain.

Requirements:
- Configure Vite's base path for the deployment target (read from an env var).
- Keep asset URLs base-path aware.
- Use imported assets or `import.meta.env.BASE_URL` where appropriate.
- No hard-coded root-relative paths.
- The game has a single entry point with no server-dependent routes. The trip planner (section 29) is a second static page at `planner/`, built by the same Vite build.
- If URL navigation is needed, use hash-based routing.
- Reloading the deployed game must not produce a 404.
- All required runtime files are included in `dist/`.
- No source maps in production builds.

GitHub Actions workflow:
1. Check out the repository.
2. Set up the current active LTS version of Node.js.
3. Install dependencies with `npm ci`.
4. Run type checks and automated tests.
5. Build the production site.
6. Upload the Pages artifact.
7. Deploy through GitHub Pages.

Use current official GitHub Pages actions, pinned to versions, with only the permissions they require (`contents: read`, `pages: write`, `id-token: write`).

Document in the README:
- Enabling GitHub Pages with GitHub Actions (Settings, Pages, Source: GitHub Actions).
- Configuring the repository base path.
- Running locally.
- Previewing the production build.
- Deploying.
- Troubleshooting a blank page or missing assets.

No secrets or API keys required for the game to run.

No service worker initially. Consider offline support only after deployment and update behaviour are reliable.

---

## 25. Security and publishing checks

Run before **every** push or public deployment, and report the results:
- No secrets, tokens, keys or `.env` files in code or git history. `.gitignore` covers `node_modules`, `dist`, `.env*` and OS junk files.
- `npm audit` run; high and critical issues fixed or documented.
- Dependabot alerts and version updates enabled via `.github/dependabot.yml`.
- No private information in content: first names only, no surnames, photos, addresses, dates or contact details of real people.
- All music and visual assets are original or appropriately licensed.
- Imported save files are validated as untrusted data.
- Player captions rendered safely as text. No unsafe HTML insertion or executable imported content.
- Content-Security-Policy applied via a `<meta>` tag (Pages cannot set headers): `default-src 'self'`, no `'unsafe-eval'`, no third-party scripts. Note: meta CSP cannot use `frame-ancestors`, so do not claim clickjacking protection.
- No analytics, trackers or external network requests.
- Production builds exclude development tools, debug overlays and debug content.
- Production build tested under a repository-style subpath.
- "Enforce HTTPS" enabled in Pages settings and branch protection on `main` recommended in the README.

Never claim an audit, test or deployment succeeded unless it was actually run and its result verified.

Preparing a deployment workflow does not mean the game is published. Clearly distinguish a local build from a live deployment.

---

## 26. Milestones

Build in this order. After each milestone: run the game, fix issues, **commit with a clear message**, and give a short progress summary before continuing.

**M1: Beautiful playable foundation**
- Vite, TypeScript and three.js setup.
- La Concha and a small Parte Vieja area.
- One controllable character.
- Polished movement and camera.
- Collision.
- One meaningful discovery interaction.
- Basic title screen and controls.
- Production build with GitHub Pages base-path support.

**M2: Friends and atmosphere**
- Four switchable friends.
- Natural following.
- Contextual banter.
- Vibe and gentle needs.
- Day/night cycle.
- Basic procedural audio.
- Accessibility foundations (section 20, "From M2 onward").

**M3: One complete holiday day (quality gate)**
- The opening arrival sequence.
- Morning planning.
- Exploration.
- A shared food experience.
- One playable minigame.
- One remembered event and a later callback.
- Evening scrapbook.
- Save and resume (section 21, "From M3 onward").

Polish this complete loop before expanding the game.

**M4: City discoveries and food**
- Remaining city locations.
- Discovery scenes.
- Sights journal.
- Pintxo-dex.
- Pintxos Crawl and Txotx.
- Small encounters and friendship scenes.

**MLR checkpoint:** add a short ending montage from real memories, deploy to GitHub Pages, run the full security checklist, and report. The MLR must feel finished.

**M5: Five-day trip and regional travel**
- Full five-day structure.
- Special tasting-menu evenings.
- Travel sequences.
- Day-trip zones.
- Expanded memories and contextual dialogue.

**M6: Photos, activities and ending**
- Remaining minigames.
- Photo mode and downloads.
- Phrasebook.
- Tasting cards.
- Full personalised ending montage.
- "One More Day" mode.

**M7: Release polish**
- Performance profiling.
- Audio balance.
- Control remapping and basic touch support.
- Manual save slots, save migration and export/import.
- Controller and accessibility checks.
- Browser compatibility checks.
- README, `CONTENT_GUIDE.md` and `FACT_CHECK.md` up to date.
- Final production verification and deployment.

---

## 27. Acceptance criteria

The Full Release lets a player:
- Start from a GitHub Pages URL.
- Understand the controls within the opening.
- Walk around smoothly.
- Explore with all four friends.
- Discover locations.
- Share meals.
- Play or skip minigames.
- Experience a complete five-day trip.
- Save and resume.
- Download a photo.
- Review their scrapbook.
- Watch an ending based on their actual memories.
- Continue exploring afterward.

Every visible button must work. Remove or clearly label unfinished features during development.

Test important behaviour:
- Movement consistency at different rendering frame rates (Vitest).
- Follower recovery.
- Pause and resume.
- Save round trips and invalid imports.
- Day progression.
- Minigame skipping.
- Memory callbacks.
- Data validation.
- Repository-subpath asset loading (Playwright).

Use Playwright browser smoke tests for the playable experience where tooling permits.

Report what was tested, what remains incomplete and any known limitations honestly.

---

## 28. Working instructions

Start by:
1. Creating `CLAUDE.md` with the core rules: feel over features, re-read the relevant spec section before each milestone, never claim checks passed unless run, commit after each milestone, run the section 25 security checklist before any push.
2. Briefly proposing the architecture.
3. Listing the files required for M1.
4. Implementing M1.
5. Running available checks and the playable build.
6. Reporting the result, then proceeding milestone by milestone.

Make reasonable implementation decisions without stopping for routine approval.

If an existing project is present, inspect it first, preserve working functionality and improve it incrementally.

Do not attempt to implement the entire scope in one unverified pass.

Above all: **make walking along La Concha with these four friends feel delightful before adding more systems.**

---

## 29. Trip planner (companion page)

A second page of the same site, at `planner/`, for planning a real visit. It is not part of the game loop and shares no save data with it.

- **Reuses, never duplicates.** Places come from `src/data/locations.ts` and `src/data/restaurants.ts` through the small table in `src/data/planner.ts` (which places are plannable, their filter groups, the headline places, and camera shots where the game has none). The 3D world is the game's own diorama, built by the same `src/world` modules, without the crew or gameplay.
- **Opening film.** About 31 seconds and deliberately dramatic: a cold open in the dark before dawn, nine shots (a skim over the water, the promenade, the combs, a plunge straight down onto the bay, Urgull, the old town at dusk, the Kursaal at night) cut with flashes, dips and striped wipes, a title whose letters drop in, a cast card crediting the four friends by first name (from `src/data/crew.ts`), numbered lower thirds, a racing clock, and a pull-back in which a whole day spins past while a beacon ignites over every place. It can always be skipped (button or Escape) and replayed. With reduced motion it is replaced by a still title card.
- **Simple to navigate.** A small sticky header with big tabs and one section on screen at a time: **Places** and **My plan**, with the 3D bay as the map beside them. On narrow screens the **Map** is a third tab and fills the screen below the header. Its look is sand, paper cards with hard shadows, and condensed uppercase headings. Fonts are self-hosted open-licence files (Big Shoulders Display, Instrument Sans, Newsreader, all OFL), never fetched from a CDN.
- **Selecting places.** Every place has a tile in Places, with a small picture taken from the 3D world at start-up, and a marker on the bay. Choosing one flies the camera to it and shows its note on the map (on a phone this switches to the Map tab). Headline places (`major: true`) are starred, always labelled on wide screens, and have taller gold beacons.
- **Planning.** One to seven days. Places has a "day to add to" picker and one **+ Add** button per tile; a place is planned on one day at a time. My plan shows every day with plain buttons (up, down, move to day, remove) and a note per day. There is no drag and drop. The active day draws a route line through its stops, and "Play" flies them in order. Shortening the trip never deletes stops.
- **Mascot.** A small clam, drawn for this page, reacts to changes with one short line. The lines are pure functions of the plan (`src/planner/cobba.ts`) and are also announced to screen readers.
- **Saving and sharing.** The plan lives in `localStorage` under its own key and is parsed as untrusted data. "Copy share link" encodes the plan in the URL hash (nothing is uploaded); a plan opened from a link is validated the same way, wins over the saved one, and is not saved until the viewer edits it. The plan can be printed.
- **Honesty.** Bars keep their made-up names and say which real places inspired them. Place notes stay `needsReview: true` until a human checks them, and the planner says so.
- **Same rules as the game.** No network requests, no inline styles or HTML insertion (the production CSP applies to this page too), keyboard access to every control, and the same Pages base-path handling.

---

## 30. France and the Channel Islands trip page (companion page)

A third page of the same site, at `france/`, for planning a real road trip. It shares no save data with the game or the Donostia planner.

- **Content.** `src/data/france.ts` holds nine stops in travelling order (Bordeaux, La Rochelle, Vannes, Le Palais on Belle-Île, Dinan, Saint-Malo, Mont Saint-Michel, Jersey, Guernsey) taken from a shared list of key destinations, each with added points of interest, and a suggested ten-day plan. Three list entries that are sights rather than towns appear as marked points of interest. Every claim carries a source and `needsReview: true`.
- **Map.** A hand-drawn sketch of the coast as longitude and latitude points (`src/france/geo.ts`), rendered as SVG. No map tiles and no network requests. Numbered pins open a stop and zoom the map; ferry legs are dashed. It is a picture to plan against, not a chart.
- **Simple to navigate.** The same look and tab pattern as the Donostia planner: **Route** and **My plan**, with the map beside them, and **Map** as a third tab on narrow screens.
- **Planning.** One to fourteen days, reusing the plan logic in `src/planner/plan.ts`. A new visitor starts from the suggested plan; it can be edited, cleared or restored. Days are titled after the stops they touch.
- **Saving and sharing.** Its own `localStorage` key, parsed as untrusted data, plus the same share-link and print behaviour as the Donostia planner.
- **Honesty.** Distances are straight lines and say so. The page reminds travellers that the Channel Islands are outside France and the EU and that ferries and tides must be checked. No surnames or other private details from the shared list are stored.
- **Same rules as the game.** No inline styles or HTML insertion, keyboard access to every control, and the same Pages base-path handling.

---

## 31. Landing page: the advert film for the whole trip

The site's landing page, at its root, advertises the 2027 trip's three legs: Spain (Donostia), France (Bordeaux to Mont Saint-Michel) and the Channel Islands (Jersey and Guernsey). It keeps no save data. The game itself is served at `play/`, and the film's "Play the game" link leads there.

- **Content.** `src/data/tour.ts` names the three legs and points at existing content by id: sights from `src/data/locations.ts`, stops from `src/data/france.ts`, and the chapters of the shared list in `src/data/tripList.ts`. It states no facts of its own. Each leg shows the first ten of its listed places by name and links to the list page for the rest.
- **Film.** About 31 seconds in five scenes: a 2027 title card, Donostia's bay with the listed bars on a ticker, the France route drawing itself stop by stop on the France page's sketch map, a ferry crossing to Jersey and Guernsey, and the three legs side by side with the four friends' first names (from `src/data/crew.ts`). Scenes are cut with striped wipes in each leg's colour. The look is a lit poster: gradients for sky, sea and light, scenery in layers that drift at different speeds, a vignette, and small seeded particles (stars, gulls, sparkles on the water, confetti) that are identical on every visit. Every frame is a pure function of time (`src/tour/timeline.ts`), drawn as one SVG through attributes only, so it can be paused, replayed and scrubbed with a slider. It has no sound. It starts by itself; with reduced motion it waits on its last frame as a poster until Play is pressed. A short transcript sits below it.
- **Pick your coast.** Three large buttons, one leg on screen at a time: the plan for that leg in a line, tiles for its sights or stops with their existing notes, and links into the game, the Donostia planner or the France planner. "Share this leg" makes a `#leg=` link; the hash is read as untrusted data and anything unknown is ignored.
- **Honesty.** Notes are the same `needsReview` text as elsewhere and the page says so. No surnames or other private details from the shared list are stored.
- **Same rules as the game.** No network requests, no inline styles or HTML insertion, keyboard access to every control, and the same Pages base-path handling.

---

## 32. The list (companion page)

A fifth page of the same site, at `list/`: every place on the shared list the 2027 trip is built from, on one sketch map.

- **Content.** `src/data/tripList.ts` holds each place once: its name as written on the list, a chapter, a type (eat, wine, town, sight, stay), the town it is near, approximate coordinates, and the list's own tip where it has one. There are five chapters in travelling order (Basque Spain, La Rioja and Cantabria, French Basque Country, Bordeaux to Brittany, Channel Islands); each belongs to one leg of the advert page. A place whose location the list does not make clear has no coordinates and says so.
- **Tips are opinions, not facts.** A tip is a friend's note, tidied for spelling and language, and labelled "Tip from the list". It carries no `source` because it is not a checked claim, and the page says tips, opening times and pins are unverified. Claims that would need checking (awards, for example) are left out. No names of the people who wrote the tips are stored.
- **Map.** The France page's sketch carried on south to La Rioja (`src/list/coast.ts`), as SVG, with a pin per place in its chapter's colour. No map tiles and no network requests. Choosing a chapter or a place zooms the map; pins and names keep their size on screen. Pins can be chosen with the keyboard.
- **Finding places.** A search box (name, town or tip; case, accents and punctuation ignored), chapter buttons, a type filter and a "my shortlist" toggle work together, and "Reset filters" clears them all. On a phone the filters come before the map. Choosing a pin opens its chapter and scrolls to its card; "Show on map" on a card does the reverse.
- **Cards stay quiet.** One heart and one "Show on map" link per card, a dot in the chapter's colour, and no coloured side stripes. Every control is at least 44 px, has hover, pressed and focus states, and a skip link jumps to the places.
- **Colour.** Each chapter has one colour, used the same way everywhere: its tile fills with it when chosen, its cards' tags wear it and warm to it under the pointer, its pins and the beat around the chosen pin use it, and the spotlight's frame and progress bar take the colour of the place on show. The header is a slow sunset gradient in the five chapter colours. Text on a chapter colour keeps readable contrast.
- **Map and cards talk to each other.** Pointing at or focusing a pin lights its card and shows its name; pointing at a card lights its pin. Nothing is filtered or scrolled by hovering. Pins land south to north when the page opens, and one ring beats around the chosen pin.
- **Small helpers.** "Surprise me" opens one of the places now showing at random (not seeded: it changes nothing that is saved). The "/" key moves to the search box. Cards step in as they scroll into view, once per set of places; a heart bursts once when given.
- **Shortlist.** Hearts add places to a shortlist kept in `localStorage` under its own key and parsed as untrusted data. "Copy share link" encodes it in the URL hash (nothing is uploaded); a shortlist opened from a link is validated the same way, wins over the saved one, and is not saved until the viewer changes it. Clearing asks first. `#chapter=` links open on a chapter.
- **Same rules as the game.** No inline styles or HTML insertion, keyboard access to every control, and the same Pages base-path handling.

---

## 33. Highlights and photographs

The best places on the list are picked out as highlights, each with one real photograph. They appear on the list page and the advert page.

- **Content.** `src/data/highlights.ts` names each highlight by its place id, with one line for the spotlight and one photograph. Every chapter has at least one highlight, and a highlight must have a pin on the map.
- **Photographs are real, licensed and bundled.** This is the one exception to "assets are procedural or original": photographs come from Wikimedia Commons under CC0, public domain, CC BY or CC BY-SA, as section 25 allows for appropriately licensed assets. Each is resized, cropped, stripped of metadata and stored under `src/assets/highlights/` (a spotlight copy at most 960 px wide and a 360 px copy for cards). Nothing is fetched from Commons, or anywhere else, at runtime.
- **A photograph must match its place.** Before a photograph is added it is looked at, and checked against its Commons title and description, to confirm it shows the named place and not a namesake. `shows` records what is in the picture and is its text alternative. Pictures centred on an identifiable private person, especially a child, are not used. A place with no confirmed photograph is not a highlight.
- **Credit.** Author and licence sit on every photograph, linking to its Commons page; a "Photo credits" list in the list page's footer names them all with licence links and says the pictures were resized and cropped. These links are plain links the visitor may follow; the page itself requests nothing from them.
- **Spotlight (list page).** A slideshow above the map: the photograph with a slow camera move, the place's name, chapter and line, and "Find it on the map", which opens the place's chapter, card and pin. Each new photograph wipes in over the last one (four wipes taken in turn) and the name rises word by word. A sideways swipe or drag turns the page. It advances every 6.5 seconds with a progress bar, and stops for a pointer over it, keyboard focus inside it, a hidden tab, or Pause. With reduced motion it does not advance or move by itself. Previous and next buttons, arrow keys and a strip of small pictures choose a highlight directly. Only the photograph on screen and the next one are loaded.
- **On the list.** Highlight cards take a full row, with the photograph beside the words where there is room. They carry their photograph and a "Highlight" mark, pins get a gold halo, and a "Highlights" filter works with the chapter and type filters. Cards step in when the set of places changes. `#place=` links open on a place; the hash is untrusted and unknown ids are ignored.
- **On the advert page.** Each leg shows "Best of this coast": its highlights as photographs that link to the place on the list page.
- **Honesty.** What a photograph shows is a claim like any other: it is listed in `docs/FACT_CHECK.md` with its Commons page as source and `needsReview: true`.
- **Weight.** Photographs load lazily and are not part of the initial download.
