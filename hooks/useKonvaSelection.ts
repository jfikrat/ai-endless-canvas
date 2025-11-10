import { useState, useCallback, RefObject, useRef } from 'react';
// FIX: Changed import to bypass local 'konva.ts' file shadowing the npm package.
import Konva from 'konva/lib/Core';
import { AspectRatio, Rect } from '../types';

interface UseKonvaSelectionProps {
    stageRef: RefObject<Konva.Stage>;
    activeRatio: AspectRatio;
}

export const useKonvaSelection = ({ stageRef, activeRatio }: UseKonvaSelectionProps) => {
    const [drawnRect, setDrawnRect] = useState<Rect | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const startPosRef = useRef({ x: 0, y: 0 });

    const getPointerWorldPosition = (stage: Konva.Stage) => {
        const pos = stage.getPointerPosition();
        if (!pos) return null;
        const transform = stage.getAbsoluteTransform().copy().invert();
        return transform.point(pos);
    };

    const onMouseDown = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
        const stage = stageRef.current;
        if (!stage) return;
        const pos = getPointerWorldPosition(stage);
        if (!pos) return;
        
        startPosRef.current = pos;
        setIsDrawing(true);
        setDrawnRect({ ...pos, width: 0, height: 0 }); // Start drawing
    }, [stageRef]);

    const onMouseMove = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
        if (!isDrawing) return;
        const stage = stageRef.current;
        if (!stage) return;
        const pos = getPointerWorldPosition(stage);
        if (!pos) return;

        const { x: x1, y: y1 } = startPosRef.current;
        const width = Math.abs(pos.x - x1);
        const x = Math.min(pos.x, x1);
        let height: number, y: number;

        if (activeRatio.ratio === 0) {
            height = Math.abs(pos.y - y1);
            y = Math.min(pos.y, y1);
        } else {
            height = width / activeRatio.ratio;
            y = pos.y < y1 ? y1 - height : y1;
        }

        setDrawnRect({ x, y, width, height });
    }, [isDrawing, stageRef, activeRatio]);
    
    const onMouseUp = useCallback(() => {
        setIsDrawing(false);
    }, []);

    const clearDrawnRect = useCallback(() => {
        setDrawnRect(null);
    }, []);

    return { drawnRect, isDrawing, onMouseDown, onMouseMove, onMouseUp, clearDrawnRect };
};