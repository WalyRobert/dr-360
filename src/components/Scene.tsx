import React, { useEffect, useRef, useState } from 'react';
import { useThree, useFrame, extend } from '@react-three/fiber';
import { OrbitControls, DeviceOrientationControls, shaderMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { ViewMode, QualitySettings } from '../types';

interface SceneProps {
  videoElement: HTMLVideoElement | null;
  viewMode: ViewMode;
  zoom: number;
  headTracking: boolean;
  poleCapsEnabled: boolean;
  poleCapDiameter: number;
  quality: QualitySettings;
  onViewModeChange: (mode: ViewMode) => void;
  onOpenVideo: () => void;
  onXrActiveChange: (active: boolean) => void;
  onXrSessionChange: (session: XRSession | null) => void;
  onXrSessionStarterReady: (starter: (() => Promise<void>) | null) => void;
}

const VideoMaterial = shaderMaterial(
  {
    map: null,
    brightness: 0.0,
    contrast: 0.0,
    saturation: 0.0,
    sharpness: 0.0,
    resolution: new THREE.Vector2(1920, 1080),
    tint: new THREE.Vector3(1.0, 1.0, 1.0),
  },
  `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  `
    uniform sampler2D map;
    uniform float brightness;
    uniform float contrast;
    uniform float saturation;
    uniform float sharpness;
    uniform vec2 resolution;
    uniform vec3 tint;
    varying vec2 vUv;

    void main() {
      vec4 texColor = texture2D(map, vUv);
      vec3 color = texColor.rgb;

      if (sharpness > 0.0) {
        vec2 step = 1.0 / resolution;
        vec3 up = texture2D(map, vUv + vec2(0.0, step.y)).rgb;
        vec3 down = texture2D(map, vUv + vec2(0.0, -step.y)).rgb;
        vec3 left = texture2D(map, vUv + vec2(-step.x, 0.0)).rgb;
        vec3 right = texture2D(map, vUv + vec2(step.x, 0.0)).rgb;
        vec3 sharpened = color * 5.0 - (up + down + left + right);
        color = mix(color, sharpened, sharpness);
      }

      color += brightness;
      color = (color - 0.5) * (1.0 + contrast) + 0.5;
      vec3 gray = vec3(dot(color, vec3(0.299, 0.587, 0.114)));
      color = mix(gray, color, 1.0 + saturation);
      color *= tint;

      gl_FragColor = vec4(color, texColor.a);
    }
  `
);

extend({ VideoMaterial });

const Scene: React.FC<SceneProps> = ({ 
  videoElement, 
  viewMode, 
  zoom, 
  headTracking, 
  poleCapsEnabled,
  poleCapDiameter,
  quality,
  onViewModeChange,
  onOpenVideo,
  onXrActiveChange,
  onXrSessionChange,
  onXrSessionStarterReady
}) => {
  const { camera, gl, scene, size } = useThree();
  const [xrActive, setXrActive] = useState(false);
  const materialRef = useRef<any>(null);
  const textureRef = useRef<THREE.VideoTexture | null>(null);
  const xrControlsPanelRef = useRef<THREE.Mesh | null>(null);
  const onViewModeChangeRef = useRef(onViewModeChange);
  const onOpenVideoRef = useRef(onOpenVideo);
  onViewModeChangeRef.current = onViewModeChange;
  onOpenVideoRef.current = onOpenVideo;

  useEffect(() => {
    gl.xr.enabled = true;

    const handleSessionStart = () => {
      setXrActive(true);
      onXrActiveChange(true);
      onXrSessionChange(gl.xr.getSession());
      createXrExitControl();
    };
    const handleSessionEnd = () => {
      setXrActive(false);
      onXrActiveChange(false);
      onXrSessionChange(null);
      removeXrExitControl();
    };
    gl.xr.addEventListener('sessionstart', handleSessionStart);
    gl.xr.addEventListener('sessionend', handleSessionEnd);

    let xrControlsTexture: THREE.CanvasTexture | null = null;
    let xrControlsMaterial: THREE.MeshBasicMaterial | null = null;
    let xrControlsHideTimer: ReturnType<typeof setTimeout> | null = null;
    let xrControlsVisible = false;
    const xrControllerCleanups: Array<() => void> = [];
    const xr = (navigator as Navigator & { xr?: XRSystem }).xr;

    if (xr) {
      onXrSessionStarterReady(async () => {
        // Keep the session request compatible with Quest Browser and other
        // WebXR runtimes. The extra bounded-floor/layers features are not used
        // by this scene and can make some runtimes reject the whole request.
        const session = await xr.requestSession('immersive-vr', {
          optionalFeatures: ['local-floor'],
        });
        try {
          await gl.xr.setSession(session);
        } catch (error) {
          await session.end().catch(() => undefined);
          throw error;
        }
      });
    } else {
      onXrSessionStarterReady(null);
    }

    const removeXrExitControl = () => {
      if (xrControlsHideTimer) clearTimeout(xrControlsHideTimer);
      for (const cleanup of xrControllerCleanups.splice(0)) cleanup();
      const panel = xrControlsPanelRef.current;
      if (!panel) return;
      scene.remove(panel);
      panel.geometry.dispose();
      (panel.material as THREE.Material).dispose();
      xrControlsPanelRef.current = null;
      xrControlsTexture?.dispose();
      xrControlsTexture = null;
      xrControlsMaterial = null;
    };

    const createXrExitControl = () => {
      if (xrControlsPanelRef.current) return;

      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 220;
      const context = canvas.getContext('2d');
      if (!context) return;
      context.fillStyle = 'rgba(8, 8, 8, 0.68)';
      context.strokeStyle = '#d4af37';
      context.lineWidth = 4;
      context.beginPath();
      context.roundRect(8, 8, 1264, 204, 28);
      context.fill();
      context.stroke();

      const controls = [
        { id: 'play', label: '▶ / Ⅱ', width: 170 },
        { id: 'stop', label: 'STOP', width: 130 },
        { id: '360', label: '360°', width: 125 },
        { id: '180', label: '180°', width: 125 },
        { id: '120', label: '120°', width: 125 },
        { id: 'open', label: 'TROCAR VÍDEO', width: 220 },
        { id: 'exit', label: 'SAIR VR', width: 150 },
      ];
      const gap = 12;
      const totalWidth = controls.reduce((total, control) => total + control.width, 0) + gap * (controls.length - 1);
      let x = (canvas.width - totalWidth) / 2;
      const buttonRegions = controls.map((control) => {
        const region = { ...control, x, y: 52, height: 116 };
        context.fillStyle = 'rgba(24, 24, 24, 0.82)';
        context.strokeStyle = 'rgba(212, 175, 55, 0.82)';
        context.lineWidth = 3;
        context.beginPath();
        context.roundRect(region.x, region.y, region.width, region.height, 18);
        context.fill();
        context.stroke();
        context.fillStyle = '#f0d780';
        context.font = control.id === 'play' ? 'bold 32px sans-serif' : 'bold 25px sans-serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(control.label, region.x + region.width / 2, region.y + region.height / 2);
        x += control.width + gap;
        return region;
      });

      xrControlsTexture = new THREE.CanvasTexture(canvas);
      xrControlsTexture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.MeshBasicMaterial({
        map: xrControlsTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        depthTest: false,
      });
      xrControlsMaterial = material;
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.37), material);
      panel.name = 'dr360-xr-controls-panel';
      panel.renderOrder = 999;
      xrControlsPanelRef.current = panel;
      scene.add(panel);

      const showControls = () => {
        xrControlsVisible = true;
        material.opacity = 0.96;
        if (xrControlsHideTimer) clearTimeout(xrControlsHideTimer);
        xrControlsHideTimer = setTimeout(() => {
          xrControlsVisible = false;
          material.opacity = 0;
        }, 5000);
      };

      showControls();

      for (let index = 0; index < 2; index += 1) {
        const controller = gl.xr.getController(index);
        const ray = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, -2),
          ]),
          new THREE.LineBasicMaterial({ color: 0xd4af37, depthTest: false }),
        );
        ray.name = 'dr360-xr-pointer-ray';
        controller.add(ray);
        scene.add(controller);

        const onSelect = () => {
          const origin = controller.getWorldPosition(new THREE.Vector3());
          const rotation = controller.getWorldQuaternion(new THREE.Quaternion());
          const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(rotation).normalize();
          const raycaster = new THREE.Raycaster(origin, direction, 0, 5);
          const panel = xrControlsPanelRef.current;
          if (!panel) return;
          const intersection = raycaster.intersectObject(panel)[0];
          if (!intersection?.uv) {
            if (!xrControlsVisible) showControls();
            return;
          }

          if (!xrControlsVisible) {
            showControls();
            return;
          }

          showControls();
          const canvasX = intersection.uv.x * canvas.width;
          const canvasY = (1 - intersection.uv.y) * canvas.height;
          const selectedControl = buttonRegions.find((control) =>
            canvasX >= control.x && canvasX <= control.x + control.width &&
            canvasY >= control.y && canvasY <= control.y + control.height
          );
          if (!selectedControl) return;

          if (selectedControl.id === 'play' && videoElement) {
            if (videoElement.paused) void videoElement.play().catch((error: unknown) => console.warn('Não foi possível reproduzir o vídeo:', error));
            else videoElement.pause();
          } else if (selectedControl.id === 'stop' && videoElement) {
            videoElement.pause();
            if (videoElement.readyState >= HTMLMediaElement.HAVE_METADATA) videoElement.currentTime = 0;
          } else if (selectedControl.id === '360') {
            onViewModeChangeRef.current(ViewMode.Mode360);
          } else if (selectedControl.id === '180') {
            onViewModeChangeRef.current(ViewMode.Mode180);
          } else if (selectedControl.id === '120') {
            onViewModeChangeRef.current(ViewMode.Mode120);
          } else if (selectedControl.id === 'open') {
            void gl.xr.getSession()?.end().catch((error: unknown) => console.warn('Não foi possível sair antes de trocar o vídeo:', error));
            onOpenVideoRef.current();
          } else if (selectedControl.id === 'exit') {
            void gl.xr.getSession()?.end().catch((error: unknown) => console.warn('Não foi possível encerrar a sessão VR pelo controle:', error));
          }
        };

        controller.addEventListener('select', onSelect);
        xrControllerCleanups.push(() => {
          controller.removeEventListener('select', onSelect);
          scene.remove(controller);
          controller.remove(ray);
          ray.geometry.dispose();
          (ray.material as THREE.Material).dispose();
        });
      }
    };

    return () => {
      onXrSessionStarterReady(null);
      gl.xr.removeEventListener('sessionstart', handleSessionStart);
      gl.xr.removeEventListener('sessionend', handleSessionEnd);
      removeXrExitControl();
    };
  }, [gl, scene, videoElement, onXrActiveChange, onXrSessionChange, onXrSessionStarterReady]);

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = zoom;
      camera.updateProjectionMatrix();
    }
  }, [zoom, camera]);

  useEffect(() => {
    if (!videoElement) return;

    videoElement.crossOrigin = "anonymous";

    const texture = new THREE.VideoTexture(videoElement);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.format = THREE.RGBAFormat;
    
    textureRef.current = texture;
    if (materialRef.current) {
      materialRef.current.map = texture;
    }

    const updateRes = () => {
      if (videoElement.videoWidth && materialRef.current) {
        materialRef.current.resolution.set(videoElement.videoWidth, videoElement.videoHeight);
      }
    };

    if (videoElement.readyState >= 1) {
      updateRes();
    } else {
      videoElement.addEventListener('loadedmetadata', updateRes);
    }
    
    videoElement.addEventListener('playing', updateRes);

    return () => {
      videoElement.removeEventListener('loadedmetadata', updateRes);
      videoElement.removeEventListener('playing', updateRes);
      texture.dispose();
      textureRef.current = null;
    };
  }, [videoElement, viewMode]);

  useFrame(() => {
    if (textureRef.current && videoElement && videoElement.readyState >= 2) {
      textureRef.current.needsUpdate = true;
    }

    if (xrActive && xrControlsPanelRef.current) {
      const viewerCamera = gl.xr.getCamera();
      const viewerPosition = viewerCamera.getWorldPosition(new THREE.Vector3());
      const viewerRotation = viewerCamera.getWorldQuaternion(new THREE.Quaternion());
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(viewerRotation);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(viewerRotation);
      xrControlsPanelRef.current.position
        .copy(viewerPosition)
        .addScaledVector(forward, 1.5)
        .addScaledVector(up, 0.12);
      xrControlsPanelRef.current.quaternion.copy(viewerRotation);
    }

    if (!xrActive && camera instanceof THREE.PerspectiveCamera) {
      const standardAspect = size.width / size.height;
      if (Math.abs(camera.aspect - standardAspect) > 0.01) {
        camera.aspect = standardAspect;
        camera.updateProjectionMatrix();
      }
    }
  });

  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.brightness = quality.brightness;
      materialRef.current.contrast = quality.contrast;
      materialRef.current.saturation = quality.saturation;
      materialRef.current.sharpness = quality.sharpness;

      let tint = new THREE.Vector3(1.0, 1.0, 1.0);
      if (quality.colorProfile === 'cinema') tint.set(0.95, 0.95, 0.85);
      else if (quality.colorProfile === 'vivid') tint.set(1.1, 1.1, 1.1);
      else if (quality.colorProfile === 'natural') tint.set(1.0, 1.0, 0.95);
      materialRef.current.tint = tint;
    }
  }, [quality]);

  const getGeometryArgs = (): [number, number, number, number, number, number, number] => {
    const radius = 500;
    const widthSegments = 128;
    const heightSegments = 64;
    if (viewMode === ViewMode.Mode180) return [radius, widthSegments, heightSegments, 0, Math.PI, 0, Math.PI];
    if (viewMode === ViewMode.Mode120) return [radius, widthSegments, heightSegments, Math.PI / 6, Math.PI / 1.5, Math.PI / 4, Math.PI / 2];
    return [radius, widthSegments, heightSegments, 0, Math.PI * 2, 0, Math.PI];
  };

  const videoAspectRatio = videoElement?.videoWidth && videoElement.videoHeight
    ? videoElement.videoWidth / videoElement.videoHeight
    : 16 / 9;
  const screenWidth = Math.min(3, 1.8 * videoAspectRatio);
  const screenHeight = screenWidth / videoAspectRatio;

  return (
    <>
      {viewMode === ViewMode.ModeFlat ? (
        <mesh position={[0, 0, -3]}>
          <planeGeometry args={[screenWidth, screenHeight]} />
          {/* @ts-ignore */}
          <videoMaterial ref={materialRef} side={THREE.DoubleSide} transparent={false} />
        </mesh>
      ) : (
        <mesh scale={[-1, 1, 1]} rotation={[0, Math.PI, 0]}>
          <sphereGeometry args={getGeometryArgs()} />
          {/* @ts-ignore */}
          <videoMaterial ref={materialRef} side={THREE.BackSide} transparent={false} />
        </mesh>
      )}

      {poleCapsEnabled && (viewMode === ViewMode.Mode360 || viewMode === ViewMode.Mode180) && (
        <>
          <mesh position={[0, 3, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
            <circleGeometry args={[0.8, 64]} />
            <meshBasicMaterial color="#050505" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -3, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={1}>
            <circleGeometry args={[poleCapDiameter / 2, 64]} />
            <meshBasicMaterial color="#050505" side={THREE.DoubleSide} />
          </mesh>
        </>
      )}

      {headTracking && !xrActive ? (
        <DeviceOrientationControls />
      ) : (
        <OrbitControls 
          makeDefault
          enabled={!xrActive && !headTracking}
          enableZoom={false} 
          enablePan={false} 
          rotateSpeed={-0.6} 
          reverseOrbit={true}
          enableDamping={true}
          dampingFactor={0.1}
        />
      )}
    </>
  );
};

export default Scene;
