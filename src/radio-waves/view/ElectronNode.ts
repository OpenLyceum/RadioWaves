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
import { Utterance } from "scenerystack/utterance-queue";
import { StringManager } from "../../i18n/StringManager.js";
import RadioWavesColors from "../../RadioWavesColors.js";

const RADIUS = 9;
const STROKE_WIDTH = 1.5;

type ElectronNodeOptions = {
  onDragStart?: () => void;
  /** Receives the requested position; the model clamps it to the antenna. */
  onDrag?: (modelPoint: Vector2) => void;
  /** Supplies the accessible response spoken when a drag ends. */
  getDragEndResponse?: () => string;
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
      const { onDragStart, getDragEndResponse } = options;
      const dragEndUtterance = new Utterance();
      // Custom mapping via onDrag (not a free 1:1 positionProperty write). The pointer uses the
      // absolute model point, which keeps the grab offset and so does not drift at the rod ends.
      // The keyboard has no such point, so it steps from the current position.
      this.addInputListener(
        new RichDragListener({
          transform: modelViewTransform,
          start: () => {
            onDragStart?.();
          },
          end: () => {
            if (getDragEndResponse) {
              dragEndUtterance.alert = getDragEndResponse();
              this.addAccessibleObjectResponse(dragEndUtterance);
            }
          },
          dragListenerOptions: {
            drag: (_event, listener) => onDrag(listener.modelPoint),
          },
          keyboardDragListenerOptions: {
            drag: (_event, listener) => {
              onDrag(positionProperty.value.plusXY(listener.modelDelta.x, listener.modelDelta.y));
            },
            dragSpeed: 100,
            shiftDragSpeed: 40,
            keyboardDragDirection: "upDown",
          },
        }),
      );
    }
  }
}
