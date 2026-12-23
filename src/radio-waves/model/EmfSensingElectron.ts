/**
 * EmfSensingElectron.ts
 *
 * The receiving electron, moved by the signal that reaches its antenna from the source electron:
 *
 *   - oscillation arriving → replays the source's retarded displacement, scaled and reversed.
 *     The force on this electron is opposite to the source's retarded acceleration, and for a
 *     sinusoid that gives a displacement opposite to the source's retarded displacement.
 *   - anything else        → integrates the arriving force with a critically damped return to rest,
 *     so a single pulse gives one smooth response and no field leaves the electron at rest.
 *
 * Position and speed carry over when one kind of signal follows the other. Adapted from
 * `models/electron/emf-sensing.js`; the 0.4 scale is the original's.
 */

import { StringUnionProperty } from "scenerystack/axon";
import { Vector2, Vector2Property } from "scenerystack/dot";
import Constants from "../../RadioWavesConstants.js";
import type { Antenna } from "./Antenna.js";
import type { Electron } from "./Electron.js";

/** What the receiver is doing: still, displaced by a pulse, or driven by an oscillation. */
export type ReceiverResponse = "atRest" | "pulse" | "oscillation";

export class EmfSensingElectron {
  public readonly positionProperty: Vector2Property;
  public readonly startPosition: Vector2;
  public readonly responseProperty = new StringUnionProperty<ReceiverResponse>("atRest", {
    validValues: ["atRest", "pulse", "oscillation"],
  });

  private readonly positionConstraint: Antenna;
  private readonly sourceElectron: Electron;

  private speed = 0; // vertical, model units per step
  // Gap between the electron and the replayed oscillation, closed over a few steps after it arrives.
  private replayOffset = 0;
  private wasReplaying = false;

  public constructor(position: Vector2, positionConstraint: Antenna, sourceElectron: Electron) {
    this.startPosition = position.copy();
    this.positionConstraint = positionConstraint;
    this.sourceElectron = sourceElectron;

    const initial = position.copy();
    positionConstraint.constrainPosition(initial);
    this.positionProperty = new Vector2Property(initial);
  }

  public get position(): Vector2 {
    return this.positionProperty.value;
  }

  private setDisplacement(displacement: number): void {
    const constrained = new Vector2(this.startPosition.x, this.startPosition.y + displacement);
    this.positionConstraint.constrainPosition(constrained);
    this.positionProperty.value = constrained;
  }

  /** Advances one fixed step. Must run after the source electron has recorded its own step. */
  public update(): void {
    const previous = this.position.y - this.startPosition.y;
    const replaying = this.sourceElectron.isOscillationAt(this.startPosition);

    if (replaying) {
      const sourceDisplacement = this.sourceElectron.getPositionAt(this.startPosition) - this.startPosition.y;
      const target = -Constants.EMF_SINUSOIDAL_SCALE * sourceDisplacement;
      this.replayOffset = this.wasReplaying
        ? this.replayOffset * Constants.EMF_TRANSITION_DECAY
        : previous + this.speed - target;
      this.setDisplacement(target + this.replayOffset);
    } else {
      const force = this.sourceElectron.getDynamicFieldAt(this.startPosition).y;
      const rate = Constants.EMF_RETURN_RATE;
      this.speed += Constants.EMF_FORCE_SCALE * force - rate * rate * previous - 2 * rate * this.speed;
      this.setDisplacement(previous + this.speed);
    }
    this.wasReplaying = replaying;

    // Take the speed from the constrained position, so the end of the rod stops the electron.
    const displacement = this.position.y - this.startPosition.y;
    this.speed = displacement - previous;
    this.updateResponse(displacement, replaying);
  }

  private updateResponse(displacement: number, replaying: boolean): void {
    if (replaying) {
      this.responseProperty.value = "oscillation";
    } else if (
      this.responseProperty.value === "oscillation" ||
      Math.abs(displacement) >= Constants.EMF_MOVING_DISPLACEMENT
    ) {
      this.responseProperty.value = "pulse";
    } else if (
      Math.abs(displacement) < Constants.EMF_REST_DISPLACEMENT &&
      Math.abs(this.speed) < Constants.EMF_REST_SPEED
    ) {
      this.responseProperty.value = "atRest";
    }
  }

  public reset(): void {
    this.speed = 0;
    this.replayOffset = 0;
    this.wasReplaying = false;
    this.setDisplacement(0);
    this.responseProperty.reset();
  }
}
