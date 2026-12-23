import { Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { RadioWavesPreferencesModel } from "../../../src/preferences/RadioWavesPreferencesModel.js";
import Constants from "../../../src/RadioWavesConstants.js";
import type { Electron } from "../../../src/radio-waves/model/Electron.js";
import { RadioWavesModel } from "../../../src/radio-waves/model/RadioWavesModel.js";

const ORIGIN = Constants.SIMULATION_ORIGIN;

const createModel = () => new RadioWavesModel(new RadioWavesPreferencesModel());

function stepMany(model: RadioWavesModel, count: number): void {
  for (let i = 0; i < count; i++) {
    model.stepOnce();
  }
}

/** One drag event: move by dy from wherever the electron is shown. */
function dragBy(electron: Electron, dy: number): void {
  electron.moveToNewPosition(electron.position.plusXY(0, dy));
}

/** Oscillates until the source is well above rest, where its acceleration is downward (+y). */
function oscillateWithSourceAboveRest(model: RadioWavesModel): void {
  model.movementModeProperty.value = "oscillate";
  stepMany(model, 100); // period 133 steps, so three quarters through
  expect(model.transmittingElectron.position.y).toBeLessThan(ORIGIN.y - 45);
}

describe("dragging the transmitter electron", () => {
  it("keeps every move that arrives between two steps", () => {
    const model = createModel();
    for (let i = 0; i < 20; i++) {
      dragBy(model.transmittingElectron, 3);
    }
    expect(model.transmittingElectron.position.y).toBeCloseTo(ORIGIN.y + 60, 10);
    model.stepOnce();
    expect(model.transmittingElectron.position.y).toBeCloseTo(ORIGIN.y + 60, 10);
  });

  it("moves at once while paused and radiates when stepped", () => {
    const model = createModel();
    model.timer.isPlayingProperty.value = false;
    stepMany(model, 3);
    dragBy(model.transmittingElectron, 30);
    model.step(1);
    expect(model.transmittingElectron.position.y).toBeCloseTo(ORIGIN.y + 30, 10);
    expect(model.transmittingElectron.getAccelerationAt(0)).toBe(0);
    model.stepOnce();
    expect(model.transmittingElectron.getAccelerationAt(0)).not.toBe(0);
  });

  it("clamps the target to the antenna, so the way back starts at once", () => {
    const model = createModel();
    const electron = model.transmittingElectron;
    dragBy(electron, 1000);
    expect(electron.position.y).toBe(ORIGIN.y + Constants.TRANSMITTING_ANTENNA_BOTTOM_OFFSET);
    dragBy(electron, -10);
    model.stepOnce();
    expect(electron.position.y).toBe(ORIGIN.y + Constants.TRANSMITTING_ANTENNA_BOTTOM_OFFSET - 10);
  });
});

describe("static field", () => {
  it("gives the force on an electron: away from the source, falling as 1/r²", () => {
    const model = createModel();
    const near = model.getStaticFieldAt(ORIGIN.plusXY(100, 0));
    const far = model.getStaticFieldAt(ORIGIN.plusXY(200, 0));
    expect(near.x).toBeGreaterThan(0);
    expect(near.y).toBeCloseTo(0, 10);
    expect(near.x / far.x).toBeCloseTo(4, 10);
    expect(model.getStaticFieldAt(ORIGIN.plusXY(0, -100)).y).toBeLessThan(0);
  });
});

describe("radiated field", () => {
  it("gives the force on an electron: opposite to the source's acceleration, on both sides", () => {
    const model = createModel();
    oscillateWithSourceAboveRest(model);
    expect(model.transmittingElectron.getAccelerationAt(1)).toBeGreaterThan(0);
    expect(model.getDynamicFieldAt(ORIGIN.plusXY(1, 0)).y).toBeLessThan(0);
    expect(model.getDynamicFieldAt(ORIGIN.plusXY(-1, 0)).y).toBeLessThan(0);
  });

  it("opposes a manual downward acceleration", () => {
    const model = createModel();
    stepMany(model, 12);
    for (let i = 1; i <= 6; i++) {
      dragBy(model.transmittingElectron, i * 2);
      model.stepOnce();
    }
    expect(model.getDynamicFieldAt(ORIGIN.plusXY(1, 0)).y).toBeLessThan(0);
  });

  it("is perpendicular to the line of sight and vanishes along the antenna", () => {
    const model = createModel();
    model.movementModeProperty.value = "oscillate";
    stepMany(model, 200);
    const point = ORIGIN.plusXY(200, 150);
    const source = new Vector2(ORIGIN.x, model.transmittingElectron.getPositionAt(point));
    const field = model.getDynamicFieldAt(point);
    expect(field.magnitude).toBeGreaterThan(0);
    expect(field.normalized().dot(point.minus(source).normalized())).toBeCloseTo(0, 10);
    expect(model.getDynamicFieldAt(ORIGIN.plusXY(0, 200)).magnitude).toBeCloseTo(0, 10);
  });

  it("arrives after distance/c steps and falls as 1/√r", () => {
    const model = createModel();
    model.movementModeProperty.value = "oscillate";
    const near = ORIGIN.plusXY(100, 0);
    const far = ORIGIN.plusXY(400, 0);
    stepMany(model, 50); // reaches 300 units
    expect(model.getDynamicFieldAt(far).y).toBeCloseTo(0, 10);
    const nearForce = model.getDynamicFieldAt(near).magnitude;
    expect(nearForce).toBeGreaterThan(1);
    stepMany(model, 300 / Constants.SPEED_OF_LIGHT);
    expect(model.getDynamicFieldAt(far).magnitude).toBeCloseTo(nearForce / 2, 10);
  });
});

describe("oscillator slider changes", () => {
  const displacement = (model: RadioWavesModel) => model.transmittingElectron.position.y - ORIGIN.y;

  it("holds the displacement at zero frequency and continues from there", () => {
    const model = createModel();
    model.movementModeProperty.value = "oscillate";
    stepMany(model, 30);
    const before = displacement(model);
    expect(before).toBeGreaterThan(40);
    model.frequencyProperty.value = 0;
    stepMany(model, 20);
    expect(displacement(model)).toBeCloseTo(before, 10);
    expect(model.transmittingElectron.getAccelerationAt(0)).toBeCloseTo(0, 10);

    model.frequencyProperty.value = 100;
    model.stepOnce();
    expect(Math.abs(displacement(model) - before)).toBeLessThan(3);
  });

  it("starts from rest when the amplitude rises from zero", () => {
    const model = createModel();
    model.amplitudeProperty.value = 0;
    model.movementModeProperty.value = "oscillate";
    stepMany(model, 33); // the hidden phase is at a crest
    model.amplitudeProperty.value = 100;
    let previous = displacement(model);
    let largest = 0;
    for (let i = 0; i < 40; i++) {
      model.stepOnce();
      expect(Math.abs(displacement(model) - previous)).toBeLessThan(5);
      previous = displacement(model);
      largest = Math.max(largest, previous);
    }
    expect(largest).toBeGreaterThan(95);
  });
});
