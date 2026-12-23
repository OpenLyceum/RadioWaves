import { describe, expect, it } from "vitest";
import { RadioWavesPreferencesModel } from "../../../src/preferences/RadioWavesPreferencesModel.js";
import { RadioWavesModel } from "../../../src/radio-waves/model/RadioWavesModel.js";
import { getElectronMovedResponse } from "../../../src/radio-waves/view/ElectronPositionDescriber.js";
import { createCurrentDetailsProperty } from "../../../src/radio-waves/view/RadioWavesScreenSummaryContent.js";

describe("accessible descriptions", () => {
  it("keeps the current details in step with the model", () => {
    const model = new RadioWavesModel(new RadioWavesPreferencesModel());
    const details = createCurrentDetailsProperty(model);
    expect(details.value).toBe(
      "The simulation is playing. The transmitter electron is under manual control, at its rest position. " +
        "The receiver electron is at its rest position. " +
        "Field displayed: Radiated Field. Field display: Curve with Vectors. Field sense: Force on Electron.",
    );

    model.movementModeProperty.value = "oscillate";
    expect(details.value).toContain("oscillates at frequency 100 and amplitude 50.");
    for (let i = 0; i < 200; i++) {
      model.stepOnce();
    }
    expect(details.value).toContain("The receiver electron oscillates with the arriving wave.");

    model.timer.isPlayingProperty.value = false;
    model.fieldDisplayTypeProperty.value = "none";
    expect(details.value).toContain("The simulation is paused.");
    expect(details.value).toMatch(/The transmitter electron is \w+ its rest position\./);
    expect(details.value).toContain("The field display is off.");
  });

  it("describes where a drag ends", () => {
    const { transmittingElectron: electron, transmittingAntenna: antenna } = new RadioWavesModel(
      new RadioWavesPreferencesModel(),
    );
    const restY = electron.startPosition.y;
    const describeAt = (y: number) => getElectronMovedResponse(y, restY, antenna);
    expect(describeAt(restY)).toBe("Electron at its rest position.");
    expect(describeAt(restY - 40)).toBe("Electron 40 units above its rest position.");
    expect(describeAt(restY + 40)).toBe("Electron 40 units below its rest position.");
    expect(describeAt(antenna.minY)).toBe("Electron at the top of its antenna.");
    expect(describeAt(antenna.maxY)).toBe("Electron at the bottom of its antenna.");
  });
});
