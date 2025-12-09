export enum ParticleShape {
  SPHERE = 'sphere',
  HEART = 'heart',
  FLOWER = 'flower',
  SATURN = 'saturn',
  BUDDHA = 'buddha',
  FIREWORKS = 'fireworks'
}

export interface ParticleState {
  expansion: number; // 0.0 to 2.0 (Closed to Wide Open)
  shape: ParticleShape;
  color: string;
}

export interface GeminiControlState {
  isConnected: boolean;
  isStreaming: boolean;
  error: string | null;
}

// Tool Definition Structure for Gemini
export interface ToolCallResponse {
  functionResponses: {
    id: string;
    name: string;
    response: Record<string, any>;
  }[];
}