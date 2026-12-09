// Scene renderer — V7 strategy: the static body is ONE continuous master
// image (approved 4K reference). No static fragments are stacked on top.
// Only interactive layers mount: transparent hit-area controls, masked
// moving overlays (button faces, dial rotor) and the live HTML card.
// Highlights (hover/focus/active/selected) are shape-following transparent
// overlays drawn by CSS on the controls — never whole-fragment brightening.

import type { Bounds, SceneFile, SceneNode } from './types';
import { MASKED_FACES, MASTER_ASSET, ROTOR_MASKED, TEXT_OVERLAYS, deviceAsset } from './assets';
import { device } from './state';
import { DEFAULT_DIRECTION } from '../data/demo';
import { CONTACTS } from '../data/contacts';
import { PROJECTS } from '../data/projects';
import { setScreenHost } from '../projects/registry';
import { mountPreviewScenes } from '../projects/previews';
import '../projects/screens';
import { parseScene } from './parse';
import sceneFile from './scene.json';
import { isMuted, toggleMuted } from './sound';
import { lang, t } from '../i18n';

const REFERENCE_BOUNDS: Bounds = [0, 0, 3840, 2560];

/** Lazy, fallback-protected scene parse.
 *
 * parseScene is called inside initScene() so a corrupt or missing scene.json
 * cannot crash the module at import time (which would produce a blank white
 * screen with no user-facing recovery). If parsing fails, a minimal fallback
 * scene is returned and the status bar reports the error.
 */
let cachedScene: SceneFile | null = null;
let sceneError: string | null = null;

function initScene(): SceneFile {
  if (cachedScene) return cachedScene;
  try {
    cachedScene = parseScene(sceneFile);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sceneError = `Scene load error: ${message}`;
    // Minimal fallback: a single screen node so the device still renders.
    cachedScene = {
      version: 'fallback',
      reference: { width: 3840, height: 2560, asset: '/assets/device/SDINC_reference_4K_conservative.png' },
      scene: {
        id: 'screen',
        name: 'Display',
        bounds: [1250, 588, 3338, 1942],
        children: [],
      },
    };
  }
  return cachedScene;
}

function getScene(): SceneFile {
  return cachedScene ?? initScene();
}

const SECTION_KEYS = ['profile', 'projects', 'contact'] as const;
const DIRECTION_TREE_IDS = ['node-vision', 'node-llm', 'node-auto', 'node-system'] as const;

function findNode(id: string): SceneNode | undefined {
  const stack: SceneNode[] = [getScene().scene];
  while (stack.length > 0) {
    const current = stack.pop() as SceneNode;
    if (current.id === id) return current;
    stack.push(...current.children);
  }
  return undefined;
}

function place(el: HTMLElement, bounds: Bounds): void {
  const [x, y, x2, y2] = bounds;
  const [rx, ry, rx2, ry2] = REFERENCE_BOUNDS;
  el.style.left = `${((x - rx) / (rx2 - rx)) * 100}%`;
  el.style.top = `${((y - ry) / (ry2 - ry)) * 100}%`;
  el.style.width = `${((x2 - x) / (rx2 - rx)) * 100}%`;
  el.style.height = `${((y2 - y) / (ry2 - ry)) * 100}%`;
}

function createControl(node: SceneNode, className: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `control ${className}`;
  button.setAttribute('aria-label', label);
  button.dataset.action = node.action ?? '';
  place(button, node.bounds);
  return button;
}

/** Mounts the continuous static master — the whole device, no fragments.
 *
 * The LCP element is the lossless PNG master: byte-exact to the approved
 * reference, no AVIF/WebP ringing on the dark chassis. A <picture> format
 * ladder is deliberately NOT used here — a modern browser decodes PNG, so the
 * ladder's lighter AVIF/WebP <source>s would only change the rendered pixels
 * (and break the visual baseline) without any reliable size win, since PNG is
 * always decodable. Instead the lighter formats stay on disk as optional CDN
 * alternatives and the master is a single high-priority <img>.
 *
 * The old JS PNG→AVIF→3s-retry error chain is gone: there is no timer, no
 * 404-on-CDN-purge window, and no double-fire risk.
 */
export function mountMaster(container: HTMLElement): void {
  // Trigger scene.json parse early (before controls mount) so a corrupt
  // file surfaces as a visible fallback device + status-bar error, not
  // a blank white screen.
  initScene();
  if (sceneError) {
    const status = document.getElementById('status');
    if (status) status.textContent = sceneError;
  }
  const master = document.createElement('img');
  master.id = 'master';
  master.className = 'master';
  master.src = MASTER_ASSET;
  master.alt = 'SDINC: цельный литой корпус, портрет слева, зелёный дисплей с цифровым двойником справа';
  // The master is the LCP element — declare it high priority so the browser
  // fetches it as soon as it sees the <img>, ahead of lower-priority assets
  // (the hidden screen-surface, face overlays, etc.).
  master.fetchPriority = 'high';
  // Loading UX: the 6 MB PNG takes time to decode on slow connections.
  // Start invisible (CSS .master { opacity: 0 }) and fade in once the
  // image has actually loaded, so the user never sees a blank/flash state.
  master.addEventListener('load', () => master.classList.add('master--loaded'), { once: true });
  container.append(master);
}

/**
 * Screen interactivity: four direction nodes, bottom tabs, the open-projects
 * control and the live HTML card (shown for every direction except LLM,
 * whose card stays raster in the master).
 */
export function mountScreenControls(container: HTMLElement): void {
  for (const treeId of DIRECTION_TREE_IDS) {
    const node = findNode(treeId);
    if (!node) throw new Error(`Scene node not found: ${treeId}`);
    const key = treeId.replace('node-', '');
    const control = createControl(node, 'node-control', node.name);
    control.dataset.node = key;
    control.dataset.screen = 'profile';
    control.setAttribute('aria-pressed', String(key === DEFAULT_DIRECTION));
    control.addEventListener('click', () => device.handleAction(`node:${key}`));
    container.append(control);
    device.register(node, control);
  }

  for (const key of SECTION_KEYS) {
    const node = findNode(`tab-${key}`);
    if (!node) throw new Error(`Scene node not found: tab-${key}`);
    const control = createControl(node, 'tab-control', `Вкладка ${key}`);
    control.dataset.action = `section:${key}`;
    // On-screen tab row → Pip-Boy screen tick.
    control.addEventListener('click', () => device.handleAction(`section:${key}`, 'screen'));
    container.append(control);
    device.register(node, control);
  }

  const openNode = findNode('card-open');
  if (!openNode) throw new Error('Scene node not found: card-open');
  const openControl = createControl(openNode, 'open-control', 'Открыть проекты');
  openControl.dataset.action = 'section:projects';
  openControl.dataset.screen = 'profile';
  openControl.addEventListener('click', () => device.handleAction('section:projects', 'screen'));
  container.append(openControl);
  device.register(openNode, openControl);

  const cardNode = findNode('card');
  if (!cardNode) throw new Error('Scene node not found: card');
  const live = document.createElement('section');
  live.className = 'live-card';
  live.dataset.id = 'live-card';
  // NOTE: no dataset.screen here — live-card visibility is owned by
  // selectNode (depends on the active direction), not by the display mode.
  live.setAttribute('aria-label', 'Редактируемая карточка направления');
  place(live, cardNode.bounds);
  const title = document.createElement('h2');
  const description = document.createElement('p');
  const open = document.createElement('button');
  open.type = 'button';
  open.textContent = 'ПРОЕКТЫ →';
  open.addEventListener('click', () => device.handleAction('section:projects', 'screen'));
  live.append(title, description, open);
  live.hidden = true;
  container.append(live);
  device.bindLiveCard(live, title, description);
  device.register(cardNode, live);

  // --- vault-sound mute toggle (top-right of the display) ---
  // The mute state persists across reloads (localStorage in vault-sound.ts).
  // Initial icon reflects the persisted state so a user who muted before
  // returns to a muted view.
  const soundToggle = document.createElement('button');
  soundToggle.type = 'button';
  soundToggle.className = 'sound-toggle';
  soundToggle.id = 'sound-toggle';
  // No data-screen: the mute button is a persistent system control, visible in
  // every mode (profile + data tabs). It is NOT part of the "panel" group
  // (which is hidden in profile) nor the "profile" group (hidden in data tabs).
  soundToggle.setAttribute('aria-label', 'Звук открытия проекта');
  soundToggle.setAttribute('aria-pressed', String(isMuted()));
  soundToggle.title = 'Звук открытия';
  const soundGlyph = document.createElement('span');
  soundGlyph.className = 'sound-glyph';
  soundGlyph.setAttribute('aria-hidden', 'true');
  soundGlyph.textContent = isMuted() ? '✕' : '♪';
  // Instrument-style mute: a small hardware button on the RIGHT GRIP with a
  // status LED (lit green = sound on, dimmed = muted). The glyph ♪/✕ is the
  // button label; the LED dot is a separate ::before indicator.
  const led = document.createElement('span');
  led.className = 'sound-led';
  led.setAttribute('aria-hidden', 'true');
  soundToggle.append(led, soundGlyph);
  soundToggle.addEventListener('click', () => {
    const muted = toggleMuted();
    soundToggle.setAttribute('aria-pressed', String(muted));
    soundToggle.title = muted ? 'Звук выключен' : 'Звук включён';
    soundGlyph.textContent = muted ? '✕' : '♪';
  });
  // Positioning lives in CSS (.sound-toggle: absolute on the right grip).
  container.append(soundToggle);
  device.registerElement('sound-toggle', soundToggle);
}

/**
 * Hardware section buttons: transparent hit-areas over the master; the masked
 * face overlay appears only while pressed (pointer), matching the V7 approach.
 */
export function mountSectionControls(container: HTMLElement): void {
  for (const key of SECTION_KEYS) {
    const node = findNode(`button-${key}`);
    if (!node) throw new Error(`Scene node not found: button-${key}`);
    const face = node.children.find((child) => child.kind === 'face');
    if (!face) throw new Error(`Scene node has no face child: button-${key}`);

    const control = createControl(node, 'section-control', node.name);
    control.dataset.action = `section:${key}`;
    control.addEventListener('click', () => device.handleAction(`section:${key}`, 'hardware'));
    container.append(control);
    device.register(node, control);

    const moving = document.createElement('div');
    moving.className = 'moving-face';
    moving.dataset.id = `face-${key}`;
    place(moving, face.bounds);
    // Lazy face overlay: the masked face PNG (≈40 KB total across the three
    // section buttons) is only needed while a section button is physically
    // pressed. Deferring the src until the first pointerdown removes it from
    // the initial payload; the image is tiny enough to decode before the
    // press is released.
    const img = document.createElement('img');
    img.decoding = 'async';
    img.alt = '';
    moving.append(img);
    moving.hidden = true;
    container.append(moving);
    device.register(face, moving);
    let faceLoaded = false;
    control.addEventListener('pointerdown', () => {
      if (!faceLoaded) {
        img.src = MASKED_FACES[key];
        faceLoaded = true;
      }
      moving.hidden = false;
      moving.classList.add('pressed');
    });
    for (const event of ['pointerup', 'pointerleave', 'pointercancel'] as const) {
      control.addEventListener(event, () => {
        moving.hidden = true;
        moving.classList.remove('pressed');
      });
    }
    control.addEventListener('blur', () => {
      moving.hidden = true;
      moving.classList.remove('pressed');
    });
  }
}

/** Dial: hit-area with keyboard/wheel stepping; masked rotor appears after rotation. */
export function mountDial(container: HTMLElement): void {
  const node = findNode('dial');
  if (!node) throw new Error('Scene node not found: dial');
  const rotorNode = node.children.find((child) => child.kind === 'rotor');
  if (!rotorNode) throw new Error('Scene node has no rotor child: dial');

  const control = createControl(node, 'dial-control', 'Регулятор: щелчок — следующий узел; стрелки — выбор; Enter — подтверждение.');
  control.dataset.action = 'dial';
  control.addEventListener('click', () => device.handleAction('dial'));
  control.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      device.step(['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      device.confirm();
    }
  });
  let last = 0;
  control.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (event.deltaY && performance.now() - last > 150) {
        device.step(event.deltaY > 0 ? 1 : -1);
        last = performance.now();
      }
    },
    { passive: false },
  );
  container.append(control);
  device.register(node, control);

  const rotor = document.createElement('div');
  rotor.className = 'rotor-art';
  rotor.dataset.id = 'dial-rotor';
  place(rotor, rotorNode.bounds);
  // Lazy: the masked rotor PNG (168 KB) is invisible until the first rotor
  // step. Deferring src until step() is called removes it from the initial
  // payload; the image is decoded async so the first rotation still shows
  // the rotor smoothly.
  const img = document.createElement('img');
  img.decoding = 'async';
  img.alt = '';
  let rotorLoaded = false;
  const loadRotor = (): void => {
    if (!rotorLoaded) {
      img.onerror = () => { rotorLoaded = false; };
      img.src = ROTOR_MASKED;
      rotorLoaded = true;
    }
  };
  rotor.append(img);
  container.append(rotor);
  device.bindRotor(rotor);
  device.register(rotorNode, rotor);
  // Load on first step: hook into the device's layout callback system via a
  // one-shot MutationObserver on the rotor's class list (active is added by
  // state.step()).
  new MutationObserver(() => {
    if (rotor.classList.contains('active')) loadRotor();
  }).observe(rotor, { attributes: true, attributeFilter: ['class'] });
}

/** Reference asset path (master) — for the editor preview. */
export function masterAsset(): string {
  return MASTER_ASSET;
}

// The shared clean display surface: derived from the approved reference
// (mode-specific start content removed, header/tab row/glass kept baked).
// Covers the EXACT screen region so its edges are the same pixels as the
// master underneath — seam-free by construction.
// The green-glass right edge in the master raster is at ref 3338 (the screen
// node bound in scene.json). The surface plate is cropped to [1250,588,
// 3338,1942] (2088×1354) and the CONTENT bounds must match that same right
// edge so the HTML panels reach the true glass edge, identical to the
// profile master. Using 3338 (not 3331) for both keeps the view's right
// edge aligned with the glass in every mode.
// SINGLE SOURCE OF TRUTH for the glass region: the `screen` node in
// scene.json (bounds [1250, 588, 3338, 1942]). Both bounds below derive from
// that one node so the surface plate and the HTML content box can never
// drift apart (which is what produced the right-edge defect). The content
// box shares the node's left/right/top but stops above the baked tab row.
const screenNode = findNode('screen');
if (!screenNode) throw new Error('scene.json: "screen" node not found');
const [GLASS_LEFT, GLASS_TOP, GLASS_RIGHT, GLASS_BOTTOM] = screenNode.bounds;

// The surface plate spans the whole glass node; its edges are the same
// pixels as the master underneath (verified pixel-identical in
// scripts/make-screen-surface.py).
const SCREEN_SURFACE_BOUNDS: Bounds = [GLASS_LEFT, GLASS_TOP, GLASS_RIGHT, GLASS_BOTTOM];

// Mode content lives in the display glass region. The baked tab row (profile
// / projects / contact buttons) sits at reference-space y 1778–1888, so the
// HTML panel stops just above it at y=1744 — 34px of glass margin between
// content bottom and the tab-row top — so no HTML panel ever paints over or
// touches the physical tab buttons and the baked divider line. The view's
// own overflow:hidden plus inner scroll containers keep content clipped.
// Left/right/top follow the glass node; only the bottom is the fixed 1744
// stop so the content never reaches the baked tab row.
const SCREEN_CONTENT_BOUNDS: Bounds = [GLASS_LEFT, GLASS_TOP, GLASS_RIGHT, 1744];

/**
 * Stage D: the shared clean display surface (screen-surface.png, derived
 * from the approved reference) plus the transparent mode contents
 * (project list / project screen) laid over it. The surface covers the
 * exact screen region — same pixels as the master at its edges — while the
 * baked bottom tab row stays visible and clickable in every mode.
 */
export function mountScreenPanels(container: HTMLElement): void {
  // Shared surface: one display, one glass — only the information changes.
  const surface = document.createElement('img');
  surface.className = 'screen-surface';
  surface.dataset.id = 'screen-surface';
  surface.dataset.screen = 'panel';
  // Lazy: the surface (551 KB) is hidden in the profile mode and only shown
  // for projects/project/contact. Defer its src until setMode makes a panel
  // visible so it does not compete with the master image on first load.
  surface.alt = '';
  surface.draggable = false;
  surface.hidden = true;
  surface.decoding = 'async';
  let surfaceLoaded = false;
  const loadSurface = (): void => {
    if (!surfaceLoaded) {
      surface.src = deviceAsset('screen-surface.png');
      surfaceLoaded = true;
    }
  };
  place(surface, SCREEN_SURFACE_BOUNDS);
  container.append(surface);
  device.registerElement('screen-surface', surface);
  // Load the surface when it becomes visible (first panel entry).
  const surfaceObserver = new MutationObserver(() => {
    if (!surface.hidden) loadSurface();
  });
  surfaceObserver.observe(surface, { attributes: true, attributeFilter: ['hidden'] });
  device.addLayoutHook(loadSurface);

  // --- projects list + preview (transparent content over the surface) ---
  const projectsView = document.createElement('section');
  projectsView.className = 'projects-view';
  projectsView.dataset.screen = 'projects';
  projectsView.hidden = true;
  projectsView.setAttribute('aria-label', 'Список проектов');
  place(projectsView, SCREEN_CONTENT_BOUNDS);
  const listTitle = document.createElement('h2');
  listTitle.textContent = 'ПРОЕКТЫ';
  const body = document.createElement('div');
  body.className = 'projects-body';
  const list = document.createElement('ul');
  list.className = 'project-list';
  // Note: uses <ul>/<li> native semantics with aria-selected on each option
  // (no listbox role — native list semantics keep screen-reader behavior
  // correct; aria-selected is an additive attribute on role=option items).
  list.setAttribute('aria-label', 'Проекты');
  // Per-project icon: small inline SVG (12×12 viewBox), matched by project id.
  // No new assets — reuses the same visual language as the node icons.
  const PROJECT_ICONS: Record<string, string> = {
    'direction-video-audio': '<svg viewBox="0 0 12 12" aria-hidden="true" class="pi"><path d="M1 3h5v6H1zM8 4l3 2-3 2z" fill="none" stroke="currentColor" stroke-width="1"/></svg>',
    'direction-game': '<svg viewBox="0 0 12 12" aria-hidden="true" class="pi"><rect x="1" y="4" width="10" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="4" cy="6.5" r=".8" fill="currentColor"/><circle cx="7" cy="6.5" r=".8" fill="currentColor"/><circle cx="9" cy="6.5" r=".8" fill="currentColor"/></svg>',
    'direction-open-source': '<svg viewBox="0 0 12 12" aria-hidden="true" class="pi"><path d="M6 1v10M1 6h10" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="6" cy="6" r="2" fill="none" stroke="currentColor" stroke-width="1"/></svg>',
    'direction-rag': '<svg viewBox="0 0 12 12" aria-hidden="true" class="pi"><rect x="1" y="2" width="10" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1"/><path d="M3 5h6M3 7h4" stroke="currentColor" stroke-width=".8"/></svg>',
    'direction-chatbot': '<svg viewBox="0 0 12 12" aria-hidden="true" class="pi"><path d="M2 2h8v5H5l-2 2V7H2z" fill="none" stroke="currentColor" stroke-width="1"/></svg>',
    'direction-call-analytics': '<svg viewBox="0 0 12 12" aria-hidden="true" class="pi"><path d="M2 10V7M5 10V4M8 10V2M11 10V5" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>',
    'direction-short-video': '<svg viewBox="0 0 12 12" aria-hidden="true" class="pi"><rect x="1" y="3" width="8" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1"/><path d="M9 5l2-1v4l-2-1z" fill="currentColor"/></svg>',
    'direction-video-restore': '<svg viewBox="0 0 12 12" aria-hidden="true" class="pi"><path d="M2 6a4 4 0 018 0" fill="none" stroke="currentColor" stroke-width="1"/><path d="M6 2v4l3 2" fill="none" stroke="currentColor" stroke-width="1"/></svg>',
  };

  PROJECTS.forEach((project, index) => {
    const li = document.createElement('li');
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'project-item';
    item.id = `project-item-${index}`;
    item.dataset.screen = 'projects';
    // Icon + title (icon is decorative, aria-hidden)
    const iconSvg = PROJECT_ICONS[project.id] ?? '';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'pi-title';
    titleSpan.textContent = project.title;
    item.append(titleSpan);
    if (iconSvg) {
      const iconWrap = document.createElement('span');
      iconWrap.className = 'pi-wrap';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.innerHTML = iconSvg;
      item.prepend(iconWrap);
    }
    item.addEventListener('click', () => device.selectProject(index));
    li.append(item);
    list.append(li);
    device.registerElement(`project-item-${index}`, item);
  });
  const preview = document.createElement('div');
  preview.className = 'project-preview';
  preview.setAttribute('role', 'group');
  preview.setAttribute('aria-label', 'Предпросмотр выбранного проекта');
  // Each direction shows its own unique interactive preview scene
  // (level 1 of the presentation); all scenes mount eagerly in the stage.
  const previewStage = document.createElement('div');
  previewStage.className = 'pv-stage';
  previewStage.id = 'preview-stage';
  previewStage.dataset.screen = 'projects';
  const previewTitle = document.createElement('h3');
  previewTitle.id = 'project-preview-title';
  const previewDesc = document.createElement('p');
  previewDesc.id = 'project-preview-desc';
  // All items are lines of work (directions) — the marker is a fixed label.
  const previewKind = document.createElement('small');
  previewKind.id = 'project-preview-kind';
  previewKind.dataset.screen = 'projects';
  previewKind.textContent = 'НАПРАВЛЕНИЕ РАБОТ';
  const openButton = document.createElement('button');
  openButton.type = 'button';
  openButton.className = 'panel-button';
  openButton.id = 'project-open';
  openButton.textContent = 'Открыть →';
  openButton.addEventListener('click', () => device.openSelectedProject());
  preview.append(previewStage, previewTitle, previewDesc, previewKind, openButton);
  // Unique preview scenes mount eagerly (they are tiny); the returned
  // switcher toggles visibility per selected item.
  const showPreviewScene = mountPreviewScenes(previewStage);
  device.bindPreviewSwitcher(showPreviewScene);
  body.append(list, preview);
  device.registerElement('preview-stage', previewStage);
  device.registerElement('project-preview-title', previewTitle);
  device.registerElement('project-preview-desc', previewDesc);
  device.registerElement('project-preview-kind', previewKind);
  projectsView.append(listTitle, body);
  container.append(projectsView);
  device.registerElement('projects-view', projectsView);

  // --- single project screen ---
  const projectView = document.createElement('section');
  projectView.className = 'project-view';
  projectView.dataset.screen = 'project';
  projectView.hidden = true;
  projectView.setAttribute('aria-label', 'Экран проекта');

  // Vault opening animation: two shutter bars that split apart when
  // projectView gets the .is-opening class. The physical body stays
  // still (approved constraint) — only the display content is animated.
  const shutterTop = document.createElement('div');
  shutterTop.className = 'vault-shutter vault-shutter--top';
  shutterTop.dataset.screen = 'project';
  shutterTop.setAttribute('aria-hidden', 'true');
  const shutterBottom = document.createElement('div');
  shutterBottom.className = 'vault-shutter vault-shutter--bottom';
  shutterBottom.dataset.screen = 'project';
  shutterBottom.setAttribute('aria-hidden', 'true');

  const head = document.createElement('header');
  head.className = 'project-head';
  const title = document.createElement('h2');
  title.id = 'project-title';
  title.tabIndex = -1;
  title.dataset.screen = 'project';
  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'panel-button';
  backButton.id = 'project-back';
  backButton.textContent = '← К списку';
  backButton.addEventListener('click', () => device.handleAction('section:projects', 'screen'));
  // Visible only inside a demonstration: returns to the project description
  // (level 2), keeping the project open.
  const demoBackButton = document.createElement('button');
  demoBackButton.type = 'button';
  demoBackButton.className = 'panel-button';
  demoBackButton.id = 'project-demo-back';
  demoBackButton.textContent = '← К описанию';
  demoBackButton.hidden = true;
  demoBackButton.addEventListener('click', () => device.backToProjectDetail());
  head.append(title, demoBackButton, backButton);
  const projectBody = document.createElement('div');
  projectBody.className = 'project-body';
  projectBody.dataset.screen = 'project';
  // The demonstration host: direction screens mount here (lazy, via registry).
  const screenHost = document.createElement('div');
  screenHost.className = 'project-screen-host';
  screenHost.id = 'project-screen-host';
  screenHost.dataset.screen = 'project';
  screenHost.hidden = true;
  projectBody.append(screenHost);
  setScreenHost(screenHost);
  // --- level 2: project description page (shown before any demonstration) ---
  // One section set, four composition variants — the pages do not repeat the
  // same six rectangles; CSS re-arranges the sections per layout class.
  const projectDetail = document.createElement('div');
  projectDetail.className = 'project-detail';
  projectDetail.id = 'project-detail';
  projectDetail.dataset.screen = 'project';
  projectDetail.hidden = true;
  projectDetail.setAttribute('aria-describedby', 'project-detail-essence');
  const essence = document.createElement('p');
  essence.className = 'detail-essence';
  essence.id = 'project-detail-essence';
  const problemSection = document.createElement('section');
  problemSection.className = 'detail-section detail-problem';
  const problemHeading = document.createElement('h3');
  problemHeading.textContent = 'Какую задачу решаем';
  const problemText = document.createElement('p');
  problemText.id = 'project-detail-problem';
  problemSection.append(problemHeading, problemText);
  const approachSection = document.createElement('section');
  approachSection.className = 'detail-section detail-approach';
  const approachHeading = document.createElement('h3');
  approachHeading.textContent = 'Как устроено решение';
  const approachText = document.createElement('p');
  approachText.id = 'project-detail-approach';
  approachSection.append(approachHeading, approachText);
  const capabilitiesSection = document.createElement('section');
  capabilitiesSection.className = 'detail-section detail-capabilities';
  const capabilitiesHeading = document.createElement('h3');
  capabilitiesHeading.textContent = 'Основные возможности';
  const capabilitiesList = document.createElement('ul');
  capabilitiesList.id = 'project-detail-capabilities';
  capabilitiesSection.append(capabilitiesHeading, capabilitiesList);
  const outcomeSection = document.createElement('section');
  outcomeSection.className = 'detail-section detail-outcome';
  const outcomeHeading = document.createElement('h3');
  outcomeHeading.textContent = 'Что получает пользователь';
  const outcomeText = document.createElement('p');
  outcomeText.id = 'project-detail-outcome';
  outcomeSection.append(outcomeHeading, outcomeText);
  const demoOpenButton = document.createElement('button');
  demoOpenButton.type = 'button';
  demoOpenButton.className = 'panel-button detail-demo-open';
  demoOpenButton.id = 'project-demo-open';
  demoOpenButton.textContent = 'Посмотреть демонстрацию →';
  demoOpenButton.addEventListener('click', () => device.showProjectDemo());
  projectDetail.append(
    essence,
    problemSection,
    approachSection,
    capabilitiesSection,
    outcomeSection,
    demoOpenButton,
  );
  // Honesty marker for the OPEN project.
  const projectNote = document.createElement('small');
  projectNote.id = 'project-kind-note';
  projectNote.textContent = 'НАПРАВЛЕНИЕ РАБОТ';
  projectNote.dataset.screen = 'project';
  projectView.append(shutterTop, shutterBottom, head, projectDetail, projectBody, projectNote);
  place(projectView, SCREEN_CONTENT_BOUNDS);
  container.append(projectView);
  device.registerElement('project-view', projectView);
  device.registerElement('project-title', title);
  device.registerElement('project-detail', projectDetail);
  device.registerElement('project-detail-essence', essence);
  device.registerElement('project-detail-problem', problemText);
  device.registerElement('project-detail-approach', approachText);
  device.registerElement('project-detail-capabilities', capabilitiesList);
  device.registerElement('project-detail-outcome', outcomeText);
  device.registerElement('project-demo-open', demoOpenButton);
  device.registerElement('project-demo-back', demoBackButton);
  device.registerElement('project-screen-host', screenHost);
  device.registerElement('project-kind-note', projectNote);

  // --- contact: real, user-confirmed contacts on the shared surface ---
  // Plain ul/li semantics: a native select button per contact (aria-pressed,
  // exactly one selected), a separate native action link and a separate copy
  // button — no interactive nesting, no listbox roles over mixed content.
  const contactView = document.createElement('section');
  contactView.className = 'contact-view';
  contactView.dataset.screen = 'contact';
  contactView.hidden = true;
  contactView.setAttribute('aria-label', 'Раздел «Связь»');
  const contactTitle = document.createElement('h2');
  contactTitle.id = 'contact-title';
  contactTitle.tabIndex = -1;
  contactTitle.dataset.screen = 'contact';
  contactTitle.textContent = 'СВЯЗЬ';
  const contactList = document.createElement('ul');
  contactList.className = 'contact-list';
  contactList.dataset.screen = 'contact';
  CONTACTS.forEach((contact, index) => {
    const li = document.createElement('li');
    li.className = 'contact-item';
    li.dataset.screen = 'contact';

    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'contact-select';
    select.id = `contact-select-${index}`;
    select.dataset.screen = 'contact';
    select.setAttribute('aria-pressed', String(index === 0));
    select.classList.toggle('selected', index === 0);
    select.setAttribute('aria-label', `Выбрать ${contact.channel}`);
    const channel = document.createElement('span');
    channel.className = 'contact-channel';
    channel.textContent = contact.channel;
    const value = document.createElement('span');
    value.className = 'contact-value';
    value.textContent = contact.display;
    select.append(channel, value);
    select.addEventListener('click', () => device.selectContact(index));

    const actions = document.createElement('div');
    actions.className = 'contact-actions';
    actions.dataset.screen = 'contact';
    const action = document.createElement('a');
    action.className = 'contact-action';
    action.id = `contact-action-${index}`;
    action.dataset.screen = 'contact';
    action.href = contact.href;
    if (contact.external) {
      action.target = '_blank';
      action.rel = 'noopener noreferrer';
    }
    action.setAttribute('aria-label', contact.actionAria);
    action.textContent = contact.actionLabel;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'contact-copy';
    copy.id = `contact-copy-${index}`;
    copy.dataset.screen = 'contact';
    copy.setAttribute('aria-label', contact.copyAria);
    copy.textContent = contact.copyLabel;
    copy.addEventListener('click', () => device.requestContactCopy(index));
    actions.append(action, copy);

    li.append(select, actions);
    contactList.append(li);
    device.registerElement(`contact-select-${index}`, select);
    device.registerElement(`contact-action-${index}`, action);
    device.registerElement(`contact-copy-${index}`, copy);
  });
  // Result line: polite live region — announces copy results without moving
  // focus. Empty until the first copy attempt.
  const contactResult = document.createElement('p');
  contactResult.id = 'contact-result';
  contactResult.className = 'contact-result';
  contactResult.dataset.screen = 'contact';
  contactResult.setAttribute('role', 'status');
  contactResult.setAttribute('aria-live', 'polite');
  contactView.append(contactTitle, contactList, contactResult);
  place(contactView, SCREEN_CONTENT_BOUNDS);
  container.append(contactView);
  device.registerElement('contact-view', contactView);
  device.registerElement('contact-title', contactTitle);
  device.registerElement('contact-result', contactResult);
}

/**
 * Phase 1.5: mount text overlays for EN mode. In RU mode the master raster
 * already has the correct labels baked in, so overlays are hidden. In EN
 * mode, the -clean.png backgrounds replace the baked-in text and the
 * <span> text shows the EN translation from the i18n catalog.
 */
export function mountTextOverlays(container: HTMLElement): void {
  if (lang !== 'en') return; // RU: master raster has correct labels
  
  for (const ov of TEXT_OVERLAYS) {
    const span = document.createElement('span');
    span.className = 'text-overlay';
    span.textContent = (t.scene as unknown as Record<string, string>)[ov.key] ?? '';
    span.style.left = `${ov.left}cqw`;
    span.style.top = `${ov.top}cqw`;
    span.style.width = `${ov.width}cqw`;
    span.style.height = `${ov.height}cqw`;
    span.style.fontSize = `${ov.fontSize}cqw`;
    span.style.backgroundImage = `url(${ov.bg})`;
    span.setAttribute('aria-hidden', 'true');
    container.append(span);
  }
}

