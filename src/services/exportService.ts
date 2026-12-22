import { Chess } from 'chess.js';
import { getPieceDataUri, PieceCode } from '../assets/pieces/staunton';
import { SITE_CONFIG } from '../config/site';
import { BOARD_THEMES, CLASSIFICATION_META, CLASSIFICATION_ORDER } from '../config/themes';
import { BoardThemeId, GameAnalysis, MoveClassification } from '../types/chess';
import { formatEvalLabel } from './stockfishService';

const NAG_MAP: Partial<Record<MoveClassification, string>> = {
  brilliant: '$3',
  great: '$1',
  inaccuracy: '$6',
  mistake: '$2',
  blunder: '$4',
};

export function buildAnnotatedPgn(analysis: GameAnalysis): string {
  const { game, moves } = analysis;
  const lines = [
    `[Event "${game.event || 'MoveGrades Analysis'}"]`,
    `[Site "${SITE_CONFIG.siteUrl}"]`,
    `[Date "${game.date || new Date().toISOString().slice(0, 10)}"]`,
    `[White "${game.white}"]`,
    `[Black "${game.black}"]`,
    `[Result "${game.result}"]`,
  ];
  if (game.eco) lines.push(`[ECO "${game.eco}"]`);
  if (game.openingName) lines.push(`[Opening "${game.openingName}"]`);
  if (game.initialFen) {
    lines.push(`[FEN "${game.initialFen}"]`);
    lines.push(`[SetUp "1"]`);
  }

  const tokens: string[] = [];
  for (const m of moves) {
    if (m.color === 'w') tokens.push(`${m.moveNumber}.`);
    else if (m.ply === 1) tokens.push(`${m.moveNumber}...`);

    const nag = NAG_MAP[m.classification] ? ` ${NAG_MAP[m.classification]}` : '';
    const evalStr = formatEvalLabel(m.evalAfterCp, m.evalAfterMate);
    const meta = CLASSIFICATION_META[m.classification];
    const cleanComment = m.coachComment.replace(/[{}]/g, '');
    tokens.push(`${m.san}${nag} {[%eval ${evalStr}] ${meta.label}: ${cleanComment}}`);
  }
  tokens.push(game.result);

  return `${lines.join('\n')}\n\n${tokens.join(' ')}`;
}

export function buildMarkdownReport(analysis: GameAnalysis): string {
  const { game, summary, moves } = analysis;
  const lines = [
    `# MoveGrades Analysis: ${game.white} vs ${game.black}`,
    '',
    `- **Result:** ${game.result}`,
    `- **Opening:** ${game.openingName || 'Standard Chess'} ${game.eco ? `(${game.eco})` : ''}`,
    `- **Engine:** Stockfish 19 (lite-single WASM) • Depth ${analysis.depth}`,
    `- **White Accuracy:** ${summary.whiteAccuracy.toFixed(1)}% (Est. ${summary.whiteEstimatedElo})`,
    `- **Black Accuracy:** ${summary.blackAccuracy.toFixed(1)}% (Est. ${summary.blackEstimatedElo})`,
    '',
    '## Move Classification Breakdown',
    '',
    '| Classification | White | Black |',
    '| --- | ---: | ---: |',
    ...CLASSIFICATION_ORDER.map(
      (c) =>
        `| ${CLASSIFICATION_META[c].symbol} ${CLASSIFICATION_META[c].label} | ${summary.whiteCounts[c]} | ${summary.blackCounts[c]} |`,
    ),
    '',
    '## Key Moments & Move Log',
    '',
    '| Ply | Move | Grade | Eval | Best | Coach Note |',
    '| ---: | --- | --- | ---: | --- | --- |',
    ...moves.map(
      (m) =>
        `| ${m.ply} | ${m.moveNumber}${m.color === 'w' ? '.' : '...'} ${m.san} | ${CLASSIFICATION_META[m.classification].label} | ${formatEvalLabel(m.evalAfterCp, m.evalAfterMate)} | ${m.bestMoveSan} | ${m.coachComment} |`,
    ),
    '',
    '---',
    `*Generated offline with [MoveGrades](${SITE_CONFIG.siteUrl})*`,
  ];
  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load piece SVG'));
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Renders a crisp 1080x1920 (9:16) Share Card PNG ready for Instagram Reels,
 * YouTube Shorts, and WhatsApp with the configured site watermark.
 */
export async function generateShareCardPng(
  analysis: GameAnalysis,
  boardThemeId: BoardThemeId,
  flipped = false,
): Promise<Blob> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const { game, summary, moves } = analysis;
  const theme = BOARD_THEMES[boardThemeId];

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#121620');
  bgGrad.addColorStop(0.5, '#0D0F14');
  bgGrad.addColorStop(1, '#090B0F');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Top gold accent bar
  ctx.fillStyle = '#F5C518';
  ctx.fillRect(0, 0, width, 10);

  // Header brand
  ctx.fillStyle = '#F5C518';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('MoveGrades', 72, 105);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Every Move Graded. Instantly.', 72, 144);

  // Result pill
  ctx.fillStyle = '#1E2430';
  roundRect(ctx, 820, 68, 188, 66, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 197, 24, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#F5C518';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(game.result, 914, 111);
  ctx.textAlign = 'left';

  // Player Accuracy Cards
  const drawPlayerCard = (
    x: number,
    name: string,
    elo: number | undefined,
    acc: number,
    estElo: number,
    isWhite: boolean,
  ) => {
    ctx.fillStyle = '#161A22';
    roundRect(ctx, x, 185, 452, 182, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = isWhite ? '#F8FAFC' : '#1E2430';
    ctx.beginPath();
    ctx.arc(x + 42, 238, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(name.slice(0, 18), x + 74, 247);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText(elo ? `Rated ${elo} • Est ${estElo}` : `Est. Rating ${estElo}`, x + 30, 294);

    ctx.fillStyle = acc >= 80 ? '#2ED573' : acc >= 65 ? '#F5C518' : '#FF9F43';
    ctx.font = '800 52px "JetBrains Mono", monospace';
    ctx.fillText(`${acc.toFixed(1)}%`, x + 30, 348);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('ACCURACY', x + 230, 344);
  };

  drawPlayerCard(72, game.white, game.whiteElo, summary.whiteAccuracy, summary.whiteEstimatedElo, true);
  drawPlayerCard(556, game.black, game.blackElo, summary.blackAccuracy, summary.blackEstimatedElo, false);

  // Turning point board
  const turningMove =
    (summary.turningPointPly ? moves.find((m) => m.ply === summary.turningPointPly) : undefined) ??
    moves[moves.length - 1];
  const boardFen = turningMove?.fenAfter || new Chess().fen();
  const boardChess = new Chess(boardFen);
  const grid = boardChess.board();

  const boardSize = 760;
  const boardX = (width - boardSize) / 2;
  const boardY = 415;
  const sq = boardSize / 8;

  // Frame
  ctx.fillStyle = '#161A22';
  roundRect(ctx, boardX - 18, boardY - 18, boardSize + 36, boardSize + 36, 28);
  ctx.fill();

  const pieceImages = new Map<PieceCode, HTMLImageElement>();
  const codes: PieceCode[] = ['wP', 'wN', 'wB', 'wR', 'wQ', 'wK', 'bP', 'bN', 'bB', 'bR', 'bQ', 'bK'];
  await Promise.all(
    codes.map(async (c) => {
      const img = await loadImage(getPieceDataUri(c));
      pieceImages.set(c, img);
    }),
  );

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const boardR = flipped ? 7 - r : r;
      const boardC = flipped ? 7 - c : c;
      const isLight = (boardR + boardC) % 2 === 0;
      const x = boardX + c * sq;
      const y = boardY + r * sq;

      ctx.fillStyle = isLight ? theme.light : theme.dark;
      ctx.fillRect(x, y, sq, sq);

      const sqName = `${'abcdefgh'[boardC]}${8 - boardR}`;
      if (turningMove && (sqName === turningMove.from || sqName === turningMove.to)) {
        ctx.fillStyle = theme.highlightLast;
        ctx.fillRect(x, y, sq, sq);
      }

      const piece = grid[boardR][boardC];
      if (piece) {
        const code = `${piece.color}${piece.type.toUpperCase()}` as PieceCode;
        const img = pieceImages.get(code);
        if (img) {
          ctx.drawImage(img, x + 5, y + 5, sq - 10, sq - 10);
        }
      }
    }
  }

  // Turning point caption
  ctx.fillStyle = '#161A22';
  roundRect(ctx, 72, 1225, 936, 132, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.16)';
  ctx.stroke();

  if (turningMove) {
    const meta = CLASSIFICATION_META[turningMove.classification];
    ctx.fillStyle = meta.color;
    ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Turning Point • ${turningMove.moveNumber}${turningMove.color === 'w' ? '.' : '...'} ${turningMove.san} (${meta.symbol} ${meta.label})`,
      104,
      1276,
    );
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(turningMove.coachComment.slice(0, 74), 104, 1324);
  }

  // Move Badge Counts Grid
  const showGrades: MoveClassification[] = [
    'brilliant',
    'great',
    'best',
    'inaccuracy',
    'mistake',
    'blunder',
  ];
  ctx.fillStyle = '#161A22';
  roundRect(ctx, 72, 1388, 936, 360, 24);
  ctx.fill();

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('MOVE QUALITY SUMMARY', 104, 1438);
  ctx.fillText('WHITE', 690, 1438);
  ctx.fillText('BLACK', 860, 1438);

  showGrades.forEach((g, idx) => {
    const y = 1488 + idx * 44;
    const meta = CLASSIFICATION_META[g];
    ctx.fillStyle = meta.color;
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(meta.symbol, 104, y);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(meta.label, 165, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(String(summary.whiteCounts[g]), 755, y);
    ctx.fillText(String(summary.blackCounts[g]), 930, y);
    ctx.textAlign = 'left';
  });

  // Footer watermark
  ctx.fillStyle = '#F5C518';
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(SITE_CONFIG.siteDisplay, 72, 1842);

  ctx.fillStyle = '#64748B';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Analyzed Offline • Stockfish 19 WASM', 1008, 1840);
  ctx.textAlign = 'left';

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG'));
    }, 'image/png');
  });
}
