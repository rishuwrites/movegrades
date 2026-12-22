import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_ALLOWED_APK_HOSTS,
  buildAllowedApkHosts,
  isAllowedApkUrl,
  validateUpdateManifest,
} from '../updateValidator.ts';

const VALID_SHA = 'b6347e2a1b2f409cc8bcc1095e49922ccd9ad659f55548057e8c7f5cdd1640ea';

describe('updateValidator', () => {
  it('allows https APK URLs from /rishuwrites/movegrades/ and objects.githubusercontent.com', () => {
    assert.equal(
      isAllowedApkUrl(
        'https://github.com/rishuwrites/movegrades/releases/download/v1.0.1/movegrades-v1.0.1.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      true,
    );
    assert.equal(
      isAllowedApkUrl(
        'https://objects.githubusercontent.com/github-production-release-asset/123/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      true,
    );
  });

  it('rejects look-alike GitHub repos, wrong owners, and path traversal', () => {
    assert.equal(
      isAllowedApkUrl(
        'https://github.com/evil/movegrades/releases/download/v9/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      false,
    );
    assert.equal(
      isAllowedApkUrl(
        'https://github.com/rishuwrites/movegrades-fake/releases/download/v9/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      false,
    );
    assert.equal(
      isAllowedApkUrl(
        'https://github.com/rishuwrites/movegrades/../evil/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      false,
    );
    assert.equal(
      isAllowedApkUrl(
        'https://github.com/rishuwrites/movegrades/%2e%2e/evil/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      false,
    );
  });

  it('allows a configured custom domain host when explicitly added', () => {
    const hosts = buildAllowedApkHosts(['movegrades.com']);
    assert.equal(
      isAllowedApkUrl('https://movegrades.com/releases/movegrades-v1.0.1.apk', hosts),
      true,
    );
    assert.equal(isAllowedApkUrl('https://evil.example/app.apk', hosts), false);
  });

  it('rejects http://, javascript:, embedded credentials, and lookalike hosts', () => {
    assert.equal(
      isAllowedApkUrl(
        'http://github.com/rishuwrites/movegrades/releases/latest/download/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      false,
    );
    assert.equal(isAllowedApkUrl('javascript:alert(1)', DEFAULT_ALLOWED_APK_HOSTS), false);
    assert.equal(
      isAllowedApkUrl(
        'https://user:pass@github.com/rishuwrites/movegrades/releases/latest/download/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      false,
    );
    assert.equal(
      isAllowedApkUrl(
        'https://evil-github.com/rishuwrites/movegrades/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      false,
    );
    assert.equal(
      isAllowedApkUrl(
        'https://github.com.evil.test/rishuwrites/movegrades/app.apk',
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      false,
    );
  });

  it('accepts a valid newer update manifest with SHA-256', () => {
    const res = validateUpdateManifest(
      {
        version: '1.0.1',
        versionCode: 2,
        apkUrl:
          'https://github.com/rishuwrites/movegrades/releases/download/v1.0.1/movegrades-v1.0.1.apk',
        apkSize: '9.90 MB',
        sha256: VALID_SHA.toUpperCase(),
        notes: 'Bug fixes',
      },
      1,
      DEFAULT_ALLOWED_APK_HOSTS,
    );
    assert.deepEqual(res, {
      version: '1.0.1',
      versionCode: 2,
      apkUrl:
        'https://github.com/rishuwrites/movegrades/releases/download/v1.0.1/movegrades-v1.0.1.apk',
      apkSize: '9.90 MB',
      sha256: VALID_SHA,
      notes: 'Bug fixes',
    });
  });

  it('rejects older/equal versionCode, non-integer versionCode, missing version, or bad SHA-256', () => {
    const base = {
      version: '1.0.1',
      versionCode: 2,
      apkUrl: 'https://github.com/rishuwrites/movegrades/releases/latest/download/app.apk',
      sha256: VALID_SHA,
      notes: 'Update',
    };
    assert.equal(
      validateUpdateManifest({ ...base, versionCode: 1 }, 1, DEFAULT_ALLOWED_APK_HOSTS),
      null,
    );
    assert.equal(
      validateUpdateManifest({ ...base, versionCode: 2.5 }, 1, DEFAULT_ALLOWED_APK_HOSTS),
      null,
    );
    assert.equal(
      validateUpdateManifest({ ...base, version: '   ' }, 1, DEFAULT_ALLOWED_APK_HOSTS),
      null,
    );
    assert.equal(
      validateUpdateManifest({ ...base, sha256: 'not-a-sha' }, 1, DEFAULT_ALLOWED_APK_HOSTS),
      null,
    );
    assert.equal(
      validateUpdateManifest(
        { ...base, apkUrl: 'https://github.com/other-user/movegrades/releases/app.apk' },
        1,
        DEFAULT_ALLOWED_APK_HOSTS,
      ),
      null,
    );
  });
});
