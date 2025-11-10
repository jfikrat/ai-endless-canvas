import React from "react";
import Konva from "konva/lib/Core";
import { Rect } from "../types";
import { GenerateIcon, CropIcon } from "./icons";
import { cn } from "../lib/utils";

const getFloatingButtonPosition = (
  stage: Konva.Stage | null,
  region: Rect | null,
) => {
  if (!stage || !region) return { display: "none" };
  const pos = stage
    .getTransform()
    .point({ x: region.x, y: region.y + region.height });
  return { left: pos.x, top: pos.y + 10, display: "flex" };
};

interface FloatingActionsProps {
  stageRef: React.RefObject<Konva.Stage>;
  selectionBbox: Rect | null;
  generationRegion: Rect | null;
  showPromptInput: boolean;
  isPanning: boolean;
  croppingElementId: string | null;
  onGenerateClick: () => void;
  generationCount: number;
  selectedIds: string[];
  onCropClick: () => void;
  onCancelCrop: () => void;
  onConfirmCrop: () => void;
}

export const FloatingActions: React.FC<FloatingActionsProps> = ({
  stageRef,
  selectionBbox,
  generationRegion,
  showPromptInput,
  isPanning,
  croppingElementId,
  onGenerateClick,
  generationCount,
  selectedIds,
  onCropClick,
  onCancelCrop,
  onConfirmCrop,
}) => {
  const positionStyle = getFloatingButtonPosition(
    stageRef.current,
    selectionBbox,
  );

  return (
    <>
      <div className="fixed items-center gap-2 z-10" style={positionStyle}>
        {generationRegion &&
          !showPromptInput &&
          !isPanning &&
          !croppingElementId && (
            <button
              onClick={onGenerateClick}
              className={cn(
                "px-3 py-1.5 text-sm font-medium bg-indigo-600 rounded-md flex items-center gap-1.5",
                "hover:bg-indigo-500 transition-colors shadow-md border border-indigo-500",
              )}
            >
              <GenerateIcon className="w-4 h-4" />
              Generate {generationCount > 1 ? `${generationCount}×` : ""}
            </button>
          )}
        {selectedIds.length === 1 && !croppingElementId && (
          <button
            onClick={onCropClick}
            className={cn(
              "px-3 py-1.5 text-sm font-medium bg-gray-800 rounded-md flex items-center gap-1.5",
              "hover:bg-gray-700 transition-colors shadow-md border border-gray-700",
            )}
          >
            <CropIcon className="w-4 h-4" />
            Crop
          </button>
        )}
      </div>

      {croppingElementId && (
        <div
          className="fixed flex items-center gap-1.5 z-10"
          style={positionStyle}
        >
          <button
            onClick={onCancelCrop}
            className={cn(
              "px-3 py-1.5 text-sm font-medium bg-gray-800 rounded-md",
              "hover:bg-gray-700 transition-colors shadow-md border border-gray-700",
            )}
          >
            Cancel
          </button>
          <button
            onClick={onConfirmCrop}
            className={cn(
              "px-3 py-1.5 text-sm font-medium bg-indigo-600 rounded-md",
              "hover:bg-indigo-500 transition-colors shadow-md border border-indigo-500",
            )}
          >
            Confirm Crop
          </button>
        </div>
      )}
    </>
  );
};
