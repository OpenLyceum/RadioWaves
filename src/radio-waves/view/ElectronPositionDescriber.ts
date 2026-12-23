/**
 * ElectronPositionDescriber.ts
 *
 * Puts an electron's height into words for the screen summary and for drag responses. Model y
 * increases downward, so a smaller y is higher on the antenna.
 */

import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { roundSymmetric, type Vector2 } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../../i18n/StringManager.js";
import type { Antenna } from "../model/Antenna.js";

type ElectronRegion = "atRest" | "above" | "below" | "top" | "bottom";

const REST_TOLERANCE = 2; // model units
const END_TOLERANCE = 1; // model units

function getElectronRegion(y: number, restY: number, antenna: Antenna): ElectronRegion {
  if (y <= antenna.minY + END_TOLERANCE) {
    return "top";
  }
  if (y >= antenna.maxY - END_TOLERANCE) {
    return "bottom";
  }
  if (Math.abs(y - restY) <= REST_TOLERANCE) {
    return "atRest";
  }
  return y < restY ? "above" : "below";
}

/** A coarse, localized position phrase that changes only when the electron changes region. */
export function createPositionPhraseProperty(
  positionProperty: TReadOnlyProperty<Vector2>,
  restY: number,
  antenna: Antenna,
): TReadOnlyProperty<string> {
  const positions = StringManager.getInstance().getRadioWavesA11yStrings().positions;
  const regionProperty = new DerivedProperty([positionProperty], (position) =>
    getElectronRegion(position.y, restY, antenna),
  );
  return new DerivedProperty(
    [
      regionProperty,
      positions.atRestStringProperty,
      positions.aboveStringProperty,
      positions.belowStringProperty,
      positions.topStringProperty,
      positions.bottomStringProperty,
    ],
    (region, atRest, above, below, top, bottom) => ({ atRest, above, below, top, bottom })[region],
  );
}

/** The response spoken when a drag ends, with the distance from rest in model units. */
export function getElectronMovedResponse(y: number, restY: number, antenna: Antenna): string {
  const a11y = StringManager.getInstance().getRadioWavesA11yStrings();
  const region = getElectronRegion(y, restY, antenna);
  const phraseProperty = {
    atRest: a11y.positions.atRestStringProperty,
    above: a11y.positions.aboveByStringProperty,
    below: a11y.positions.belowByStringProperty,
    top: a11y.positions.topStringProperty,
    bottom: a11y.positions.bottomStringProperty,
  }[region];
  return StringUtils.fillIn(a11y.responses.electronMovedStringProperty.value, {
    position: StringUtils.fillIn(phraseProperty.value, { distance: roundSymmetric(Math.abs(y - restY)) }),
  });
}
