import { isConfigured, isHttpsUrl, normalizeBaseUrl, parseIdList } from '@/domain/config';

describe('config helpers', () => {
  it('normalizes the base url', () => {
    expect(normalizeBaseUrl('  https://ha.example.com// ')).toBe('https://ha.example.com');
  });
  it('detects https', () => {
    expect(isHttpsUrl('https://ha.example.com')).toBe(true);
    expect(isHttpsUrl('http://192.168.1.2:8123')).toBe(false);
  });
  it('parses id lists, dropping junk and duplicates', () => {
    expect(parseIdList('lock.front_door, Lock.Front_Door\nnot an id,,script.good_night')).toEqual(['lock.front_door', 'script.good_night']);
  });
  it('needs a url and a token', () => {
    expect(isConfigured({ baseUrl: 'https://x.y', entities: [], scripts: [] }, ' ')).toBe(false);
    expect(isConfigured({ baseUrl: 'https://x.y', entities: [], scripts: [] }, 'abc')).toBe(true);
  });
});
