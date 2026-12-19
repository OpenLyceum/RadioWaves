/**
 * ElectronNode.ts
 *
 * A single electron, rendered as an outlined circle (vector-only port of the electron sprite).
 * When `onDrag` is supplied it becomes draggable, used for the transmitting electron. Ported
 * from `views/electron.js` + `views/electron/draggable.js`.
 */

import type { ReadOnlyProperty } from "scenerystack";
import type { Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { Circle, Node, RichDragListener } from "scenerystack/scenery";
import { StringManager } from "../../i18n/StringManager.js";
import RadioWavesColors from "../../RadioWavesColors.js";

const RADIUS = 9;
const STROKE_WIDTH = 1.5;

type ElectronNodeOptions = {
  onDragStart?: () => void;
  onDrag?: (modelPoint: Vector2) => void;
};

export class ElectronNode extends Node {
  public constructor(
    positionProperty: ReadOnlyProperty<Vector2>,
    modelViewTransform: ModelViewTransform2,
    options: ElectronNodeOptions = {},
  ) {
    const draggable = options.onDrag !== undefined;
    const a11y = StringManager.getInstance().getRadioWavesA11yStrings();
    super(
      draggable
        ? {
            cursor: "pointer",
            tagName: "div",
            focusable: true,
            focusHighlight: Shape.circle(0, 0, RADIUS + 5),
            accessibleName: a11y.controls.transmitterElectronNameStringProperty,
            accessibleHelpText: a11y.controls.transmitterElectronHelpStringProperty,
          }
        : {},
    );

    this.addChild(
      new Circle(RADIUS, {
        fill: RadioWavesColors.electronFillProperty,
        stroke: RadioWavesColors.electronStrokeProperty,
        lineWidth: STROKE_WIDTH,
      }),
    );

    positionProperty.link((position) => {
      this.translation = modelViewTransform.modelToViewPosition(position);
    });

    if (options.onDrag) {
      const onDrag = options.onDrag;
      const onDragStart = options.onDragStart;
      // Custom mapping via onDrag (not a free 1:1 positionProperty write); Rich still
      // covers pointer + keyboard with model-space deltas from the transform.
      this.addInputListener(
        new RichDragListener({
          transform: modelViewTransform,
          start: () => {
            onDragStart?.();
          },
          drag: (_event, listener) => {
            const current = positionProperty.value;
            onDrag(current.plusXY(listener.modelDelta.x, listener.modelDelta.y));
          },
          dragListenerOptions: {},
          keyboardDragListenerOptions: {
            dragSpeed: 100,
            shiftDragSpeed: 40,
            keyboardDragDirection: "upDown",
          },
        }),
      );
    }
  }
}
