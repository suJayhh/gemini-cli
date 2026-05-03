/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Timer that triggers a callback if not reset or stopped within a specified duration.
 * Used to detect long thinking loops in the model.
 */
export class ThinkingTimer {
  private timer?: NodeJS.Timeout;
  private readonly ms: number | undefined;

  constructor(ms: number | undefined) {
    this.ms = ms;
  }

  /**
   * Starts the timer. If it expires, the onTimeout callback is called.
   */
  start(onTimeout: () => void): void {
    if (!this.ms) return;
    this.clear();
    this.timer = setTimeout(() => {
      onTimeout();
    }, this.ms);
  }

  /**
   * Resets the timer to its initial duration.
   */
  reset(onTimeout: () => void): void {
    this.start(onTimeout);
  }

  /**
   * Stops the timer and prevents the timeout callback from being called.
   */
  stop(): void {
    this.clear();
  }

  private clear(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }
}
