import React, { useState } from 'react';
import Konva from 'konva/lib/Core';
import { CanvasElement, Rect } from '../types';
import { captureCanvasRegion } from '../utils/canvasUtils';
import { structurePrompt, editImage } from '../services/geminiService';

export const useGeneration = (
    generationRegion: Rect | null,
    stageRef: React.RefObject<Konva.Stage>,
    generationCount: number,
    setElements: (updater: (els: CanvasElement[]) => CanvasElement[]) => void,
    setSelectedIds: (ids: string[]) => void,
    clearDrawnRect: () => void,
    setError: (error: string | null) => void,
) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [showPromptInput, setShowPromptInput] = useState(false);

    const handleCapture = async () => {
        const stage = stageRef.current;
        if (!generationRegion || !stage) {
            throw new Error("Cannot generate without a selection or stage reference.");
        }
        return await captureCanvasRegion(stage, generationRegion);
    };

    const handleStructurePrompt = async (prompt: string): Promise<string> => {
        if (!generationRegion) return prompt;
        setError(null);
        try {
            const capturedImage = await handleCapture();
            return await structurePrompt(prompt, capturedImage);
        } catch (err) {
            setError((err as Error).message);
            return prompt;
        }
    };
    
    const handleGenerate = async (prompt: string) => {
        if (!generationRegion) return;
        setIsProcessing(true);
        setError(null);
        setShowPromptInput(false);

        const placeholderElements: CanvasElement[] = Array(generationCount).fill(0).map((_, i) => ({
            id: `gen-placeholder-${Date.now()}-${i}`,
            x: generationRegion.x + (i * (generationRegion.width + 20)),
            y: generationRegion.y,
            width: generationRegion.width,
            height: generationRegion.height,
            imageUrl: '',
            status: 'loading' as const,
        }));

        setElements(prev => [...prev, ...placeholderElements]);
        setSelectedIds([]);
        clearDrawnRect();

        try {
            const capturedImage = await handleCapture();
            
            const generationPromises = placeholderElements.map(async (placeholder) => {
                const newImageUrl = await editImage(capturedImage, prompt);
                return { placeholderId: placeholder.id, newImageUrl };
            });

            const results = await Promise.all(generationPromises);

            setElements(currentElements => {
                const newElements = [...currentElements];
                results.forEach(({ placeholderId, newImageUrl }) => {
                    const index = newElements.findIndex(el => el.id === placeholderId);
                    if (index !== -1) {
                        newElements[index] = { ...newElements[index], imageUrl: newImageUrl, status: 'loaded' };
                    }
                });
                return newElements;
            });

        } catch (err) {
            setError((err as Error).message);
            setElements(currentElements => 
                currentElements.filter(el => !placeholderElements.some(p => p.id === el.id))
            );
        } finally {
            setIsProcessing(false);
        }
    };

    return { isProcessing, showPromptInput, setShowPromptInput, handleStructurePrompt, handleGenerate };
};