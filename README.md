# Heliconia sunlight study

Static Three.js application for exploring the two residential blocks in the supplied architectural plans. See [model assumptions](ASSUMPTIONS.md) before interpreting shadows. The map pin and alignment remain unverified.

## Running the study

Use Node 22.12+ or Node 24. Run `npm ci`, then `npm run dev` for development. Use `npm test` to check solar geometry, openings and occlusion. Run `npm run build` for production. Host the complete `dist/` directory on a static server or use the self-contained `dist/Heliconia.html` in a WebGL 2 browser. The two forms require no API keys, network assets or server-side calculations.

For a Cloud preview, run `npm run preview` after building. This starts Python's static HTTP server on port 3000. Configure the same port under HTTP Previews. Restart the server after the Cloud machine stops.

## Comparing flats

1. Open Model notes and enter verified coordinates, plan alignment and road bearing if available. The alignment is the clockwise bearing of the drawing's upward axis. The values apply to the current page session.
2. Choose the date and scrub the time in IST. Use Space to play and the left and right arrow keys to step five minutes outside form fields.
3. Click a block tag or open Flat inspector. Choose the level and stack. On a phone, tap the upper left control to reopen the sheet. Use View model to close it.
4. Compare gold point labels and sunlit floor patches. Each label represents only one sample location. Turn off Room samples to examine corners. Eye-level view allows dragging to look around the living room.
5. Switch to Lite shadows for slower devices. Orbit with one finger and zoom or pan with two fingers.

The solar calculations are in solar.js, the dimensioned shells and ray tests in plans.js, and rendering and navigation in scene.js.
