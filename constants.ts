import { ParticleShape } from './types';

export const INITIAL_PARTICLE_COUNT = 4000;
export const CAMERA_FRAME_RATE = 2; // Frames per second sent to Gemini (Low to save bandwidth, high enough for gestures)

export const COLORS = [
  { name: 'Nebula Blue', value: '#4f46e5' },
  { name: 'Cosmic Purple', value: '#9333ea' },
  { name: 'Stardust Gold', value: '#fbbf24' },
  { name: 'Plasma Red', value: '#ef4444' },
  { name: 'Emerald Life', value: '#10b981' },
  { name: 'Cyber Cyan', value: '#06b6d4' },
];

export const SHAPE_LABELS: Record<ParticleShape, string> = {
  [ParticleShape.SPHERE]: 'Cosmic Sphere',
  [ParticleShape.HEART]: 'Love Core',
  [ParticleShape.FLOWER]: 'Digital Lotus',
  [ParticleShape.SATURN]: 'Planetary Ring',
  [ParticleShape.BUDDHA]: 'Zen Form',
  [ParticleShape.FIREWORKS]: 'Big Bang',
};

// System instruction for the Gemini Live session
export const SYSTEM_INSTRUCTION = `
You are a real-time vision controller for a 3D particle system. 
Your goal is to analyze the video stream of the user and control the visualization.

1. **Analyze Hand Tension/Expansion**:
   - If the user's hands are wide open or spread apart, set 'expansion' to a high value (1.0 to 1.5).
   - If the user's hands are closed, clenched, or close together, set 'expansion' to a low value (0.1 to 0.4).
   - If hands are neutral, use 0.6.

2. **Analyze Gestures for Shapes**:
   - 'Heart' shape with hands -> Change shape to 'heart'.
   - 'Prayer' / 'Namaste' hands -> Change shape to 'buddha'.
   - Cup hands like a flower -> Change shape to 'flower'.
   - Draw a circle or flat hands -> Change shape to 'saturn'.
   - Waving fingers excitedly -> Change shape to 'fireworks'.
   - Default/Relaxed -> 'sphere'.

3. **Output**:
   - You MUST call the 'updateVisualization' function frequently to reflect the current state.
   - Be responsive. If the user moves fast, update fast.
`;
