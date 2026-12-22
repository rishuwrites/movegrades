import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BACKUP_SCHEMA_VERSION, MAX_BACKUP_BYTES, validateBackupJson } from '../backupValidator.ts';

function validPayload(overrides = {}) {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: 'MoveGrades',
    exportedAt: '2026-12-22T10:00:00.000Z',
    preferences: {
      darkMode: true,
      boardTheme: 'chesscom-green',
      soundEnabled: true,
      hapticsEnabled: true,
      showArrows: true,
      showMoveBadges: true,
      adFreePro: false,
      consentStatus: 'essential',
      defaultDepth: 'fast',
    },
    linkedProfiles: {
      chessComUsername: 'MagnusCarlsen',
      lichessUsername: 'DrNykterstein',
    },
    blunderBank: [
      {
        id: 'b1',
        fenBefore: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
        bestMoveUci: 'e7e5',
      },
    ],
    brilliantBank: [],
    analyses: [
      {
        game: { id: 'g1', white: 'Alice', black: 'Bob', result: '1-0' },
        moves: [],
        summary: { whiteAccuracy: 90, blackAccuracy: 75 },
      },
    ],
    ...overrides,
  };
}

describe('backupValidator', () => {
  it('accepts a valid MoveGrades v1 backup and returns preview summary', () => {
    const res = validateBackupJson(JSON.stringify(validPayload()));
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.data.summary, {
        schemaVersion: 1,
        exportedAt: '2026-12-22T10:00:00.000Z',
        analysesCount: 1,
        blundersCount: 1,
        brilliantsCount: 0,
        chessComUsername: 'MagnusCarlsen',
        lichessUsername: 'DrNykterstein',
      });
    }
  });

  it('rejects empty and invalid JSON', () => {
    assert.equal(validateBackupJson('').ok, false);
    assert.equal(validateBackupJson('{not json').ok, false);
    assert.equal(validateBackupJson('[]').ok, false);
  });

  it('rejects oversized backup files', () => {
    const res = validateBackupJson(JSON.stringify(validPayload()), MAX_BACKUP_BYTES + 1);
    assert.equal(res.ok, false);
    if (!res.ok) assert.match(res.error, /maximum allowed size/i);
  });

  it('rejects wrong app identifier or unsupported schemaVersion', () => {
    assert.equal(validateBackupJson(JSON.stringify(validPayload({ app: 'OtherApp' }))).ok, false);
    assert.equal(
      validateBackupJson(JSON.stringify(validPayload({ schemaVersion: 99 }))).ok,
      false,
    );
    assert.equal(
      validateBackupJson(JSON.stringify(validPayload({ schemaVersion: undefined }))).ok,
      false,
    );
  });

  it('rejects prototype pollution payloads', () => {
    const rawProto = '{"schemaVersion":1,"app":"MoveGrades","__proto__":{"polluted":true}}';
    assert.equal(validateBackupJson(rawProto).ok, false);

    const rawNested = JSON.stringify(validPayload()).replace(
      '"MagnusCarlsen"',
      '"ok","constructor":{"prototype":{"x":1}}',
    );
    assert.equal(validateBackupJson(rawNested).ok, false);
  });

  it('rejects invalid field types and unknown boardTheme', () => {
    assert.equal(
      validateBackupJson(
        JSON.stringify(
          validPayload({ preferences: { boardTheme: 'unknown-theme', darkMode: true } }),
        ),
      ).ok,
      false,
    );
    assert.equal(
      validateBackupJson(
        JSON.stringify(
          validPayload({ preferences: { boardTheme: 'classic-wood', darkMode: 'yes' } }),
        ),
      ).ok,
      false,
    );
    assert.equal(
      validateBackupJson(JSON.stringify(validPayload({ analyses: [{ bad: true }] }))).ok,
      false,
    );
    assert.equal(
      validateBackupJson(JSON.stringify(validPayload({ blunderBank: 'not-an-array' }))).ok,
      false,
    );
  });
});
