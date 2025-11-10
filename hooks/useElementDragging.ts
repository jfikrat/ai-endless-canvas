import { useState, useRef } from "react";
import Konva from "konva/lib/Core";
import { CanvasElement, Rect, SnapMode } from "../types";
import { SNAP_THRESHOLDS } from "../constants";

const getSnapGuides = (
  draggedBbox: Rect,
  staticElements: CanvasElement[],
  snapThreshold: number,
  stage: Konva.Stage | null,
) => {
  if (!stage) return { lines: [], offsetX: 0, offsetY: 0 };

  const draggedBoxGuides = {
    vertical: [
      draggedBbox.x,
      draggedBbox.x + draggedBbox.width / 2,
      draggedBbox.x + draggedBbox.width,
    ],
    horizontal: [
      draggedBbox.y,
      draggedBbox.y + draggedBbox.height / 2,
      draggedBbox.y + draggedBbox.height,
    ],
  };

  const verticalSnaps: {
    offset: number;
    diff: number;
    line: Konva.LineConfig;
  }[] = [];
  const horizontalSnaps: {
    offset: number;
    diff: number;
    line: Konva.LineConfig;
  }[] = [];

  staticElements.forEach((el) => {
    const staticBoxGuides = {
      vertical: [el.x, el.x + el.width / 2, el.x + el.width],
      horizontal: [el.y, el.y + el.height / 2, el.y + el.height],
    };

    draggedBoxGuides.vertical.forEach((draggedEdge) => {
      staticBoxGuides.vertical.forEach((staticEdge) => {
        const diff = Math.abs(draggedEdge - staticEdge);
        if (diff < snapThreshold) {
          verticalSnaps.push({
            offset: staticEdge - draggedEdge,
            diff: diff,
            line: {
              points: [
                staticEdge,
                Math.min(draggedBbox.y, el.y),
                staticEdge,
                Math.max(draggedBbox.y + draggedBbox.height, el.y + el.height),
              ],
              stroke: "#6366f1",
              strokeWidth: 1 / stage.scaleX(),
              dash: [4, 6],
            },
          });
        }
      });
    });

    draggedBoxGuides.horizontal.forEach((draggedEdge) => {
      staticBoxGuides.horizontal.forEach((staticEdge) => {
        const diff = Math.abs(draggedEdge - staticEdge);
        if (diff < snapThreshold) {
          horizontalSnaps.push({
            offset: staticEdge - draggedEdge,
            diff: diff,
            line: {
              points: [
                Math.min(draggedBbox.x, el.x),
                staticEdge,
                Math.max(draggedBbox.x + draggedBbox.width, el.x + el.width),
                staticEdge,
              ],
              stroke: "#6366f1",
              strokeWidth: 1 / stage.scaleX(),
              dash: [4, 6],
            },
          });
        }
      });
    });
  });

  const bestVerticalSnap = verticalSnaps.sort((a, b) => a.diff - b.diff)[0];
  const bestHorizontalSnap = horizontalSnaps.sort((a, b) => a.diff - b.diff)[0];

  const result = { lines: [] as Konva.LineConfig[], offsetX: 0, offsetY: 0 };

  if (bestVerticalSnap) {
    result.offsetX = bestVerticalSnap.offset;
    result.lines.push(bestVerticalSnap.line);
  }
  if (bestHorizontalSnap) {
    result.offsetY = bestHorizontalSnap.offset;
    result.lines.push(bestHorizontalSnap.line);
  }

  return result;
};

export const useElementDragging = (
  elements: CanvasElement[],
  setElements: (updater: (els: CanvasElement[]) => CanvasElement[]) => void,
  selectedIds: string[],
  setSelectedIds: (ids: string[]) => void,
  snapMode: SnapMode,
  croppingElementId: string | null,
) => {
  const [snapLines, setSnapLines] = useState<Konva.LineConfig[]>([]);
  const dragStartPositions = useRef<Map<string, { x: number; y: number }>>(
    new Map(),
  );
  const activelyDraggedId = useRef<string | null>(null);

  const handleDragStart = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (croppingElementId) return;
    const id = e.target.id();
    activelyDraggedId.current = id;

    const currentSelection = selectedIds.includes(id) ? selectedIds : [id];
    if (!selectedIds.includes(id)) {
      setSelectedIds([id]);
    }

    dragStartPositions.current.clear();
    elements.forEach((el) => {
      if (currentSelection.includes(el.id)) {
        dragStartPositions.current.set(el.id, { x: el.x, y: el.y });
      }
    });
  };

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    const stage = e.target.getStage();
    const activeId = activelyDraggedId.current;
    if (!activeId) return;

    const startPositions = dragStartPositions.current;
    const activeNodeStartPosition = startPositions.get(activeId);
    if (!activeNodeStartPosition) return;

    const newPos = { x: e.target.x(), y: e.target.y() };
    const deltaX = newPos.x - activeNodeStartPosition.x;
    const deltaY = newPos.y - activeNodeStartPosition.y;

    const draggedIds = Array.from(startPositions.keys());
    const draggedElements = elements.filter((el) => draggedIds.includes(el.id));
    if (draggedElements.length === 0) return;

    const draggedBboxStart = {
      x: Math.min(...draggedElements.map((el) => startPositions.get(el.id)!.x)),
      y: Math.min(...draggedElements.map((el) => startPositions.get(el.id)!.y)),
      width: 0,
      height: 0,
    };
    draggedBboxStart.width =
      Math.max(
        ...draggedElements.map((el) => startPositions.get(el.id)!.x + el.width),
      ) - draggedBboxStart.x;
    draggedBboxStart.height =
      Math.max(
        ...draggedElements.map(
          (el) => startPositions.get(el.id)!.y + el.height,
        ),
      ) - draggedBboxStart.y;

    const proposedBbox = {
      ...draggedBboxStart,
      x: draggedBboxStart.x + deltaX,
      y: draggedBboxStart.y + deltaY,
    };

    const staticElements = elements.filter((el) => !draggedIds.includes(el.id));

    const snapThreshold = SNAP_THRESHOLDS[snapMode];
    let guides = { lines: [] as Konva.LineConfig[], offsetX: 0, offsetY: 0 };

    if (snapThreshold > 0) {
      guides = getSnapGuides(
        proposedBbox,
        staticElements,
        snapThreshold,
        stage,
      );
    }

    setSnapLines(guides.lines);

    const finalDeltaX = deltaX + guides.offsetX;
    const finalDeltaY = deltaY + guides.offsetY;

    const nodes = stage?.find(".element");
    if (nodes) {
      (nodes as Konva.Node[]).forEach((node) => {
        const startPos = startPositions.get(node.id());
        if (startPos) {
          node.x(startPos.x + finalDeltaX);
          node.y(startPos.y + finalDeltaY);
        }
      });
    }
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    const stage = e.target.getStage();
    const startPositions = dragStartPositions.current;
    if (startPositions.size === 0) return;

    const activeId = activelyDraggedId.current;
    const activeNode = stage?.findOne(`#${activeId}`);
    const activeNodeStartPosition = activeId
      ? startPositions.get(activeId)
      : null;

    if (!activeNode || !activeNodeStartPosition) {
      dragStartPositions.current.clear();
      activelyDraggedId.current = null;
      setSnapLines([]);
      return;
    }

    const finalPos = { x: activeNode.x(), y: activeNode.y() };
    const deltaX = finalPos.x - activeNodeStartPosition.x;
    const deltaY = finalPos.y - activeNodeStartPosition.y;

    setElements((currentElements) =>
      currentElements.map((el) => {
        const startPos = startPositions.get(el.id);
        if (startPos) {
          return { ...el, x: startPos.x + deltaX, y: startPos.y + deltaY };
        }
        return el;
      }),
    );

    dragStartPositions.current.clear();
    activelyDraggedId.current = null;
    setSnapLines([]);
  };

  return { snapLines, handleDragStart, handleDragMove, handleDragEnd };
};
