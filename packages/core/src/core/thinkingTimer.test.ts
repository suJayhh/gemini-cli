/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ThinkingTimer } from './thinkingTimer.js';

describe('ThinkingTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('triggers callback after timeout', () => {
    const callback = vi.fn();
    const timer = new ThinkingTimer(1000);
    timer.start(callback);

    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('does not trigger if stopped', () => {
    const callback = vi.fn();
    const timer = new ThinkingTimer(1000);
    timer.start(callback);
    timer.stop();

    vi.advanceTimersByTime(1000);
    expect(callback).not.toHaveBeenCalled();
  });

  it('resets the timeout', () => {
    const callback = vi.fn();
    const timer = new ThinkingTimer(1000);
    timer.start(callback);

    vi.advanceTimersByTime(500);
    timer.reset(callback);
    vi.advanceTimersByTime(500);
    expect(callback).not.toHaveBeenCalled();

    vi.advanceTimersByTime(500);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('does nothing if ms is undefined', () => {
    const callback = vi.fn();
    const timer = new ThinkingTimer(undefined);
    timer.start(callback);

    vi.advanceTimersByTime(10000);
    expect(callback).not.toHaveBeenCalled();
  });

  it('throws on invalid constructor values', () => {
    expect(() => new ThinkingTimer(0)).toThrow();
    expect(() => new ThinkingTimer(-1)).toThrow();
    expect(() => new ThinkingTimer(NaN)).toThrow();
    expect(() => new ThinkingTimer(Infinity)).toThrow();
    expect(() => new ThinkingTimer(-Infinity)).toThrow();
  });
});
