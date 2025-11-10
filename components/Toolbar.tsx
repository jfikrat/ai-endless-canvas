import React from "react";
import { AspectRatio, PresetSize, Rect, SnapMode } from "../types";
import {
  UploadIcon,
  FrameIcon,
  MaximizeIcon,
  DownloadIcon,
  MagnetIcon,
} from "./icons";
import { cn } from "../lib/utils";

interface ToolbarProps {
  aspectRatios: AspectRatio[];
  activeRatio: AspectRatio;
  onRatioChange: (ratio: AspectRatio) => void;
  generationCount: number;
  onGenerationCountChange: (count: number) => void;
  onAddImage: () => void;
  onZoomToFit: () => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  canvasWidth: number;
  canvasHeight: number;
  onCanvasWidthChange: (width: number) => void;
  onCanvasHeightChange: (height: number) => void;
  presetSizes: PresetSize[];
  onPresetSizeChange: (size: { width: number; height: number }) => void;
  selectionInfo: Rect | null;
  onDownloadSelection: () => void;
  snapMode: SnapMode;
  onSnapModeChange: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  aspectRatios,
  activeRatio,
  onRatioChange,
  generationCount,
  onGenerationCountChange,
  onAddImage,
  onZoomToFit,
  backgroundColor,
  onBackgroundColorChange,
  canvasWidth,
  canvasHeight,
  onCanvasWidthChange,
  onCanvasHeightChange,
  presetSizes,
  onPresetSizeChange,
  selectionInfo,
  onDownloadSelection,
  snapMode,
  onSnapModeChange,
}) => {
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 bg-gray-900/95 backdrop-blur-md rounded-lg px-3 py-2 flex items-center gap-3 shadow-lg border border-gray-800 flex-wrap justify-center max-w-[95vw]">
      <div className="flex items-center gap-1">
        <button
          onClick={onAddImage}
          className={cn(
            "p-1.5 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors",
            "border border-gray-700 hover:border-gray-600",
          )}
          title="Add Image"
        >
          <UploadIcon className="w-4 h-4" />
        </button>
        <button
          onClick={onDownloadSelection}
          disabled={!selectionInfo}
          className={cn(
            "p-1.5 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors",
            "border border-gray-700 hover:border-gray-600",
            "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gray-800",
          )}
          title="Download Selection"
        >
          <DownloadIcon className="w-4 h-4" />
        </button>
        <button
          onClick={onZoomToFit}
          className={cn(
            "p-1.5 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors",
            "border border-gray-700 hover:border-gray-600",
          )}
          title="Zoom to Fit"
        >
          <FrameIcon className="w-4 h-4" />
        </button>
        <button
          onClick={onSnapModeChange}
          className={cn(
            "px-2 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors flex items-center gap-1.5",
            "border border-gray-700 hover:border-gray-600",
          )}
          title={`Toggle Snap Strength (Current: ${snapMode})`}
        >
          <MagnetIcon className="w-4 h-4" />
          <span className="text-xs capitalize font-medium">{snapMode}</span>
        </button>
        <div className="relative w-8 h-8">
          <label
            htmlFor="bgColor"
            className="text-[10px] text-gray-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none font-medium"
          >
            BG
          </label>
          <input
            type="color"
            id="bgColor"
            value={backgroundColor}
            onChange={(e) => onBackgroundColorChange(e.target.value)}
            className="w-full h-full p-0 border border-gray-700 rounded-md cursor-pointer appearance-none bg-transparent hover:border-gray-600 transition-colors"
            title="Canvas Background Color"
          />
        </div>
      </div>
      <div className="w-px h-6 bg-gray-700/50"></div>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-gray-400 font-medium">Ratio:</span>
        {aspectRatios.map((ratio) => (
          <button
            key={ratio.name}
            onClick={() => onRatioChange(ratio)}
            className={cn(
              "px-2 py-1 text-xs rounded-md transition-colors font-medium",
              "border",
              activeRatio.name === ratio.name
                ? "bg-indigo-600 text-white border-indigo-500"
                : "bg-gray-800 hover:bg-gray-700 border-gray-700 hover:border-gray-600",
            )}
          >
            {ratio.name}
          </button>
        ))}
      </div>
      <div className="w-px h-6 bg-gray-700/50"></div>
      <div className="flex items-center gap-1.5">
        <label
          htmlFor="canvasWidth"
          className="text-xs text-gray-400 font-medium"
        >
          Canvas:
        </label>
        <input
          id="canvasWidth"
          type="number"
          step="10"
          min="100"
          value={canvasWidth}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10);
            onCanvasWidthChange(isNaN(val) ? canvasWidth : Math.max(100, val));
          }}
          className={cn(
            "w-16 bg-gray-900 border border-gray-700 rounded-md px-1.5 py-1 text-xs text-center",
            "focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none",
            "hover:border-gray-600 transition-colors",
          )}
        />
        <span className="text-gray-500 text-xs">×</span>
        <input
          id="canvasHeight"
          type="number"
          step="10"
          min="100"
          value={canvasHeight}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10);
            onCanvasHeightChange(
              isNaN(val) ? canvasHeight : Math.max(100, val),
            );
          }}
          className={cn(
            "w-16 bg-gray-900 border border-gray-700 rounded-md px-1.5 py-1 text-xs text-center",
            "focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none",
            "hover:border-gray-600 transition-colors",
          )}
        />
        <select
          onChange={(e) => {
            const [w, h] = e.target.value.split(",").map(Number);
            if (w && h) onPresetSizeChange({ width: w, height: h });
            e.target.value = "";
          }}
          className={cn(
            "bg-gray-800 border border-gray-700 rounded-md px-2 py-1 text-xs",
            "hover:bg-gray-700 hover:border-gray-600 transition-colors",
            "focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none",
            "cursor-pointer",
          )}
          title="Canvas Size Presets"
        >
          <option value="">Presets...</option>
          {presetSizes.map((size) => (
            <option key={size.name} value={`${size.width},${size.height}`}>
              {size.name} ({size.width}×{size.height})
            </option>
          ))}
        </select>
      </div>
      {selectionInfo && (
        <>
          <div className="w-px h-6 bg-gray-700/50"></div>
          <div
            className="flex items-center gap-1.5 text-xs text-gray-400"
            title="Selection Dimensions (Width × Height)"
          >
            <MaximizeIcon className="w-3.5 h-3.5" />
            <span className="font-medium">
              {Math.round(selectionInfo.width)} ×{" "}
              {Math.round(selectionInfo.height)}
            </span>
          </div>
        </>
      )}
      <div className="w-px h-6 bg-gray-700/50"></div>
      <div className="flex items-center gap-1.5">
        <label
          htmlFor="generationCount"
          className="text-xs text-gray-400 font-medium"
        >
          Gen:
        </label>
        <input
          id="generationCount"
          type="number"
          min="1"
          max="4"
          value={generationCount}
          onChange={(e) =>
            onGenerationCountChange(
              Math.max(1, Math.min(4, parseInt(e.target.value, 10))),
            )
          }
          className={cn(
            "w-12 bg-gray-900 border border-gray-700 rounded-md px-1.5 py-1 text-xs text-center",
            "focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none",
            "hover:border-gray-600 transition-colors",
          )}
        />
      </div>
    </div>
  );
};
