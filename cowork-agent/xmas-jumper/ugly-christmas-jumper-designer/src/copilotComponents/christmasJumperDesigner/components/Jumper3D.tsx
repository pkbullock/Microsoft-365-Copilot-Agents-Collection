import * as React from 'react';
import { tokens } from '@fluentui/react-components';
import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, CurvePath, DirectionalLight, DoubleSide, Float32BufferAttribute, Group,
  HemisphereLight, LineCurve3, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, QuadraticBezierCurve3,
  RepeatWrapping, Scene, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer, type Texture
} from 'three';
import { describeDesign, type JumperDesign } from '../services/DesignService';
import { BODY, SLEEVE, type Panels } from '../services/JumperArtwork';
import { createImageCache, createStitchTile, paintPanel, type ImageCache } from './paintArtwork';

export interface Jumper3DHandle {
  snapshot: () => string;
  turn: (radians: number) => void;
  face: (side: 'front' | 'back') => void;
}

interface Jumper3DProps {
  design: JumperDesign;
  panels: Panels;
  targetDocument: Document;
  spin: boolean;
  label: string;
  onUnavailable: () => void;
}

/** Armhole centre on the right side; mirrored for the left sleeve. */
const ARMHOLE = new Vector3(0.88, 0.82, 0);
/** Where each sleeve tube starts, hidden inside the torso so the sleeve grows out of the body. */
const SLEEVE_ROOT = new Vector3(0.45, 0.85, 0);
const SLEEVE_LENGTH = 1.9;
const PITCH = { min: -0.4, max: 0.45, rest: 0.06 } as const;
const DIAL = { cx: 50, cy: 86, rx: 40, ry: 6.5 } as const;
const TILT = { x: 95, top: 22, bottom: 70 } as const;

const normalDegrees = (yaw: number): number => ((Math.round(yaw * 180 / Math.PI) % 360) + 360) % 360;
const facing = (degrees: number): string =>
  degrees <= 30 || degrees >= 330 ? 'front' : degrees >= 150 && degrees <= 210 ? 'back' : degrees < 180 ? 'left side' : 'right side';

/** Indexes a (rows+1) x (columns+1) grid of vertices and makes sure the normals face outwards. */
function finishTube(positions: number[], uvs: number[], rows: number, columns: number, outward: Vector3): BufferGeometry {
  const indices: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal');
  if (normal.getX(0) * outward.x + normal.getY(0) * outward.y + normal.getZ(0) * outward.z < 0) {
    for (let index = 0; index < indices.length; index += 3) [indices[index + 1], indices[index + 2]] = [indices[index + 2], indices[index + 1]];
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
  }
  return geometry;
}

/**
 * A sleeve swept along a curve: it starts inside the torso, bends out through the armhole and runs
 * down the arm at the chosen angle, tapering to the cuff. UVs match the flat sleeve panel (front
 * centre at u=0.5, shoulder at the top), and the hidden root clamps to the plain shoulder row.
 */
export function createSleeveGeometry(armAngle: number, sign: 1 | -1): BufferGeometry {
  const angle = armAngle * Math.PI / 180;
  const direction = new Vector3(sign * Math.cos(angle), -Math.sin(angle), 0);
  const root = new Vector3(sign * SLEEVE_ROOT.x, SLEEVE_ROOT.y, 0);
  const armhole = new Vector3(sign * ARMHOLE.x, ARMHOLE.y, 0);
  const bend = armhole.clone().addScaledVector(direction, 0.3);
  const cuff = armhole.clone().addScaledVector(direction, SLEEVE_LENGTH);
  const path = new CurvePath<Vector3>();
  path.add(new QuadraticBezierCurve3(root, armhole, bend));
  path.add(new LineCurve3(bend, cuff));
  const total = path.getLength();
  const armStart = path.curves[0].getLength() * 0.5;
  const along = 64;
  const around = 72;
  const positions: number[] = [];
  const uvs: number[] = [];
  const side = new Vector3();
  const depth = new Vector3(0, 0, 1);
  let firstOffset = new Vector3();
  for (let row = 0; row <= along; row++) {
    const s = row / along;
    const point = path.getPointAt(s);
    const tangent = path.getTangentAt(s);
    const t = Math.max(0, Math.min(1, (s * total - armStart) / (total - armStart)));
    const radius = 0.37 - 0.125 * Math.pow(t, 0.85);
    // Flatten front-to-back near the armhole so the sleeve stays inside the torso's depth, then round out down the arm.
    const ease = Math.min(1, t / 0.4);
    const flatten = 0.48 + 0.52 * ease * ease * (3 - 2 * ease);
    side.set(-tangent.y, tangent.x, 0).normalize();
    for (let column = 0; column <= around; column++) {
      const u = column / around;
      const offset = side.clone().multiplyScalar(-Math.sin(u * Math.PI * 2)).addScaledVector(depth, -Math.cos(u * Math.PI * 2) * flatten);
      if (row === 0 && column === 0) firstOffset = offset.clone();
      positions.push(point.x + offset.x * radius, point.y + offset.y * radius, point.z + offset.z * radius);
      uvs.push(u, 1 - t);
    }
  }
  return finishTube(positions, uvs, along, around, firstOffset);
}
/** Elliptical torso tube with arc-length UVs so the body panel wraps evenly all the way around. */
function createBodyGeometry(): BufferGeometry {
  const profile = new CatmullRomCurve3([
    new Vector3(0.33, 0.24, 1.34), new Vector3(0.56, 0.33, 1.29), new Vector3(0.82, 0.43, 1.17), new Vector3(0.97, 0.49, 0.97),
    new Vector3(1.0, 0.51, 0.62), new Vector3(0.99, 0.53, 0), new Vector3(0.97, 0.51, -0.8), new Vector3(0.95, 0.49, -1.3)
  ]);
  const around = 128;
  const down = 72;
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let row = 0; row <= down; row++) {
    const v = row / down;
    const point = profile.getPointAt(v);
    const ring: Vector3[] = [];
    for (let column = 0; column <= around; column++) {
      const angle = column / around * Math.PI * 2;
      ring.push(new Vector3(-point.x * Math.sin(angle), point.z, -point.y * Math.cos(angle)));
    }
    const lengths = [0];
    for (let column = 1; column <= around; column++) lengths.push(lengths[column - 1] + ring[column].distanceTo(ring[column - 1]));
    ring.forEach((vertex, column) => {
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(lengths[column] / lengths[around], 1 - v);
    });
  }
  return finishTube(positions, uvs, down, around, new Vector3(positions[0], 0, positions[2]));
}

function panelCanvas(targetDocument: Document, width: number, height: number): HTMLCanvasElement {
  const canvas = targetDocument.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function shadowTexture(targetDocument: Document): CanvasTexture {
  const canvas = panelCanvas(targetDocument, 128, 128);
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(0,0,0,0.35)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

export const Jumper3D = React.forwardRef<Jumper3DHandle, Jumper3DProps>(function Jumper3D(props, ref) {
  const host = React.useRef<HTMLDivElement>(null);
  const descriptionId = React.useId().replace(/:/g, '');
  const [yawLabel, setYawLabel] = React.useState(0);
  const [focusedHandle, setFocusedHandle] = React.useState<'turn' | 'tilt' | undefined>();
  const overlay = React.useRef<SVGSVGElement>(null);
  const turnKnob = React.useRef<SVGGElement>(null);
  const turnHandle = React.useRef<SVGGElement>(null);
  const tiltKnob = React.useRef<SVGGElement>(null);
  const tiltHandle = React.useRef<SVGGElement>(null);
  const latest = React.useRef(props);
  latest.current = props;
  const api = React.useRef<{
    repaint: (design: JumperDesign, panels: Panels) => void;
    render: () => void;
    request: () => void;
    view: { yaw: number; pitch: number; spin: boolean };
    canvas: HTMLCanvasElement;
  }>();

  React.useEffect(() => {
    const container = host.current;
    if (!container) return undefined;
    const doc = props.targetDocument;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      latest.current.onUnavailable();
      return undefined;
    }
    const win = doc.defaultView || window;
    renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(30, 1, 0.1, 50);
    scene.add(new HemisphereLight(0xffffff, 0x3a3550, 1.35));
    const key = new DirectionalLight(0xffffff, 2.1);
    key.position.set(2.5, 3.5, 5);
    scene.add(key);
    const rim = new DirectionalLight(0xdfe8ff, 0.9);
    rim.position.set(-4, 2, -4);
    scene.add(rim);

    const disposables: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(item: T): T => { disposables.push(item); return item; };
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const bumpTile = createStitchTile(doc, true);
    const stitch = createStitchTile(doc, false);
    const makeBump = (repeatX: number, repeatY: number): Texture => {
      const texture = keep(new CanvasTexture(bumpTile));
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.repeat.set(repeatX, repeatY);
      texture.anisotropy = anisotropy;
      return texture;
    };
    const makePanel = (width: number, height: number): { canvas: HTMLCanvasElement; texture: CanvasTexture } => {
      const canvas = panelCanvas(doc, width, height);
      const texture = keep(new CanvasTexture(canvas));
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = anisotropy;
      texture.wrapS = RepeatWrapping;
      return { canvas, texture };
    };
    const fabric = (map: Texture, bump: Texture): MeshPhysicalMaterial => keep(new MeshPhysicalMaterial({
      map, bumpMap: bump, bumpScale: 1.4, roughness: 0.95, metalness: 0, sheen: 0.35, sheenRoughness: 0.8, sheenColor: 0xffffff, side: DoubleSide
    }));

    const body = makePanel(BODY.width, BODY.height);
    const left = makePanel(SLEEVE.width, SLEEVE.height);
    const right = makePanel(SLEEVE.width, SLEEVE.height);
    const jumper = new Group();
    const bodyMesh = new Mesh(keep(createBodyGeometry()), fabric(body.texture, makeBump(BODY.width / 16, BODY.height / 16)));
    jumper.add(bodyMesh);
    let sleeveAngle = latest.current.design.armAngle;
    const leftSleeve = new Mesh(createSleeveGeometry(sleeveAngle, -1), fabric(left.texture, makeBump(SLEEVE.width / 16, SLEEVE.height / 16)));
    const rightSleeve = new Mesh(createSleeveGeometry(sleeveAngle, 1), fabric(right.texture, makeBump(SLEEVE.width / 16, SLEEVE.height / 16)));
    jumper.add(leftSleeve, rightSleeve);
    const collarMaterial = keep(new MeshPhysicalMaterial({ bumpMap: makeBump(48, 2), bumpScale: 1.6, roughness: 0.95, sheen: 0.3, sheenColor: 0xffffff }));
    const collar = new Mesh(keep(new TorusGeometry(0.33, 0.06, 18, 96)), collarMaterial);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1, 0.73, 1);
    collar.position.y = 1.35;
    jumper.add(collar);
    const floor = new Mesh(keep(new PlaneGeometry(4.4, 1.8)), keep(new MeshBasicMaterial({ map: keep(shadowTexture(doc)), transparent: true, depthWrite: false })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.42;
    scene.add(floor);
    scene.add(jumper);

    const view = { yaw: 0, pitch: PITCH.rest as number, spin: false };
    let frame = 0;
    let last = 0;
    let disposed = false;
    let rendered = 0;
    let reach = 2;

    const resize = (): void => {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const halfFov = camera.fov * Math.PI / 360;
      const distance = Math.max(1.75 / Math.tan(halfFov), (reach + 0.35) / (Math.tan(halfFov) * camera.aspect));
      camera.position.set(0, 0.25, distance);
      camera.lookAt(0, -0.05, 0);
      camera.updateProjectionMatrix();
    };
    const render = (): void => {
      jumper.rotation.set(view.pitch, view.yaw, 0);
      renderer.render(scene, camera);
      rendered++;
    };
    const tick = (time: number): void => {
      frame = 0;
      if (disposed) return;
      if (view.spin) {
        view.yaw += Math.min(0.05, (time - (last || time)) / 1000) * 0.7;
        last = time;
        frame = win.requestAnimationFrame(tick);
      } else {
        last = 0;
      }
      render();
      container.dataset.frames = String(rendered);
      container.dataset.yaw = String(normalDegrees(view.yaw));
      container.dataset.pitch = String(Math.round(view.pitch * 180 / Math.PI));
      syncHandles(view);
      if (!view.spin) setYawLabel(view.yaw);
    };
    const request = (): void => { if (!frame && !disposed) frame = win.requestAnimationFrame(tick); };

    let images: ImageCache | undefined;
    const repaint = (design: JumperDesign, panels: Panels): void => {
      if (!images) images = createImageCache(doc, () => repaint(latest.current.design, latest.current.panels));
      paintPanel(body.canvas, panels.body, images, stitch);
      paintPanel(left.canvas, panels.left, images, stitch);
      paintPanel(right.canvas, panels.right, images, stitch);
      body.texture.needsUpdate = true;
      left.texture.needsUpdate = true;
      right.texture.needsUpdate = true;
      collarMaterial.color.set(design.trimColour);
      if (design.armAngle !== sleeveAngle) {
        sleeveAngle = design.armAngle;
        leftSleeve.geometry.dispose();
        rightSleeve.geometry.dispose();
        leftSleeve.geometry = createSleeveGeometry(sleeveAngle, -1);
        rightSleeve.geometry = createSleeveGeometry(sleeveAngle, 1);
      }
      reach = ARMHOLE.x + Math.cos(sleeveAngle * Math.PI / 180) * SLEEVE_LENGTH + 0.35;
      resize();
      request();
    };

    let drag: { x: number; y: number; id: number } | undefined;
    const onPointerDown = (event: PointerEvent): void => {
      drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
      renderer.domElement.setPointerCapture?.(event.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
      view.spin = false;
    };
    const onPointerMove = (event: PointerEvent): void => {
      if (!drag || drag.id !== event.pointerId) return;
      view.yaw += (event.clientX - drag.x) * 0.012;
      view.pitch = Math.max(PITCH.min, Math.min(PITCH.max, view.pitch + (event.clientY - drag.y) * 0.006));
      drag = { ...drag, x: event.clientX, y: event.clientY };
      request();
    };
    const onPointerUp = (): void => {
      drag = undefined;
      renderer.domElement.style.cursor = 'grab';
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    const onLost = (event: Event): void => { event.preventDefault(); latest.current.onUnavailable(); };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { resize(); request(); }) : undefined;
    observer?.observe(container);

    api.current = { repaint, render, request, view, canvas: renderer.domElement };
    repaint(latest.current.design, latest.current.panels);

    return () => {
      disposed = true;
      if (frame) win.cancelAnimationFrame(frame);
      observer?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      images?.dispose();
      leftSleeve.geometry.dispose();
      rightSleeve.geometry.dispose();
      disposables.forEach(item => item.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      api.current = undefined;
    };
  }, [props.targetDocument]);

  React.useEffect(() => { api.current?.repaint(props.design, props.panels); }, [props.panels]);

  React.useEffect(() => {
    if (!api.current) return;
    api.current.view.spin = props.spin;
    api.current.request();
  }, [props.spin]);

  React.useImperativeHandle(ref, () => ({
    snapshot: () => {
      if (!api.current) throw new Error('3D view unavailable');
      api.current.render();
      return api.current.canvas.toDataURL('image/png');
    },
    turn: radians => {
      if (!api.current) return;
      api.current.view.yaw += radians;
      api.current.request();
    },
    face: side => {
      if (!api.current) return;
      api.current.view.yaw = side === 'back' ? Math.PI : 0;
      api.current.view.pitch = PITCH.rest;
      api.current.request();
    }
  }), []);

  /** Moves the grab handles to match the model. Called on every rendered frame, so it avoids React state. */
  function syncHandles(view: { yaw: number; pitch: number }): void {
    const front = Math.cos(view.yaw) >= 0;
    turnKnob.current?.setAttribute('transform', `translate(${DIAL.cx + DIAL.rx * Math.sin(view.yaw)} ${DIAL.cy + DIAL.ry * Math.cos(view.yaw)}) scale(${front ? 1 : 0.8})`);
    turnKnob.current?.setAttribute('opacity', front ? '1' : '0.75');
    const degrees = normalDegrees(view.yaw);
    turnHandle.current?.setAttribute('aria-valuenow', String(degrees));
    turnHandle.current?.setAttribute('aria-valuetext', `${degrees} degrees, showing the ${facing(degrees)}`);
    const tilt = (view.pitch - PITCH.min) / (PITCH.max - PITCH.min);
    tiltKnob.current?.setAttribute('transform', `translate(${TILT.x} ${TILT.top + tilt * (TILT.bottom - TILT.top)})`);
    const tiltDegrees = Math.round(view.pitch * 180 / Math.PI);
    tiltHandle.current?.setAttribute('aria-valuenow', String(tiltDegrees));
    tiltHandle.current?.setAttribute('aria-valuetext', tiltDegrees === 0 ? 'Level' : `${Math.abs(tiltDegrees)} degrees ${tiltDegrees > 0 ? 'towards you' : 'away from you'}`);
  }

  const pointerToOverlay = (event: React.PointerEvent): { x: number; y: number } => {
    const rect = overlay.current!.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width * 100, y: (event.clientY - rect.top) / rect.height * 100 };
  };

  const dragHandle = (kind: 'turn' | 'tilt'): Pick<React.SVGProps<SVGGElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel'> => {
    const apply = (event: React.PointerEvent): void => {
      const view = api.current?.view;
      if (!view || !overlay.current) return;
      const point = pointerToOverlay(event);
      if (kind === 'turn') {
        const target = Math.atan2((point.x - DIAL.cx) / DIAL.rx, (point.y - DIAL.cy) / DIAL.ry);
        view.yaw = target + Math.PI * 2 * Math.round((view.yaw - target) / (Math.PI * 2));
      } else {
        const fraction = Math.max(0, Math.min(1, (point.y - TILT.top) / (TILT.bottom - TILT.top)));
        view.pitch = PITCH.min + fraction * (PITCH.max - PITCH.min);
      }
      api.current?.request();
    };
    return {
      onPointerDown: (event: React.PointerEvent<SVGGElement>) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        event.currentTarget.style.cursor = 'grabbing';
        if (api.current) api.current.view.spin = false;
        apply(event);
      },
      onPointerMove: (event: React.PointerEvent<SVGGElement>) => {
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) apply(event);
      },
      onPointerUp: (event: React.PointerEvent<SVGGElement>) => { event.currentTarget.style.cursor = 'grab'; },
      onPointerCancel: (event: React.PointerEvent<SVGGElement>) => { event.currentTarget.style.cursor = 'grab'; }
    };
  };

  const rotateBy = (yaw: number, pitch: number): void => {
    const view = api.current?.view;
    if (!view) return;
    view.spin = false;
    view.yaw += yaw;
    view.pitch = Math.max(PITCH.min, Math.min(PITCH.max, view.pitch + pitch));
    api.current?.request();
  };

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.target !== event.currentTarget) return;
    const view = api.current?.view;
    if (!view) return;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => { view.yaw -= Math.PI / 12; },
      ArrowRight: () => { view.yaw += Math.PI / 12; },
      ArrowUp: () => { view.pitch = Math.max(PITCH.min, view.pitch - 0.08); },
      ArrowDown: () => { view.pitch = Math.min(PITCH.max, view.pitch + 0.08); },
      Home: () => { view.yaw = 0; view.pitch = PITCH.rest; },
      End: () => { view.yaw = Math.PI; view.pitch = PITCH.rest; }
    };
    if (!keys[event.key]) return;
    event.preventDefault();
    view.spin = false;
    keys[event.key]();
    api.current?.request();
  };

  const onTurnKey = (event: React.KeyboardEvent): void => {
    const step = Math.PI / 12;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => rotateBy(-step, 0), ArrowDown: () => rotateBy(-step, 0),
      ArrowRight: () => rotateBy(step, 0), ArrowUp: () => rotateBy(step, 0),
      PageDown: () => rotateBy(-Math.PI / 4, 0), PageUp: () => rotateBy(Math.PI / 4, 0),
      Home: () => { if (api.current) { api.current.view.yaw = 0; rotateBy(0, 0); } },
      End: () => { if (api.current) { api.current.view.yaw = Math.PI; rotateBy(0, 0); } }
    };
    if (!keys[event.key]) return;
    event.preventDefault();
    event.stopPropagation();
    keys[event.key]();
  };

  const onTiltKey = (event: React.KeyboardEvent): void => {
    const keys: Record<string, () => void> = {
      ArrowUp: () => rotateBy(0, -0.08), ArrowRight: () => rotateBy(0, -0.08),
      ArrowDown: () => rotateBy(0, 0.08), ArrowLeft: () => rotateBy(0, 0.08),
      Home: () => { if (api.current) { api.current.view.pitch = PITCH.rest; rotateBy(0, 0); } }
    };
    if (!keys[event.key]) return;
    event.preventDefault();
    event.stopPropagation();
    keys[event.key]();
  };

  const degrees = normalDegrees(yawLabel);
  const handleStyle: React.CSSProperties = { cursor: 'grab', pointerEvents: 'auto', touchAction: 'none', outline: 'none' };
  const knobFill = { fill: tokens.colorBrandBackground, stroke: tokens.colorNeutralForeground1, strokeWidth: 0.5 };
  const focusRing = { fill: 'none', stroke: tokens.colorStrokeFocus2, strokeWidth: 0.7 };
  return (
    <div
      ref={host}
      role="group"
      tabIndex={0}
      aria-roledescription="rotatable 3D model"
      aria-label={props.label}
      aria-describedby={descriptionId}
      onKeyDown={onKeyDown}
      data-testid="jumper-3d"
      data-colour={props.design.colour}
      data-trim={props.design.trimColour}
      data-accent={props.design.accentColour}
      data-text={props.design.text}
      data-text-colour={props.design.textColour}
      data-text-size={props.design.textSize}
      data-text-offset={props.design.textOffset}
      data-text-placement={props.design.textPlacement}
      data-text-wrap={props.design.textWrap}
      data-motif={props.design.motif}
      data-motif-placement={props.design.motifPlacement}
      data-image-size={props.design.imageSize}
      data-image-offset={props.design.imageOffset}
      data-pattern={props.design.pattern}
      data-arm-angle={props.design.armAngle}
      data-baubles={String(props.design.baubles)}
      style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', outlineOffset: '4px', borderRadius: '12px' }}
    >
      <span id={descriptionId} style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        {`${describeDesign(props.design)} Turned ${degrees} degrees. Drag the jumper, the turntable handle or the tilt handle, or use arrow keys to rotate; Home shows the front and End shows the back.`}
      </span>
      <svg ref={overlay} viewBox="0 0 100 100" aria-hidden="false" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}>
        <g ref={turnHandle} role="slider" tabIndex={0} aria-label="Turn the jumper" aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={359}
          aria-valuenow={0} aria-valuetext="0 degrees, showing the front" data-testid="turn-handle" style={handleStyle}
          onKeyDown={onTurnKey} onFocus={() => setFocusedHandle('turn')} onBlur={() => setFocusedHandle(undefined)} {...dragHandle('turn')}>
          <title>Drag around the turntable to turn the jumper</title>
          <ellipse cx={DIAL.cx} cy={DIAL.cy} rx={DIAL.rx} ry={DIAL.ry} style={{ fill: 'none', stroke: 'transparent', strokeWidth: 7 }} />
          <ellipse cx={DIAL.cx} cy={DIAL.cy} rx={DIAL.rx} ry={DIAL.ry} style={{ fill: 'none', stroke: tokens.colorNeutralStroke1, strokeWidth: 0.5, strokeDasharray: '1.4 1.2' }} />
          <g ref={turnKnob} data-testid="turn-knob" transform={`translate(${DIAL.cx} ${DIAL.cy + DIAL.ry})`}>
            <circle r={6} style={{ fill: 'transparent' }} />
            {focusedHandle === 'turn' && <circle r={5.2} style={focusRing} />}
            <circle r={3.9} style={knobFill} />
            <path d="M-2.2 0H2.2M-2.2 0L-1.1 -1.1M-2.2 0L-1.1 1.1M2.2 0L1.1 -1.1M2.2 0L1.1 1.1" style={{ fill: 'none', stroke: tokens.colorNeutralForegroundOnBrand, strokeWidth: 0.55, strokeLinecap: 'round' }} />
          </g>
        </g>
        <g ref={tiltHandle} role="slider" tabIndex={0} aria-label="Tilt the jumper" aria-orientation="vertical"
          aria-valuemin={Math.round(PITCH.min * 180 / Math.PI)} aria-valuemax={Math.round(PITCH.max * 180 / Math.PI)} aria-valuenow={3} aria-valuetext="3 degrees towards you"
          data-testid="tilt-handle" style={handleStyle}
          onKeyDown={onTiltKey} onFocus={() => setFocusedHandle('tilt')} onBlur={() => setFocusedHandle(undefined)} {...dragHandle('tilt')}>
          <title>Drag up or down to tilt the jumper</title>
          <rect x={TILT.x - 3.5} y={TILT.top - 4} width={7} height={TILT.bottom - TILT.top + 8} style={{ fill: 'transparent' }} />
          <path d={`M${TILT.x} ${TILT.top}V${TILT.bottom}`} style={{ stroke: tokens.colorNeutralStroke1, strokeWidth: 0.6, strokeLinecap: 'round' }} />
          <g ref={tiltKnob} data-testid="tilt-knob" transform={`translate(${TILT.x} ${(TILT.top + TILT.bottom) / 2})`}>
            {focusedHandle === 'tilt' && <circle r={4.6} style={focusRing} />}
            <circle r={3.3} style={knobFill} />
            <path d="M0 -1.9V1.9M0 -1.9L-1 -0.9M0 -1.9L1 -0.9M0 1.9L-1 0.9M0 1.9L1 0.9" style={{ fill: 'none', stroke: tokens.colorNeutralForegroundOnBrand, strokeWidth: 0.5, strokeLinecap: 'round' }} />
          </g>
        </g>
      </svg>
    </div>
  );
});
