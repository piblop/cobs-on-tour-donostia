/**
 * The planner's 3D stage: the game's own Donostia diorama (buildings, bay,
 * landmarks, townsfolk, day and night), without the crew or any gameplay.
 */
import * as THREE from 'three';
import { Renderer, type QualityPreset } from '../engine/renderer.ts';
import { createBuildings } from '../world/buildings.ts';
import { createScenery, PALETTE, type Scenery } from '../world/scenery.ts';
import { DayNight } from '../world/dayNight.ts';
import { createBars } from '../world/bars.ts';
import { createLandmarks, type Landmarks } from '../world/landmarks.ts';
import { createNpcs, type Npcs } from '../world/npcs.ts';
import { Crowds } from '../world/crowds.ts';
import { cutaway } from '../world/materials.ts';
import { seeded } from './dom.ts';

/**
 * Low-poly green hills behind the town, so wide shots from the sea end in
 * countryside rather than at the edge of the diorama.
 */
function createBackdrop(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(900, 300, 90, 30);
  geo.rotateX(-Math.PI / 2);
  geo.translate(10, 0, 178);
  const rnd = seeded(0x5eba);
  const phase = [rnd() * 6, rnd() * 6, rnd() * 6];
  const pos = geo.attributes.position;
  const colours = new Float32Array(pos.count * 3);
  const low = new THREE.Color('#a8c66c');
  const high = new THREE.Color('#5f8f7c');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const inland = THREE.MathUtils.clamp((z - 34) / 150, 0, 1);
    const ridge = 0.55 + 0.25 * Math.sin(x * 0.021 + phase[0]) + 0.2 * Math.sin(x * 0.047 + z * 0.03 + phase[1]) + 0.12 * Math.sin(z * 0.08 + phase[2]);
    const y = inland * inland * (3 - 2 * inland) * (8 + 30 * ridge) + (rnd() - 0.5) * 2.2 * inland - 0.4;
    pos.setY(i, y);
    c.copy(low).lerp(high, THREE.MathUtils.clamp(y / 40, 0, 1));
    colours.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.receiveShadow = false;
  return mesh;
}

export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(34, 1, 0.5, 900);
  readonly renderer: Renderer;
  readonly dayNight: DayNight;
  /** Extra planner objects (beacons, route) go here. */
  readonly overlay = new THREE.Group();
  private scenery: Scenery;
  private landmarks: Landmarks;
  private npcs: Npcs;
  private crowds: Crowds;
  private time = 0;
  /** Where the sun's shadow box is centred. */
  readonly lightFocus = new THREE.Vector3(20, 0, 0);

  constructor(container: HTMLElement, quality: QualityPreset, startHour: number) {
    const scene = this.scene;
    scene.fog = new THREE.Fog(PALETTE.skyHorizon, 240, 1100);
    scene.background = new THREE.Color(PALETTE.skyHorizon);
    // Nobody to peek at behind the buildings here, so the walls stay whole.
    cutaway.uCutEnabled.value = 0;

    scene.add(createBuildings().group);
    this.renderer = new Renderer(container, scene, this.camera, () => {});
    this.renderer.canvas.setAttribute('aria-label', 'Donostia / San Sebastián in 3D');
    // Draw into the map pane, whatever size it is, rather than the whole window.
    this.renderer.viewport = () => ({ w: container.clientWidth, h: container.clientHeight });
    new ResizeObserver(() => this.renderer.resize()).observe(container);
    this.scenery = createScenery();
    scene.add(this.scenery.group);
    this.dayNight = new DayNight(this.scenery, scene, this.renderer.renderer, startHour);
    scene.add(createBars().group);
    this.landmarks = createLandmarks();
    scene.add(this.landmarks.group);
    this.npcs = createNpcs();
    scene.add(this.npcs.group);
    this.crowds = new Crowds();
    scene.add(this.crowds.group);
    scene.add(createBackdrop(), this.overlay);
    this.renderer.setGrade(0.34, 0.06);

    this.renderer.apply({ quality, resolutionScale: 1 });
    this.landmarks.setQuality(quality);
    this.dayNight.apply();
  }

  /** Compile every material up front so the opening film never stutters. */
  async warmUp(): Promise<void> {
    await this.renderer.renderer.compileAsync(this.scene, this.camera);
  }

  update(dt: number, reducedMotion: boolean): void {
    this.time += dt;
    this.dayNight.apply();
    this.dayNight.followLight(this.lightFocus.x, this.lightFocus.z);
    this.scenery.update(this.time);
    this.landmarks.update(this.time, reducedMotion, false);
    this.landmarks.kursaalGlow.emissiveIntensity = this.dayNight.night * 0.45;
    this.npcs.update(dt, this.time, reducedMotion);
    this.crowds.update(dt, this.dayNight.hour, reducedMotion);
  }

  render(): void {
    this.renderer.render();
  }

  /** A small still of the current camera view, as a JPEG data URL. */
  still(width: number, height: number): string {
    return this.renderer.snapshot(width, height);
  }
}
