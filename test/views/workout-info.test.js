/**
 * @jest-environment jsdom
 */

import { xf } from '../../src/functions.js';
import {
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
} from '../../src/views/workout-info.js';

const workout = {
    meta: { name: 'Test Workout', duration: 240 },
    intervals: [
        {
            duration: 90,
            steps: [
                { duration: 60, power: 0.5 },
                { duration: 30, power: 0.8 },
            ],
        },
        {
            duration: 150,
            steps: [
                { duration: 150, power: 0.7 },
            ],
        },
    ],
};

function dispatchDb(key, value) {
    xf.dispatch(`db:${key}`, { [key]: value });
}

describe('workout info calculations', () => {
    test('counts intervals and steps', () => {
        expect(totalIntervals(workout)).toBe(2);
        expect(totalSteps(workout)).toBe(3);
        expect(totalIntervals({})).toBe(0);
        expect(totalSteps(undefined)).toBe(0);
    });

    test('current step number is global across intervals', () => {
        expect(stepNumber(workout, 0, 0)).toBe(1);
        expect(stepNumber(workout, 0, 1)).toBe(2);
        expect(stepNumber(workout, 1, 0)).toBe(3);
        // out of range values clamp to the last existing step
        expect(stepNumber(workout, 1, 5)).toBe(3);
        expect(stepNumber(workout, 9, 0)).toBe(3);
        expect(stepNumber({}, 0, 0)).toBe(0);
    });

    test('current interval number', () => {
        expect(intervalNumber(workout, 0)).toBe(1);
        expect(intervalNumber(workout, 1)).toBe(2);
        expect(intervalNumber(workout, 9)).toBe(2);
        expect(intervalNumber({}, 0)).toBe(0);
    });

    test('durations', () => {
        expect(stepDuration(workout, 0, 0)).toBe(60);
        expect(stepDuration(workout, 0, 1)).toBe(30);
        expect(stepDuration(workout, 1, 0)).toBe(150);

        expect(intervalDuration(workout, 0)).toBe(90);
        expect(intervalDuration(workout, 1)).toBe(150);
        // falls back to the sum of step durations when interval duration is missing
        expect(intervalDuration({
            intervals: [{ steps: [{ duration: 10 }, { duration: 20 }] }],
        }, 0)).toBe(30);

        expect(totalDuration(workout)).toBe(240);
        expect(totalDuration({})).toBe(0);
    });

    test('completed duration up to current step', () => {
        expect(completedDuration(workout, 0, 0)).toBe(0);
        expect(completedDuration(workout, 0, 1)).toBe(60);
        expect(completedDuration(workout, 1, 0)).toBe(90);
        expect(completedDuration(workout, 1, 2)).toBe(90);
    });

    test('step remaining time', () => {
        expect(stepRemaining(workout, { intervalIndex: 0, stepIndex: 1, workoutStatus: 'stopped' })).toBe(30);
        expect(stepRemaining(workout, {
            intervalIndex: 0,
            stepIndex: 1,
            stepTime: 20,
            workoutStatus: 'started',
        })).toBe(20);
        expect(stepRemaining(workout, {
            intervalIndex: 0,
            stepIndex: 1,
            stepTime: 0,
            workoutStatus: 'done',
        })).toBe(0);
        expect(stepRemaining(workout, {
            intervalIndex: 0,
            stepIndex: 1,
            stepTime: -5,
            workoutStatus: 'started',
        })).toBe(0);
    });

    test('interval remaining time', () => {
        expect(intervalRemaining(workout, { intervalIndex: 0, workoutStatus: 'stopped' })).toBe(90);
        expect(intervalRemaining(workout, {
            intervalIndex: 0,
            lapTime: 55,
            workoutStatus: 'started',
        })).toBe(55);
        expect(intervalRemaining(workout, {
            intervalIndex: 0,
            lapTime: 55,
            workoutStatus: 'done',
        })).toBe(0);
    });

    test('total remaining time', () => {
        expect(totalRemaining(workout, { workoutStatus: 'stopped' })).toBe(240);

        // at the very start of the workout
        expect(totalRemaining(workout, {
            intervalIndex: 0,
            stepIndex: 0,
            stepTime: 60,
            stepDuration: 60,
            workoutStatus: 'started',
        })).toBe(240);

        // inside the second step of the first interval:
        // completed = 60 + (30 - 20) = 70 -> remaining 170
        expect(totalRemaining(workout, {
            intervalIndex: 0,
            stepIndex: 1,
            stepTime: 20,
            stepDuration: 30,
            workoutStatus: 'started',
        })).toBe(170);

        expect(totalRemaining(workout, { workoutStatus: 'done' })).toBe(0);
    });
});

describe('workout info views', () => {
    beforeEach(() => {
        xf.create({});
        document.body.innerHTML = '';
    });

    test('render placeholders before any workout data arrives', () => {
        document.body.innerHTML = `
            <workout-step-counter></workout-step-counter>
            <workout-step-number></workout-step-number>
            <workout-step-count></workout-step-count>
            <workout-interval-counter></workout-interval-counter>
            <workout-step-remaining></workout-step-remaining>
            <workout-total-remaining></workout-total-remaining>
            <workout-total-duration></workout-total-duration>`;

        expect(document.querySelector('workout-step-counter').textContent).toBe('--');
        expect(document.querySelector('workout-step-number').textContent).toBe('--');
        expect(document.querySelector('workout-step-count').textContent).toBe('--');
        expect(document.querySelector('workout-interval-counter').textContent).toBe('--');
        expect(document.querySelector('workout-step-remaining').textContent).toBe('--:--');
        expect(document.querySelector('workout-total-remaining').textContent).toBe('--:--');
        expect(document.querySelector('workout-total-duration').textContent).toBe('--:--');
    });

    test('render workout info values and react to progress events', () => {
        document.body.innerHTML = `
            <workout-step-counter></workout-step-counter>
            <workout-step-number></workout-step-number>
            <workout-step-count></workout-step-count>
            <workout-interval-counter></workout-interval-counter>
            <workout-interval-number></workout-interval-number>
            <workout-interval-count></workout-interval-count>
            <workout-step-remaining></workout-step-remaining>
            <workout-step-duration></workout-step-duration>
            <workout-interval-remaining></workout-interval-remaining>
            <workout-total-remaining></workout-total-remaining>
            <workout-total-duration></workout-total-duration>`;

        dispatchDb('workout', workout);

        expect(document.querySelector('workout-step-counter').textContent).toBe('1/3');
        expect(document.querySelector('workout-step-number').textContent).toBe('1');
        expect(document.querySelector('workout-step-count').textContent).toBe('3');
        expect(document.querySelector('workout-interval-counter').textContent).toBe('1/2');
        expect(document.querySelector('workout-interval-number').textContent).toBe('1');
        expect(document.querySelector('workout-interval-count').textContent).toBe('2');
        expect(document.querySelector('workout-step-remaining').textContent).toBe('01:00');
        expect(document.querySelector('workout-step-duration').textContent).toBe('01:00');
        expect(document.querySelector('workout-interval-remaining').textContent).toBe('01:30');
        expect(document.querySelector('workout-total-remaining').textContent).toBe('04:00');
        expect(document.querySelector('workout-total-duration').textContent).toBe('04:00');

        // advance into the only step of the second interval
        dispatchDb('workoutStatus', 'started');
        dispatchDb('intervalIndex', 1);
        dispatchDb('stepIndex', 0);
        dispatchDb('stepDuration', 150);
        dispatchDb('stepTime', 42);
        dispatchDb('lapTime', 120);

        expect(document.querySelector('workout-step-counter').textContent).toBe('3/3');
        expect(document.querySelector('workout-interval-counter').textContent).toBe('2/2');
        expect(document.querySelector('workout-step-remaining').textContent).toBe('00:42');
        expect(document.querySelector('workout-step-duration').textContent).toBe('02:30');
        expect(document.querySelector('workout-interval-remaining').textContent).toBe('02:00');
        expect(document.querySelector('workout-total-remaining').textContent).toBe('00:42');

        dispatchDb('workoutStatus', 'done');

        expect(document.querySelector('workout-step-remaining').textContent).toBe('00:00');
        expect(document.querySelector('workout-interval-remaining').textContent).toBe('00:00');
        expect(document.querySelector('workout-total-remaining').textContent).toBe('00:00');
    });

    test('supports separator and format attributes', () => {
        document.body.innerHTML = `
            <workout-step-counter separator=" of "></workout-step-counter>
            <workout-total-duration format="hh:mm:ss"></workout-total-duration>`;

        dispatchDb('workout', workout);

        expect(document.querySelector('workout-step-counter').textContent).toBe('1 of 3');
        expect(document.querySelector('workout-total-duration').textContent).toBe('00:04:00');
    });

    test('initializes from the current store state when mounted late', () => {
        xf.create({
            workout,
            intervalIndex: 1,
            stepIndex: 0,
            stepTime: 42,
            stepDuration: 150,
            intervalDuration: 150,
            lapTime: 120,
            workoutStatus: 'started',
        });

        document.body.innerHTML = `
            <workout-step-counter></workout-step-counter>
            <workout-step-remaining></workout-step-remaining>
            <workout-total-remaining></workout-total-remaining>
            <workout-name></workout-name>`;

        expect(document.querySelector('workout-step-counter').textContent).toBe('3/3');
        expect(document.querySelector('workout-step-remaining').textContent).toBe('00:42');
        expect(document.querySelector('workout-total-remaining').textContent).toBe('00:42');
        expect(document.querySelector('workout-name').textContent).toBe('Test Workout');
    });
});
