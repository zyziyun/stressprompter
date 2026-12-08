import { describe, it, expect } from 'vitest';
import { Follower, PaceMeter, formatDuration, normalizeWord } from '../../src/core/lib/follow.ts';

const script = 'Today I want to show you how we deploy our Kubernetes cluster behind Nginx and how we cut our build time in half'.split(' ');

describe('Follower keeps the reading position from speech', () => {
  it('moves forward as words are heard', () => {
    const f = new Follower(script);
    expect(f.hear(['today', 'I', 'want'])).toBe(3);
    expect(f.hear(['today', 'I', 'want', 'to', 'show', 'you'])).toBe(6);
  });
  it('copes with recognizer mistakes and dropped endings', () => {
    const f = new Follower(script);
    f.position = 6;
    expect(f.hear(['how', 'we', 'deploys', 'our', 'cooper', 'netties', 'cluster'])).toBe(12);
  });
  it('ignores speech that is not in the script', () => {
    const f = new Follower(script);
    f.position = 3;
    expect(f.hear(['um', 'sorry', 'let', 'me', 'start', 'again'])).toBe(3);
  });
  it('never jumps backwards', () => {
    const f = new Follower(script);
    f.position = 15;
    expect(f.hear(['today', 'I', 'want'])).toBe(15);
  });
  it('can skip ahead a few words when the speaker skips', () => {
    const f = new Follower(script);
    f.position = 3;
    expect(f.hear(['we', 'deploy', 'our'])).toBe(10);
  });
});

describe('pace and timing', () => {
  it('reports words per minute over a rolling window', () => {
    const p = new PaceMeter(20000);
    for (let s = 0; s <= 10; s++) p.add(2, s * 1000); // 2 words a second
    expect(p.wpm(10000)).toBeGreaterThan(110);
    expect(p.wpm(10000)).toBeLessThan(140);
  });
  it('waits for enough words before showing a pace', () => {
    const p = new PaceMeter();
    p.add(2, 0);
    expect(p.wpm(1000)).toBeNull();
  });
  it('formats script duration', () => {
    expect(formatDuration(280, 140)).toBe('2:00');
    expect(formatDuration(70, 140)).toBe('0:30');
  });
  it('normalizes curly apostrophes and punctuation', () => {
    expect(normalizeWord('It’s,')).toBe("it's");
  });
});
