import { describe, expect, it } from "vitest";
import { RadioWavesPreferencesModel } from "../../../src/preferences/RadioWavesPreferencesModel.js";
import Constants from "../../../src/RadioWavesConstants.js";
import { RadioWavesModel } from "../../../src/radio-waves/model/RadioWavesModel.js";

describe("RadioWavesModel mode changes", () => {
  it("holds the current transmitter position when switching to manual", () => {
    const model = new RadioWavesModel(new RadioWavesPreferencesModel());
    model.movementModeProperty.value = "oscillate";
    for (let i = 0; i < 10; i++) {
      model.stepOnce();
    }
    const position = model.transmittingElectron.position.copy();
    model.movementModeProperty.value = "manual";
    model.stepOnce();
    expect(model.transmittingElectron.position.equals(position)).toBe(true);
  });

  it("discards obsolete oscillator edits across mode changes", () => {
    const model = new RadioWavesModel(new RadioWavesPreferencesModel());
    model.movementModeProperty.value = "oscillate";
    model.frequencyProperty.value = 200;
    model.amplitudeProperty.value = 100;
    model.movementModeProperty.value = "manual";
    model.frequencyProperty.value = 0;
    model.amplitudeProperty.value = 0;
    model.movementModeProperty.value = "oscillate";
    for (let i = 0; i < 10; i++) {
      model.stepOnce();
    }
    expect(model.transmittingElectron.position.y).toBe(Constants.SIMULATION_ORIGIN.y);
  });

  it("uses the current controls when starting oscillation", () => {
    const model = new RadioWavesModel(new RadioWavesPreferencesModel());
    model.frequencyProperty.value = 0;
    model.amplitudeProperty.value = 0;
    model.movementModeProperty.value = "oscillate";
    for (let i = 0; i < 10; i++) {
      model.stepOnce();
    }
    expect(model.transmittingElectron.position.y).toBe(Constants.SIMULATION_ORIGIN.y);
  });
});

describe("RadioWavesModel reset", () => {
  it("restores the full starting state", () => {
    const model = new RadioWavesModel(new RadioWavesPreferencesModel());
    const origin = Constants.SIMULATION_ORIGIN;
    model.movementModeProperty.value = "oscillate";
    model.frequencyProperty.value = 150;
    model.amplitudeProperty.value = 80;
    model.fieldDisplayTypeProperty.value = "none";
    model.fieldSenseProperty.value = "electricField";
    model.fieldDisplayedProperty.value = "static";
    model.showPositionPlotsProperty.value = true;
    for (let i = 0; i < 200; i++) {
      model.stepOnce();
    }
    model.timer.isPlayingProperty.value = false;
    model.reset();

    expect(model.movementModeProperty.value).toBe("manual");
    expect(model.frequencyProperty.value).toBe(Constants.FREQUENCY_DEFAULT);
    expect(model.amplitudeProperty.value).toBe(Constants.AMPLITUDE_DEFAULT);
    expect(model.fieldDisplayTypeProperty.value).toBe("curveWithVectors");
    expect(model.fieldSenseProperty.value).toBe("forceOnElectron");
    expect(model.fieldDisplayedProperty.value).toBe("radiated");
    expect(model.showPositionPlotsProperty.value).toBe(false);
    expect(model.timer.isPlayingProperty.value).toBe(true);
    expect(model.receivingElectron.responseProperty.value).toBe("atRest");

    // Nothing left over in the histories, the manual target or the receiver's motion.
    for (let i = 0; i < 150; i++) {
      model.stepOnce();
      expect(model.transmittingElectron.position.equals(origin)).toBe(true);
      expect(model.receivingElectron.position.y).toBeCloseTo(origin.y, 10);
      expect(model.getDynamicFieldAt(origin.plusXY(300, 0)).magnitude).toBeCloseTo(0, 10);
    }

    // The oscillator starts again from rest.
    model.movementModeProperty.value = "oscillate";
    model.stepOnce();
    expect(Math.abs(model.transmittingElectron.position.y - origin.y)).toBeLessThan(3);
  });
});

describe("Show Position Plots preference", () => {
  it("changes the on-screen setting at once and is restored on reset", () => {
    const preferences = new RadioWavesPreferencesModel();
    const model = new RadioWavesModel(preferences);
    preferences.showPositionPlotsProperty.value = true;
    expect(model.showPositionPlotsProperty.value).toBe(true);
    model.showPositionPlotsProperty.value = false;
    expect(preferences.showPositionPlotsProperty.value).toBe(true);
    model.reset();
    expect(model.showPositionPlotsProperty.value).toBe(true);
  });
});
