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
−(2πf)² A sin(2πft). Manual motion instead uses differences of successive y samples
over a ten-sample history, median filters the first differences over three entries,
then averages second differences. This gives a smoothed signal in step units.

For a point at distance d from the **rest** position, the radiated display looks up a
past acceleration and position at the integer distance index ⌊d⌋. For steady
oscillation the delay is approximately d/16 model seconds. The vector is perpendicular
to the line from the sampled past position to the observation point. Its magnitude is

```text
1000 |a_delayed| · (|x − x_rest| / d) / √d
```

The angular factor suppresses radiation along the antenna. Static mode uses the
**current** position instead, with magnitude 50,000/r² at nonzero separation r.
It selects the full arrow grid. Radiated mode also offers a curve along the rest
height, a curve with vertical arrows, or no field display. Switching from force to
electric field reverses the arrows and changes the curve colour. The curve itself
keeps the force sign.

## Receiving antenna

Each step first places the receiver at rest. When the source history contains a recent
signal, the receiver takes 0.4 times a delayed transmitter displacement, constrained
to its own rod. This is a scaled replay of position. It does not integrate the
displayed force, and hiding the field or choosing static mode leaves reception unchanged.

## Simplifications and assumptions

The finite history, off-axis factor and inverse-square-root attenuation are chosen
for visibility. The schematic omits magnetic fields, absorption, circuit response
and feedback from the receiver. The receiver samples farther away than the drawn rod
spacing, so the visible spacing cannot predict its exact delay.

## References

- PhET Interactive Simulations, *Radio Waves & Electromagnetic Fields*, and its legacy
  PIXI.js/Backbone port, for the motion strategies and scaled field display.
