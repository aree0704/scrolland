// Watches how long the frames take and draws a little less sharply before the ride begins to stutter.

const STEPS = [1, 0.82, 0.66, 0.5];
/** Seconds a frame: over this it stutters; under this there may be room for more. */
const SLOW = 1 / 47;
const QUICK = 1 / 57;

export class KeepItSmooth {
  constructor(stage) {
    this.stage = stage;
    this.most = 1;
    this.step = 0;
    this.average = 1 / 60;
    this.slowFor = this.quickFor = 0;
    this.triedAgain = false;
  }

  /** The sharpest the player wants it: 1, or less for a light machine. */
  allow(most) {
    if (most === this.most) return;
    this.most = most;
    this.use(0);
  }

  use(step) {
    this.step = step;
    this.slowFor = this.quickFor = 0;
    this.average = 1 / 60;
    this.stage.scale = this.most * STEPS[step];
    this.stage.resize();
  }

  /** Call once a frame with the seconds since the last one. */
  watch(seconds) {
    // a slow average: one long frame, while a road is painted on the map, does not count as a stutter
    this.average += (seconds - this.average) * 0.05;
    this.slowFor = this.average > SLOW ? this.slowFor + seconds : 0;
    this.quickFor = this.average < QUICK ? this.quickFor + seconds : 0;
    if (this.slowFor > 1.5 && this.step < STEPS.length - 1) this.use(this.step + 1);
    else if (this.quickFor > 25 && this.step > 0 && !this.triedAgain) {
      // once, not for ever to and fro
      this.triedAgain = true;
      this.use(this.step - 1);
    }
  }
}
