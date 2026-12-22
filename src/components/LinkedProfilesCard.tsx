import React, { useState } from 'react';
import { DownloadCloud, RefreshCw, UserCheck } from 'lucide-react';
import { useApp } from '../context/useApp';
import { fetchLatestGamesForSavedProfiles, fetchLinkedProfileStats } from '../services/importService';
import { GameMetadata } from '../types/chess';

interface LinkedProfilesCardProps {
  onGamesLoaded?: (games: GameMetadata[]) => void;
  compact?: boolean;
}

export const LinkedProfilesCard: React.FC<LinkedProfilesCardProps> = ({
  onGamesLoaded,
  compact = false,
}) => {
  const { linkedProfiles, updateLinkedProfiles } = useApp();
  const [ccUser, setCcUser] = useState(linkedProfiles.chessComUsername);
  const [liUser, setLiUser] = useState(linkedProfiles.lichessUsername);
  const [saving, setSaving] = useState(false);
  const [loadingGames, setLoadingGames] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleSaveAndVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const stats = await fetchLinkedProfileStats(ccUser, liUser);
      updateLinkedProfiles({
        chessComUsername: ccUser.trim(),
        lichessUsername: liUser.trim(),
        ...stats,
      });
      setStatus('Linked profiles saved & refreshed.');
    } catch {
      updateLinkedProfiles({
        chessComUsername: ccUser.trim(),
        lichessUsername: liUser.trim(),
      });
      setStatus('Saved locally (offline mode).');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadLatest = async () => {
    setLoadingGames(true);
    setStatus(null);
    try {
      const latest = await fetchLatestGamesForSavedProfiles({
        ...linkedProfiles,
        chessComUsername: ccUser.trim(),
        lichessUsername: liUser.trim(),
      });
      if (latest.length === 0) {
        setStatus('No recent games found or offline. Check usernames.');
      } else {
        setStatus(`Loaded ${latest.length} recent games.`);
        onGamesLoaded?.(latest);
      }
    } catch {
      setStatus('Could not reach Chess.com / Lichess API.');
    } finally {
      setLoadingGames(false);
    }
  };

  return (
    <div className="rounded-2xl border border-borderSubtle bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <UserCheck className="h-5 w-5 text-gold" />
          <div>
            <h2 className="text-sm font-bold text-slate-100">Linked Chess Profiles</h2>
            <p className="text-xs text-slate-400">
              Save Chess.com &amp; Lichess handles for one-tap game sync
            </p>
          </div>
        </div>
        {linkedProfiles.chessComAvatar && (
          <img
            src={linkedProfiles.chessComAvatar}
            alt="Avatar"
            className="h-9 w-9 rounded-full border border-borderSubtle object-cover"
          />
        )}
      </div>

      <form onSubmit={handleSaveAndVerify} className={`grid gap-3 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-3'}`}>
        <div>
          <label
            htmlFor="linked-chesscom-user"
            className="mb-1 block text-[11px] font-semibold text-slate-400"
          >
            Chess.com Username
          </label>
          <input
            id="linked-chesscom-user"
            type="text"
            value={ccUser}
            onChange={(e) => setCcUser(e.target.value)}
            placeholder="e.g. hikaru"
            className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-gold focus:outline-none"
          />
          {(linkedProfiles.chessComRapid || linkedProfiles.chessComBlitz) && (
            <p className="mt-1 font-mono text-[11px] text-best">
              Rapid {linkedProfiles.chessComRapid ?? '-'} • Blitz {linkedProfiles.chessComBlitz ?? '-'}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="linked-lichess-user"
            className="mb-1 block text-[11px] font-semibold text-slate-400"
          >
            Lichess Username
          </label>
          <input
            id="linked-lichess-user"
            type="text"
            value={liUser}
            onChange={(e) => setLiUser(e.target.value)}
            placeholder="e.g. DrNykterstein"
            className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-gold focus:outline-none"
          />
          {(linkedProfiles.lichessRapid || linkedProfiles.lichessBlitz) && (
            <p className="mt-1 font-mono text-[11px] text-brilliant">
              Rapid {linkedProfiles.lichessRapid ?? '-'} • Blitz {linkedProfiles.lichessBlitz ?? '-'}
            </p>
          )}
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
            Save
          </button>
          {onGamesLoaded && (
            <button
              type="button"
              disabled={loadingGames || (!ccUser.trim() && !liUser.trim())}
              onClick={handleLoadLatest}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gold px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
            >
              <DownloadCloud className="h-4 w-4" />
              {loadingGames ? 'Loading...' : 'Load My Latest Games'}
            </button>
          )}
        </div>
      </form>

      {status && <p className="mt-2.5 text-xs text-slate-300">{status}</p>}
    </div>
  );
};
