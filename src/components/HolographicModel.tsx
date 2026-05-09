import React, { useRef, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useStore } from '../store';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

const HologramMaterial = new THREE.MeshStandardMaterial({
  color: new THREE.Color("#0aaaff"),
  emissive: new THREE.Color("#0044ff"),
  emissiveIntensity: 0.8,
  transparent: true,
  opacity: 0.4,
  wireframe: false,
  roughness: 0.2,
  metalness: 0.8,
  side: THREE.DoubleSide
});

const HighlightMaterial = new THREE.MeshStandardMaterial({
  color: new THREE.Color("#00ffff"),
  emissive: new THREE.Color("#00aaff"),
  emissiveIntensity: 1.5,
  transparent: true,
  opacity: 0.6,
  wireframe: false,
});

const ModelPart = ({ 
  name, 
  geometry, 
  position, 
  explodedPosition, 
  baseRotation = [0,0,0], 
  explodedRotation = [0,0,0],
  scale = [1,1,1]
}) => {
  const ref = useRef<THREE.Mesh>(null);
  const isExploded = useStore(state => state.isExploded);
  const hoveredPart = useStore(state => state.hoveredPart);
  const selectedPart = useStore(state => state.selectedPart);

  const isHovered = hoveredPart === name;
  const isSelected = selectedPart === name;

  // Use base or highlight material
  const mat = isHovered || isSelected ? HighlightMaterial : HologramMaterial;

  useFrame((state, delta) => {
    if (!ref.current) return;
    
    // Lerp Position
    const tPos = isExploded ? new THREE.Vector3(...explodedPosition) : new THREE.Vector3(...position);
    ref.current.position.lerp(tPos, delta * 3);
    
    // Lerp Rotation
    const tRot = isExploded ? new THREE.Euler(...explodedRotation) : new THREE.Euler(...baseRotation);
    const currentQuat = ref.current.quaternion;
    const targetQuat = new THREE.Quaternion().setFromEuler(tRot);
    currentQuat.slerp(targetQuat, delta * 3);

    // Pulse effect when selected
    if (isSelected) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 8) * 0.08;
      ref.current.scale.set(scale[0] * pulse, scale[1] * pulse, scale[2] * pulse);
    } else {
      ref.current.scale.lerp(new THREE.Vector3(...scale), delta * 5);
    }
  });

  return (
    <mesh 
      ref={ref}
      geometry={geometry}
      material={mat}
      userData={{ name }}
    >
      <Edges scale={1.05} threshold={15} color={isHovered || isSelected ? "#ffffff" : "#00ffff"} />
    </mesh>
  );
};

const CustomModel = ({ url }: { url: string }) => {
  const gltf = useLoader(GLTFLoader, url);
  
  const meshes = useMemo(() => {
    const list: any[] = [];
    gltf.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
         const wp = new THREE.Vector3();
         child.getWorldPosition(wp);
         
         const dir = wp.clone().normalize();
         if (dir.lengthSq() < 0.0001) {
            dir.set(0, 1, 0); // fallback
         }
         
         // Spread distance relative to center
         const dist = wp.length();
         const exploded = wp.clone().add(dir.multiplyScalar(dist > 0.5 ? 2.5 : 1));

         list.push({
           name: child.name || "Custom Component",
           geometry: child.geometry,
           position: wp.toArray(),
           explodedPosition: exploded.toArray(),
           baseRotation: [child.rotation.x, child.rotation.y, child.rotation.z],
           scale: child.scale.toArray()
         });
      }
    });
    return list;
  }, [gltf]);

  return (
    <>
      {meshes.map((mesh, i) => (
         <ModelPart 
            key={i} 
            name={mesh.name} 
            geometry={mesh.geometry} 
            position={mesh.position}
            explodedPosition={mesh.explodedPosition}
            baseRotation={mesh.baseRotation}
            explodedRotation={mesh.baseRotation}
            scale={mesh.scale}
         />
      ))}
    </>
  )
};

export const HolographicModel = () => {
  const groupRef = useRef<THREE.Group>(null);
  const customModelSrc = useStore(state => state.customModelSrc);

  // Smoothly apply global rotation and scale
  useFrame((state, delta) => {
    if (!groupRef.current) return;
    
    // Transient store read avoids React re-renders for every single micro-movement of the hand
    const { targetRotation, targetScale } = useStore.getState();

    // Idle floating animation
    const floatOffset = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;

    // Apply target rotation 
    const tQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(targetRotation.x, targetRotation.y, 0));
    groupRef.current.quaternion.slerp(tQuat, delta * 5);
    
    // Apply target scale
    const s = targetScale;
    groupRef.current.scale.lerp(new THREE.Vector3(s, s, s), delta * 5);
    
    // Apply float
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, floatOffset, delta * 2);
  });

  // Geometries for V8 Engine
  const geoms = useMemo(() => {
    return {
      block: new THREE.BoxGeometry(2, 1.8, 3.5),
      head: new THREE.BoxGeometry(1, 0.8, 3.5),
      crankshaft: new THREE.CylinderGeometry(0.3, 0.3, 4, 16).rotateX(Math.PI / 2),
      piston: new THREE.CylinderGeometry(0.25, 0.25, 0.8, 16),
      intake: new THREE.BoxGeometry(1.2, 0.6, 2.8),
    }
  }, []);

  return (
    <group ref={groupRef}>
      {customModelSrc ? (
        <CustomModel url={customModelSrc} />
      ) : (
        <>
          {/* Engine Block */}
          <ModelPart 
            name="Engine Block" 
            geometry={geoms.block} 
            position={[0, 0, 0]} 
            explodedPosition={[0, 0, 0]} 
          />

          {/* Cylinder Heads */}
          <ModelPart 
            name="Left Cylinder Head" 
            geometry={geoms.head} 
            position={[-0.8, 1.1, 0]} 
            explodedPosition={[-2.5, 2.5, 0]} 
            baseRotation={[0, 0, Math.PI / 6]}
            explodedRotation={[0, -Math.PI / 8, Math.PI / 6]}
          />
          <ModelPart 
            name="Right Cylinder Head" 
            geometry={geoms.head} 
            position={[0.8, 1.1, 0]} 
            explodedPosition={[2.5, 2.5, 0]} 
            baseRotation={[0, 0, -Math.PI / 6]}
            explodedRotation={[0, Math.PI / 8, -Math.PI / 6]}
          />

          {/* Crankshaft */}
          <ModelPart 
            name="Crankshaft" 
            geometry={geoms.crankshaft} 
            position={[0, -0.6, 0]} 
            explodedPosition={[0, -3.5, 0]} 
          />

          {/* Pistons */}
          {[-1.2, -0.4, 0.4, 1.2].map((z, i) => (
            <React.Fragment key={i}>
              {/* Left Bank Piston */}
              <ModelPart 
                name={`Piston Assembly`} 
                geometry={geoms.piston} 
                position={[-0.5, 0.2, z]} 
                explodedPosition={[-1.5, -1.5, z * 1.5]} 
                baseRotation={[0, 0, Math.PI / 6]}
                explodedRotation={[0, -Math.PI / 4, Math.PI / 6]}
              />
              {/* Right Bank Piston */}
              <ModelPart 
                name={`Piston Assembly`} 
                geometry={geoms.piston} 
                position={[0.5, 0.2, z]} 
                explodedPosition={[1.5, -1.5, z * 1.5]} 
                baseRotation={[0, 0, -Math.PI / 6]}
                explodedRotation={[0, Math.PI / 4, -Math.PI / 6]}
              />
            </React.Fragment>
          ))}

          {/* Intake Manifold */}
          <ModelPart 
            name="Intake Manifold" 
            geometry={geoms.intake} 
            position={[0, 1.8, 0]} 
            explodedPosition={[0, 4.5, 0]} 
          />
        </>
      )}
    </group>
  );
};
