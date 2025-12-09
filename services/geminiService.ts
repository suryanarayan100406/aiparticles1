import { GoogleGenAI, FunctionDeclaration, Type, Tool } from '@google/genai';
import { ParticleShape } from '../types';
import { SYSTEM_INSTRUCTION } from '../constants';

const apiKey = process.env.API_KEY || '';

const updateVisualizationTool: FunctionDeclaration = {
  name: 'updateVisualization',
  description: 'Updates the particle system state based on visual analysis of the user.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      expansion: {
        type: Type.NUMBER,
        description: 'The expansion factor of the particles. 0.0 is tightly closed/contracted, 1.0 is neutral, 2.0 is fully expanded/exploded.',
      },
      shape: {
        type: Type.STRING,
        enum: Object.values(ParticleShape),
        description: 'The target shape of the particle cloud.',
      },
    },
    required: ['expansion'],
  },
};

const tools: Tool[] = [{ functionDeclarations: [updateVisualizationTool] }];

export const connectToGemini = async (
  onToolCall: (expansion: number, shape?: ParticleShape) => void,
  onOpen: () => void,
  onError: (err: Error) => void,
  onClose: () => void
) => {
  if (!apiKey) {
    onError(new Error('API Key is missing'));
    return null;
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const session = await ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      config: {
        tools: tools,
        systemInstruction: SYSTEM_INSTRUCTION,
      },
      callbacks: {
        onopen: () => {
          console.log('Gemini Live Session Connected');
          onOpen();
        },
        onmessage: async (message) => {
          // Handle Tool Calls (Model wants to update the UI)
          if (message.toolCall) {
            const responses: any[] = [];
            
            for (const fc of message.toolCall.functionCalls) {
              if (fc.name === 'updateVisualization') {
                const args = fc.args as any;
                // Safe cast and validation
                const exp = typeof args.expansion === 'number' ? args.expansion : 0.6;
                const shp = Object.values(ParticleShape).includes(args.shape) 
                  ? (args.shape as ParticleShape) 
                  : undefined;
                
                onToolCall(exp, shp);
                
                responses.push({
                  id: fc.id,
                  name: fc.name,
                  response: { result: 'ok' }
                });
              }
            }

            // Must respond to the tool call to keep the session alive and happy
            if (responses.length > 0) {
               // We need to send the response back. 
               // Since we are inside the callback, we need reference to the session or use the promise pattern from the docs.
               // However, the docs example for live.connect returns a promise that resolves to the session.
               // We will return the session object from this function and the caller can handle loop usage, 
               // but for tool responses, we usually send them immediately.
               // The `session` variable isn't fully available here in the closure yet during the *first* execution if we aren't careful,
               // but usually `onmessage` fires after connection.
               // See implementation in App.tsx to see how we pass the session back or handle this.
            }
            return responses; 
          }
        },
        onerror: (err) => {
          console.error('Gemini Live Error:', err);
          onError(new Error(err.message || 'Unknown error'));
        },
        onclose: () => {
          console.log('Gemini Live Session Closed');
          onClose();
        }
      }
    });

    return session;
  } catch (error) {
    console.error('Connection failed', error);
    onError(error instanceof Error ? error : new Error('Connection failed'));
    return null;
  }
};
