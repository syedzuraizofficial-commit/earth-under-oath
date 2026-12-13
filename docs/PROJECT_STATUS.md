# Project Status

Last updated: December 13, 2026

## Implemented prototype

The project has a working 3D tribunal prototype built with TypeScript, Vite, and Babylon.js.

The tribunal experience includes keyboard and mouse interaction. The documented controls for the current prototype are:

- **E / Space / click:** continue
- **Enter:** skip
- **B:** run benchmark
- **L twice, then B:** load and benchmark level 2

These controls describe the current local prototype and should be rechecked against the published build when source files are added.

## Recorded performance test

A local benchmark was recorded on December 4, 2026:

- Resolution: 1280 × 635
- Graphics setting: low
- Average frame rate: 60.0 FPS
- Test duration: approximately 14 seconds
- Hardware: Intel HD Graphics 4600
- Reported worst frame time: 17.3 ms
- Maximum draw calls: 71
- Visible triangles: 35,676

This is a single-machine benchmark and should not be treated as a cross-device performance guarantee.

## Current repository limitation

The GitHub repository was initially empty. It currently contains documentation and ignore rules only. The complete application source, package manifest, lockfile, assets, and runnable build have not yet been uploaded to this repository.

## Next publication steps

1. Review the local project directory.
2. Exclude dependencies, generated output, secrets, credentials, and private files.
3. Check third-party asset licenses and attribution.
4. Add the source code and package metadata.
5. Verify the documented install, build, and run commands against the actual package scripts.
6. Add screenshots and, when available, a public demo URL.
