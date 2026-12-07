import { parseDemoMode } from '@/demo';

describe('parseDemoMode', () => {
  it('accepts the known screens, trimmed', () => {
    expect(parseDemoMode('home\n')).toBe('home');
    expect(parseDemoMode(' watch ')).toBe('watch');
  });
  it('rejects anything else', () => {
    expect(parseDemoMode('')).toBeNull();
    expect(parseDemoMode('scale')).toBeNull();
  });
});
