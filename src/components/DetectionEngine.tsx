import React, { useRef, useEffect, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import { Camera, Loader2, ShieldAlert } from 'lucide-react';
import { Detection } from '../types';

interface DetectionEngineProps {
  onDetections: (detections: Detection[]) => void;
}

export const DetectionEngine: React.FC<DetectionEngineProps> = ({ onDetections }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [model, setModel] = useState<cocoSsd.ObjectDetection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadModel = async () => {
      try {
        await tf.ready();
        const loadedModel = await cocoSsd.load();
        setModel(loadedModel);
        setIsLoading(false);
      } catch (err) {
        setError('Failed to load AI model');
        setIsLoading(false);
      }
    };
    loadModel();
  }, []);

  useEffect(() => {
    if (!isLoading && !error) {
      startCamera();
    }
  }, [isLoading, error]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError('Camera access denied');
    }
  };

  useEffect(() => {
    let animationId: number;

    const detect = async () => {
      if (model && videoRef.current && videoRef.current.readyState === 4) {
        const predictions = await model.detect(videoRef.current);
        const people = predictions.filter(p => p.class === 'person');
        onDetections(people as Detection[]);

        // Draw boxes
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 2;
            ctx.font = '12px JetBrains Mono';
            ctx.fillStyle = '#10b981';

            people.forEach(prediction => {
              const [x, y, width, height] = prediction.bbox;
              ctx.strokeRect(x, y, width, height);
              ctx.fillText(
                `PERSON ${Math.round(prediction.score * 100)}%`,
                x,
                y > 10 ? y - 5 : 10
              );
            });
          }
        }
      }
      animationId = requestAnimationFrame(detect);
    };

    if (model) {
      detect();
    }

    return () => cancelAnimationFrame(animationId);
  }, [model, onDetections]);

  return (
    <div className="relative w-full aspect-video bg-surface rounded-lg overflow-hidden border border-border group">
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface z-20">
          <Loader2 className="w-8 h-8 text-accent animate-spin mb-2" />
          <p className="text-xs font-mono uppercase tracking-widest">Initializing Neural Engine...</p>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface z-20 text-danger">
          <ShieldAlert className="w-8 h-8 mb-2" />
          <p className="text-xs font-mono uppercase tracking-widest">{error}</p>
        </div>
      )}

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover opacity-60"
      />
      <canvas
        ref={canvasRef}
        width={640}
        height={480}
        className="absolute inset-0 w-full h-full object-cover z-10"
      />
      
      <div className="scanline" />
      
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
        <div className="w-2 h-2 rounded-full bg-danger animate-pulse" />
        <span className="text-[10px] font-mono uppercase tracking-tighter text-white">Live Feed: Main Gate</span>
      </div>

      <div className="absolute bottom-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="bg-black/50 backdrop-blur-md p-2 rounded-lg border border-white/10">
          <Camera className="w-4 h-4 text-white" />
        </div>
      </div>
    </div>
  );
};
