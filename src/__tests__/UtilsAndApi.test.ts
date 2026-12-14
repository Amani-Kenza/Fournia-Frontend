import { describe, it, expect, vi, beforeEach } from 'vitest';
import { formatDzd } from '../i18n';
import { getAuthToken, setAuthToken, api } from '../services/api';

describe('Pure Frontend Unit Tests (i18n & API client)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('formats DZD currency for French and Arabic locales including zero and decimals', () => {
    expect(formatDzd(0, 'fr')).toContain('0,00');
    expect(formatDzd(0, 'fr')).toContain('DZD');
    expect(formatDzd(1234.5, 'fr')).toContain('1');
    expect(formatDzd(1500, 'ar')).toContain('د.ج');
  });

  it('persists and clears auth token in localStorage', () => {
    expect(getAuthToken()).toBeNull();
    setAuthToken('tok-123');
    expect(getAuthToken()).toBe('tok-123');
    setAuthToken(null);
    expect(getAuthToken()).toBeNull();
  });

  it('throws ApiError with status when backend returns an error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ message: 'Invalid credentials' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(api.me()).rejects.toThrow('Invalid credentials');
  });
});
