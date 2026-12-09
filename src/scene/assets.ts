// Single mapping point for scene assets. The static body renders from ONE
// continuous master (the approved 4K reference) — individual fragments stay
// in /assets/device/ as an editable source library, never stacked at runtime.
// Replacing a graphic later means editing one entry here, not touching markup.
//
// ASSET_BASE is a root-absolute path. This matches:
//   - astro.config.mjs (no `base` set) → dev server and built dist/ both
//     serve from the web root, so `/assets/device/...` resolves correctly.
//   - GitHub Pages with a sub-path (`retvil.github.io/sdinc.dev/`) →
//     set `base: '/sdinc.dev/'` in astro.config.mjs AND change ASSET_BASE
//     here to `${base}assets/device/` (or use import.meta.env.BASE_URL
//     once the Vite client types are wired up).
//
// Until the sub-path deploy is active, keep ASSET_BASE at the root.
const ASSET_BASE = import.meta.env.BASE_URL + 'assets/device/';
const PACKAGE_PREFIX = 'assets/';

/** Continuous static master: approved 4K reference, whole device.
 *  PNG is the LCP asset — lossless, no AVIF ringing on the dark chassis,
 *  pixel-identical to the approved visual baseline. The AVIF q95 (~1.39 MB)
 *  and WebP q90 (~0.57 MB) files stay on disk as optional lighter CDN
 *  alternatives (see index.astro og:image / asset mapping); they are NOT
 *  force-loaded, so the rendered master stays the lossless PNG. */
export const MASTER_ASSET = deviceAsset('SDINC_reference_4K_conservative.png');

/** Masked moving overlays (V7): shown only during interaction. */
export const MASKED_FACES: Record<'profile' | 'projects' | 'contact', string> = {
  profile: deviceAsset('profile-face-masked.png'),
  projects: deviceAsset('projects-face-masked.png'),
  contact: deviceAsset('contact-face-masked.png'),
};

export const ROTOR_MASKED = deviceAsset('dial-rotor-masked.png');

export function deviceAsset(file: string): string {
  return ASSET_BASE + file;
}

/** Resolves package-style scene.json paths ("assets/…") for the source library. */
export function resolveAsset(path: string): string {
  return path.startsWith(PACKAGE_PREFIX) ? ASSET_BASE + path.slice(PACKAGE_PREFIX.length) : path;
}

// --- Phase 1.5: text overlay positions --------------------------------------
// Baked-in raster labels get replaced with HTML <span> overlays positioned
// absolutely inside #device. Coordinates from scene.json (4K ref, 1 cqw = 38.4
// ref units). The -clean.png variant provides the text-free background; the
// span's text content comes from the i18n catalog (t.scene.*).
//
// These are ONLY visible when EN mode is active. In RU mode the master raster
// already has the correct labels baked in, so overlays are hidden.

export interface TextOverlay {
  /** -clean.png background (text-free). */
  bg: string;
  /** cqw position and size. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Font size in cqw. */
  fontSize: number;
  /** i18n scene key (e.g. 'tabProfile'). */
  key: string;
}

export const TEXT_OVERLAYS: readonly TextOverlay[] = [
  // Tab labels
  { bg: deviceAsset('tab-profile-label-clean.png'),   left: 40.6771, top: 46.7448, width: 6.5885,  height: 2.0052, fontSize: 0.8, key: 'tabProfile'  },
  { bg: deviceAsset('tab-projects-label-clean.png'),  left: 57.8646, top: 46.7448, width: 6.2500,  height: 2.0052, fontSize: 0.8, key: 'tabProjects' },
  { bg: deviceAsset('tab-contact-label-clean.png'),   left: 75.3906, top: 46.7448, width: 4.8177,  height: 2.0052, fontSize: 0.8, key: 'tabContact'  },
  // Node labels
  { bg: deviceAsset('node-vision-label-clean.png'),   left: 35.7292, top: 26.9531, width: 6.2500,  height: 2.0052, fontSize: 0.7, key: 'nodeVision'  },
  { bg: deviceAsset('node-llm-label-clean.png'),      left: 59.8438, top: 26.9531, width: 6.0417,  height: 2.0052, fontSize: 0.7, key: 'nodeLlm'     },
  { bg: deviceAsset('node-auto-label-clean.png'),     left: 35.7292, top: 41.1458, width: 6.2500,  height: 1.8750, fontSize: 0.7, key: 'nodeAuto'    },
  { bg: deviceAsset('node-system-label-clean.png'),   left: 59.8438, top: 41.1458, width: 6.3021,  height: 1.8750, fontSize: 0.7, key: 'nodeSystem'  },
  // Screen title
  { bg: deviceAsset('screen-title-clean.png'),        left: 45.9635, top: 16.4063, width: 25.3906, height: 2.5521, fontSize: 1.0, key: 'screenTitle' },
  // Serial
  { bg: deviceAsset('serial-text-clean.png'),         left: 46.2240, top: 9.8438,  width: 7.0313,  height: 1.3542, fontSize: 0.6, key: 'sN'          },
  // Mod
  { bg: deviceAsset('mod-label-clean.png'),           left: 81.3021, top: 10.6250, width: 7.0313,  height: 1.8750, fontSize: 0.6, key: 'mod'         },
];
