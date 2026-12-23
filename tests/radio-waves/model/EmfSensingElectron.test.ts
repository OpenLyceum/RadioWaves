import { beforeEach, describe, expect, it } from "vitest";
import { RadioWavesPreferencesModel } from "../../../src/preferences/RadioWavesPreferencesModel.js";
import Constants from "../../../src/RadioWavesConstants.js";
import { RadioWavesModel } from "../../../src/radio-waves/model/RadioWavesModel.js";

const REST_Y = Constants.SIMULATION_ORIGIN.y;
const TRAVEL_STEPS = Math.floor(Constants.RECEIVING_X_OFFSET / Constants.SPEED_OF_LIGHT);

describe("EmfSensingElectron", () => {
  let model: RadioWavesModel;
  const receiver = () => model.receivingElectron.position.y - REST_Y;
  const run = (steps: number): number[] => {
    const samples = [receiver()];
    for (let i = 0; i < steps; i++) {
      model.stepOnce();
      samples.push(receiver());
    }
    return samples;
  };
  const largestJump = (samples: number[]) =>
    Math.max(...samples.slice(1).map((y, i) => Math.abs(y - (samples[i] ?? 0))));
  /** Moves the source down 60 units over ten steps, then holds it. */
  const sendPulse = (): number[] => {
    const samples: number[] = [];
    for (let i = 0; i < 10; i++) {
      const electron = model.transmittingElectron;
      electron.moveToNewPosition(electron.position.plusXY(0, 6));
      samples.push(...run(1));
    }
    return samples;
  };

  beforeEach(() => {
    model = new RadioWavesModel(new RadioWavesPreferencesModel());
    run(12);
  });

  it("answers a single manual pulse with one smooth movement that returns to rest", () => {
    const waiting = [...sendPulse(), ...run(TRAVEL_STEPS - 11)];
    expect(Math.max(...waiting.map(Math.abs))).toBe(0);
    expect(model.receivingElectron.responseProperty.value).toBe("atRest");

    const response = run(40);
    expect(model.transmittingElectron.position.y).toBe(REST_Y + 60);
    expect(Math.min(...response)).toBeLessThan(-10); // opposite to the source
    expect(largestJump(response)).toBeLessThan(3);
    expect(model.receivingElectron.responseProperty.value).toBe("pulse");

    const settling = run(400);
    expect(largestJump(settling)).toBeLessThan(3);
    expect(Math.abs(receiver())).toBeLessThan(0.1);
    expect(model.receivingElectron.responseProperty.value).toBe("atRest");
  });

  it("oscillates in step with, and opposite to, the source's delayed motion", () => {
    model.movementModeProperty.value = "oscillate";
    run(TRAVEL_STEPS);
    expect(model.receivingElectron.responseProperty.value).toBe("atRest");
    run(200);
    expect(model.receivingElectron.responseProperty.value).toBe("oscillation");
    for (let i = 0; i < 150; i++) {
      run(1);
      const position = model.receivingElectron.position;
      const delayed = model.transmittingElectron.getPositionAt(position) - REST_Y;
      expect(receiver()).toBeCloseTo(-Constants.EMF_SINUSOIDAL_SCALE * delayed, 5);
      // The displacement of a driven free electron is opposite to the force on it.
      const force = model.getDynamicFieldAt(position).y;
      if (Math.abs(delayed) > 10) {
        expect(Math.sign(receiver())).toBe(-Math.sign(force));
      }
    }
  });

  it("moves without a jump between manual and oscillating signals", () => {
    sendPulse();
    model.movementModeProperty.value = "oscillate";
    const samples = run(300);
    model.movementModeProperty.value = "manual";
    samples.push(...run(400));
    expect(largestJump(samples)).toBeLessThan(5);
    expect(Math.abs(receiver())).toBeLessThan(0.1);
  });

  it("returns to rest when the oscillator is held at zero frequency", () => {
    model.movementModeProperty.value = "oscillate";
    run(30);
    model.frequencyProperty.value = 0;
    run(TRAVEL_STEPS + 400);
    expect(Math.abs(receiver())).toBeLessThan(0.1);
    expect(model.receivingElectron.responseProperty.value).toBe("atRest");
  });
});
