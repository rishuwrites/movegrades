import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
  Moon,
  Palette,
  Play,
  RefreshCw,
  ShieldAlert,
  Sun,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LinkedProfilesCard } from '../components/LinkedProfilesCard';
import { SITE_CONFIG } from '../config/site';
import { BOARD_THEMES } from '../config/themes';
import { useApp } from '../context/useApp';
import { authService } from '../services/authService';
import { downloadTextFile } from '../services/exportService';
import { EngineCheckResult, stockfishService } from '../services/stockfishService';
import { storageService } from '../services/storageService';
import { BoardThemeId } from '../types/chess';
import {
  MAX_BACKUP_BYTES,
  ValidatedBackupPayload,
  validateBackupJson,
} from '../utils/backupValidator';
import {
  ValidatedUpdateInfo,
  buildAllowedApkHosts,
  validateUpdateManifest,
} from '../utils/updateValidator';

export const SettingsView: React.FC = () => {
  const {
    preferences,
    updatePreferences,
    user,
    firebaseReady,
    lastSyncAt,
    syncNow,
    syncing,
    setAuthModalOpen,
    refreshAnalyses,
    refreshBlunderBank,
    refreshBrilliantBank,
  } = useApp();

  const [checkingEngine, setCheckingEngine] = useState(false);
  const [engineResult, setEngineResult] = useState<EngineCheckResult | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<ValidatedBackupPayload | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<ValidatedUpdateInfo | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCheckForUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateMsg(null);
    setAvailableUpdate(null);
    try {
      let currentCode = 1;
      let currentVer = '1.0.0';
      if (Capacitor.isNativePlatform()) {
        try {
          const info = await CapApp.getInfo();
          if (info.version) currentVer = info.version;
          const b = Number.parseInt(String(info.build), 10);
          if (Number.isInteger(b) && b > 0) currentCode = b;
        } catch {
          // Use fallback
        }
      }
      const res = await fetch(SITE_CONFIG.updateUrl, { cache: 'no-store' });
      if (!res.ok) {
        setUpdateMsg('Could not reach update manifest (check internet connection).');
        return;
      }
      const data: unknown = await res.json();
      const allowedHosts = buildAllowedApkHosts(
        SITE_CONFIG.customDomain ? [SITE_CONFIG.customDomain] : [],
      );
      const newer = validateUpdateManifest(data, currentCode, allowedHosts);
      if (newer) {
        setAvailableUpdate(newer);
        setUpdateMsg(`Update available: v${newer.version} (you have v${currentVer}).`);
      } else {
        setUpdateMsg(`You are up to date (v${currentVer}, code ${currentCode}).`);
      }
    } catch {
      setUpdateMsg('Offline or update check failed. Try again when connected.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleEngineCheck = async () => {
    setCheckingEngine(true);
    try {
      const res = await stockfishService.runEngineCheck();
      setEngineResult(res);
    } finally {
      setCheckingEngine(false);
    }
  };

  const handleExportJson = async () => {
    const json = await storageService.exportAllUserData();
    downloadTextFile(`movegrades-export-${Date.now()}.json`, json, 'application/json');
    setRestoreError(null);
    setStatusMsg('Exported all MoveGrades data as JSON (schemaVersion 1).');
  };

  const handlePickBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setStatusMsg(null);
    setRestoreError(null);
    setPendingBackup(null);
    if (!file) return;

    if (file.size > MAX_BACKUP_BYTES) {
      setRestoreError(
        `Backup file exceeds the maximum allowed size (${Math.round(MAX_BACKUP_BYTES / (1024 * 1024))} MB).`,
      );
      return;
    }

    try {
      const text = await file.text();
      const result = validateBackupJson(text, file.size);
      if (!result.ok) {
        setRestoreError(result.error);
        return;
      }
      setPendingBackup(result.data);
      setRestoreMode('merge');
    } catch {
      setRestoreError('Could not read the selected backup file.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    setRestoreBusy(true);
    setRestoreError(null);
    try {
      const counts = await storageService.restoreUserData(pendingBackup, restoreMode);
      updatePreferences(storageService.getPreferences());
      await refreshAnalyses();
      refreshBlunderBank();
      refreshBrilliantBank();
      setPendingBackup(null);
      setStatusMsg(
        `Restored backup (${restoreMode}): ${counts.analyses} games, ${counts.blunders} blunders, ${counts.brilliants} brilliants.`,
      );
    } catch {
      setRestoreError('Restore failed while saving local data.');
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleDeleteAll = async () => {
    setDeleteBusy(true);
    try {
      await authService.deleteAccountAndCloudData();
      await refreshAnalyses();
      refreshBlunderBank();
      refreshBrilliantBank();
      setConfirmDelete(false);
      setStatusMsg('Local & cloud data deleted cleanly.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Delete failed (re-login may be required).');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Settings &amp; Diagnostics</h1>
        <p className="text-xs text-slate-400">
          Offline Stockfish 19 verification, board themes, audio/haptics, cloud sync, and privacy
        </p>
      </div>

      {/* Engine Status & Diagnostics */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-best/15 text-best">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">Engine Status</h2>
                <span className="rounded-full bg-best/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-best">
                  {stockfishService.engineDisplayName}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Single-threaded WASM — runs 100% offline without COOP/COEP headers.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={checkingEngine}
            onClick={() => void handleEngineCheck()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" />
            {checkingEngine ? 'Running Depth 12 Check...' : 'Run Engine Check'}
          </button>
        </div>

        {engineResult && (
          <div
            className={`mt-4 rounded-xl border p-4 font-mono text-xs ${
              engineResult.ok
                ? 'border-best/30 bg-best/10 text-slate-100'
                : 'border-blunder/30 bg-blunder/10 text-blunder'
            }`}
          >
            {engineResult.ok ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-bold text-best">
                  <CheckCircle2 className="h-4 w-4" />
                  uci → uciok → isready → readyok → go depth {engineResult.depth} PASSED
                </div>
                <div>
                  Best Move: <span className="text-gold">{engineResult.bestMove}</span> • Eval:{' '}
                  <span>{engineResult.evalLabel}</span> • Time: {engineResult.elapsedMs} ms
                </div>
              </div>
            ) : (
              <div>Engine Check Error: {engineResult.error}</div>
            )}
          </div>
        )}
      </section>

      {/* Appearance & Board Theme */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Palette className="h-5 w-5 text-gold" />
            <h2 className="text-base font-bold text-white">Appearance &amp; Board Themes</h2>
          </div>

          <button
            type="button"
            onClick={() => updatePreferences({ darkMode: !preferences.darkMode })}
            className="inline-flex items-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-100"
          >
            {preferences.darkMode ? <Sun className="h-4 w-4 text-gold" /> : <Moon className="h-4 w-4 text-gold" />}
            {preferences.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-5">
          {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
            const t = BOARD_THEMES[id];
            const active = preferences.boardTheme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => updatePreferences({ boardTheme: id })}
                className={`rounded-xl border p-2.5 text-left transition-all ${
                  active ? 'border-gold bg-gold/10' : 'border-borderSubtle bg-elevated hover:border-slate-500'
                }`}
              >
                <div className="mb-2 grid h-10 w-full grid-cols-4 overflow-hidden rounded-lg">
                  <div style={{ backgroundColor: t.light }} />
                  <div style={{ backgroundColor: t.dark }} />
                  <div style={{ backgroundColor: t.light }} />
                  <div style={{ backgroundColor: t.dark }} />
                </div>
                <div className="text-xs font-bold text-slate-100">{t.name}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Audio, Overlays & Ad-Free Pro */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-3">
        <div className="flex items-center gap-2.5 mb-2">
          <Volume2 className="h-5 w-5 text-gold" />
          <h2 className="text-base font-bold text-white">Studio Controls &amp; Experience</h2>
        </div>

        {(
          [
            ['soundEnabled', 'Offline Chess Audio Effects', 'Move, capture, check, brilliant & blunder sounds'],
            ['hapticsEnabled', 'Haptic Feedback', 'Subtle vibration cues on moves and mistakes'],
            ['showArrows', 'Best-Move & Threat Arrows', 'Show green engine arrow and red blunder arrows'],
            ['showMoveBadges', 'Move Grade Badges on Board', 'Display !!, !, ★, ?!, ?, ?? on destination squares'],
            ['adFreePro', 'Ad-Free / Pro Experience', 'Disable all banner, interstitial, and rewarded ad prompts'],
          ] as const
        ).map(([key, title, desc]) => (
          <label
            key={key}
            className="flex cursor-pointer items-center justify-between rounded-xl border border-borderSubtle bg-elevated p-3.5"
          >
            <div>
              <div className="text-sm font-bold text-slate-100">{title}</div>
              <div className="text-xs text-slate-400">{desc}</div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences[key])}
              onChange={(e) => updatePreferences({ [key]: e.target.checked })}
              className="h-5 w-5 accent-[#F5C518]"
            />
          </label>
        ))}
      </section>

      {/* Linked Profiles */}
      <LinkedProfilesCard compact />

      {/* Account & Cloud Sync */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Cloud className="h-5 w-5 text-gold" />
            <div>
              <h2 className="text-base font-bold text-white">Account &amp; Cloud Sync</h2>
              <p className="text-xs text-slate-400">
                {!firebaseReady
                  ? 'Guest / Offline Mode — sign in with Gmail or Email once Cloud Sync is connected'
                  : user
                    ? `Signed in as ${user.email || user.displayName} • Last sync: ${
                        lastSyncAt ? new Date(lastSyncAt).toLocaleString() : 'Never'
                      }`
                    : 'Signed out — using local storage'}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            {user && (
              <button
                type="button"
                disabled={syncing}
                onClick={() => void syncNow()}
                className="rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-100"
              >
                {syncing ? 'Syncing...' : 'Sync Now'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950"
            >
              {user ? 'Manage Account' : 'Open Account'}
            </button>
          </div>
        </div>
      </section>

      {/* Data Controls & Legal */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-gold" />
          <h2 className="text-base font-bold text-white">Your Data &amp; Legal</h2>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={checkingUpdate}
            onClick={() => void handleCheckForUpdate()}
            className="inline-flex items-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-bold text-slate-100 hover:border-gold/40 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 text-gold ${checkingUpdate ? 'animate-spin' : ''}`} />
            {checkingUpdate ? 'Checking Updates...' : 'Check for App Update'}
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-bold text-slate-100 hover:border-gold/40"
          >
            <Download className="h-4 w-4 text-gold" />
            Export My Data (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-bold text-slate-100 hover:border-gold/40"
          >
            <Upload className="h-4 w-4 text-best" />
            Import / Restore Backup (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handlePickBackupFile(e)}
            className="hidden"
            aria-label="Choose MoveGrades backup JSON file"
          />

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-blunder/40 bg-blunder/10 px-4 py-2 text-xs font-bold text-blunder"
            >
              <Trash2 className="h-4 w-4" />
              Delete Account &amp; Cloud Data
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-blunder bg-blunder/15 px-3 py-2">
              <span className="text-xs font-semibold text-blunder">Confirm permanent wipe?</span>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => void handleDeleteAll()}
                className="rounded-lg bg-blunder px-3 py-1 text-xs font-bold text-white"
              >
                {deleteBusy ? 'Deleting...' : 'Yes, Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg bg-elevated px-2.5 py-1 text-xs text-slate-200"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {updateMsg && (
          <div className="space-y-2 rounded-xl border border-borderSubtle bg-elevated p-3 text-xs">
            <p className={availableUpdate ? 'font-bold text-gold' : 'text-slate-300'}>{updateMsg}</p>
            {availableUpdate && (
              <div className="space-y-1.5">
                {availableUpdate.sha256 && (
                  <p className="break-all font-mono text-[10px] text-best">
                    SHA-256: {availableUpdate.sha256}
                  </p>
                )}
                <a
                  href={availableUpdate.apkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3.5 py-1.5 font-bold text-slate-950"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download v{availableUpdate.version} APK
                </a>
              </div>
            )}
          </div>
        )}

        {restoreError && <p className="text-xs font-semibold text-blunder">{restoreError}</p>}

        {pendingBackup && (
          <div className="space-y-3 rounded-xl border border-gold/40 bg-elevated p-4 text-xs">
            <div className="font-bold text-white">
              Backup Preview (schema v{pendingBackup.summary.schemaVersion})
            </div>
            <p className="text-slate-400">
              Exported: {new Date(pendingBackup.summary.exportedAt).toLocaleString()}
            </p>
            <div className="grid grid-cols-3 gap-2 font-mono">
              <div className="rounded-lg bg-surface p-2 text-center">
                <div className="text-base font-extrabold text-gold">
                  {pendingBackup.summary.analysesCount}
                </div>
                <div className="text-[10px] text-slate-400">Games</div>
              </div>
              <div className="rounded-lg bg-surface p-2 text-center">
                <div className="text-base font-extrabold text-blunder">
                  {pendingBackup.summary.blundersCount}
                </div>
                <div className="text-[10px] text-slate-400">Blunders</div>
              </div>
              <div className="rounded-lg bg-surface p-2 text-center">
                <div className="text-base font-extrabold text-brilliant">
                  {pendingBackup.summary.brilliantsCount}
                </div>
                <div className="text-[10px] text-slate-400">Brilliants</div>
              </div>
            </div>
            {(pendingBackup.summary.chessComUsername || pendingBackup.summary.lichessUsername) && (
              <p className="text-slate-300">
                Linked profiles:{' '}
                {pendingBackup.summary.chessComUsername
                  ? `Chess.com (${pendingBackup.summary.chessComUsername})`
                  : ''}{' '}
                {pendingBackup.summary.lichessUsername
                  ? `Lichess (${pendingBackup.summary.lichessUsername})`
                  : ''}
              </p>
            )}
            <fieldset className="flex flex-wrap gap-3">
              <legend className="mb-1 text-[11px] font-semibold text-slate-300">
                Restore mode
              </legend>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-200">
                <input
                  type="radio"
                  name="restore-mode"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                />
                Merge with existing data
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-blunder">
                <input
                  type="radio"
                  name="restore-mode"
                  checked={restoreMode === 'replace'}
                  onChange={() => setRestoreMode('replace')}
                />
                Replace all local data
              </label>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={restoreBusy}
                onClick={() => void handleConfirmRestore()}
                className="rounded-lg bg-gold px-4 py-1.5 font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-60"
              >
                {restoreBusy
                  ? 'Restoring...'
                  : restoreMode === 'replace'
                    ? 'Confirm Replace'
                    : 'Confirm Merge'}
              </button>
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                className="rounded-lg border border-borderSubtle bg-surface px-3 py-1.5 text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {statusMsg && <p className="text-xs text-best">{statusMsg}</p>}

        <div className="space-y-2 border-t border-borderSubtle pt-3 text-xs text-slate-400">
          <div className="font-semibold text-slate-200">Open-Source Licence &amp; Credits</div>
          <p className="leading-relaxed">
            MoveGrades is licensed under <strong>GPL-3.0-or-later</strong> —{' '}
            <a
              href="https://github.com/rishuwrites/movegrades"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold hover:underline"
            >
              View Source Code on GitHub
            </a>
            . Chess engine analysis runs locally using{' '}
            <a
              href="https://github.com/official-stockfish/Stockfish"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold hover:underline"
            >
              Stockfish 19
            </a>{' '}
            (GPL-3.0, via{' '}
            <a
              href="https://github.com/nmrugg/stockfish.js"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold hover:underline"
            >
              stockfish.js
            </a>
            ). Additional libraries include React, React Router, chess.js, Lucide icons, Capacitor,
            Firebase, and self-hosted Plus Jakarta Sans / JetBrains Mono fonts. Full notices are
            listed in{' '}
            <a
              href="https://github.com/rishuwrites/movegrades/blob/main/THIRD_PARTY_NOTICES.md"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold hover:underline"
            >
              THIRD_PARTY_NOTICES.md
            </a>
            .
          </p>
        </div>

        <div className="flex flex-wrap gap-4 border-t border-borderSubtle pt-3 text-xs text-slate-400">
          <Link to="/privacy" className="hover:text-gold">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-gold">
            Terms of Service
          </Link>
          <Link to="/download" className="hover:text-gold">
            Android APK Download
          </Link>
        </div>
      </section>
    </div>
  );
};
