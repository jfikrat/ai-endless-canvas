import React, { useEffect, useRef, forwardRef } from "react";
import { Transformer } from "react-konva";
// FIX: Changed import to bypass local 'konva.ts' file shadowing the npm package.
import Konva from "konva/lib/Core";

interface TransformerComponentProps {
  selectedIds: string[];
  isVisible?: boolean;
  keepRatio?: boolean;
  boundBoxFunc?: (oldBox: Konva.Box, newBox: Konva.Box) => Konva.Box;
}

export const TransformerComponent = forwardRef<
  Konva.Transformer,
  TransformerComponentProps
>(
  (
    {
      selectedIds,
      isVisible = true,
      keepRatio = true,
      boundBoxFunc: customBoundBoxFunc,
    },
    ref,
  ) => {
    const internalRef = useRef<Konva.Transformer>(null);
    const trRef = ref || internalRef;

    useEffect(() => {
      if (isVisible && trRef && "current" in trRef && trRef.current) {
        const transformer = trRef.current;
        const stage = transformer.getStage();
        if (!stage) return;

        const selectedNodes = selectedIds
          .map((id) => stage.findOne("#" + id))
          .filter(Boolean) as Konva.Node[];

        transformer.nodes(selectedNodes);
        transformer.getLayer()?.batchDraw();
      }
    }, [selectedIds, isVisible, trRef]);

    if (!isVisible) {
      return null;
    }

    const defaultBoundBoxFunc = (oldBox: Konva.Box, newBox: Konva.Box) => {
      if (newBox.width < 20 || newBox.height < 20) {
        return oldBox;
      }

      if (trRef && "current" in trRef && trRef.current) {
        const transformer = trRef.current;
        const activeAnchor = transformer.getActiveAnchor();
        const isSideAnchor =
          activeAnchor &&
          (activeAnchor.includes("left") ||
            activeAnchor.includes("right") ||
            activeAnchor.includes("top") ||
            activeAnchor.includes("bottom")) &&
          !activeAnchor.includes("-");

        if (isSideAnchor) {
          // Check for zero dimensions BEFORE calculating aspect ratio
          if (oldBox.height === 0 || oldBox.width === 0) return newBox;

          const aspectRatio = oldBox.width / oldBox.height;

          if (
            activeAnchor === "middle-left" ||
            activeAnchor === "middle-right"
          ) {
            const newHeight = newBox.width / aspectRatio;
            newBox.y = oldBox.y - (newHeight - oldBox.height) / 2;
            newBox.height = newHeight;
          } else if (
            activeAnchor === "top-center" ||
            activeAnchor === "bottom-center"
          ) {
            const newWidth = newBox.height * aspectRatio;
            newBox.x = oldBox.x - (newWidth - oldBox.width) / 2;
            newBox.width = newWidth;
          }
        }
      }

      return newBox;
    };

    return (
      <Transformer
        ref={trRef}
        boundBoxFunc={customBoundBoxFunc || defaultBoundBoxFunc}
        keepRatio={keepRatio}
        shiftEnabled={false}
        rotateEnabled={false}
        anchorSize={10}
        anchorCornerRadius={3}
        borderStroke="#6366f1"
        anchorStroke="#6366f1"
        anchorFill="white"
        enabledAnchors={[
          "top-left",
          "top-right",
          "bottom-left",
          "bottom-right",
          "top-center",
          "bottom-center",
          "middle-left",
          "middle-right",
        ]}
      />
    );
  },
);
