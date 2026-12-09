// EN catalog — English translations of all device UI strings.
// This is the Phase 1 deliverable. Phase 1.5 adds text overlays
// so the baked-in raster labels become editable in EN.
import type { Catalog, ProjectData } from '../types';

// EN project data will be populated in Phase 1.5. For now, re-export the
// same projects.json (RU content). The EN page shows the same project
// content until translated.
import raw from '../../data/projects.json';

const PROJECTS_EN: ProjectData[] = (raw as unknown as ProjectData[]).map((p) => ({
  ...p,
}));

export const catalogEn: Catalog = {
  lang: 'en',
  status: {
    selectedDirection: (t) => `Selected ${t}. Demo data.`,
    selectedContact: (ch) => `Selected ${ch}.`,
    copied: (v) => `Copied: ${v}`,
    copyFailed: (v, noun) => `Copy failed. Select and copy manually — ${noun}: ${v}`,
    copyNotDone: (v) => `Copy not performed: ${v}`,
    projectSelected: (t) => `Project selected: ${t}.`,
    demoOpened: (t) => `Demo: ${t}. Return — "To description".`,
    detailOpened: (t) => `Description: ${t}.`,
    projectOpened: (t) => `Opened ${t}. Description and demo separate.`,
    sectionProfile: () => 'Profile. Choose a direction.',
    sectionProjects: () => 'Project list. Demo data.',
    sectionContact: (ch) => `Contact. Selected ${ch}.`,
  },
  scene: {
    title: 'SDINC / PERSONAL SYSTEM',
    sN: 'S/N 0427-316',
    mod: 'MOD 1.0',
    tabProfile: 'PROFILE',
    tabProjects: 'PROJECTS',
    tabContact: 'CONTACT',
    nodeVision: 'VISION',
    nodeLlm: 'LLM',
    nodeAuto: 'AUTO',
    nodeSystem: 'SYSTEM',
    nodeLlmTitle: 'LLM SYSTEMS',
    nodeLlmDesc: 'Language models\nin applied systems',
    screenTitle: 'WORK DIRECTION',
  },
  directions: {
    llm: {
      title: 'LLM SYSTEMS',
      description: 'Language models in applied systems',
    },
    game: {
      title: 'GAME',
      description: 'Game development',
    },
    media: {
      title: 'MEDIA ANALYTICS',
      description: 'Video and audio analytics',
    },
    rag: {
      title: 'RAG SYSTEMS',
      description: 'Retrieval-augmented generation',
    },
    chatbot: {
      title: 'CHATBOT',
      description: 'Custom chatbot',
    },
    calls: {
      title: 'CALL ANALYTICS',
      description: 'Call analytics',
    },
    shorts: {
      title: 'SHORT VIDEOS',
      description: 'Short video automation',
    },
    restore: {
      title: 'VIDEO RESTORATION',
      description: 'Video restoration',
    },
  },
  contacts: [
    {
      key: 'email',
      channel: 'Email',
      display: 'Hello@sdinc.dev',
      href: 'mailto:Hello@sdinc.dev',
      external: false,
      actionLabel: 'Write',
      actionAria: 'Write to Hello@sdinc.dev',
      copyLabel: 'Copy address',
      copyAria: 'Copy email address',
      copyValue: 'Hello@sdinc.dev',
      valueNoun: 'address',
    },
    {
      key: 'telegram',
      channel: 'Telegram',
      display: '@Nod33Eset',
      href: 'https://t.me/Nod33Eset',
      external: true,
      actionLabel: 'Open',
      actionAria: 'Open Telegram @Nod33Eset',
      copyLabel: 'Copy name',
      copyAria: 'Copy Telegram name',
      copyValue: '@Nod33Eset',
      valueNoun: 'name',
    },
    {
      key: 'github',
      channel: 'GitHub',
      display: 'retvil',
      href: 'https://github.com/retvil',
      external: true,
      actionLabel: 'Open',
      actionAria: 'Open GitHub retvil',
      copyLabel: 'Copy name',
      copyAria: 'Copy GitHub username',
      copyValue: 'retvil',
      valueNoun: 'username',
    },
  ],
  projects: PROJECTS_EN,
};
