import { BrilliantBankItem, GameAnalysis } from '../types/chess';
import { formatEvalLabel } from './stockfishService';
import { storageService } from './storageService';

const DAY_MS = 24 * 60 * 60 * 1000;

export const brilliantService = {
  extractBrilliantsFromAnalysis(analysis: GameAnalysis): BrilliantBankItem[] {
    const existing = storageService.getBrilliantBank();
    const byId = new Map(existing.map((b) => [b.id, b]));
    const gameTitle = `${analysis.game.white} vs ${analysis.game.black}`;

    for (const m of analysis.moves) {
      if (m.classification !== 'brilliant' && m.classification !== 'great') {
        continue;
      }

      const id = `${analysis.game.id}-brilliant-ply-${m.ply}`;
      if (!byId.has(id)) {
        byId.set(id, {
          id,
          gameId: analysis.game.id,
          gameTitle,
          fenBefore: m.fenBefore,
          bestMoveSan: m.san,
          bestMoveUci: m.uci,
          classification: m.classification,
          color: m.color,
          ply: m.ply,
          coachHeadline: m.coachHeadline || `${m.san} (${m.classification})`,
          coachComment: m.coachComment,
          evalLabel: formatEvalLabel(m.evalAfterCp, m.evalAfterMate),
          repetitions: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          nextReviewAt: Date.now(),
          solvedCount: 0,
          createdAt: Date.now(),
        });
      }
    }

    const updated = Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
    storageService.saveBrilliantBank(updated);
    return updated;
  },

  recordReview(itemId: string, quality: 1 | 3 | 5): BrilliantBankItem[] {
    const items = storageService.getBrilliantBank();
    const now = Date.now();

    const updated = items.map((item) => {
      if (item.id !== itemId) return item;
      let { repetitions, intervalDays, easeFactor, solvedCount } = item;

      if (quality >= 3) {
        if (repetitions === 0) intervalDays = 1;
        else if (repetitions === 1) intervalDays = 6;
        else intervalDays = Math.round(intervalDays * easeFactor);
        repetitions += 1;
        if (quality === 5) solvedCount += 1;
      } else {
        repetitions = 0;
        intervalDays = 1;
      }

      easeFactor = Math.max(
        1.3,
        easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
      );

      return {
        ...item,
        repetitions,
        intervalDays,
        easeFactor,
        lastReviewedAt: now,
        nextReviewAt: now + intervalDays * DAY_MS,
        solvedCount,
      };
    });

    storageService.saveBrilliantBank(updated);
    return updated;
  },

  removeItem(itemId: string): BrilliantBankItem[] {
    const updated = storageService.getBrilliantBank().filter((i) => i.id !== itemId);
    storageService.saveBrilliantBank(updated);
    return updated;
  },
};
