import fs from "fs";
import path from "path";
import os from "os";

const STATE_DIR = path.join(os.homedir(), ".local", "state", "opencode");
const PROVIDERS_FILE = path.join(STATE_DIR, "providers.json");
const MODEL_FILE = path.join(STATE_DIR, "model.json");

function ensureStateDir() {
  if (!fs.existsSync(STATE_DIR)) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  }
}

export interface ProviderConfig {
  api_key: string;
}

export interface ProvidersState {
  default: string;
  providers: Record<string, ProviderConfig>;
}

export function loadProviders(): ProvidersState {
  ensureStateDir();
  if (!fs.existsSync(PROVIDERS_FILE)) {
    return { default: "", providers: {} };
  }
  return JSON.parse(fs.readFileSync(PROVIDERS_FILE, "utf-8"));
}

export function saveProviders(state: ProvidersState) {
  ensureStateDir();
  fs.writeFileSync(PROVIDERS_FILE, JSON.stringify(state, null, 2));
}

export interface ModelEntry {
  provider: string;
  models: string[];
}

const DEFAULT_MODELS: ModelEntry[] = [
  { provider: "gemini", models: ["gemini-2.0-flash-001", "gemini-2.5-flash", "gemini-2.5-pro"] },
  { provider: "claude", models: ["claude-sonnet-4-20250514", "claude-opus-4-20250514"] },
  { provider: "openai", models: ["gpt-4o", "gpt-4o-mini", "o3-mini"] },
];

export function loadModels(): ModelEntry[] {
  ensureStateDir();
  if (!fs.existsSync(MODEL_FILE)) {
    fs.writeFileSync(MODEL_FILE, JSON.stringify(DEFAULT_MODELS, null, 2));
  }
  return JSON.parse(fs.readFileSync(MODEL_FILE, "utf-8"));
}
