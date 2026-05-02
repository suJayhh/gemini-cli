/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Source of an injection into the model conversation.
 * - `user_steering`: Interactive guidance from the user (gated on model steering).
 * - `background_completion`: Output from a backgrounded execution that has finished.
 */

import { debugLogger } from '../utils/debugLogger.js';
import type { Part, PartListUnion } from '@google/genai';

export type InjectionSource =
  | 'user_steering'
  | 'background_completion'
  | 'timeout_nudge';

/**
 * Typed listener that receives both the injection text and its source.
 */
export type InjectionListener = (text: string, source: InjectionSource) => void;

/**
 * Service for managing injections into the model conversation.
 *
 * Multiple sources (user steering, background execution completions, etc.)
 * can feed into this service. Consumers register listeners via
 * {@link onInjection} to receive injections with source information.
 */
export class InjectionService {
  private readonly injections: Array<{
    text: string;
    source: InjectionSource;
    timestamp: number;
  }> = [];
  private readonly injectionListeners: Set<InjectionListener> = new Set();
  private timeoutNudge?: { parts: Part[]; source: InjectionSource };

  constructor(private readonly isEnabled: () => boolean) {}

  /**
   * Adds an injection from any source.
   *
   * `user_steering` injections are gated on model steering being enabled.
   * Other sources (e.g. `background_completion`) are always accepted.
   */
  addInjection(text: string, source: InjectionSource): void {
    if (source === 'user_steering' && !this.isEnabled()) return;
    const trimmed = text.trim();
    if (trimmed.length === 0) return;
    this.injections.push({ text: trimmed, source, timestamp: Date.now() });

    for (const listener of this.injectionListeners) {
      try {
        listener(trimmed, source);
      } catch (error) {
        debugLogger.warn(
          `Injection listener failed for source "${source}": ${error}`,
        );
      }
    }
  }

  /**
   * Queue a timeout nudge to be injected on the next send.
   * Called by ThinkingTimer when budget expires.
   *
   * Nudges are internal system text and must be text-only to prevent forgery.
   */
  setTimeoutNudge(parts: Part[]): void {
    for (const p of parts) {
      if (!('text' in p) || Object.keys(p).length !== 1) {
        throw new Error('Timeout nudge parts must be text-only');
      }
    }
    this.timeoutNudge = { parts, source: 'timeout_nudge' };
  }

  clearTimeoutNudge(): void {
    this.timeoutNudge = undefined;
  }

  /**
   * Normalizes the request and prepends any pending timeout nudges.
   */
  injectBeforeSend(request: PartListUnion): Part[] {
    const parts = (Array.isArray(request) ? request : [request]).map((p) =>
      typeof p === 'string' ? { text: p } : p,
    );
    const nudge = this.timeoutNudge?.parts;
    if (!nudge) return parts;
    this.timeoutNudge = undefined;
    return [...nudge, ...parts];
  }

  /**
   * Registers a listener for injections from any source.
   */
  onInjection(listener: InjectionListener): void {
    this.injectionListeners.add(listener);
  }

  /**
   * Unregisters an injection listener.
   */
  offInjection(listener: InjectionListener): void {
    this.injectionListeners.delete(listener);
  }

  /**
   * Returns collected injection texts, optionally filtered by source.
   */
  getInjections(source?: InjectionSource): string[] {
    const items = source
      ? this.injections.filter((h) => h.source === source)
      : this.injections;
    return items.map((h) => h.text);
  }

  /**
   * Returns injection texts added after a specific index, optionally filtered by source.
   */
  getInjectionsAfter(index: number, source?: InjectionSource): string[] {
    if (index < 0) {
      return this.getInjections(source);
    }
    const items = this.injections.slice(index + 1);
    const filtered = source ? items.filter((h) => h.source === source) : items;
    return filtered.map((h) => h.text);
  }

  /**
   * Returns the index of the latest injection.
   */
  getLatestInjectionIndex(): number {
    return this.injections.length - 1;
  }

  /**
   * Clears all collected injections.
   */
  clear(): void {
    this.injections.length = 0;
  }
}
