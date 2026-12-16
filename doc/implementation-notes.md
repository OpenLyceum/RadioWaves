# Implementation Notes - Radio Waves

Developer-facing notes on the architecture. The physics itself is documented for educators in
[model.md](./model.md).

## Architecture Overview

Radio Waves is a single-screen SceneryStack simulation, a port of PhET's *Radio Waves &
Electromagnetic Fields* (rebuilt from the legacy PIXI.js + Backbone HTML5 sim).

```
src/
  main.ts, brand.ts, splash.ts, assert.ts, init.ts
  RadioWavesColors.ts, RadioWavesConstants.ts, RadioWavesNamespace.ts
  common/
    TimeModel.ts, RadioWavesButtonOptions.ts
  i18n/StringManager.ts, strings_*.json
  preferences/
    RadioWavesPreferencesModel.ts, RadioWavesPreferencesNode.ts, radioWavesQueryParameters.ts
  radio-waves/
    RadioWavesScreen.ts
    model/
      RadioWavesModel.ts              TModel: two electrons, step loop, display Properties
      Electron.ts                     transmitting source + retarded field history
      ElectronPosition.ts             position history samples
      EmfSensingElectron.ts           receiver driven by retarded source state
      Antenna.ts                      segment constraint for electron motion
      MovementStrategy.ts             Manual vs Sinusoidal drive
    view/
      RadioWavesScreenView.ts         layout, play/step, mvt
      FieldLatticeNode.ts             curve / curve+vectors / full grid / none
      AntennaNode.ts, ElectronNode.ts
      ElectronPositionPlotNode.ts     oscilloscope traces
      FieldControlPanel.ts, TransmitterMovementPanel.ts
      BackgroundSceneNode.ts, LegendNode.ts
      RadioWavesScreenSummaryContent.ts, RadioWavesKeyboardHelpContent.ts
```

Data flows Model → View through AXON `Property` objects; `RadioWavesModel.steppedEmitter` gives
views a fixed cadence decoupled from variable frame dt.

## Key design decisions

- **Hollywood physics — preserve tuning.** `Electron.getDynamicFieldAt`, history shift rate
  (`STEP_SIZE = floor(SPEED_OF_LIGHT)`), `FIELD_SCALE_B`, static scaling, and the receiver's
  `EMF_SINUSOIDAL_SCALE` (0.4) are verbatim port constants. Changing them breaks visual parity
  with the original; they are not SI-derived.
- **Retarded history buffers.** `Electron` maintains `positionHistory`, `accelerationHistory`, and
  `movementStrategyHistory` arrays of length `RETARDED_FIELD_LENGTH` (2000). Each fixed slice
  shifts indices by `STEP_SIZE` model units ≈ one propagation step per frame.
- **Fixed timestep accumulator.** Wall-clock `FRAME_DURATION` = 0.03 s per slice; each slice
  advances `DT_PER_FRAME` = 0.375 model-seconds. `MAX_CATCHUP_STEPS` = 5. Step button calls
  `advanceOneFrame()` / `stepOnce()` regardless of play state.
- **Two electrons, two roles.** Transmitter: `Electron` + optional `Antenna` constraint +
  `MovementStrategy`. Receiver: `EmfSensingElectron` pinned to rest each step, then displaced by
  retarded source position if `isFieldOff(x)` is false.
- **Field query API.** Views and receiver call `getStaticFieldAt`, `getDynamicFieldAt`,
  `getAccelerationAt`, `getPositionAt` — all indexed by distance from the source origin
  (`startPosition`), not always the instantaneous electron position (original quirk).
- **Decorative canvas carve-out.** `BackgroundSceneNode` paints sky/sun via Canvas 2D gradients
  with raw hex/rgba strings — not `ProfileColorProperty`s (procedural backdrop).
- **Root constants.** `src/RadioWavesConstants.ts` holds propagation, fixed-timestep, and world
  geometry constants (`Electron.ts` retains the original field-tuning fudge factors).
- **Preferences and query parameters.** `RadioWavesPreferencesModel` and `RadioWavesPreferencesNode`
  expose the *Show position plots* preference in Preferences → Simulation, initialized from
  `?showPositionPlots` in `src/preferences/radioWavesQueryParameters.ts`.

## View components

- **RadioWavesScreenView** — `ModelViewTransform2.createSinglePointScaleMapping` from
  `SIMULATION_ORIGIN`; play/pause/step; control column.
- **FieldLatticeNode** — samples `RadioWavesModel` field API per `fieldDisplayTypeProperty`,
  `fieldDisplayedProperty` (radiated/static), `fieldSenseProperty` (force vs E-field).
- **ElectronPositionPlotNode** — rolling position history for both electrons.
- **TransmitterMovementPanel** — manual vs oscillate, frequency, amplitude sliders.
- **FieldControlPanel** — display mode toggles.
- **BackgroundSceneNode**, **LegendNode** — scene art and key.

## Disposal conventions

Single-screen, screen-lifetime nodes. No dynamic particle array. `tests/memory-leak.test.ts` checks
WeakRef/GC collection after `dispose()` for `TimeModel`, `FieldLatticeNode`, and
`ElectronPositionPlotNode`, plus create/drop cycles for `SinusoidalMovementStrategy`.

## Testing

Requires Node 26 (`engines.node` and `devEngines.runtime`). `npm test` runs Vitest:

- `tests/radio-waves/model/RadioWavesModel.test.ts` — model state, stepping, and reset behavior
- `tests/radio-waves/model/SinusoidalMovementStrategy.test.ts` — quarter-period offset, reset,
  full-period return
- `tests/memory-leak.test.ts` — WeakRef/GC disposal regression suite
- `tests/fuzz/fuzz.spec.ts` (`npm run test:fuzz`) — Playwright fuzz smoke
- `tests/soak/` (`npm run test:soak`) — headless and browser memory-leak soaks
- `tests/*.node-test.ts` (`npm run test:architecture`) — dependency-cruiser and Biome plugin rules

CI gate: `npm run lint && npm run check && npm run check:architecture && npm run check:unused && npm run build && npm test`.

## Multi-screen simulations

Single-screen. To add screens, follow [SceneryStackTemplate `doc/multi-screen.md`](https://github.com/OpenLyceum/SceneryStackTemplate/blob/main/doc/multi-screen.md).
