/* Test helpers for «✓ Comprobar» of the answer bars. Comprobar is never a dead button: with the answer incomplete it
   is aria-disabled (softer) and a tap says what is missing (data-falta) and sends nothing. */
import { fireEvent } from '@testing-library/react'
import { expect } from 'vitest'

/** The «falta algo» message of the bar, or null. */
export function faltaMessage(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-falta]')
}

/**
 * Comprobar waits for the answer: it is aria-disabled, a tap sends nothing (none of `notSent` is called) and the bar
 * says what is missing. Returns the message.
 */
export function expectCheckWaits(button: HTMLElement, ...notSent: { mock: { calls: unknown[] } }[]): string {
  expect(button).toHaveAttribute('aria-disabled', 'true')
  const before = notSent.map((fn) => fn.mock.calls.length)
  fireEvent.click(button)
  notSent.forEach((fn, i) => expect(fn.mock.calls.length).toBe(before[i]))
  const msg = faltaMessage()
  expect(msg).not.toBeNull()
  return msg!.textContent ?? ''
}

/** Comprobar is ready: the answer is complete and a tap checks it. */
export function expectCheckReady(button: HTMLElement): void {
  expect(button).not.toHaveAttribute('aria-disabled')
  expect(button).not.toBeDisabled()
}
