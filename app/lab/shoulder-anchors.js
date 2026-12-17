import anchors from '../../artwork/anchors.json';

// Clothing and expressions share the approved master-canvas coordinates.
export const shoulderAnchors = Object.freeze(Object.fromEntries(
  Object.entries(anchors.poses).map(([pose, {left, right}]) => [
    pose,
    Object.freeze({left: Object.freeze(left), right: Object.freeze(right)}),
  ]),
));
