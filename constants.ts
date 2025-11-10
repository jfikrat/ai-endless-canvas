import { AspectRatio, CanvasElement, PresetSize } from './types';

export const DEFAULT_CANVAS_WIDTH = 10000;
export const DEFAULT_CANVAS_HEIGHT = 10000;

export const PRESET_CANVAS_SIZES: PresetSize[] = [
  { name: '10k Square (Default)', width: 10000, height: 10000 },
  { name: '4K', width: 3840, height: 2160 },
  { name: 'Full HD', width: 2560, height: 1440 },
  { name: 'HD', width: 1920, height: 1080 },
  { name: 'Instagram Post', width: 1080, height: 1080 },
  { name: 'Instagram Story', width: 1080, height: 1920 },
];

export const ASPECT_RATIOS: AspectRatio[] = [
  { name: 'Free-form', ratio: 0 },
  { name: 'Square (1:1)', ratio: 1 / 1 },
  { name: 'Portrait (4:5)', ratio: 4 / 5 },
  { name: 'Story (9:16)', ratio: 9 / 16 },
  { name: 'Landscape (16:9)', ratio: 16 / 9 },
  { name: 'Classic (4:3)', ratio: 4 / 3 },
];

export const INITIAL_ELEMENTS: CanvasElement[] = [
    {
        id: 'initial-1',
        x: 850,
        y: 800,
        width: 600,
        height: 400,
        imageUrl: 'https://picsum.photos/seed/writing/600/400',
    },
    {
        id: 'initial-2',
        x: 1500,
        y: 800,
        width: 400,
        height: 400,
        imageUrl: 'https://picsum.photos/seed/clouds/400/400',
    },
    {
        id: 'initial-3',
        x: 1950,
        y: 800,
        width: 300,
        height: 200,
        imageUrl: 'https://picsum.photos/seed/purse/300/200',
    },
    {
        id: 'initial-4',
        x: 2300,
        y: 800,
        width: 300,
        height: 450,
        imageUrl: 'https://picsum.photos/seed/forest/300/450',
    }
];

// Enhanced snapping thresholds for a stronger "magnet" effect.
export const SNAP_THRESHOLDS = { off: 0, light: 15, strong: 30 };
