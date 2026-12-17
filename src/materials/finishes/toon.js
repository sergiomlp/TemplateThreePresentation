import { defineFinish } from '../../core/Registry.js';
import { createCustom } from '../custom.js';

const slots = ['unlit', 'lit', 'matcap', 'c1', 'c2', 'c3'];

defineFinish('toon', Object.fromEntries(slots.map((slot) => [slot, (options) => createCustom('toon', slot, options)])));
