import React, { useEffect, useRef, useState } from 'react';
import { initializeHandTracking, getHandLandmarker } from '../utils/mediapipe';
import { useStore, HandData } from '../store';

export const WebcamTracker = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isReady, setIsReady] = useState(false);
  const setHands = useStore(state => state.setHands);

  useEffect(() => {
    let animationFrameId: number;
    let lastVideoTime = -1;

    const startCamera = async () => {
      await initializeHandTracking();
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480, facingMode: "user" } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setIsReady(true);
        };
      }
    };

    const processFrame = async () => {
      const landmarker = getHandLandmarker();
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!landmarker || !video || !canvas || video.readyState < 2) {
        animationFrameId = requestAnimationFrame(processFrame);
        return;
      }

      if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const results = landmarker.detectForVideo(video, performance.now());
        
        // Clear canvas
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          
          if (results.landmarks) {
            const parsedHands: HandData[] = [];
            
            for (let i = 0; i < results.landmarks.length; i++) {
              const landmarks = results.landmarks[i];
              
              // Draw skeletons
              ctx.strokeStyle = '#00aaff';
              ctx.lineWidth = 2;
              for (const point of landmarks) {
                ctx.beginPath();
                ctx.arc(point.x * canvas.width, point.y * canvas.height, 3, 0, 2 * Math.PI);
                ctx.fillStyle = '#00ffff';
                ctx.fill();
              }

              // Gesture Heuristics
              const getDist = (p1, p2) => Math.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2 + (p1.z - p2.z)**2);
              
              const pinchDist = getDist(landmarks[4], landmarks[8]);
              const isPinching = pinchDist < 0.045; // Tuned threshold for pinch
              
              // Check if fingers are extended (distance from tip to wrist)
              const wrist = landmarks[0];
              const tips = [8, 12, 16, 20];
              const tipDists = tips.map(idx => getDist(landmarks[idx], wrist));
              const avgTipDist = tipDists.reduce((a, b) => a + b, 0) / tips.length;
              
              const isFist = avgTipDist < 0.25;
              const isOpen = avgTipDist > 0.45;

              // Use index finger tip for pointer x, y (mirrored X coordinate)
              parsedHands.push({
                x: 1 - landmarks[8].x, // Mirror X
                y: landmarks[8].y,
                z: landmarks[8].z,
                isPinching,
                isOpen,
                isFist
              });
            }
            setHands(parsedHands);
          } else {
             setHands([]);
          }
        }
      }
      animationFrameId = requestAnimationFrame(processFrame);
    };

    startCamera();
    animationFrameId = requestAnimationFrame(processFrame);

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (videoRef.current && videoRef.current.srcObject) {
         const stream = videoRef.current.srcObject as MediaStream;
         stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 w-48 h-36 bg-black/50 border border-teal-500/30 rounded-xl overflow-hidden shadow-lg shadow-teal-500/20 z-50">
      <video 
        ref={videoRef} 
        className="absolute top-0 left-0 w-full h-full object-cover transform -scale-x-100 mix-blend-screen opacity-50" 
        playsInline 
        muted 
      />
      <canvas 
        ref={canvasRef} 
        width={640} 
        height={480} 
        className="absolute top-0 left-0 w-full h-full transform -scale-x-100 object-cover" 
      />
      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center text-teal-400 text-xs animate-pulse">
          Initializing Camera...
        </div>
      )}
    </div>
  );
};
