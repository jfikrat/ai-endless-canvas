import React, { useEffect, useState, useRef } from 'react';
import { Image, Group, Rect } from 'react-konva';
// FIX: Changed import to bypass local 'konva.ts' file shadowing the npm package.
import Konva from 'konva/lib/Core';
import { CanvasElement } from '../types';

interface CanvasImageProps {
  element: CanvasElement;
  onChange: (newAttrs: Partial<CanvasElement>) => void;
  onSelect: (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onDragStart: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => void;
  isDraggable: boolean;
}

export const CanvasImage: React.FC<CanvasImageProps> = ({ element, onChange, onSelect, onDragStart, onDragMove, onDragEnd, isDraggable }) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const imageRef = useRef<Konva.Image>(null);
  const pulseRef = useRef<Konva.Rect>(null);

  // Effect for loading the actual image from its URL
  useEffect(() => {
    if (!element.imageUrl || element.status === 'loading') {
      setImage(null);
      return;
    }
    const img = new window.Image();
    if (!element.imageUrl.startsWith('blob:')) {
      img.crossOrigin = 'Anonymous';
    }
    img.onload = () => setImage(img);
    img.src = element.imageUrl;
  }, [element.imageUrl, element.status]);

  // Effect for the placeholder's loading pulse animation
  useEffect(() => {
    if (element.status === 'loading' && pulseRef.current) {
      const node = pulseRef.current;
      const anim = new Konva.Animation(frame => {
        if (!frame) return;
        const period = 2000;
        const amplitude = 0.4;
        const center = 0.5;
        node.opacity(amplitude * Math.sin((frame.time * 2 * Math.PI) / period) + center);
      }, node.getLayer());
      
      anim.start();
      return () => anim.stop();
    }
  }, [element.status]);


  const handleTransformEnd = () => {
    const node = imageRef.current;
    if (!node) return;

    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    
    node.scaleX(1);
    node.scaleY(1);

    onChange({
      x: node.x(),
      y: node.y(),
      width: Math.max(20, node.width() * scaleX),
      height: Math.max(20, node.height() * scaleY),
    });
  };

  if (element.status === 'loading') {
    return (
      <Group
        id={element.id}
        x={element.x}
        y={element.y}
        width={element.width}
        height={element.height}
      >
        <Rect width={element.width} height={element.height} fill="#374151" cornerRadius={4} />
        <Rect
          ref={pulseRef}
          width={Math.min(element.width * 0.5, 50)}
          height={Math.min(element.height * 0.5, 50)}
          x={element.width / 2 - Math.min(element.width * 0.5, 50) / 2}
          y={element.height / 2 - Math.min(element.height * 0.5, 50) / 2}
          fill="#9ca3af"
          cornerRadius={4}
          opacity={0.5}
        />
      </Group>
    );
  }

  return (
    <Image
      id={element.id}
      ref={imageRef}
      x={element.x}
      y={element.y}
      width={element.width}
      height={element.height}
      image={image}
      crop={element.crop}
      draggable={isDraggable}
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onTransformEnd={handleTransformEnd}
      name="element"
    />
  );
};