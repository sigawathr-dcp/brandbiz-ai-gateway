export const TIERS = {
  T1: { key: 'T1' as const, label: 'Public',       level: 1, description: 'Safe for all models' },
  T2: { key: 'T2' as const, label: 'Internal',     level: 2, description: 'Stays within company systems' },
  T3: { key: 'T3' as const, label: 'Confidential', level: 3, description: 'Kept on local model only' },
  T4: { key: 'T4' as const, label: 'Restricted',   level: 4, description: 'Senior access only — local model' },
} as const

export type TierKey = keyof typeof TIERS

export const ROLES = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'ADMIN'] as const
export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = {
  L1:    'Level 1',
  L2:    'Level 2',
  L3:    'Level 3',
  L4:    'Level 4',
  L5:    'Level 5',
  L6:    'Level 6',
  ADMIN: 'Administrator',
}

export interface ModelInfo {
  label:    string
  provider: string
  isLocal:  boolean
}

export const MODEL_BY_CODE: Record<string, ModelInfo> = {
  'auto':                   { label: 'Auto (local)',      provider: 'local',      isLocal: true  },
  'qwen2.5-14b-local':      { label: 'Qwen 2.5 14B',      provider: 'local',      isLocal: true  },
  'claude-haiku-4-5':       { label: 'Claude Haiku 4.5',  provider: 'anthropic',  isLocal: false },
  'claude-sonnet-4':        { label: 'Claude Sonnet 4',   provider: 'anthropic',  isLocal: false },
  'claude-opus-4':          { label: 'Claude Opus 4',     provider: 'anthropic',  isLocal: false },
  'gpt-4o-mini':            { label: 'GPT-4o mini',       provider: 'openai',     isLocal: false },
  'gpt-4o':                 { label: 'GPT-4o',            provider: 'openai',     isLocal: false },
  'gemini-2.5-flash':       { label: 'Gemini 2.5 Flash',  provider: 'google',     isLocal: false },
  'gemini-2.5-flash-image': { label: 'Gemini 2.5 Flash',  provider: 'google',     isLocal: false },
  'perplexity-sonar':       { label: 'Perplexity Sonar',  provider: 'perplexity', isLocal: false },
}

export function modelInfo(code: string): ModelInfo {
  return MODEL_BY_CODE[code] ?? { label: code, provider: 'unknown', isLocal: false }
}
