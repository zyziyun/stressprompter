// Writes src/tokens.css from src/core/tokens.ts. Runs before every build.
import { writeFileSync } from 'node:fs';
import { toCss } from '../src/core/tokens.ts';
writeFileSync('src/tokens.css', toCss());
console.log('wrote src/tokens.css');
