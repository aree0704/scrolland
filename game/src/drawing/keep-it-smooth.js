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
    this.slowFor = this.quickFor = this.sinceStep = 0;
    /** How slow it was before the last step down; 0 once it has been judged. */
    this.slowBefore = 0;
    this.triedAgain = this.isPointless = false;
  }

  /** The sharpest the player wants it: 1, or less for a light machine. */
  allow(most) {
    if (most === this.most) return;
    this.most = most;
    this.use(0);
  }

  use(step) {
    this.step = step;
    this.slowFor = this.quickFor = this.sinceStep = this.slowBefore = 0;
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
    this.sinceStep += seconds;
    if (this.slowBefore && this.sinceStep > 3.5) {
      // a browser that saves the battery draws thirty times a second whatever it is given: then sharpness costs nothing
      const didNotHelp = this.average > this.slowBefore * 0.93;
      this.slowBefore = 0;
      if (didNotHelp) {
        this.isPointless = true;
        this.use(this.step - 1);
      }
    } else if (this.slowFor > 1.5 && this.step < STEPS.length - 1 && !this.isPointless && !this.slowBefore) {
      const before = this.average;
      this.use(this.step + 1);
      this.slowBefore = before;
    } else if (this.quickFor > 25 && this.step > 0 && !this.triedAgain) {
      // once, not for ever to and fro
      this.triedAgain = true;
      this.use(this.step - 1);
    }
  }
}
