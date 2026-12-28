import { expect, it } from 'vitest';
import { Clock } from './clock';
import { planLay, segmentAt } from './lay';

it('keeps its place when the tempo changes', () => {
  const c = new Clock(10, 0, 60);
  expect(c.matraAt(13)).toBeCloseTo(3);
  c.setBpm(13.5, 120);
  expect(c.matraAt(13.5)).toBeCloseTo(3.5);
  expect(c.timeAt(4)).toBeCloseTo(13.75);
  expect(c.timeAt(5) - c.timeAt(4)).toBeCloseTo(0.5);
});

it('steps through the lays on sam', () => {
  expect(planLay('auto-1-2-4', 2, 16, 16, 0, 0).segments).toEqual([
    { startMatra: 0, startCell: 0, lay: 1 },
    { startMatra: 32, startCell: 32, lay: 2 },
    { startMatra: 48, startCell: 64, lay: 4 },
  ]);
});
it('extends a fast lay to whole avartans', () =>
  expect(planLay('auto-1-2-4', 1, 16, 16, 0, 0).segments.map((s) => s.startMatra)).toEqual([0, 16, 32]));
it('can start later in the piece', () =>
  expect(planLay('2', 1, 48, 16, 16, 20).segments).toEqual([{ startMatra: 16, startCell: 20, lay: 2 }]));
it('finds the lay in force', () => {
  const plan = planLay('auto-1-2', 2, 16, 16, 0, 0).segments;
  expect([0, 31.9, 32, 500].map((m) => segmentAt(plan, m).lay)).toEqual([1, 1, 2, 2]);
});
