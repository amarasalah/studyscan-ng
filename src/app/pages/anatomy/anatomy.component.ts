import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideFileSearch, LucideScanLine } from '@lucide/angular';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  STRUCTURE_META,
  TYPE_COLORS,
  HIGHLIGHT_COLOR,
  KNEE_MESHES,
  metaFor,
  StructureMeta,
} from './structures';
import { FirebaseService } from '../../services/firebase.service';
import { AnalysisResult } from '../../models/analysis-result';

const MODEL_URL = 'models/lower-limb/lower-limb.glb';
const KNEE_TARGET = new THREE.Vector3(0, -0.05, 0.3);
const HIGHLIGHT = new THREE.Color(HIGHLIGHT_COLOR);
const KNEE_TINT = new THREE.Color('#00e5ff');
const BLACK = new THREE.Color(0x000000);

@Component({
  selector: 'app-anatomy',
  standalone: true,
  imports: [RouterLink, LucideFileSearch, LucideScanLine],
  templateUrl: './anatomy.component.html',
  styleUrl: './anatomy.component.css',
})
export class AnatomyComponent implements AfterViewInit, OnDestroy {
  @ViewChild('host', { static: true }) hostRef!: ElementRef<HTMLDivElement>;
  @ViewChild('marker') markerRef?: ElementRef<HTMLDivElement>;
  @ViewChild('popup') popupRef?: ElementRef<HTMLDivElement>;

  // UI state
  selected = signal<string | null>(null);
  hovered = signal<string | null>(null);
  autoRotate = signal(false);
  xray = signal(false);
  kneeMode = signal(false);
  kneePopup = signal(false);
  loading = signal(true);

  infoName = computed(() => this.selected() || this.hovered());
  infoMeta = computed<StructureMeta>(() => metaFor(this.infoName()));

  // Knee popup study data
  latestStudy = signal<AnalysisResult | null>(null);
  loadingStudy = signal(true);
  popupTab = signal<'anatomy' | 'study'>('anatomy');

  readonly structureButtons = Object.keys(STRUCTURE_META).map((name) => ({
    name,
    ...metaFor(name),
  }));
  readonly typeColors = TYPE_COLORS;

  // three.js
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;
  private meshes: THREE.Mesh[] = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private frameId = 0;
  private kneeTimer: any = null;
  private resizeObserver?: ResizeObserver;
  private disposed = false;

  constructor(private zone: NgZone, private firebase: FirebaseService) {}

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => this.initThree());
  }

  ngOnDestroy(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.kneeTimer);
    this.resizeObserver?.disconnect();
    this.controls?.dispose();
    this.renderer?.dispose();
    if (this.renderer?.domElement?.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }

  // ---------- three.js setup ----------
  private initThree() {
    const host = this.hostRef.nativeElement;
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#2b2d44');

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
    this.camera.position.set(6, 1, 9);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    host.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const d1 = new THREE.DirectionalLight(0xffffff, 0.9);
    d1.position.set(4, 6, 8);
    this.scene.add(d1);
    const d2 = new THREE.DirectionalLight(0x9fb4ff, 0.35);
    d2.position.set(-5, 2, -4);
    this.scene.add(d2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.autoRotateSpeed = 1.2;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 30;
    this.controls.target.set(0, 0.4, 0);
    this.controls.update();

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);

    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(host);

    this.loadModel();
    this.animate();
  }

  private loadModel() {
    const loader = new GLTFLoader();
    loader.load(
      MODEL_URL,
      (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const s = 6 / maxDim;
        root.scale.setScalar(s);
        root.position.set(-center.x * s, -center.y * s + 0.4, -center.z * s);

        root.traverse((o: any) => {
          if (!o.isMesh) return;
          o.material = Array.isArray(o.material)
            ? o.material.map((mm: THREE.Material) => mm.clone())
            : o.material.clone();
          const first = Array.isArray(o.material) ? o.material[0] : o.material;
          o.userData['baseColor'] = first.color ? first.color.clone() : new THREE.Color('#cccccc');
          o.userData['baseOpacity'] = first.opacity ?? 1;
          this.meshes.push(o);
        });

        this.scene.add(root);
        this.applyMaterialState();
        this.zone.run(() => this.loading.set(false));
      },
      undefined,
      (err) => {
        console.error('Failed to load GLB model:', err);
        this.zone.run(() => this.loading.set(false));
      }
    );
  }

  private applyMaterialState() {
    const selected = this.selected();
    const hovered = this.hovered();
    const xray = this.xray();
    const kneeMode = this.kneeMode();

    for (const m of this.meshes) {
      const isSel = m.name === selected;
      const isHov = m.name === hovered;
      const isKnee = KNEE_MESHES.has(m.name);
      const base: THREE.Color = m.userData['baseColor'];
      const baseOp: number = m.userData['baseOpacity'] ?? 1;
      const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];

      for (const mat of mats) {
        if (mat.color) {
          if (isSel) mat.color.copy(HIGHLIGHT);
          else if (isHov) mat.color.copy(base).lerp(HIGHLIGHT, 0.35);
          else if (kneeMode && isKnee) mat.color.copy(base).lerp(KNEE_TINT, 0.4);
          else mat.color.copy(base);
        }
        if (mat.emissive) {
          if (isSel) {
            mat.emissive.copy(HIGHLIGHT);
            mat.emissiveIntensity = 0.45;
          } else if (kneeMode && isKnee) {
            mat.emissive.copy(KNEE_TINT);
            mat.emissiveIntensity = 0.25;
          } else {
            mat.emissive.copy(BLACK);
            mat.emissiveIntensity = 0;
          }
        }
        if (kneeMode && !isKnee && !isSel) {
          mat.transparent = true;
          mat.opacity = 0.08;
          mat.depthWrite = false;
        } else if (xray && !isSel) {
          mat.transparent = true;
          mat.opacity = 0.18;
          mat.depthWrite = false;
        } else {
          mat.opacity = baseOp;
          mat.transparent = baseOp < 1;
          mat.depthWrite = true;
        }
        mat.needsUpdate = true;
      }
    }
  }

  // ---------- pointer / raycasting ----------
  private onPointerMove = (e: PointerEvent) => {
    const hit = this.raycast(e);
    const name = hit?.name ?? null;
    if (name !== this.hovered()) {
      document.body.style.cursor = name ? 'pointer' : 'auto';
      this.zone.run(() => {
        this.hovered.set(name);
        this.applyMaterialState();
      });
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    const hit = this.raycast(e);
    const name = hit?.name ?? null;
    this.zone.run(() => {
      this.selected.set(name);
      this.applyMaterialState();
      if (name && KNEE_MESHES.has(name)) this.zoomToKnee();
    });
  };

  private raycast(e: PointerEvent): THREE.Object3D | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersects = this.raycaster.intersectObjects(this.meshes, false);
    return intersects.length > 0 ? intersects[0].object : null;
  }

  // ---------- animation loop ----------
  private animate = () => {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.animate);
    this.controls.autoRotate = this.autoRotate();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.updateOverlays();
  };

  private updateOverlays() {
    const host = this.hostRef.nativeElement;
    const w = host.clientWidth;
    const h = host.clientHeight;

    const project = (v: THREE.Vector3) => {
      const p = v.clone().project(this.camera);
      return { x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h };
    };

    if (this.markerRef) {
      const { x, y } = project(KNEE_TARGET);
      this.markerRef.nativeElement.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
    }
    if (this.popupRef) {
      const anchor = new THREE.Vector3(
        KNEE_TARGET.x + 0.25,
        KNEE_TARGET.y + 0.2,
        KNEE_TARGET.z
      );
      const { x, y } = project(anchor);
      this.popupRef.nativeElement.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  private onResize() {
    const host = this.hostRef.nativeElement;
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // ---------- camera controls ----------
  rotate(angle: number) {
    const c = this.controls;
    const offset = c.object.position.clone().sub(c.target);
    offset.applyQuaternion(
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle)
    );
    c.object.position.copy(c.target).add(offset);
    c.update();
  }

  zoom(factor: number) {
    const c = this.controls;
    const offset = c.object.position.clone().sub(c.target);
    const len = THREE.MathUtils.clamp(offset.length() * factor, 4, 30);
    offset.setLength(len);
    c.object.position.copy(c.target).add(offset);
    c.update();
  }

  home() {
    const c = this.controls;
    c.object.position.set(6, 1, 9);
    c.target.set(0, 0.4, 0);
    c.update();
    this.selected.set(null);
    this.applyMaterialState();
  }

  toggleRotate() {
    this.autoRotate.update((v) => !v);
  }

  toggleXray() {
    this.xray.update((v) => !v);
    this.applyMaterialState();
  }

  zoomToKnee() {
    const c = this.controls;
    if (!c) return;
    c.target.copy(KNEE_TARGET);
    c.object.position.set(2.2, -0.05, 3.2);
    c.update();
    this.kneeMode.set(true);
    this.kneePopup.set(false);
    this.applyMaterialState();
    clearTimeout(this.kneeTimer);
    this.kneeTimer = setTimeout(() => {
      this.zone.run(() => {
        this.kneePopup.set(true);
        this.loadLatestStudy();
      });
    }, 420);
  }

  closeKneeMode() {
    clearTimeout(this.kneeTimer);
    this.kneeMode.set(false);
    this.kneePopup.set(false);
    this.selected.set(null);
    this.home();
  }

  selectStructure(name: string) {
    this.selected.set(name);
    this.applyMaterialState();
  }

  hoverStructure(name: string | null) {
    this.hovered.set(name);
    this.applyMaterialState();
  }

  // ---------- knee popup study data ----------
  private async loadLatestStudy() {
    if (this.latestStudy()) {
      this.loadingStudy.set(false);
      return;
    }
    this.loadingStudy.set(true);
    try {
      const items = await this.firebase.getAll();
      if (items.length > 0) this.latestStudy.set(items[0]);
    } catch (e) {
      console.error('Failed to load study for popup:', e);
    } finally {
      this.loadingStudy.set(false);
    }
  }

  get verdictColor(): string {
    const s = this.latestStudy();
    return s?.inFavorOfRegenLab === true
      ? '#43e35b'
      : s?.inFavorOfRegenLab === false
      ? '#e05a5a'
      : '#7aa0e8';
  }

  get verdictLabel(): string {
    const s = this.latestStudy();
    return s?.inFavorOfRegenLab === true
      ? '✅ Pro-RegenLab'
      : s?.inFavorOfRegenLab === false
      ? '❌ Against'
      : '➖ Neutral';
  }

  formatDate(value: string): string {
    return new Date(value).toLocaleDateString();
  }
}
