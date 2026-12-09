// RU catalog — re-exports from existing data files. Zero duplication.
import type { Catalog, DirectionInfo } from '../types';
import { DIRECTIONS, DEFAULT_DIRECTION, type DirectionKey } from '../../data/demo';
import { PROJECTS } from '../../data/projects';
import { CONTACTS } from '../../data/contacts';

export const SCENE_TEXT_RU = {
  title: 'SDINC / PERSONAL SYSTEM',
  sN: 'S/N 0427-316',
  mod: 'MOD 1.0',
  tabProfile: 'ПРОФИЛЬ',
  tabProjects: 'ПРОЕКТЫ',
  tabContact: 'СВЯЗЬ',
  nodeVision: 'VISION',
  nodeLlm: 'LLM',
  nodeAuto: 'AUTO',
  nodeSystem: 'SYSTEM',
  nodeLlmTitle: 'LLM SYSTEMS',
  nodeLlmDesc: 'Языковые модели\nв прикладных системах',
  screenTitle: 'НАПРАВЛЕНИЕ РАБОТ',
};

export const catalogRu: Catalog = {
  lang: 'ru',
  status: {
    selectedDirection: (t) => `Выбран ${t}. Данные демонстрационные.`,
    selectedContact: (ch) => `Выбран ${ch}.`,
    copied: (v) => `Скопировано: ${v}`,
    copyFailed: (v, noun) => `Не удалось скопировать. Выделите и скопируйте вручную — ${noun}: ${v}`,
    copyNotDone: (v) => `Копирование не выполнено: ${v}`,
    projectSelected: (t) => `Проект выбран: ${t}.`,
    demoOpened: (t) => `Демонстрация: ${t}. Возврат — «К описанию».`,
    detailOpened: (t) => `Описание: ${t}.`,
    projectOpened: (t) => `Открыт ${t}. Описание и демонстрация отдельно.`,
    sectionProfile: () => 'Профиль. Выберите направление.',
    sectionProjects: () => 'Список проектов. Демонстрационные данные.',
    sectionContact: (ch) => `Связь. Выбран ${ch}.`,
  },
  scene: {
    title: SCENE_TEXT_RU.title,
    sN: SCENE_TEXT_RU.sN,
    mod: SCENE_TEXT_RU.mod,
    tabProfile: SCENE_TEXT_RU.tabProfile,
    tabProjects: SCENE_TEXT_RU.tabProjects,
    tabContact: SCENE_TEXT_RU.tabContact,
    nodeVision: SCENE_TEXT_RU.nodeVision,
    nodeLlm: SCENE_TEXT_RU.nodeLlm,
    nodeAuto: SCENE_TEXT_RU.nodeAuto,
    nodeSystem: SCENE_TEXT_RU.nodeSystem,
    nodeLlmTitle: SCENE_TEXT_RU.nodeLlmTitle,
    nodeLlmDesc: SCENE_TEXT_RU.nodeLlmDesc,
    screenTitle: SCENE_TEXT_RU.screenTitle,
  },
  directions: DIRECTIONS,
  contacts: CONTACTS,
  projects: PROJECTS,
};

export { DEFAULT_DIRECTION };
