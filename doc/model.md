# Radio Waves — Model

See the [implementation notes](implementation-notes.md) for the history buffers, timing and display conventions.

## Overview

The screen opens in manual mode with playback running. Move the transmitting electron
vertically or switch to oscillation. The radiated curve and arrows initially show the
force convention for an electron. Compare the delayed receiving motion with the source
on the optional position plots. Both plots use the same vertical scale.

## Quantities and units

The 1,000 × 700 model rectangle uses scaled distances, with y increasing downward.
The transmitter rests at (108, 345). Its rod extends 100 units above and 250 below rest.

| Quantity | Range or setting |
|---|---|
| Frequency control | 0–200, initially 100. Divide by 5,000 for cycles per model second |
| Amplitude A | 0–100 distance units, initially 50 |
| One step | 0.375 model seconds |
| Propagation | 6 distance units per step, equivalent to 16 per model second |

## Source and propagation

In oscillation mode the vertical displacement is A sin(2πft). Its acceleration is
−(2πf)² A sin(2πft). A frequency change keeps the phase, so at zero frequency the
electron holds its displacement. An amplitude change waits for the next rest crossing,
and an amplitude raised from zero starts from rest. Manual motion instead uses differences of successive y samples
over a ten-sample history, median filters the first differences over three entries,
then averages second differences. This gives a smoothed signal in step units.

For a point at distance d from the **rest** position, the radiated display looks up a
past acceleration and position at the integer distance index ⌊d⌋. For steady
oscillation the delay is approximately d/16 model seconds. The vector is perpendicular
to the line from the sampled past position to the observation point. For a source charge
q the radiated electric field points along −q a⊥, where a⊥ is the delayed acceleration
across the line of sight. For an electron the electric field therefore points along a⊥ and
the force on a second electron points along −a⊥. The original simulation drew both arrows
the other way round. The magnitude is

```text
1000 |a_delayed| · (|x − x_rest| / d) / √d
```

The angular factor suppresses radiation along the antenna. Static mode uses the
**current** position instead, with magnitude 50,000/r² at nonzero separation r. The force
on an electron points away from the source electron and the electric field toward it.
It selects the full arrow grid. Radiated mode also offers a curve along the rest
height, a curve with vertical arrows, or no field display. Switching from force to
electric field reverses the arrows and changes the curve colour. The curve itself
keeps the force sign.

## Receiving antenna

The receiver responds to the signal emitted d/16 model seconds earlier, where d = 625 is
the distance between the antennas. It moves within its own rod in one of two ways.

- **Oscillation arriving:** the displacement is −0.4 times the delayed transmitter
  displacement. The minus sign follows from the force: it is opposite to the source's
  acceleration, and a sinusoidal displacement is opposite to its own acceleration.
- **Any other signal:** the receiver integrates the displayed radiated force, scaled by
  0.01 per step², with a critically damped return to rest at a rate of 0.03 per step. A
  single manual pulse gives one smooth movement, first opposite to the source's, which
  dies away over a few seconds.

Position and speed carry over when one kind of signal follows the other. Hiding the field
or choosing static mode leaves reception unchanged.

## Simplifications and assumptions

The finite history, off-axis factor and inverse-square-root attenuation are chosen
for visibility. The schematic omits magnetic fields, absorption, circuit response
and feedback from the receiver. The receiver's return to rest stands in for the circuit
that a real antenna electron belongs to. Its rate is chosen for visibility.

## References

- PhET Interactive Simulations, *Radio Waves & Electromagnetic Fields*, and its legacy
  PIXI.js/Backbone port, for the motion strategies and scaled field display.
