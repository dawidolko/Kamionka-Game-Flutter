/**
 * Loads sharp from this folder's node_modules, or from the project named in
 * SHARP_FROM when a copy is already installed elsewhere.
 */
import { createRequire } from 'node:module';

export const sharp = createRequire(process.env.SHARP_FROM ?? import.meta.url)('sharp');
