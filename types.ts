
export interface CanvasElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  imageUrl: string;
  status?: 'loading' | 'loaded';
  crop?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AspectRatio {
  name: string;
  ratio: number; // width / height
}

export interface PresetSize {
  name: string;
  width: number;
  height: number;
}

export type SnapMode = 'off' | 'light' | 'strong';