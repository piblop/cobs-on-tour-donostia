/**
 * What the planner adds to the 3D world: a light beacon over every place and
 * a flowing route line through the stops of the day being viewed.
 */
import * as THREE from 'three';
import { groundY } from '../world/map.ts';
import type { Place } from './places.ts';

export type BeaconMode = 'idle' | 'today' | 'other';

const COLOURS: Record<BeaconMode, string> = { idle: '#fff1c2', today: '#ff7a5c', other: '#5fe0d0' };

/** Headline places glow gold until they are planned. */
const MAJOR_COLOUR = '#ffc65c';

const beamVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uAlpha;
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  void main() {
    float fade = pow(1.0 - vUv.y, 1.7);
    float pulse = 0.72 + 0.28 * sin(uTime * 2.4 + uPhase);
    // A band of light climbing the beam.
    float climb = smoothstep(0.12, 0.0, abs(fract(uTime * 0.35 + uPhase) - vUv.y));
    gl_FragColor = vec4(uColor * (1.4 + climb * 1.6), fade * pulse * uAlpha + climb * 0.25 * uAlpha);
  }
`;
const routeFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uDashes;
  uniform float uReveal;
  varying vec2 vUv;
  void main() {
    if (vUv.x > uReveal) discard;
    float d = fract(vUv.x * uDashes - uTime * 0.9);
    float dash = smoothstep(0.0, 0.12, d) * smoothstep(0.72, 0.55, d);
    float head = smoothstep(0.06, 0.0, uReveal - vUv.x) * step(uReveal, 0.999);
    gl_FragColor = vec4(uColor * (1.5 + head * 3.0), 0.3 + dash * 0.7);
  }
`;

interface Beacon {
  place: Place;
  y: number;
  beam: THREE.Mesh;
  ring: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  ringMat: THREE.MeshBasicMaterial;
  mode: BeaconMode;
  focus: number;
  focusTarget: number;
  /** 0 hidden .. 1 lit, for the film's ignition. */
  lit: number;
}

export class Beacons {
  readonly group = new THREE.Group();
  private beacons = new Map<string, Beacon>();
  private beamGeo: THREE.CylinderGeometry;
  private ringGeo = new THREE.RingGeometry(1.5, 1.9, 40);
  private route: THREE.Mesh | null = null;
  private routeMat: THREE.ShaderMaterial;
  private reveal = { value: 1 };
  private time = { value: 0 };
  private tmp = new THREE.Vector3();

  constructor(places: Place[]) {
    this.beamGeo = new THREE.CylinderGeometry(0.16, 0.6, 1, 10, 1, true);
    this.beamGeo.translate(0, 0.5, 0);
    this.ringGeo.rotateX(-Math.PI / 2);
    places.forEach((place, i) => {
      const y = groundY(place.position.x, place.position.z);
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(COLOURS.idle) }, uAlpha: { value: 0.55 }, uTime: this.time, uPhase: { value: i * 1.7 } },
        vertexShader: beamVertex,
        fragmentShader: beamFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const beam = new THREE.Mesh(this.beamGeo, mat);
      beam.position.set(place.position.x, y + 0.2, place.position.z);
      beam.scale.set(1, 12, 1);
      beam.frustumCulled = false;
      const ringMat = new THREE.MeshBasicMaterial({ color: COLOURS.idle, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending });
      const ring = new THREE.Mesh(this.ringGeo, ringMat);
      ring.position.set(place.position.x, y + 0.25, place.position.z);
      this.group.add(beam, ring);
      this.beacons.set(place.id, { place, y, beam, ring, mat, ringMat, mode: 'idle', focus: 0, focusTarget: 0, lit: 1 });
    });
    this.routeMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#ffb36b') }, uTime: this.time, uDashes: { value: 10 }, uReveal: this.reveal },
      vertexShader: beamVertex,
      fragmentShader: routeFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  /** World point a screen marker should sit on. */
  anchor(id: string, out: THREE.Vector3): THREE.Vector3 {
    const b = this.beacons.get(id);
    if (!b) return out.set(0, 0, 0);
    return out.set(b.place.position.x, b.y + 2.6, b.place.position.z);
  }

  setLit(id: string, lit: number): void {
    const b = this.beacons.get(id);
    if (b) b.lit = lit;
  }

  setAllLit(lit: number): void {
    for (const b of this.beacons.values()) b.lit = lit;
  }

  setState(modes: ReadonlyMap<string, BeaconMode>, focusId: string | null): void {
    for (const [id, b] of this.beacons) {
      b.mode = modes.get(id) ?? 'idle';
      b.focusTarget = id === focusId ? 1 : 0;
      const colour = b.mode === 'idle' && b.place.major ? MAJOR_COLOUR : COLOURS[b.mode];
      b.mat.uniforms.uColor.value.set(colour);
      b.ringMat.color.set(colour);
    }
  }

  /** Draw the day's route through these places, in order. Returns the reveal handle for animating it on. */
  setRoute(ids: readonly string[]): { value: number } {
    if (this.route) {
      this.group.remove(this.route);
      this.route.geometry.dispose();
      this.route = null;
    }
    const pts = ids.map((id) => this.beacons.get(id)).filter((b): b is Beacon => b !== undefined);
    if (pts.length < 2) return this.reveal;
    const curve = new THREE.CurvePath<THREE.Vector3>();
    let length = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(pts[i].place.position.x, pts[i].y + 1.2, pts[i].place.position.z);
      const b = new THREE.Vector3(pts[i + 1].place.position.x, pts[i + 1].y + 1.2, pts[i + 1].place.position.z);
      const d = a.distanceTo(b);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y = Math.max(a.y, b.y) + 5 + d * 0.22;
      curve.add(new THREE.QuadraticBezierCurve3(a, mid, b));
      length += d;
    }
    const geo = new THREE.TubeGeometry(curve, Math.max(24, Math.round(length / 1.5)), 0.38, 6, false);
    this.routeMat.uniforms.uDashes.value = Math.max(4, length / 7);
    this.route = new THREE.Mesh(geo, this.routeMat);
    this.route.frustumCulled = false;
    this.group.add(this.route);
    return this.reveal;
  }

  update(dt: number, time: number, cameraPos: THREE.Vector3): void {
    this.time.value = time;
    for (const b of this.beacons.values()) {
      b.focus += (b.focusTarget - b.focus) * Math.min(1, dt * 5);
      // Keep beams readable from far away: they thicken with distance.
      const dist = cameraPos.distanceTo(this.tmp.set(b.place.position.x, b.y, b.place.position.z));
      const wide = THREE.MathUtils.clamp(dist / 90, 0.22, 2.6);
      // Up close the beam would wash out the very thing it marks, so it thins to a glimmer.
      const near = THREE.MathUtils.clamp((dist - 12) / 70, 0.1, 1);
      const planned = b.mode === 'idle' ? 0 : 1;
      const major = b.place.major ? 1 : 0;
      const height = (8 + major * 7 + planned * 5 + b.focus * 10) * THREE.MathUtils.clamp(dist / 70, 0.5, 1.6);
      b.beam.scale.set(wide, height, wide);
      b.mat.uniforms.uAlpha.value = (0.3 + major * 0.22 + planned * 0.28 + b.focus * 0.3) * b.lit * near;
      const pulse = 1 + ((time * 0.6 + b.place.position.x * 0.01) % 1) * (1.2 + b.focus);
      b.ring.scale.setScalar(pulse * wide);
      b.ringMat.opacity = (1 - ((time * 0.6 + b.place.position.x * 0.01) % 1)) * (0.45 + planned * 0.3 + b.focus * 0.25) * b.lit * near;
      b.beam.visible = b.ring.visible = b.lit > 0.01;
    }
  }
}
