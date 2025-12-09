import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { ParticleSystem } from './components/ParticleSystem';
import { Controls } from './components/Controls';
import { connectToGemini } from './services/geminiService';
import { ParticleState, ParticleShape } from './types';
import { CAMERA_FRAME_RATE, COLORS } from './constants';

const App: React.FC = () => {
  const [particleState, setParticleState] = useState<ParticleState>({
    expansion: 0.6,
    shape: ParticleShape.SPHERE,
    color: COLORS[0].value,
  });

  const [isConnected, setIsConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastAICommand, setLastAICommand] = useState<string>("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<any>(null); // Keep track of the active session
  const streamIntervalRef = useRef<number | null>(null);

  // Helper to convert blob to base64
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleToolCall = useCallback((expansion: number, shape?: ParticleShape) => {
    setParticleState((prev) => {
      const newState = { ...prev };
      // Smooth interpolation is handled in ParticleSystem, here we just set target
      // But let's clamp expansion
      newState.expansion = Math.max(0.1, Math.min(2.0, expansion));
      
      if (shape) {
        newState.shape = shape;
        setLastAICommand(`Changed to ${shape}`);
      } else {
         // Just expansion update, maybe don't spam UI
      }
      return newState;
    });
  }, []);

  const startStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 },
        audio: true 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsStreaming(true);

      // Connect to Gemini
      const session = await connectToGemini(
        handleToolCall,
        () => setIsConnected(true),
        (err) => {
           console.error("Gemini Error", err);
           setIsConnected(false);
           setIsStreaming(false);
           setLastAICommand("Error: " + err.message);
        },
        () => {
           setIsConnected(false);
           setIsStreaming(false);
        }
      );

      sessionRef.current = session;

      // Start Frame Loop
      if (session) {
         startFrameTransmission(session);
      }

    } catch (err) {
      console.error("Failed to access camera", err);
      setLastAICommand("Camera Error. Check permissions.");
    }
  };

  const startFrameTransmission = (session: any) => {
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);

    streamIntervalRef.current = window.setInterval(async () => {
      if (!videoRef.current || !canvasRef.current || !session) return;
      
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return;

      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      ctx.drawImage(videoRef.current, 0, 0);

      // Compress slightly to save bandwidth
      canvasRef.current.toBlob(async (blob) => {
        if (blob) {
           const base64Data = await blobToBase64(blob);
           const data = base64Data.split(',')[1]; // Remove "data:image/jpeg;base64," prefix
           
           try {
             // Send using the session object directly
             // The Live API documentation says we should use session.sendRealtimeInput
             await session.sendRealtimeInput({
               media: { mimeType: 'image/jpeg', data: data }
             });
             
             // We also assume audio is being handled automatically if we passed the stream? 
             // Actually, the prompt examples show manual audio handling via scriptProcessor for audio-in.
             // For simplicity in this visual demo, we focus on Video. 
             // If we wanted Audio in, we would attach a script processor node here.
           } catch (e) {
             console.error("Error sending frame", e);
           }
        }
      }, 'image/jpeg', 0.6);

    }, 1000 / CAMERA_FRAME_RATE);
  };

  const stopStream = () => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }

    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }

    // Usually no direct "disconnect" method exposed on the session object easily in standard docs
    // but the `onclose` callback handles state. We can force a reload or just let it time out if needed.
    // Ideally we would call session.close() if available.
    // For now, we just reset UI state.
    setIsStreaming(false);
    setIsConnected(false);
    sessionRef.current = null;
  };

  // Cleanup on mount/unmount
  useEffect(() => {
    return () => stopStream();
  }, []);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* Hidden Video/Canvas for Processing */}
      <video ref={videoRef} className="hidden" muted playsInline />
      <canvas ref={canvasRef} className="hidden" />

      {/* 3D Scene */}
      <Canvas camera={{ position: [0, 0, 12], fov: 60 }}>
        <color attach="background" args={['#050505']} />
        <ambientLight intensity={0.5} />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <ParticleSystem state={particleState} />
        <OrbitControls enableZoom={true} enablePan={false} autoRotate autoRotateSpeed={0.5} />
      </Canvas>

      {/* UI Overlay */}
      <Controls 
        state={particleState}
        onShapeChange={(shape) => setParticleState(s => ({ ...s, shape }))}
        onColorChange={(color) => setParticleState(s => ({ ...s, color }))}
        isStreaming={isStreaming}
        isConnected={isConnected}
        onToggleStream={() => isStreaming ? stopStream() : startStream()}
        lastCommand={lastAICommand}
      />
    </div>
  );
};

export default App;
