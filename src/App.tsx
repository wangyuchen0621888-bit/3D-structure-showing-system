import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import { WebcamTracker } from './components/WebcamTracker';
import { GestureController } from './components/GestureController';
import { HolographicModel } from './components/HolographicModel';
import { useStore } from './store';
import { ShieldAlert, Rotate3D, Scaling, Hand, CheckCircle2, ChevronRight, Lock, Unlock, Upload } from 'lucide-react';

const PART_DATA: Record<string, any> = {
  "Engine Block": {
    desc: "Primary structure housing the cylinders and major internal pathways.",
    temp: "95°C",
    status: "Nominal",
    integrity: "99.9%"
  },
  "Left Cylinder Head": {
    desc: "Contains valve train and forms the roof of the combustion chamber for the left bank.",
    temp: "110°C",
    status: "Active",
    integrity: "98.5%"
  },
  "Right Cylinder Head": {
    desc: "Contains valve train and forms the roof of the combustion chamber for the right bank.",
    temp: "108°C",
    status: "Active",
    integrity: "98.5%"
  },
  "Crankshaft": {
    desc: "Converts reciprocating linear piston motion into rotational motion.",
    temp: "125°C",
    status: "High RPM",
    integrity: "95.0%"
  },
  "Piston Assembly": {
    desc: "Forged aluminum pistons transferring combustion force.",
    temp: "250°C",
    status: "Active",
    integrity: "92.0%"
  },
  "Intake Manifold": {
    desc: "Distributes incoming air efficiently to each cylinder port.",
    temp: "45°C",
    status: "Nominal",
    integrity: "100%"
  }
};

const UIOverlay = () => {
  const hCount = useStore(state => state.hands.length);
  const isExploded = useStore(state => state.isExploded);
  const hoveredPart = useStore(state => state.hoveredPart);
  const selectedPart = useStore(state => state.selectedPart);
  const isLocked = useStore(state => state.isLocked);
  const setLocked = useStore(state => state.setLocked);
  const setCustomModelSrc = useStore(state => state.setCustomModelSrc);

  const displayPart = selectedPart || hoveredPart;
  const partInfo = displayPart ? PART_DATA[displayPart] || { desc: "Custom entity structure recognized. Properties parsing...", temp: "N/A", status: "Loaded", integrity: "Unknown"} : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col p-6 gap-4 text-cyan-50 font-sans select-none overflow-hidden">
      {/* Background Scanning Grid Effect */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#22d3ee 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#020617]/50 to-[#020617] pointer-events-none"></div>

      {/* Top HUD Bar */}
      <div className="flex justify-between items-center z-10 border-b border-cyan-500/30 pb-3">
        <div className="flex items-center gap-4">
          <div className={`w-3 h-3 rounded-full ${hCount > 0 ? 'bg-green-500 animate-pulse' : 'bg-cyan-500 animate-pulse'}`}></div>
          <div className="font-mono tracking-widest text-xs uppercase">
            <span className="text-cyan-400 font-bold">System:</span> HOLOGRAPHIC_DISASSEMBLY_v2.1
          </div>
        </div>
        <div className="flex gap-8 items-center font-mono text-[10px] text-cyan-400/70">
          <div>UPLINK: {hCount > 0 ? <span className="text-green-400">ACTIVE [{hCount} HANDS]</span> : 'AWAITING_INPUT'}</div>
          <div className={`px-2 py-1 border text-[10px] font-bold ${isLocked ? 'bg-red-500/20 text-red-400 border-red-500/50' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'}`}>
            {isLocked ? 'SYS_LOCK: ENGAGED' : 'J.A.R.V.I.S. READY'}
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 grid grid-cols-12 gap-4 z-10">
        
        {/* Left Sidebar: Gestures & Navigation (Bento) */}
        <div className="col-span-3 flex flex-col gap-4">
          <div className="bg-cyan-950/20 backdrop-blur-xl border border-cyan-500/20 p-4 rounded-lg flex-1">
            <h3 className="text-[10px] uppercase tracking-tighter text-cyan-400 mb-4 border-l-2 border-cyan-500 pl-2">Hand Gesture Guide</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3 bg-cyan-500/5 p-2 border border-cyan-500/10 rounded">
                <div className="w-8 h-8 flex items-center justify-center border border-cyan-400/40 rounded text-lg text-white">
                  <Rotate3D size={16}/>
                </div>
                <div className="text-[11px]">
                  <div className="font-bold">1-HAND PINCH & DRAG</div>
                  <div className="opacity-60">Rotate Model</div>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-cyan-500/5 p-2 border border-cyan-500/10 rounded">
                <div className="w-8 h-8 flex items-center justify-center border border-cyan-400/40 rounded text-lg text-white">
                  <Scaling size={16}/>
                </div>
                <div className="text-[11px]">
                  <div className="font-bold">2-HAND PINCH & MOVE</div>
                  <div className="opacity-60">Scale Model</div>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-cyan-500/5 p-2 border border-cyan-500/10 rounded">
                <div className="w-8 h-8 flex items-center justify-center border border-cyan-400/40 rounded text-lg text-white">
                  <Hand size={16}/>
                </div>
                <div className="text-[11px]">
                  <div className="font-bold">2-HAND OPEN</div>
                  <div className="opacity-60">Explode Assembly</div>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-cyan-500/5 p-2 border border-cyan-500/10 rounded">
                <div className="w-8 h-8 flex items-center justify-center border border-cyan-400/40 rounded text-lg text-white">
                  <ShieldAlert size={16}/>
                </div>
                <div className="text-[11px]">
                  <div className="font-bold">FIST CLENCH</div>
                  <div className="opacity-60">Reset Frame</div>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-cyan-500/5 p-2 border border-cyan-500/10 rounded border-l-cyan-400 border-l-2">
                <div className="w-8 h-8 flex items-center justify-center border border-cyan-400/40 rounded text-lg text-white">
                  <CheckCircle2 size={16}/>
                </div>
                <div className="text-[11px]">
                  <div className="font-bold text-cyan-400">POINT & HOVER</div>
                  <div className="opacity-60">Inspect Component</div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-cyan-950/20 backdrop-blur-xl border border-cyan-500/20 p-4 rounded-lg h-32">
            <h3 className="text-[10px] uppercase tracking-tighter text-cyan-400 mb-2">System State</h3>
            <div className="w-full bg-cyan-950 h-1 rounded-full overflow-hidden mb-2">
              <div className="bg-cyan-400 h-full transition-all duration-1000" style={{ width: isExploded ? '100%' : '0%' }}></div>
            </div>
            <div className="flex justify-between text-[10px] font-mono">
              <span>{isExploded ? 'DISASSEMBLED' : 'ASSEMBLED'}</span>
              <span className={isExploded ? 'text-cyan-400' : 'text-cyan-600'}>{isExploded ? '100% EXECUTED' : '0%'}</span>
            </div>
          </div>
        </div>

        {/* Center: Interactive Area (Empty to let Canvas show through) */}
        <div className="col-span-6 relative flex items-center justify-center overflow-hidden">
        </div>

        {/* Right Sidebar: Specs & Details (Bento) */}
        <div className={`col-span-3 flex flex-col gap-4 transition-all duration-500 ${displayPart ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'}`}>
          {displayPart && (
            <div className="bg-cyan-950/20 backdrop-blur-xl border border-cyan-500/20 p-4 rounded-lg flex-1">
              <h3 className="text-[10px] uppercase tracking-tighter text-cyan-400 mb-4 border-l-2 border-cyan-500 pl-2">Component Inspector</h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[9px] text-cyan-400/60 uppercase">Active Part</label>
                  <div className="text-sm font-bold tracking-tight uppercase text-white">{displayPart}</div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white/5 p-2 rounded">
                     <label className="text-[8px] text-cyan-400/60 uppercase block">Core Temp</label>
                     <span className="text-xs font-mono">{partInfo.temp}</span>
                  </div>
                  <div className="bg-white/5 p-2 rounded">
                     <label className="text-[8px] text-cyan-400/60 uppercase block">Status</label>
                     <span className={`text-xs font-mono ${partInfo.status === 'Warning' ? 'text-amber-400' : 'text-green-400'}`}>{partInfo.status}</span>
                  </div>
                  <div className="bg-white/5 p-2 rounded col-span-2">
                     <label className="text-[8px] text-cyan-400/60 uppercase block">Structural Integrity</label>
                     <div className="flex items-center gap-2 mt-1">
                        <div className="h-1.5 flex-1 bg-cyan-900/50 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-400" style={{ width: partInfo.integrity }}></div>
                        </div>
                        <span className="text-xs font-mono">{partInfo.integrity}</span>
                     </div>
                  </div>
                </div>
                <div className="pt-4 border-t border-cyan-500/10">
                  <p className="text-[10px] leading-relaxed text-cyan-200/70">
                    {partInfo.desc}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom HUD Details */}
      <div className="flex justify-between items-end z-10 pt-4 mt-auto pointer-events-auto">
        <div className="flex gap-4 items-center">
          <button 
            onClick={() => setLocked(!isLocked)}
            className={`flex items-center gap-2 px-3 py-1.5 border rounded text-[10px] font-bold transition-all duration-300 ${isLocked ? 'bg-red-500/20 text-red-400 border-red-500/50 hover:bg-red-500/40' : 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50 hover:bg-cyan-500/40'}`}
          >
            {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
            {isLocked ? 'UNLOCK STATE' : 'LOCK STATE'}
          </button>
          
          <label className="flex items-center gap-2 px-3 py-1.5 bg-cyan-700/80 border border-cyan-400 rounded text-[10px] text-cyan-50 hover:bg-cyan-600 transition-colors cursor-pointer shadow-[0_0_15px_rgba(34,211,238,0.3)]">
            <Upload size={12} />
            UPLOAD MODEL (.GLB)
            <input type="file" className="hidden" accept=".glb,.gltf" onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const url = URL.createObjectURL(file);
                setCustomModelSrc(url);
              }
            }} />
          </label>

          <div className="px-3 py-1 bg-cyan-500/20 border border-cyan-500/40 rounded text-[10px] pointer-events-none">MATERIAL: HOLOGRAPHIC</div>
          <div className={`transition-colors duration-300 px-3 py-1 border rounded text-[10px] font-bold pointer-events-none ${isExploded ? 'bg-cyan-500 border-cyan-500 text-slate-950' : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-50'}`}>VIEW: EXPLODED</div>
        </div>
        
        <div className="flex flex-col items-end">
          <div className="text-[9px] text-cyan-500/60 uppercase mb-1 tracking-widest">Rendering Engine</div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <div className="w-1 h-3 bg-cyan-400"></div>
              <div className="w-1 h-3 bg-cyan-400"></div>
              <div className="w-1 h-3 bg-cyan-400"></div>
              <div className="w-1 h-3 bg-cyan-400/20"></div>
              <div className="w-1 h-3 bg-cyan-400/20"></div>
            </div>
            <span className="text-xs font-mono">THREE.JS</span>
          </div>
        </div>
      </div>

      {/* Peripheral Elements */}
      <div className="absolute top-1/2 left-4 -translate-y-1/2 flex flex-col gap-12 opacity-30">
        <div className="h-40 w-[1px] bg-cyan-400"></div>
        <div className="h-20 w-[1px] bg-cyan-400"></div>
      </div>
      <div className="absolute top-1/2 right-4 -translate-y-1/2 flex flex-col gap-12 opacity-30">
        <div className="h-20 w-[1px] bg-cyan-400"></div>
        <div className="h-40 w-[1px] bg-cyan-400"></div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <div className="relative w-full h-screen bg-[#020617] overflow-hidden selection:bg-cyan-900">
      <UIOverlay />
      
      <WebcamTracker />

      <Canvas 
        camera={{ position: [0, 0, 10], fov: 45 }}
        className="touch-none"
      >
        <color attach="background" args={['#020617']} />
        
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#00ffff" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#0055ff" />
        
        <Suspense fallback={null}>
           <HolographicModel />
        </Suspense>

        <GestureController />

        {/* OrbitControls disabled visually so gesture control takes over, but kept for mouse fallback if desired */}
        <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      </Canvas>
    </div>
  );
}
