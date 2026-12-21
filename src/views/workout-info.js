//
// Workout Info views
//
// Display current workout position and remaining times.
// All components read the shared db state and update through xf events.
//
// Data semantics:
// - db.intervalIndex / db.stepIndex: 0-based current interval / step indexes.
// - db.stepTime: remaining seconds of the current step (countdown).
// - db.stepDuration: duration of the current step.
// - db.lapTime: remaining seconds of the current interval (countdown).
// - db.intervalDuration: duration of the current interval.
// - db.workoutStatus: 'stopped' | 'started' | 'done'.
//

import { xf, exists, equals, isArray } from '../functions.js';
import { formatTime } from '../utils.js';
import { DataView } from './data-views.js';

//
// Pure calculations
//

function intervalsOf(workout) {
    return isArray(workout?.intervals) ? workout.intervals : [];
}

function stepsOf(interval) {
    return isArray(interval?.steps) ? interval.steps : [];
}

function clampIndex(index, length) {
    if(length <= 0) return 0;
    const value = Number.isInteger(index) ? index : 0;
    return Math.min(Math.max(value, 0), length - 1);
}

function stepDurationOf(step) {
    return exists(step?.duration) ? step.duration : 0;
}

function intervalDurationOf(interval) {
    if(exists(interval?.duration)) return interval.duration;
    return stepsOf(interval).reduce((sum, step) => sum + stepDurationOf(step), 0);
}

function totalIntervals(workout) {
    return intervalsOf(workout).length;
}

function totalSteps(workout) {
    return intervalsOf(workout).reduce((sum, interval) => sum + stepsOf(interval).length, 0);
}

function stepNumber(workout, intervalIndex = 0, stepIndex = 0) {
    const intervals = intervalsOf(workout);
    if(intervals.length === 0) return 0;

    const i = clampIndex(intervalIndex, intervals.length);
    const steps = stepsOf(intervals[i]);
    if(steps.length === 0) return 0;

    let count = 0;
    for(let x = 0; x < i; x++) {
        count += stepsOf(intervals[x]).length;
    }

    const s = clampIndex(stepIndex, steps.length);
    return count + s + 1;
}

function intervalNumber(workout, intervalIndex = 0) {
    const intervals = intervalsOf(workout);
    if(intervals.length === 0) return 0;
    return clampIndex(intervalIndex, intervals.length) + 1;
}

function stepDuration(workout, intervalIndex = 0, stepIndex = 0) {
    const intervals = intervalsOf(workout);
    if(intervals.length === 0) return 0;

    const i = clampIndex(intervalIndex, intervals.length);
    const steps = stepsOf(intervals[i]);
    if(steps.length === 0) return 0;

    const s = clampIndex(stepIndex, steps.length);
    return stepDurationOf(steps[s]);
}

function intervalDuration(workout, intervalIndex = 0) {
    const intervals = intervalsOf(workout);
    if(intervals.length === 0) return 0;

    const i = clampIndex(intervalIndex, intervals.length);
    return intervalDurationOf(intervals[i]);
}

function totalDuration(workout) {
    return intervalsOf(workout).reduce(
        (sum, interval) => sum + stepsOf(interval).reduce(
            (stepSum, step) => stepSum + stepDurationOf(step), 0),
        0,
    );
}

function completedDuration(workout, intervalIndex = 0, stepIndex = 0) {
    const intervals = intervalsOf(workout);
    if(intervals.length === 0) return 0;

    const i = clampIndex(intervalIndex, intervals.length);
    let completed = 0;

    for(let x = 0; x < i; x++) {
        completed += stepsOf(intervals[x]).reduce(
            (stepSum, step) => stepSum + stepDurationOf(step), 0);
    }

    const steps = stepsOf(intervals[i]);
    const s = clampIndex(stepIndex, steps.length);

    for(let y = 0; y < s; y++) {
        completed += stepDurationOf(steps[y]);
    }

    return completed;
}

// Remaining time of the current step, seconds.
// While stopped (not started) preview the current step duration.
function stepRemaining(workout, state = {}) {
    const {
        intervalIndex = 0,
        stepIndex = 0,
        stepTime = 0,
        workoutStatus = 'stopped',
    } = state;

    if(equals(workoutStatus, 'done')) return 0;
    if(equals(workoutStatus, 'stopped')) return stepDuration(workout, intervalIndex, stepIndex);
    return Math.max(0, stepTime);
}

// Remaining time of the current interval, seconds.
function intervalRemaining(workout, state = {}) {
    const {
        intervalIndex = 0,
        lapTime = 0,
        workoutStatus = 'stopped',
    } = state;

    if(equals(workoutStatus, 'done')) return 0;
    if(equals(workoutStatus, 'stopped')) return intervalDuration(workout, intervalIndex);
    return Math.max(0, lapTime);
}

// Remaining time of the whole workout, seconds.
function totalRemaining(workout, state = {}) {
    const {
        intervalIndex = 0,
        stepIndex = 0,
        stepTime = 0,
        stepDuration: currentStepDuration = 0,
        workoutStatus = 'stopped',
    } = state;

    const total = totalDuration(workout);
    if(total === 0) return 0;
    if(equals(workoutStatus, 'done')) return 0;
    if(equals(workoutStatus, 'stopped')) return total;

    const completed = completedDuration(workout, intervalIndex, stepIndex)
          + Math.max(0, currentStepDuration - stepTime);

    return Math.max(0, total - completed);
}

//
// Views
//

class WorkoutInfoView extends DataView {
    postInit() {
        this.state = undefined;

        this.workout          = undefined;
        this.intervalIndex    = 0;
        this.stepIndex        = 0;
        this.stepTime         = 0;
        this.stepDuration     = 0;
        this.intervalDuration = 0;
        this.lapTime          = 0;
        this.workoutStatus    = 'stopped';
    }
    getDefaults() {
        return {
            prop: 'db:workout',
        };
    }
    config() {
        // Read the current state so late-mounted components render immediately.
        const db = xf.get() ?? {};

        this.workout          = db.workout;
        this.intervalIndex    = db.intervalIndex ?? 0;
        this.stepIndex        = db.stepIndex ?? 0;
        this.stepTime         = db.stepTime ?? 0;
        this.stepDuration     = db.stepDuration ?? 0;
        this.intervalDuration = db.intervalDuration ?? 0;
        this.lapTime          = db.lapTime ?? 0;
        this.workoutStatus    = db.workoutStatus ?? 'stopped';
    }
    subs() {
        const signal = this.signal;

        xf.sub('db:workout',          value => { this.workout = value;          this.update(); }, signal);
        xf.sub('db:intervalIndex',    value => { this.intervalIndex = value;    this.update(); }, signal);
        xf.sub('db:stepIndex',        value => { this.stepIndex = value;        this.update(); }, signal);
        xf.sub('db:stepTime',         value => { this.stepTime = value;         this.update(); }, signal);
        xf.sub('db:stepDuration',     value => { this.stepDuration = value;     this.update(); }, signal);
        xf.sub('db:intervalDuration', value => { this.intervalDuration = value; this.update(); }, signal);
        xf.sub('db:lapTime',          value => { this.lapTime = value;          this.update(); }, signal);
        xf.sub('db:workoutStatus',    value => { this.workoutStatus = value;    this.update(); }, signal);

        this.update();
    }
    context() {
        return {
            intervalIndex: this.intervalIndex,
            stepIndex: this.stepIndex,
            stepTime: this.stepTime,
            stepDuration: this.stepDuration,
            intervalDuration: this.intervalDuration,
            lapTime: this.lapTime,
            workoutStatus: this.workoutStatus,
        };
    }
    update() {
        if(this.disabled) return;

        const value = this.getValue();
        if(equals(value, this.state)) return;

        this.state = value;
        this.render();
    }
    getValue() {
        return null;
    }
}

class WorkoutStepNumber extends WorkoutInfoView {
    getValue() {
        const number = stepNumber(this.workout, this.intervalIndex, this.stepIndex);
        return number > 0 ? number : null;
    }
    transform(state) {
        return exists(state) ? `${state}` : '--';
    }
}

class WorkoutStepCount extends WorkoutInfoView {
    getValue() {
        const count = totalSteps(this.workout);
        return count > 0 ? count : null;
    }
    transform(state) {
        return exists(state) ? `${state}` : '--';
    }
}

class WorkoutStepCounter extends WorkoutInfoView {
    config() {
        super.config();
        this.separator = this.getAttribute('separator') ?? '/';
    }
    getValue() {
        const total = totalSteps(this.workout);
        if(total === 0) return null;

        const current = stepNumber(this.workout, this.intervalIndex, this.stepIndex);
        if(current === 0) return null;

        return `${current}${this.separator}${total}`;
    }
    transform(state) {
        return exists(state) ? state : '--';
    }
}

class WorkoutIntervalNumber extends WorkoutInfoView {
    getValue() {
        const number = intervalNumber(this.workout, this.intervalIndex);
        return number > 0 ? number : null;
    }
    transform(state) {
        return exists(state) ? `${state}` : '--';
    }
}

class WorkoutIntervalCount extends WorkoutInfoView {
    getValue() {
        const count = totalIntervals(this.workout);
        return count > 0 ? count : null;
    }
    transform(state) {
        return exists(state) ? `${state}` : '--';
    }
}

class WorkoutIntervalCounter extends WorkoutInfoView {
    config() {
        super.config();
        this.separator = this.getAttribute('separator') ?? '/';
    }
    getValue() {
        const total = totalIntervals(this.workout);
        if(total === 0) return null;

        const current = intervalNumber(this.workout, this.intervalIndex);
        if(current === 0) return null;

        return `${current}${this.separator}${total}`;
    }
    transform(state) {
        return exists(state) ? state : '--';
    }
}

class WorkoutTimeView extends WorkoutInfoView {
    getDefaults() {
        return {
            prop: 'db:stepTime',
            format: 'mm:ss',
        };
    }
    config() {
        super.config();
        this.format = this.getAttribute('format') ?? this.getDefaults().format;
    }
    transform(state) {
        if(!exists(state) || state < 0) return '--:--';
        return formatTime({ value: state, format: this.format, unit: 'seconds' });
    }
}

class WorkoutStepRemaining extends WorkoutTimeView {
    getValue() {
        if(totalDuration(this.workout) <= 0) return null;
        return stepRemaining(this.workout, this.context());
    }
}

class WorkoutStepDuration extends WorkoutTimeView {
    getValue() {
        const duration = stepDuration(this.workout, this.intervalIndex, this.stepIndex);
        return duration > 0 ? duration : null;
    }
}

class WorkoutIntervalRemaining extends WorkoutTimeView {
    getValue() {
        if(totalDuration(this.workout) <= 0) return null;
        return intervalRemaining(this.workout, this.context());
    }
}

class WorkoutTotalRemaining extends WorkoutTimeView {
    getValue() {
        if(totalDuration(this.workout) <= 0) return null;
        return totalRemaining(this.workout, this.context());
    }
}

class WorkoutTotalDuration extends WorkoutTimeView {
    getValue() {
        const duration = totalDuration(this.workout);
        return duration > 0 ? duration : null;
    }
}

customElements.define('workout-step-number', WorkoutStepNumber);
customElements.define('workout-step-count', WorkoutStepCount);
customElements.define('workout-step-counter', WorkoutStepCounter);
customElements.define('workout-interval-number', WorkoutIntervalNumber);
customElements.define('workout-interval-count', WorkoutIntervalCount);
customElements.define('workout-interval-counter', WorkoutIntervalCounter);
customElements.define('workout-step-remaining', WorkoutStepRemaining);
customElements.define('workout-step-duration', WorkoutStepDuration);
customElements.define('workout-interval-remaining', WorkoutIntervalRemaining);
customElements.define('workout-total-remaining', WorkoutTotalRemaining);
customElements.define('workout-total-duration', WorkoutTotalDuration);

export {
    WorkoutInfoView,
    WorkoutStepNumber,
    WorkoutStepCount,
    WorkoutStepCounter,
    WorkoutIntervalNumber,
    WorkoutIntervalCount,
    WorkoutIntervalCounter,
    WorkoutStepRemaining,
    WorkoutStepDuration,
    WorkoutIntervalRemaining,
    WorkoutTotalRemaining,
    WorkoutTotalDuration,

    intervalsOf,
    stepsOf,
    totalIntervals,
    totalSteps,
    stepNumber,
    intervalNumber,
    stepDuration,
    intervalDuration,
    totalDuration,
    completedDuration,
    stepRemaining,
    intervalRemaining,
    totalRemaining,
};
