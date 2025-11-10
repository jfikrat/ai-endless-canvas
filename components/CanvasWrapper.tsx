import React from 'react';

interface CanvasWrapperProps {
    children: React.ReactNode;
    onDrop: (e: React.DragEvent) => void;
    onDragOver: (e: React.DragEvent) => void;
}

export const CanvasWrapper: React.FC<CanvasWrapperProps> = ({ children, onDrop, onDragOver }) => {
    return (
        <div onDrop={onDrop} onDragOver={onDragOver} className="w-full h-full">
            {children}
        </div>
    );
};
