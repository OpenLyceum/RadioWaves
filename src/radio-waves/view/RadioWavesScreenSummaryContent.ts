/**
 * RadioWavesScreenSummaryContent.ts
 *
 * Accessible screen summary (SceneryStack Interactive Description). Describes the
 * play area and controls, gives an interaction hint, and exposes a LIVE
 * "current details" paragraph derived from the model: play state, how the
 * transmitter moves, what the receiver is doing, and the field settings.
 *
 * Follows the OpenLyceum accessibility convention; see the canonical
 * SceneryStackTemplate/SimScreenSummaryContent.ts.
 */
import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { roundSymmetric } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";
import type { RadioWavesModel } from "../model/RadioWavesModel.js";
import { createPositionPhraseProperty } from "./ElectronPositionDescriber.js";

export class RadioWavesScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: RadioWavesModel) {
    const a11y = StringManager.getInstance().getRadioWavesA11yStrings();

    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: createCurrentDetailsProperty(model),
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}

/** The live details paragraph.  @internal Exported for unit tests; not part of the application API. */
export function createCurrentDetailsProperty(model: RadioWavesModel): TReadOnlyProperty<string> {
  const a11y = StringManager.getInstance().getRadioWavesA11yStrings();
  const playStateProperty = new DerivedProperty(
    [model.timer.isPlayingProperty, a11y.details.playingStringProperty, a11y.details.pausedStringProperty],
    (isPlaying, playing, paused) => (isPlaying ? playing : paused),
  );
  return new DerivedProperty(
    [
      a11y.currentDetailsStringProperty,
      playStateProperty,
      createTransmitterProperty(model),
      createReceiverProperty(model),
      createFieldProperty(model),
    ],
    (template, playState, transmitter, receiver, field) =>
      StringUtils.fillIn(template, { playState, transmitter, receiver, field }),
  );
}

// An oscillating electron's position is given only while paused, when it holds still.
function createTransmitterProperty(model: RadioWavesModel): TReadOnlyProperty<string> {
  const { details } = StringManager.getInstance().getRadioWavesA11yStrings();
  const electron = model.transmittingElectron;
  return new DerivedProperty(
    [
      model.movementModeProperty,
      model.timer.isPlayingProperty,
      model.frequencyProperty,
      model.amplitudeProperty,
      createPositionPhraseProperty(electron.positionProperty, electron.startPosition.y, model.transmittingAntenna),
      details.transmitterManualStringProperty,
      details.transmitterOscillatingStringProperty,
      details.transmitterPositionStringProperty,
    ],
    (mode, isPlaying, frequency, amplitude, position, manualPattern, oscillatingPattern, positionPattern) => {
      if (mode === "manual") {
        return StringUtils.fillIn(manualPattern, { position });
      }
      const oscillating = StringUtils.fillIn(oscillatingPattern, {
        frequency: roundSymmetric(frequency),
        amplitude: roundSymmetric(amplitude),
      });
      return isPlaying ? oscillating : `${oscillating} ${StringUtils.fillIn(positionPattern, { position })}`;
    },
  );
}

function createReceiverProperty(model: RadioWavesModel): TReadOnlyProperty<string> {
  const { details } = StringManager.getInstance().getRadioWavesA11yStrings();
  const electron = model.receivingElectron;
  return new DerivedProperty(
    [
      electron.responseProperty,
      model.timer.isPlayingProperty,
      createPositionPhraseProperty(electron.positionProperty, electron.startPosition.y, model.receivingAntenna),
      details.receiverPulseStringProperty,
      details.receiverOscillatingStringProperty,
      details.receiverPositionStringProperty,
    ],
    (response, isPlaying, position, pulsePattern, oscillating, positionPattern) => {
      if (response === "oscillation") {
        return isPlaying ? oscillating : `${oscillating} ${StringUtils.fillIn(positionPattern, { position })}`;
      }
      return StringUtils.fillIn(response === "pulse" ? pulsePattern : positionPattern, { position });
    },
  );
}

function createFieldProperty(model: RadioWavesModel): TReadOnlyProperty<string> {
  const stringManager = StringManager.getInstance();
  const { details } = stringManager.getRadioWavesA11yStrings();
  const displayedStrings = stringManager.getFieldDisplayedStrings();
  const displayStrings = stringManager.getFieldDisplayTypeStrings();
  const senseStrings = stringManager.getFieldSenseStrings();

  // Reuse the visible radio-button labels, so the details match the controls.
  const displayedProperty = new DerivedProperty(
    [model.fieldDisplayedProperty, displayedStrings.radiatedStringProperty, displayedStrings.staticStringProperty],
    (displayed, radiatedLabel, staticLabel) => (displayed === "radiated" ? radiatedLabel : staticLabel),
  );
  const displayProperty = new DerivedProperty(
    [
      model.fieldDisplayTypeProperty,
      displayStrings.curveWithVectorsStringProperty,
      displayStrings.curveStringProperty,
      displayStrings.fullFieldStringProperty,
      displayStrings.noneStringProperty,
    ],
    (type, curveWithVectors, curve, fullField, none) => ({ curveWithVectors, curve, fullField, none })[type],
  );
  const senseProperty = new DerivedProperty(
    [model.fieldSenseProperty, senseStrings.forceOnElectronStringProperty, senseStrings.electricFieldStringProperty],
    (sense, forceOnElectron, electricField) => ({ forceOnElectron, electricField })[sense],
  );
  return new DerivedProperty(
    [
      model.fieldDisplayTypeProperty,
      displayedProperty,
      displayProperty,
      senseProperty,
      details.fieldHiddenStringProperty,
      details.fieldShownStringProperty,
    ],
    (type, displayed, display, sense, hidden, shownPattern) =>
      type === "none" ? hidden : StringUtils.fillIn(shownPattern, { displayed, display, sense }),
  );
}
