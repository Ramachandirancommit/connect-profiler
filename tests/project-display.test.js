import {it,expect} from 'vitest';
import {formatProjectNames} from '../client/src/projectDisplay.js';
it('formats numbered multi-line projects as comma separated names',()=>{expect(formatProjectNames('1. Hyundai USA\n2. MIEC (Healthcare Product)\n3. ATM Trading:')).toBe('Hyundai USA, MIEC (Healthcare Product), ATM Trading');});
it('removes inline numbering and bullet markers without changing project names',()=>{expect(formatProjectNames('1. Hyundai USA 2. MIEC 3. Clover')).toBe('Hyundai USA, MIEC, Clover');expect(formatProjectNames('• Hyundai\n- MIEC\n• Clover')).toBe('Hyundai, MIEC, Clover');});
it('preserves an entered project count and normal names',()=>{expect(formatProjectNames('6')).toBe('6');expect(formatProjectNames('3D Graphics, Platform 2.0')).toBe('3D Graphics, Platform 2.0');});
