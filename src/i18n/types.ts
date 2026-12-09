export type Lang = 'ru' | 'en';

import type { ContactChannel } from '../data/contacts';
import type { ProjectInfo } from '../data/projects';
import type { DirectionInfo } from '../data/demo';

/** Contact channel data — re-exported from data/contacts. */
export type { ContactChannel };

/** Project data — re-exported from data/projects. */
export type { ProjectInfo as ProjectData };

/** Direction card data — re-exported from data/demo. */
export type { DirectionInfo };

/** Status message templates. Each function returns a fully localized
 *  string — the caller does NOT interpolate manually. */
export interface StatusMsgs {
  selectedDirection: (title: string) => string;
  selectedContact: (ch: string) => string;
  copied: (v: string) => string;
  copyFailed: (v: string, noun: string) => string;
  copyNotDone: (v: string) => string;
  projectSelected: (title: string) => string;
  demoOpened: (title: string) => string;
  detailOpened: (title: string) => string;
  projectOpened: (title: string) => string;
  sectionProfile: () => string;
  sectionProjects: () => string;
  sectionContact: (ch: string) => string;
}

/** Static scene labels (tab bar, node cards, serial, mod, etc.). */
export interface SceneText {
  title: string;
  sN: string;
  mod: string;
  tabProfile: string;
  tabProjects: string;
  tabContact: string;
  nodeVision: string;
  nodeLlm: string;
  nodeAuto: string;
  nodeSystem: string;
  nodeLlmTitle: string;
  nodeLlmDesc: string;
  screenTitle: string;
}

/** Top-level catalog. One per language. */
export interface Catalog {
  lang: Lang;
  status: StatusMsgs;
  scene: SceneText;
  directions: Record<string, DirectionInfo>;
  contacts: readonly ContactChannel[];
  projects: readonly ProjectInfo[];
}
