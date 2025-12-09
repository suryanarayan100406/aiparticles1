import React from 'react';
import { ParticleShape, ParticleState } from '../types';
import { COLORS, SHAPE_LABELS } from '../constants';
import { Camera, Mic, Activity, AlertCircle } from 'lucide-react';

interface ControlsProps {
  state: ParticleState;
  onShapeChange: (shape: ParticleShape) => void;
  onColorChange: (color: string) => void;
  isStreaming: boolean;
  isConnected: boolean;
  onToggleStream: () => void;
  lastCommand?: string;
}

export const Controls: React.FC<ControlsProps> = ({
  state,
  onShapeChange,
  onColorChange,
  isStreaming,
  isConnected,
  onToggleStream,
  lastCommand
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 z-10">
      
      {/* Header / Status */}
      <div className="flex justify-between items-start">
        <div>
           <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
             Gemini Kinetic
           </h1>
           <p className="text-xs text-white/50 max-w-xs mt-1">
             Show hands to control expansion. Use gestures for shapes (Heart, Prayer, Cup, etc).
           </p>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <div className={`px-3 py-1 rounded-full text-xs font-mono flex items-center gap-2 backdrop-blur-md border ${isConnected ? 'bg-green-500/20 border-green-500/50 text-green-200' : 'bg-red-500/20 border-red-500/50 text-red-200'}`}>
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
            {isConnected ? 'LIVE' : 'DISCONNECTED'}
          </div>
          <button 
            onClick={onToggleStream}
            className={`p-2 rounded-full transition-all border backdrop-blur-md ${isStreaming ? 'bg-red-500/20 border-red-500/50 text-red-200 hover:bg-red-500/30' : 'bg-blue-500/20 border-blue-500/50 text-blue-200 hover:bg-blue-500/30'}`}
          >
            {isStreaming ? <Mic size={20} /> : <Camera size={20} />}
          </button>
        </div>
      </div>

      {/* Real-time Feedback */}
      <div className="absolute top-24 right-6 flex flex-col gap-2 items-end">
        {lastCommand && (
          <div className="animate-fade-in-up bg-black/40 backdrop-blur-md border border-white/10 px-4 py-2 rounded-lg text-sm text-blue-200 shadow-xl">
             AI: "{lastCommand}"
          </div>
        )}
         <div className="bg-black/30 backdrop-blur-sm border border-white/5 px-3 py-1 rounded text-xs text-white/60 font-mono">
            Expansion: {state.expansion.toFixed(2)}
         </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-col gap-4 pointer-events-auto max-w-2xl">
        
        {/* Shapes */}
        <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl">
          <div className="text-xs uppercase tracking-wider text-white/40 mb-3 font-semibold flex items-center gap-2">
            <Activity size={12} /> Templates
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.values(ParticleShape).map((shape) => (
              <button
                key={shape}
                onClick={() => onShapeChange(shape)}
                className={`px-4 py-2 rounded-lg text-sm transition-all duration-300 border ${
                  state.shape === shape
                    ? 'bg-white/20 border-white/40 text-white shadow-[0_0_15px_rgba(255,255,255,0.3)]'
                    : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                {SHAPE_LABELS[shape]}
              </button>
            ))}
          </div>
        </div>

        {/* Colors */}
        <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl w-fit">
           <div className="text-xs uppercase tracking-wider text-white/40 mb-3 font-semibold">
            Particle Color
          </div>
          <div className="flex gap-3">
            {COLORS.map((col) => (
              <button
                key={col.name}
                onClick={() => onColorChange(col.value)}
                title={col.name}
                className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${
                  state.color === col.value ? 'border-white scale-110 shadow-lg' : 'border-transparent'
                }`}
                style={{ backgroundColor: col.value }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
