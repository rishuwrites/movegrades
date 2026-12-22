import { Chess } from 'chess.js';
import { EngineLine } from '../types/chess';

export interface EngineCheckResult {
  ok: boolean;
  engineLabel: string;
  uciOk: boolean;
  readyOk: boolean;
  depth: number;
  bestMove: string;
  evalLabel: string;
  elapsedMs: number;
  error?: string;
}

function uciPvToSan(fen: string, uciMoves: string[], maxPlies = 8): string[] {
  const chess = new Chess(fen);
  const sans: string[] = [];
  for (let i = 0; i < Math.min(uciMoves.length, maxPlies); i++) {
    const uci = uciMoves[i];
    if (!uci || uci.length < 4) break;
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci.length > 4 ? uci[4] : undefined;
    try {
      const move = chess.move({ from, to, promotion });
      if (!move) break;
      sans.push(move.san);
    } catch {
      break;
    }
  }
  return sans;
}

export function formatEvalLabel(cp: number, mate: number | null): string {
  if (mate !== null) {
    return mate > 0 ? `M${mate}` : `-M${Math.abs(mate)}`;
  }
  const pawns = cp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(2)}`;
}

class StockfishService {
  private worker: Worker | null = null;
  private initPromise: Promise<void> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<(line: string) => void>();
  private currentSkill = 20;
  private currentMultiPv = 3;

  public readonly engineDisplayName = 'Stockfish 19 (lite-single WASM)';

  private ensureWorker(): Promise<void> {
    if (this.worker && this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise<void>((resolve, reject) => {
      try {
        const worker = new Worker(
          `${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`,
        );
        this.worker = worker;

        let uciOk = false;
        const timeout = setTimeout(() => {
          reject(new Error('Stockfish worker initialization timed out'));
        }, 20000);

        const onLine = (event: MessageEvent<string>) => {
          const text = typeof event.data === 'string' ? event.data : String(event.data ?? '');
          const lines = text.split(/\r?\n/);
          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;
            if (!uciOk && line === 'uciok') {
              uciOk = true;
              worker.postMessage('isready');
            } else if (uciOk && line === 'readyok') {
              clearTimeout(timeout);
              resolve();
            }
            this.listeners.forEach((fn) => fn(line));
          }
        };

        worker.onmessage = onLine;
        worker.onerror = (err) => {
          clearTimeout(timeout);
          this.resetWorker();
          reject(new Error(err.message || 'Stockfish WASM failed to load'));
        };

        worker.postMessage('uci');
      } catch (err) {
        this.resetWorker();
        reject(err instanceof Error ? err : new Error('Worker creation failed'));
      }
    });

    return this.initPromise;
  }

  public resetWorker(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.initPromise = null;
    this.listeners.clear();
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private send(cmd: string): void {
    this.worker?.postMessage(cmd);
  }

  private waitFor(predicate: (line: string) => boolean, timeoutMs = 15000): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.delete(handler);
        reject(new Error('Stockfish response timeout'));
      }, timeoutMs);

      const handler = (line: string) => {
        if (predicate(line)) {
          clearTimeout(timer);
          this.listeners.delete(handler);
          resolve(line);
        }
      };
      this.listeners.add(handler);
    });
  }

  public async runEngineCheck(): Promise<EngineCheckResult> {
    return this.enqueue(async () => {
      const t0 = performance.now();
      try {
        this.resetWorker();
        await this.ensureWorker();
        this.send('setoption name MultiPV value 1');
        this.currentMultiPv = 1;
        this.send('setoption name Skill Level value 20');
        this.currentSkill = 20;
        this.send('isready');
        await this.waitFor((l) => l === 'readyok', 8000);

        const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
        let bestCp = 20;
        let bestMate: number | null = null;
        let bestMove = 'e2e4';

        const listener = (line: string) => {
          if (line.startsWith('info ') && line.includes(' score ')) {
            const cpMatch = line.match(/score cp (-?\d+)/);
            const mateMatch = line.match(/score mate (-?\d+)/);
            if (cpMatch) {
              bestCp = parseInt(cpMatch[1], 10);
              bestMate = null;
            } else if (mateMatch) {
              bestMate = parseInt(mateMatch[1], 10);
            }
          }
        };
        this.listeners.add(listener);
        this.send('position startpos');
        this.send('go depth 12');
        const bestLine = await this.waitFor((l) => l.startsWith('bestmove '), 25000);
        this.listeners.delete(listener);

        const bmMatch = bestLine.match(/^bestmove\s+(\S+)/);
        if (bmMatch) bestMove = bmMatch[1];

        // Convert to SAN for display
        const sanArr = uciPvToSan(startFen, [bestMove], 1);
        const bestSan = sanArr[0] || bestMove;

        return {
          ok: true,
          engineLabel: this.engineDisplayName,
          uciOk: true,
          readyOk: true,
          depth: 12,
          bestMove: `${bestSan} (${bestMove})`,
          evalLabel: formatEvalLabel(bestCp, bestMate),
          elapsedMs: Math.round(performance.now() - t0),
        };
      } catch (err) {
        return {
          ok: false,
          engineLabel: this.engineDisplayName,
          uciOk: false,
          readyOk: false,
          depth: 12,
          bestMove: '-',
          evalLabel: '-',
          elapsedMs: Math.round(performance.now() - t0),
          error: err instanceof Error ? err.message : 'Engine check failed',
        };
      }
    });
  }

  public async analyzePosition(
    fen: string,
    depth = 12,
    multiPv = 3,
    skillLevel = 20,
  ): Promise<{ bestMoveUci: string; lines: EngineLine[] }> {
    return this.enqueue(async () => {
      await this.ensureWorker();

      if (this.currentMultiPv !== multiPv) {
        this.send(`setoption name MultiPV value ${multiPv}`);
        this.currentMultiPv = multiPv;
      }
      if (this.currentSkill !== skillLevel) {
        this.send(`setoption name Skill Level value ${skillLevel}`);
        this.currentSkill = skillLevel;
      }

      this.send('isready');
      await this.waitFor((l) => l === 'readyok', 8000);

      const chess = new Chess(fen);
      const turnSign = chess.turn() === 'w' ? 1 : -1;

      // Handle terminal positions cleanly without asking engine
      if (chess.isCheckmate()) {
        return {
          bestMoveUci: '',
          lines: [
            {
              multipv: 1,
              pvUci: [],
              pvSan: [],
              cp: chess.turn() === 'w' ? -10000 : 10000,
              mate: chess.turn() === 'w' ? -1 : 1,
              depth,
            },
          ],
        };
      }
      if (chess.isDraw()) {
        return {
          bestMoveUci: '',
          lines: [{ multipv: 1, pvUci: [], pvSan: [], cp: 0, mate: null, depth }],
        };
      }

      const lineMap = new Map<number, EngineLine>();

      const listener = (line: string) => {
        if (!line.startsWith('info ') || !line.includes(' pv ')) return;
        const depthMatch = line.match(/\bdepth (\d+)/);
        const mpvMatch = line.match(/\bmultipv (\d+)/);
        const cpMatch = line.match(/\bscore cp (-?\d+)/);
        const mateMatch = line.match(/\bscore mate (-?\d+)/);
        const pvMatch = line.match(/\bpv (.+)$/);
        if (!pvMatch) return;

        const d = depthMatch ? parseInt(depthMatch[1], 10) : depth;
        const mpv = mpvMatch ? parseInt(mpvMatch[1], 10) : 1;
        const pvUci = pvMatch[1].trim().split(/\s+/);

        let cp = 0;
        let mate: number | null = null;
        if (mateMatch) {
          mate = parseInt(mateMatch[1], 10) * turnSign;
          cp = mate > 0 ? 10000 - Math.abs(mate) * 10 : -10000 + Math.abs(mate) * 10;
        } else if (cpMatch) {
          cp = parseInt(cpMatch[1], 10) * turnSign;
        }

        const existing = lineMap.get(mpv);
        if (!existing || d >= existing.depth) {
          lineMap.set(mpv, {
            multipv: mpv,
            pvUci,
            pvSan: uciPvToSan(fen, pvUci),
            cp,
            mate,
            depth: d,
          });
        }
      };

      this.listeners.add(listener);
      this.send(`position fen ${fen}`);
      this.send(`go depth ${depth}`);

      const bestLine = await this.waitFor((l) => l.startsWith('bestmove '), 45000);
      this.listeners.delete(listener);

      const bmMatch = bestLine.match(/^bestmove\s+(\S+)/);
      const bestMoveUci = bmMatch && bmMatch[1] !== '(none)' ? bmMatch[1] : '';

      const lines = Array.from(lineMap.values()).sort((a, b) => a.multipv - b.multipv);
      if (lines.length === 0 && bestMoveUci) {
        lines.push({
          multipv: 1,
          pvUci: [bestMoveUci],
          pvSan: uciPvToSan(fen, [bestMoveUci]),
          cp: 0,
          mate: null,
          depth,
        });
      }

      return { bestMoveUci, lines };
    });
  }

  public async getBotMove(fen: string, skillLevel: number, depth = 8): Promise<string> {
    const res = await this.analyzePosition(fen, depth, 1, skillLevel);
    return res.bestMoveUci;
  }
}

export const stockfishService = new StockfishService();
