
import React, { useState, useEffect } from 'react';
import { WandIcon, SparklesIcon } from './icons';

interface PromptInputProps {
  onGenerate: (prompt: string) => void;
  onStructure: (prompt: string) => Promise<string>;
  onCancel: () => void;
  isProcessing: boolean;
}

export const PromptInput: React.FC<PromptInputProps> = ({
  onGenerate,
  onStructure,
  onCancel,
  isProcessing,
}) => {
  const [prompt, setPrompt] = useState('');
  const [isStructuring, setIsStructuring] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);


  const handleStructureClick = async () => {
    setIsStructuring(true);
    try {
      const newPrompt = await onStructure(prompt);
      setPrompt(newPrompt);
    } catch (error) {
        // Error will be shown via App's error state
    } finally {
      setIsStructuring(false);
    }
  };

  const handleGenerateClick = () => {
    if (prompt.trim()) {
      onGenerate(prompt);
    }
  };

  const isLoading = isProcessing || isStructuring;

  return (
    <div className="fixed top-0 left-0 w-full h-full bg-black/50 z-20 flex justify-center items-start pt-12 md:pt-24" onClick={onCancel}>
      <div className="w-full max-w-2xl bg-gray-800 rounded-xl shadow-2xl border border-gray-700 p-4 mx-4 flex flex-col gap-3" onClick={(e) => e.stopPropagation()}>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe what you want to create or change..."
          className="w-full h-24 bg-gray-900 border border-gray-600 rounded-lg p-3 resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-colors"
          disabled={isLoading}
          autoFocus
        />
        <div className="flex justify-between items-center gap-2">
            <button
                onClick={handleStructureClick}
                disabled={isLoading || !prompt.trim()}
                className="px-4 py-2 text-sm font-semibold bg-gray-700 rounded-lg flex items-center gap-2 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
                {isStructuring ? (
                    <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                ) : (
                    <WandIcon className="w-5 h-5" />
                )}
                Structure Prompt
            </button>
            <div className="flex items-center gap-2">
                 <button
                    onClick={onCancel}
                    disabled={isLoading}
                    className="px-4 py-2 text-sm font-semibold bg-gray-600 rounded-lg hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    Cancel
                </button>
                <button
                    onClick={handleGenerateClick}
                    disabled={isLoading || !prompt.trim()}
                    className="px-6 py-2 text-sm font-semibold bg-indigo-600 rounded-lg flex items-center gap-2 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {isProcessing ? (
                        <>
                        <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                         Generating...
                        </>
                    ) : (
                        <>
                        <SparklesIcon className="w-5 h-5" />
                         Generate
                        </>
                    )}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};
