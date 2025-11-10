import React, { useRef, useCallback } from "react";
// FIX: Changed import to bypass local 'konva.ts' file shadowing the npm package.
import Konva from "konva/lib/Core";
import { CanvasElement } from "../types";

interface UseImageLoaderProps {
  setElements: React.Dispatch<React.SetStateAction<CanvasElement[]>>;
  stageRef: React.RefObject<Konva.Stage>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  canvasWidth: number;
  canvasHeight: number;
}

export const useImageLoader = ({
  setElements,
  stageRef,
  setError,
  canvasWidth,
  canvasHeight,
}: UseImageLoaderProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getCenterPosition = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return { x: canvasWidth / 2, y: canvasHeight / 2 };

    const pos = { x: stage.width() / 2, y: stage.height() / 2 };
    const transform = stage.getAbsoluteTransform().copy().invert();
    return transform.point(pos);
  }, [stageRef, canvasWidth, canvasHeight]);

  const addImageToCanvas = useCallback(
    (imageBlob: Blob, position: { x: number; y: number }) => {
      const imageUrl = URL.createObjectURL(imageBlob);
      const img = new Image();
      img.onload = () => {
        const newElement: CanvasElement = {
          id: `new-${Date.now()}`,
          x: position.x - img.naturalWidth / 2,
          y: position.y - img.naturalHeight / 2,
          width: img.naturalWidth,
          height: img.naturalHeight,
          imageUrl: imageUrl,
        };
        setElements((prev) => [...prev, newElement]);
      };
      img.onerror = () => setError("Failed to load image.");
      img.src = imageUrl;
    },
    [setElements, setError],
  );

  const handleAddImageClick = () => fileInputRef.current?.click();

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) addImageToCanvas(file, getCenterPosition());
      if (e.target) e.target.value = "";
    },
    [addImageToCanvas, getCenterPosition],
  );

  const handlePaste = useCallback(
    (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.includes("image")) {
          const blob = item.getAsFile();
          if (blob) addImageToCanvas(blob, getCenterPosition());
          break;
        }
      }
    },
    [addImageToCanvas, getCenterPosition],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;

      const stageContainer = stage.container();
      const containerRect = stageContainer.getBoundingClientRect();
      const relativePos = {
        x: e.clientX - containerRect.left,
        y: e.clientY - containerRect.top,
      };

      const transform = stage.getAbsoluteTransform().copy().invert();
      const dropPosition = transform.point(relativePos);

      if (e.dataTransfer.files?.length) {
        const file = e.dataTransfer.files[0];
        if (file.type.startsWith("image/")) {
          addImageToCanvas(file, dropPosition);
        }
      }
    },
    [stageRef, addImageToCanvas],
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => e.preventDefault(),
    [],
  );

  return {
    fileInputRef,
    handleAddImageClick,
    handleFileChange,
    handlePaste,
    handleDrop,
    handleDragOver,
  };
};
