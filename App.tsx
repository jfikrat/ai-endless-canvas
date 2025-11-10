import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
// FIX: Changed import to bypass local 'konva.ts' file shadowing the npm package.
import Konva from "konva/lib/Core";
import {
  Stage,
  Layer,
  Rect as KonvaRect,
  Line as KonvaLine,
} from "react-konva";
import { CanvasElement, AspectRatio, Rect, SnapMode } from "./types";
import {
  ASPECT_RATIOS,
  INITIAL_ELEMENTS,
  DEFAULT_CANVAS_WIDTH,
  DEFAULT_CANVAS_HEIGHT,
  PRESET_CANVAS_SIZES,
} from "./constants";
import { captureCanvasRegion } from "./utils/canvasUtils";
import { Toolbar } from "./components/Toolbar";
import { PromptInput } from "./components/PromptInput";
import { CanvasImage } from "./components/CanvasImage";
import { TransformerComponent } from "./components/TransformerComponent";
import { useKonvaSelection } from "./hooks/useKonvaSelection";
import { CanvasWrapper } from "./components/CanvasWrapper";
import { useHistoryState } from "./hooks/useHistoryState";
import { useImageLoader } from "./hooks/useImageLoader";
import { useElementDragging } from "./hooks/useElementDragging";
import { useCropping } from "./hooks/useCropping";
import { useGeneration } from "./hooks/useGeneration";
import { FloatingActions } from "./components/FloatingActions";
import { ErrorDisplay } from "./components/ErrorDisplay";

const App: React.FC = () => {
  const {
    state: elements,
    setState: setElements,
    undo,
    redo,
  } = useHistoryState<CanvasElement[]>(INITIAL_ELEMENTS);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeRatio, setActiveRatio] = useState<AspectRatio>(ASPECT_RATIOS[0]);
  const [generationCount, setGenerationCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [backgroundColor, setBackgroundColor] = useState<string>("#111827");
  const [canvasWidth, setCanvasWidth] = useState<number>(DEFAULT_CANVAS_WIDTH);
  const [canvasHeight, setCanvasHeight] = useState<number>(
    DEFAULT_CANVAS_HEIGHT,
  );
  const [isPanning, setIsPanning] = useState(false);
  const [snapMode, setSnapMode] = useState<SnapMode>("light");

  const stageRef = useRef<Konva.Stage>(null);
  const cropTransformerRef = useRef<Konva.Transformer>(null);

  const {
    drawnRect,
    isDrawing,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    clearDrawnRect,
  } = useKonvaSelection({ stageRef, activeRatio });
  const {
    fileInputRef,
    handleAddImageClick,
    handleFileChange,
    handlePaste,
    handleDrop,
    handleDragOver,
  } = useImageLoader({
    setElements,
    stageRef,
    setError,
    canvasWidth,
    canvasHeight,
  });

  const {
    croppingElementId,
    croppingElement,
    handleStartCrop,
    handleConfirmCrop,
    handleCancelCrop,
  } = useCropping(
    elements,
    setElements,
    selectedIds,
    setSelectedIds,
    stageRef,
    cropTransformerRef,
  );
  const { snapLines, handleDragStart, handleDragMove, handleDragEnd } =
    useElementDragging(
      elements,
      setElements,
      selectedIds,
      setSelectedIds,
      snapMode,
      croppingElementId,
    );

  useEffect(() => {
    if (!isDrawing && drawnRect) {
      const selectionRect = drawnRect;
      const touchedIds = elements
        .filter((el) => {
          const elRect = {
            x: el.x,
            y: el.y,
            width: el.width,
            height: el.height,
          };
          // AABB intersection test in world coordinates
          return (
            selectionRect.x < elRect.x + elRect.width &&
            selectionRect.x + selectionRect.width > elRect.x &&
            selectionRect.y < elRect.y + elRect.height &&
            selectionRect.y + selectionRect.height > elRect.y
          );
        })
        .map((el) => el.id);

      // Replace the current selection with the new one.
      setSelectedIds(touchedIds);

      clearDrawnRect();
    }
  }, [isDrawing, drawnRect, clearDrawnRect, elements]);

  const handleStageMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;
    if (e.evt.button === 1) {
      setIsPanning(true);
      stage.startDrag();
      stage.container().style.cursor = "grabbing";
      e.evt.preventDefault();
      return;
    }
    if (e.evt.button === 0 && e.target === e.currentTarget) onMouseDown(e);
  };

  const handleStageMouseUp = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const stage = stageRef.current;
    if (stage) {
      stage.stopDrag();
      stage.container().style.cursor = "default";
    }
    setIsPanning(false);
    if (!drawnRect && e.target === e.currentTarget) {
      setSelectedIds([]);
      handleCancelCrop();
    }
    onMouseUp();
  };

  const handleElementChange = useCallback(
    (id: string, newAttrs: Partial<CanvasElement>) => {
      setElements((els) =>
        els.map((el) => (el.id === id ? { ...el, ...newAttrs } : el)),
      );
    },
    [setElements],
  );

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;
    e.evt.preventDefault();
    const scaleBy = 1.1;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };
    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    stage.scale({ x: newScale, y: newScale });
    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    };
    stage.position(newPos);
    stage.batchDraw();
  };

  const handleSelect = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (croppingElementId) return;
      clearDrawnRect();
      const clickedId = e.target.id();
      const metaPressed = e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey;
      if (!metaPressed) setSelectedIds([clickedId]);
      else
        setSelectedIds((prev) =>
          prev.includes(clickedId)
            ? prev.filter((id) => id !== clickedId)
            : [...prev, clickedId],
        );
    },
    [clearDrawnRect, croppingElementId],
  );

  const handleZoomToFit = useCallback(
    (targetElements: CanvasElement[] = elements) => {
      const stage = stageRef.current;
      if (!stage) return;
      const elementsToFit =
        targetElements.length > 0
          ? targetElements
          : [{ x: 0, y: 0, width: canvasWidth, height: canvasHeight }];

      // Safety check: elementsToFit should never be empty due to above logic
      if (elementsToFit.length === 0) return;

      const minX = Math.min(...elementsToFit.map((el) => el.x));
      const minY = Math.min(...elementsToFit.map((el) => el.y));
      const maxX = Math.max(...elementsToFit.map((el) => el.x + el.width));
      const maxY = Math.max(...elementsToFit.map((el) => el.y + el.height));
      const bboxWidth = maxX - minX;
      const bboxHeight = maxY - minY;
      if (bboxWidth === 0 || bboxHeight === 0) return;
      const PADDING = 120;
      const newZoom = Math.min(
        (window.innerWidth - PADDING * 2) / bboxWidth,
        (window.innerHeight - PADDING * 2) / bboxHeight,
        2,
      );
      stage.scale({ x: newZoom, y: newZoom });
      stage.position({
        x: window.innerWidth / 2 - (minX + bboxWidth / 2) * newZoom,
        y: window.innerHeight / 2 - (minY + bboxHeight / 2) * newZoom,
      });
      stage.batchDraw();
    },
    [elements, canvasWidth, canvasHeight],
  );

  useEffect(() => {
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [handlePaste]);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
      } else if (e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedIds.length > 0 &&
        !croppingElementId
      ) {
        e.preventDefault();
        setElements((els) => {
          // Cleanup blob URLs before removing elements
          els.forEach((el) => {
            if (
              selectedIds.includes(el.id) &&
              el.imageUrl.startsWith("blob:")
            ) {
              URL.revokeObjectURL(el.imageUrl);
            }
          });
          return els.filter((el) => !selectedIds.includes(el.id));
        });
        setSelectedIds([]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIds, undo, redo, setElements, croppingElementId]);
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);
  useEffect(() => {
    handleZoomToFit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup blob URLs on unmount
  useEffect(() => {
    return () => {
      elements.forEach((el) => {
        if (el.imageUrl.startsWith("blob:")) {
          URL.revokeObjectURL(el.imageUrl);
        }
      });
    };
  }, [elements]);

  const selectionBbox = useMemo(() => {
    if (selectedIds.length === 0) return null;
    const selectedElements = elements.filter((el) =>
      selectedIds.includes(el.id),
    );
    // Additional check after filtering
    if (selectedElements.length === 0) return null;
    const minX = Math.min(...selectedElements.map((el) => el.x));
    const minY = Math.min(...selectedElements.map((el) => el.y));
    const maxX = Math.max(...selectedElements.map((el) => el.x + el.width));
    const maxY = Math.max(...selectedElements.map((el) => el.y + el.height));
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }, [selectedIds, elements]);

  const generationRegion = drawnRect ? drawnRect : selectionBbox;
  const {
    isProcessing,
    showPromptInput,
    setShowPromptInput,
    handleStructurePrompt,
    handleGenerate,
  } = useGeneration(
    generationRegion,
    stageRef,
    generationCount,
    setElements,
    setSelectedIds,
    clearDrawnRect,
    setError,
  );

  const handleDownloadSelection = useCallback(async () => {
    const stage = stageRef.current;
    if (!generationRegion || !stage) return;
    try {
      const dataURL = await captureCanvasRegion(stage, generationRegion);
      const link = document.createElement("a");
      link.download = `canvas-selection-${Date.now()}.jpg`;
      link.href = dataURL;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [generationRegion]);

  const handleSnapModeChange = () =>
    setSnapMode((current) =>
      current === "off" ? "light" : current === "light" ? "strong" : "off",
    );

  return (
    <div
      className="w-screen h-screen relative overflow-hidden"
      style={{ backgroundColor }}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
      />
      <CanvasWrapper onDrop={handleDrop} onDragOver={handleDragOver}>
        <Stage
          ref={stageRef}
          width={window.innerWidth}
          height={window.innerHeight}
          onWheel={handleWheel}
          onMouseDown={handleStageMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={handleStageMouseUp}
        >
          <Layer>
            <KonvaRect
              name="background"
              x={0}
              y={0}
              width={canvasWidth}
              height={canvasHeight}
              fill={backgroundColor}
              shadowColor="black"
              shadowBlur={20}
              shadowOpacity={0.5}
              listening={false}
            />
            {elements.map((el) => (
              <CanvasImage
                key={el.id}
                element={el}
                onChange={(newAttrs) => handleElementChange(el.id, newAttrs)}
                onSelect={handleSelect}
                onDragStart={handleDragStart}
                onDragMove={handleDragMove}
                onDragEnd={handleDragEnd}
                isDraggable={!croppingElementId}
              />
            ))}
            <TransformerComponent
              selectedIds={selectedIds}
              isVisible={!croppingElementId}
            />
            {croppingElement && (
              <React.Fragment key={`crop-ui-${croppingElement.id}`}>
                <KonvaRect
                  x={croppingElement.x}
                  y={croppingElement.y}
                  width={croppingElement.width}
                  height={croppingElement.height}
                  fill="rgba(0,0,0,0.7)"
                  listening={false}
                />
                <KonvaRect
                  id={`crop-rect-${croppingElement.id}`}
                  x={croppingElement.x}
                  y={croppingElement.y}
                  width={croppingElement.width}
                  height={croppingElement.height}
                  stroke="white"
                  strokeWidth={1 / (stageRef.current?.scaleX() ?? 1)}
                  dash={[4, 4]}
                  onTransform={(e) => {
                    const node = e.target;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    node.width(Math.max(5, node.width() * scaleX));
                    node.height(Math.max(5, node.height() * scaleY));
                  }}
                />
                <TransformerComponent
                  ref={cropTransformerRef}
                  selectedIds={[`crop-rect-${croppingElement.id}`]}
                  isVisible={true}
                  keepRatio={false}
                  boundBoxFunc={(_, newBox) => {
                    const el = croppingElement;
                    const newX = Math.max(el.x, newBox.x);
                    const newY = Math.max(el.y, newBox.y);
                    const newWidth =
                      Math.min(el.x + el.width, newBox.x + newBox.width) - newX;
                    const newHeight =
                      Math.min(el.y + el.height, newBox.y + newBox.height) -
                      newY;
                    return {
                      x: newX,
                      y: newY,
                      width: Math.max(1, newWidth),
                      height: Math.max(1, newHeight),
                    };
                  }}
                />
              </React.Fragment>
            )}
          </Layer>
          <Layer>
            {drawnRect && (
              <KonvaRect
                {...drawnRect}
                fill="rgba(99, 102, 241, 0.2)"
                stroke="#6366f1"
                strokeWidth={1 / (stageRef.current?.scaleX() ?? 1)}
                dash={[4, 4]}
              />
            )}
            {snapLines.map((line, i) => (
              <KonvaLine key={i} {...line} />
            ))}
          </Layer>
        </Stage>
      </CanvasWrapper>
      <FloatingActions
        {...{
          stageRef,
          selectionBbox,
          generationRegion,
          showPromptInput,
          isPanning,
          croppingElementId,
          onGenerateClick: () => setShowPromptInput(true),
          generationCount,
          selectedIds,
          onCropClick: handleStartCrop,
          onCancelCrop: handleCancelCrop,
          onConfirmCrop: handleConfirmCrop,
        }}
      />
      <Toolbar
        {...{
          aspectRatios: ASPECT_RATIOS,
          activeRatio,
          onRatioChange: setActiveRatio,
          generationCount,
          onGenerationCountChange: setGenerationCount,
          onAddImage: handleAddImageClick,
          onZoomToFit: () => handleZoomToFit(),
          backgroundColor,
          onBackgroundColorChange: setBackgroundColor,
          canvasWidth,
          canvasHeight,
          onCanvasWidthChange: setCanvasWidth,
          onCanvasHeightChange: setCanvasHeight,
          presetSizes: PRESET_CANVAS_SIZES,
          onPresetSizeChange: ({ width, height }) => {
            setCanvasWidth(width);
            setCanvasHeight(height);
          },
          selectionInfo: generationRegion,
          onDownloadSelection: handleDownloadSelection,
          snapMode,
          onSnapModeChange: handleSnapModeChange,
        }}
      />
      {showPromptInput && (
        <PromptInput
          onGenerate={handleGenerate}
          onStructure={handleStructurePrompt}
          onCancel={() => setShowPromptInput(false)}
          isProcessing={isProcessing}
        />
      )}
      <ErrorDisplay error={error} />
    </div>
  );
};

export default App;
