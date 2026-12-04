/**
 * Camera direction for the planner: sweeping arcs between views, a slow
 * living drift when the camera rests, and a state object the opening film can
 * animate directly.
 */
import * as THREE from 'three';
import gsap from 'gsap';

export interface View {
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  fov?: number;
}

export const DEFAULT_FOV = 34;

export interface CamState {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
}

export function toState(v: View): CamState {
  return { px: v.position.x, py: v.position.y, pz: v.position.z, tx: v.target.x, ty: v.target.y, tz: v.target.z, fov: v.fov ?? DEFAULT_FOV };
}

export class Director {
  /** The undrifted camera. The film tweens this object. */
  readonly state: CamState;
  /** 0 holds the camera perfectly still, 1 gives the full idle drift. */
  drift = 1;
  reducedMotion = false;
  readonly target = new THREE.Vector3();
  private flight: gsap.core.Tween | null = null;
  private offset = new THREE.Vector3();

  constructor(
    private camera: THREE.PerspectiveCamera,
    start: View,
  ) {
    this.state = toState(start);
  }

  /** True while a flight is in progress. */
  get flying(): boolean {
    return this.flight?.isActive() ?? false;
  }

  jump(v: View): void {
    this.flight?.kill();
    this.flight = null;
    Object.assign(this.state, toState(v));
  }

  /** Stop any flight where it is (the film takes over the state). */
  halt(): void {
    this.flight?.kill();
    this.flight = null;
  }

  /** Fly to a view along a lifted arc. Resolves when the camera arrives (or the flight is replaced). */
  flyTo(v: View, seconds?: number): Promise<void> {
    this.flight?.kill();
    const from = { ...this.state };
    const to = toState(v);
    const dist = Math.hypot(to.px - from.px, to.py - from.py, to.pz - from.pz);
    if (this.reducedMotion || dist < 0.01) {
      Object.assign(this.state, to);
      return Promise.resolve();
    }
    const duration = seconds ?? THREE.MathUtils.clamp(1.5 + dist / 85, 1.8, 3.8);
    // Long hops climb high so the whole bay swings past; short ones stay low.
    const lift = Math.min(70, dist * 0.32);
    const midX = (from.px + to.px) / 2;
    const midY = Math.max(from.py, to.py) + lift;
    const midZ = (from.pz + to.pz) / 2 - lift * 0.5;
    const k = { t: 0 };
    return new Promise((resolve) => {
      this.flight = gsap.to(k, {
        t: 1,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          const t = k.t;
          const u = 1 - t;
          const s = this.state;
          s.px = u * u * from.px + 2 * u * t * midX + t * t * to.px;
          s.py = u * u * from.py + 2 * u * t * midY + t * t * to.py;
          s.pz = u * u * from.pz + 2 * u * t * midZ + t * t * to.pz;
          // The look target leads the move a little, so the destination arrives in frame early.
          const lt = Math.min(1, t * 1.25);
          const le = lt * lt * (3 - 2 * lt);
          s.tx = from.tx + (to.tx - from.tx) * le;
          s.ty = from.ty + (to.ty - from.ty) * le;
          s.tz = from.tz + (to.tz - from.tz) * le;
          s.fov = from.fov + (to.fov - from.fov) * t;
        },
        onComplete: () => resolve(),
        onInterrupt: () => resolve(),
      });
    });
  }

  /** Push the state into the camera, with the idle drift layered on top. */
  update(time: number): void {
    const s = this.state;
    this.target.set(s.tx, s.ty, s.tz);
    this.offset.set(s.px - s.tx, s.py - s.ty, s.pz - s.tz);
    const amount = this.reducedMotion ? 0 : this.drift;
    if (amount > 0) {
      const angle = Math.sin(time * 0.17) * 0.07 * amount;
      this.offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
      this.offset.multiplyScalar(1 + Math.sin(time * 0.11) * 0.025 * amount);
    }
    this.camera.position.copy(this.target).add(this.offset);
    if (this.camera.fov !== s.fov) {
      this.camera.fov = s.fov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(this.target);
  }
}
