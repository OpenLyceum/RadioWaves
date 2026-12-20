# Radio Waves — Implementation Notes

The [model](model.md) distinguishes the displayed fields from the receiver's position replay.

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
- During oscillation, pending frequency and amplitude edits apply after recording.
  A nonzero new frequency rescales running time to preserve phase. Amplitude waits
  for a rest crossing. Switching strategies drops pending edits. Returning to manual
  seeds the target with the current position.
- `?showPositionPlots=true` changes the default from false. The model copies the
  preference at construction and reset. The on-screen checkbox controls current
  visibility independently.

## Sampling and drawing

The receiving rod is 625 units right of the source. The receiver's original sampling
point is 680 units right. `Antenna.constrainPosition` clamps a copy for display.
`getPositionAt(location)` uses the distance from the retained sampling point to
the **current** transmitter, while `getDynamicFieldAt` measures from its **rest**
position. `isFieldOff` scans a prefix of acceleration history using the constrained
receiver's absolute x coordinate. These are three different lookups.

`FieldControlPanel` selects and locks Full Field for Static. Returning to Radiated
unlocks the group. `drawCurveSide` plots signed magnitude, while the arrow routines
also multiply by the selected sense. Field repaint is linked to transmitter position
and display changes, while propagation continues on every model step.

## Accessibility

Starting a drag selects Manual. The transmitter's keyboard drag is vertical, with
Shift for slower motion. The view announces field-mode changes and plot visibility.

## Testing

`tests/radio-waves/model/SinusoidalMovementStrategy.test.ts` checks quarter and full
periods, velocity scaling and reset. `tests/radio-waves/model/RadioWavesModel.test.ts`
checks switching modes with pending edits and starting with current controls.
For a visual regression, send one manual pulse, hold the source still and reveal
the plots. Compare the outgoing display with the delayed trace, then toggle the
arrow sense without changing the motion.
