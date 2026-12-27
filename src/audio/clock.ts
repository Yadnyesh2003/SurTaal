/** Converts between audio time in seconds and position in matras. */
export class Clock {
  constructor(private time: number, private matra: number, private bpm: number) {}

  matraAt(time: number): number {
    return this.matra + ((time - this.time) * this.bpm) / 60;
  }

  timeAt(matra: number): number {
    return this.time + ((matra - this.matra) * 60) / this.bpm;
  }

  /** Changes speed from `now` on, without moving the position. */
  setBpm(now: number, bpm: number): void {
    this.matra = this.matraAt(now);
    this.time = now;
    this.bpm = bpm;
  }
}
