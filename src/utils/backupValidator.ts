export const BACKUP_SCHEMA_VERSION = 1;
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024; // 10 MB hard cap

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const VALID_BOARD_THEMES = new Set([
  'classic-wood',
  'chesscom-green',
  'tournament-slate',
  'burgundy-gold',
  'midnight-blue',
]);

const VALID_CONSENT = new Set(['unset', 'essential', 'accepted']);
const VALID_DEPTH = new Set(['fast', 'balanced', 'deep']);

export interface ParsedBackupSummary {
  schemaVersion: number;
  exportedAt: string;
  analysesCount: number;
  blundersCount: number;
  brilliantsCount: number;
  chessComUsername: string;
  lichessUsername: string;
}

export interface ValidatedBackupPayload {
  schemaVersion: number;
  app: 'MoveGrades';
  exportedAt: string;
  preferences: Record<string, unknown>;
  linkedProfiles: { chessComUsername: string; lichessUsername: string };
  blunderBank: Array<Record<string, unknown>>;
  brilliantBank: Array<Record<string, unknown>>;
  analyses: Array<Record<string, unknown>>;
  summary: ParsedBackupSummary;
}

export interface BackupValidationResult {
  ok: true;
  data: ValidatedBackupPayload;
}

export interface BackupValidationError {
  ok: false;
  error: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reject any dangerous prototype-pollution keys anywhere in the JSON graph. */
function findDangerousKey(value: unknown, depth = 0): string | null {
  if (depth > 24) return 'NESTING_TOO_DEEP';
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findDangerousKey(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (isPlainObject(value)) {
    for (const key of Object.keys(value)) {
      if (DANGEROUS_KEYS.has(key)) return key;
      const hit = findDangerousKey(value[key], depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

function hasValidBankItem(item: unknown): item is Record<string, unknown> {
  if (!isPlainObject(item)) return false;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.fenBefore === 'string' &&
    item.fenBefore.length > 0 &&
    typeof item.bestMoveUci === 'string'
  );
}

function hasValidAnalysisItem(item: unknown): item is Record<string, unknown> {
  if (!isPlainObject(item)) return false;
  if (!isPlainObject(item.game)) return false;
  if (typeof item.game.id !== 'string' || !item.game.id) return false;
  if (typeof item.game.white !== 'string' || typeof item.game.black !== 'string') return false;
  if (!Array.isArray(item.moves)) return false;
  if (!isPlainObject(item.summary)) return false;
  return true;
}

export function validateBackupJson(
  rawText: string,
  byteLength?: number,
): BackupValidationResult | BackupValidationError {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Backup file is empty.' };
  }

  const size = byteLength ?? new TextEncoder().encode(rawText).byteLength;
  if (size > MAX_BACKUP_BYTES) {
    return {
      ok: false,
      error: `Backup file exceeds the maximum allowed size (${Math.round(MAX_BACKUP_BYTES / (1024 * 1024))} MB).`,
    };
  }

  // Raw text check catches __proto__ even though JSON.parse treats it as an own property in modern JS
  if (/"__proto__"\s*:|"constructor"\s*:|"prototype"\s*:/i.test(rawText)) {
    return { ok: false, error: 'Backup rejected: unsafe object keys detected.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  const dangerous = findDangerousKey(parsed);
  if (dangerous) {
    return {
      ok: false,
      error:
        dangerous === 'NESTING_TOO_DEEP'
          ? 'Backup rejected: JSON structure is too deeply nested.'
          : 'Backup rejected: unsafe object keys detected.',
    };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }

  if (parsed.app !== 'MoveGrades') {
    return {
      ok: false,
      error: 'Unrecognized backup file (expected MoveGrades Export My Data JSON).',
    };
  }

  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported backup schemaVersion (expected ${BACKUP_SCHEMA_VERSION}).`,
    };
  }

  if (typeof parsed.exportedAt !== 'string' || Number.isNaN(Date.parse(parsed.exportedAt))) {
    return { ok: false, error: 'Backup is missing a valid exportedAt timestamp.' };
  }

  if (!isPlainObject(parsed.preferences)) {
    return { ok: false, error: 'Backup field "preferences" must be an object.' };
  }

  const prefs = parsed.preferences;
  if (
    typeof prefs.boardTheme !== 'string' ||
    !VALID_BOARD_THEMES.has(prefs.boardTheme)
  ) {
    return { ok: false, error: 'Backup has an invalid boardTheme preference.' };
  }
  if (
    prefs.consentStatus !== undefined &&
    (typeof prefs.consentStatus !== 'string' || !VALID_CONSENT.has(prefs.consentStatus))
  ) {
    return { ok: false, error: 'Backup has an invalid consentStatus preference.' };
  }
  if (
    prefs.defaultDepth !== undefined &&
    (typeof prefs.defaultDepth !== 'string' || !VALID_DEPTH.has(prefs.defaultDepth))
  ) {
    return { ok: false, error: 'Backup has an invalid defaultDepth preference.' };
  }

  for (const boolKey of ['darkMode', 'soundEnabled', 'hapticsEnabled', 'showArrows', 'showMoveBadges', 'adFreePro']) {
    if (prefs[boolKey] !== undefined && typeof prefs[boolKey] !== 'boolean') {
      return { ok: false, error: `Backup preference "${boolKey}" must be a boolean.` };
    }
  }

  if (!isPlainObject(parsed.linkedProfiles)) {
    return { ok: false, error: 'Backup field "linkedProfiles" must be an object.' };
  }
  const chessComUsername =
    typeof parsed.linkedProfiles.chessComUsername === 'string'
      ? parsed.linkedProfiles.chessComUsername.slice(0, 64)
      : null;
  const lichessUsername =
    typeof parsed.linkedProfiles.lichessUsername === 'string'
      ? parsed.linkedProfiles.lichessUsername.slice(0, 64)
      : null;
  if (chessComUsername === null || lichessUsername === null) {
    return { ok: false, error: 'Backup linkedProfiles usernames must be strings.' };
  }

  if (!Array.isArray(parsed.blunderBank) || !parsed.blunderBank.every(hasValidBankItem)) {
    return { ok: false, error: 'Backup field "blunderBank" contains invalid items.' };
  }
  if (!Array.isArray(parsed.brilliantBank) || !parsed.brilliantBank.every(hasValidBankItem)) {
    return { ok: false, error: 'Backup field "brilliantBank" contains invalid items.' };
  }
  if (!Array.isArray(parsed.analyses) || !parsed.analyses.every(hasValidAnalysisItem)) {
    return { ok: false, error: 'Backup field "analyses" contains invalid game records.' };
  }

  return {
    ok: true,
    data: {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      app: 'MoveGrades',
      exportedAt: parsed.exportedAt,
      preferences: { ...prefs },
      linkedProfiles: { chessComUsername, lichessUsername },
      blunderBank: parsed.blunderBank,
      brilliantBank: parsed.brilliantBank,
      analyses: parsed.analyses,
      summary: {
        schemaVersion: BACKUP_SCHEMA_VERSION,
        exportedAt: parsed.exportedAt,
        analysesCount: parsed.analyses.length,
        blundersCount: parsed.blunderBank.length,
        brilliantsCount: parsed.brilliantBank.length,
        chessComUsername,
        lichessUsername,
      },
    },
  };
}
