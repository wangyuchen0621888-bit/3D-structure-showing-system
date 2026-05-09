import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '../store';
import * as THREE from 'three';

export const GestureController = () => {
  const setHoveredPart = useStore(state => state.setHoveredPart);
  const setSelectedPart = useStore(state => state.setSelectedPart);
  const setExploded = useStore(state => state.setExploded);
  const setTargetRotation = useStore(state => state.setTargetRotation);
  const setTargetScale = useStore(state => state.setTargetScale);
  
  const { camera, scene } = useThree();
  const raycaster = useRef(new THREE.Raycaster());
  
  // State for drag & pinch
  const dragStart = useRef<{x: number, y: number, rotX: number, rotY: number} | null>(null);
  const pinchStartDist = useRef<number | null>(null);
  const scaleStart = useRef<number | null>(null);
  const lastPinchState = useRef<boolean>(false);

  useFrame(() => {
    // Transient read
    const { hands, targetRotation, targetScale, isLocked } = useStore.getState();

    let anyFist = false;
    let bothOpen = false;

    if (hands.length === 2) {
      if (hands[0].isOpen && hands[1].isOpen) bothOpen = true;
      if (hands[0].isFist || hands[1].isFist) anyFist = true;
    } else if (hands.length === 1) {
      if (hands[0].isFist) anyFist = true;
    }

    // Global Gestures for Explosion state
    if (!isLocked) {
      if (bothOpen) {
        setExploded(true);
      } else if (anyFist) {
        setExploded(false);
        setTargetScale(1);
        setTargetRotation({ x: 0, y: 0 });
      }
    }

    // 1. Gesture mapping & logic
    if (hands.length === 2) {
      // TWO HANDS LOGIC
      const h1 = hands[0];
      const h2 = hands[1];
      
      // Scaling gesture: Both hands pinching
      if (h1.isPinching && h2.isPinching) {
        const dx = h1.x - h2.x;
        const dy = h1.y - h2.y;
        const currentDist = Math.sqrt(dx*dx + dy*dy);
        
        if (pinchStartDist.current === null) {
          pinchStartDist.current = currentDist;
          scaleStart.current = targetScale;
        } else {
          // Scale based on the ratio of current distance to start distance
          const scaleMultiplier = currentDist / pinchStartDist.current;
          let newScale = (scaleStart.current || 1) * scaleMultiplier;
          newScale = Math.max(0.5, Math.min(newScale, 3)); // clamp
          setTargetScale(newScale);
        }
      } else {
        pinchStartDist.current = null;
        scaleStart.current = null;
      }
      
      // Reset drag
      dragStart.current = null;
    } 
    else if (hands.length === 1) {
      // ONE HAND LOGIC
      const hand = hands[0];

      // Raycasting for hover & selection
      // Map 0-1 (top-left) to -1 to 1 (center) NDC
      const x = (hand.x * 2) - 1;
      const y = -(hand.y * 2) + 1;
      
      raycaster.current.setFromCamera(new THREE.Vector2(x, y), camera);
      const intersects = raycaster.current.intersectObjects(scene.children, true);
      const interactiveObj = intersects.find(i => i.object.userData?.name);

      if (interactiveObj) {
        setHoveredPart(interactiveObj.object.userData.name);
      } else {
        setHoveredPart(null);
      }

      // Interaction mapping
      if (hand.isPinching) {
        // Just triggered pinch
        if (!lastPinchState.current) {
          if (interactiveObj) {
             // Selected a part
             setSelectedPart(interactiveObj.object.userData.name);
          } else {
             // Missed part, clear selection
             setSelectedPart(null);
          }
          // Init drag
          dragStart.current = { x: hand.x, y: hand.y, rotX: targetRotation.x, rotY: targetRotation.y };
        } else {
          // Continue rotating if we have a drag start
          if (dragStart.current) {
            const dx = hand.x - dragStart.current.x;
            const dy = hand.y - dragStart.current.y;
            // mapping dx -> y rotation, dy -> x rotation
            setTargetRotation({
              x: dragStart.current.rotX + dy * Math.PI * 2,
              y: dragStart.current.rotY + dx * Math.PI * 2,
            });
          }
        }
      } else {
        dragStart.current = null;
      }

      lastPinchState.current = hand.isPinching;
      pinchStartDist.current = null;
      scaleStart.current = null;
    } else {
      // No hands
      dragStart.current = null;
      pinchStartDist.current = null;
      scaleStart.current = null;
      lastPinchState.current = false;
      setHoveredPart(null);
    }
  });

  return null;
};
