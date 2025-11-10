import Konva from 'konva/lib/Core';
import { Rect } from '../types';

/**
 * Captures a specific region of a Konva stage using the native toDataURL method.
 * This function temporarily hides UI elements like transformers to ensure a clean capture.
 * @param stage The Konva.Stage instance to capture from.
 * @param region The rectangular region (in world coordinates) to capture.
 * @returns A Promise that resolves with a data URL (JPEG) of the captured region.
 */
export async function captureCanvasRegion(
    stage: Konva.Stage,
    region: Rect,
): Promise<string> {
    if (!region || region.width <= 0 || region.height <= 0) {
        throw new Error("Invalid selection region for capture.");
    }

    const imageLayer = stage.children?.[0];
    if (!imageLayer) {
        throw new Error("Cannot find the main layer to capture.");
    }

    // Find all transformer nodes on the layer and hide them.
    const transformers = imageLayer.find('Transformer');
    const visibilityState = new Map<Konva.Node, boolean>();
    transformers.forEach(tr => {
        visibilityState.set(tr, tr.visible());
        tr.visible(false);
    });

    imageLayer.draw();

    const dataURL = imageLayer.toDataURL({
        x: region.x,
        y: region.y,
        width: region.width,
        height: region.height,
        pixelRatio: 1, // Use 1 to keep image size reasonable for the API
        mimeType: 'image/jpeg',
        quality: 0.95
    });

    // Restore transformer visibility.
    transformers.forEach(tr => {
        tr.visible(visibilityState.get(tr) ?? true);
    });
    imageLayer.draw();

    if (!dataURL) {
        throw new Error("Failed to capture canvas region. The canvas might be tainted by cross-origin images.");
    }

    return dataURL;
}
