import { test, expect } from 'vitest'
import { checks } from '../src/evaluation'
for (const [name, want, fn] of checks) test(name, () => expect(String(fn())).toBe(String(want)))
