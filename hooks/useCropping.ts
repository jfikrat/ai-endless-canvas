import React, { useState, useMemo } from "react";
import Konva from "konva/lib/Core";
import { CanvasElement } from "../types";

export const useCropping = (
  elements: CanvasElement[],
  setElements: (updater: (els: CanvasElement[]) => CanvasElement[]) => void,
  selectedIds: string[],
  setSelectedIds: (ids: string[]) => void,
  stageRef: React.RefObject<Konva.Stage>,
  cropTransformerRef: React.RefObject<Konva.Transformer>,
) => {
  const [croppingElementId, setCroppingElementId] = useState<string | null>(
    null,
  );

  const handleStartCrop = () => {
    if (selectedIds.length === 1) {
      setCroppingElementId(selectedIds[0]);
    }
  };

  const handleConfirmCrop = () => {
    const stage = stageRef.current;
    const transformer = cropTransformerRef.current;
    const elementToCrop = elements.find((el) => el.id === croppingElementId);
    const elementId = croppingElementId;

    if (!stage || !transformer || !elementToCrop || !elementId) {
      return;
    }

    const cropNode = transformer.nodes()[0];
    if (!cropNode) {
      return;
    }

    // The cropNode's transform is now in WORLD coordinates because it's a top-level node.
    const newAbsolutePos = { x: cropNode.x(), y: cropNode.y() };
    const newSize = {
      width: cropNode.width() * cropNode.scaleX(),
      height: cropNode.height() * cropNode.scaleY(),
    };

    // Calculate position relative to the original element's top-left corner
    const newRelativePos = {
      x: newAbsolutePos.x - elementToCrop.x,
      y: newAbsolutePos.y - elementToCrop.y,
    };

    // The new absolute position on the canvas is simply the cropNode's position
    const newPosition = newAbsolutePos;

    const imageNode = stage.findOne(`#${elementId}`) as Konva.Image;
    if (!imageNode) {
      return;
    }

    const sourceImage = imageNode.image();
    if (!sourceImage) {
      return;
    }

    const sourceWidth = sourceImage.naturalWidth;
    const sourceHeight = sourceImage.naturalHeight;
    const existingCrop = elementToCrop.crop || {
      x: 0,
      y: 0,
      width: sourceWidth,
      height: sourceHeight,
    };

    // This scale factor maps the on-canvas element dimensions to the source
    // image's (potentially already cropped) dimensions.
    const elScaleX = existingCrop.width / elementToCrop.width;
    const elScaleY = existingCrop.height / elementToCrop.height;

    // Calculate the new crop window in the source image's coordinate space.
    const newCrop = {
      x: existingCrop.x + newRelativePos.x * elScaleX,
      y: existingCrop.y + newRelativePos.y * elScaleY,
      width: newSize.width * elScaleX,
      height: newSize.height * elScaleY,
    };

    const newElementProps = {
      x: newPosition.x,
      y: newPosition.y,
      width: Math.max(20, newSize.width),
      height: Math.max(20, newSize.height),
      crop: newCrop,
    };

    setElements((els) =>
      els.map((el) =>
        el.id === elementId ? { ...el, ...newElementProps } : el,
      ),
    );
    setCroppingElementId(null);
    setSelectedIds([elementId]);
  };

  const handleCancelCrop = () => {
    setCroppingElementId(null);
  };

  const croppingElement = useMemo(
    () => elements.find((el) => el.id === croppingElementId),
    [elements, croppingElementId],
  );

  return {
    croppingElementId,
    croppingElement,
    handleStartCrop,
    handleConfirmCrop,
    handleCancelCrop,
  };
};
