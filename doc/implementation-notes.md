# Radio Waves — Implementation Notes

The [model](model.md) describes the displayed fields and the receiver's response.

## Architecture

`RadioWavesModel` owns both antennas, the driving strategies, display choices and
clock. `Electron` records the driven source. `EmfSensingElectron` reads that history.
`RadioWavesScreenView` connects the transmitter drag, `FieldLatticeNode` and two
`ElectronPositionPlotNode` traces. The receiver has no drag callback.

## Key design decisions

- Each 30 ms wall-clock slice advances 0.375 model seconds, with at most five slices
  accumulated. `advanceOneFrame()` updates transmitter, then receiver, then emits
  `steppedEmitter`. Both plots sample this event even while hidden. `stepOnce()`
  runs the same sequence. Reset All clears the two traces separately from the model.
- The 2,000 history slots are distance bins. `recordPosition` shifts position,
  acceleration, maximum acceleration and mode from high indices down by copying
  each older value to an index six places higher. It repeats the new position in
  the front six slots and interpolates scaled acceleration toward the previous front.
  Dynamic sampling clamps the index at the far end and rejects the exact rest origin.
- `SinusoidalMovementStrategy` accumulates phase, so a frequency edit applies at once
  and is continuous, including to and from zero. An amplitude edit stays pending until a
  rest crossing. When the old amplitude is zero every step looks like a crossing, so the
  phase restarts at zero. Switching strategies drops a pending edit. Returning to manual
  seeds the target with the current position.
- `moveToNewPosition` clamps a drag to the rod and sets the displayed position at once, as
  well as the manual target, so moves that arrive between steps or while paused add up.
  The history still records one sample per step, so a paused drag radiates on the next step.
- `?showPositionPlots=true` changes the default from false. The model copies the
  preference at construction, whenever it changes and on reset. The on-screen checkbox
  controls current visibility and does not write back to the preference.

## Sampling and drawing

The receiving rod and its electron are 625 units right of the source. `getPositionAt`,
`isOscillationAt` and `getDynamicFieldAt` all index the history by distance from the
transmitter's **rest** position, so the receiver stays in step with the wave drawn at its
antenna. `EmfSensingElectron` replays the source when `isOscillationAt` is true and
otherwise integrates `getDynamicFieldAt`. Both field methods return the **force on an
electron**, and the view negates it for the electric field.

`FieldControlPanel` selects and locks Full Field for Static. Returning to Radiated
unlocks the group. `drawCurveSide` plots signed magnitude, while the arrow routines
also multiply by the selected sense. Field repaint is linked to transmitter position
and display changes, while propagation continues on every model step.

## Accessibility

Starting a drag selects Manual. The transmitter's keyboard drag is vertical, with
Shift for slower motion. The view announces field-mode changes, plot visibility, the
electron's position when a drag ends, and a signal reaching the receiver at rest
(`EmfSensingElectron.responseProperty`). The current details combine play state,
transmitter, receiver and field settings. `ElectronPositionDescriber` words the positions
by region, so the details do not change on every step.

## Testing

`tests/radio-waves/model/Electron.test.ts` checks dragging, field direction, travel time,
falloff and slider changes. `EmfSensingElectron.test.ts` checks the receiver's pulse and
oscillation responses, and `tests/radio-waves/view/descriptions.test.ts` the live details.
`tests/radio-waves/model/SinusoidalMovementStrategy.test.ts` checks quarter and full
periods, velocity scaling and reset. `tests/radio-waves/model/RadioWavesModel.test.ts`
checks switching modes with pending edits, starting with current controls, reset and the
position-plot preference.
For a visual regression, send one manual pulse, hold the source still and reveal
the plots. Compare the outgoing display with the delayed trace, then toggle the
arrow sense without changing the motion.
