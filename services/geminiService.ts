import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";

// Validate API key at module initialization
const apiKey = process.env.API_KEY;
if (!apiKey || apiKey === "PLACEHOLDER_API_KEY" || apiKey.trim() === "") {
  throw new Error(
    "GEMINI_API_KEY is not configured. Please set it in .env.local file.\n" +
      "Get your API key from: https://ai.google.dev/",
  );
}

const ai = new GoogleGenAI({ apiKey });

export const structurePrompt = async (
  prompt: string,
  base64Image?: string,
): Promise<string> => {
  if (!prompt.trim()) {
    return "";
  }
  try {
    const systemInstruction = `You are a prompt rewriting assistant for an AI image editor. Your task is to take a user's rough instruction and the context of an existing image, and turn it into a clear, concise editing prompt for the AI.
- **Preserve original intent:** If the user wants to add, remove, or change something, make sure the prompt reflects that specific action.
- **Focus on editing:** Your output should be a command to *edit* the image, not generate a new one. For example, instead of 'A beautiful landscape with a river', use 'add a river flowing through the landscape'.
- **Be specific but concise:** Enhance the user's prompt with visual details where appropriate, but keep the instruction focused on the requested change.
- **Respond only with the prompt:** Do not add any conversational text or explanations.

Example:
User prompt: 'put a cat on the chair'
Your response: 'Add a fluffy tabby cat sleeping on the armchair.'`;

    let requestContents;

    if (base64Image) {
      const imagePart = {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Image.split(",")[1],
        },
      };
      const textPart = { text: `User prompt: "${prompt}"` };
      requestContents = { parts: [imagePart, textPart] };
    } else {
      requestContents = `User prompt: "${prompt}"`;
    }

    const response = await ai.models.generateContent({
      // Fix: Use correct model name 'gemini-2.5-flash' for basic text tasks.
      model: "gemini-2.5-flash",
      contents: requestContents,
      config: {
        systemInstruction,
      },
    });

    return response.text.trim();
  } catch (error) {
    console.error("Error structuring prompt:", error);
    throw new Error("Failed to structure prompt. Please try again.");
  }
};

export const editImage = async (
  base64Image: string,
  prompt: string,
): Promise<string> => {
  try {
    const imagePart = {
      inlineData: {
        mimeType: "image/jpeg",
        data: base64Image.split(",")[1],
      },
    };

    const textPart = {
      text: prompt,
    };

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: { parts: [imagePart, textPart] },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;

    if (!parts) {
      if (response.promptFeedback?.blockReason) {
        throw new Error(
          `Request was blocked: ${response.promptFeedback.blockReason}`,
        );
      }
      if (response.text) {
        throw new Error(`Image generation failed: ${response.text}`);
      }
      throw new Error(
        "Image generation failed. The API returned an empty response.",
      );
    }

    for (const part of parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:image/png;base64,${base64ImageBytes}`;
      }
    }
    throw new Error("No image generated in the response.");
  } catch (error) {
    console.error("Error editing image:", error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("An unknown error occurred during image generation.");
  }
};
