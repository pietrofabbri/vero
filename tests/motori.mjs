// Carica i motori di REV in Node, con una rete finta decisa dalla prova.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.REV_CONFIG = { maxRefs: 30, concurrency: 2, retryDelayMs: 0, localCatalogs: [] };
export let rotte = {};
export const imposta = (r) => { rotte = r; REV._resetCatalogs(); };
export const rispondi = (corpo, status = 200) => ({ status, ok: status < 300, json: async () => corpo, text: async () => JSON.stringify(corpo) });
globalThis.fetch = async (url) => { for (const k of Object.keys(rotte)) if (String(url).includes(k)) return typeof rotte[k] === "function" ? rotte[k](String(url)) : rotte[k]; return rispondi({}); };
export const REV = require("../motori/rev/checker.js");
export const ESTRAI = require("../motori/rev/estrai.js");
globalThis.REV_CHECKER = REV; globalThis.REV_ESTRAI = ESTRAI;
