import {it,expect} from 'vitest';
import {technicalOptions} from '../client/src/technicalOptions.js';
import {technologyInfo,technologySearch} from '../client/src/technologyRegistry.js';
import {sanitizeSection} from '../server/src/sections.js';
it('provides the full icon catalog and matches common aliases',()=>{expect(technicalOptions.name.length).toBeGreaterThan(578);expect(technologyInfo('React.js').slug).toBe('react');expect(technologyInfo('React Native').slug).toBe('react');expect(technologyInfo('AWS').slug).toBe('amazonwebservices');expect(technologySearch('Python').toLowerCase()).toContain('python');});
it('keeps custom technologies supported',()=>{expect(technologyInfo('My Internal Framework').name).toBe('My Internal Framework');});
it('accepts a bounded raster profile photo and rejects unsafe content',()=>{const photo='data:image/png;base64,'+'A'.repeat(8000);expect(sanitizeSection('personal',{photo}).photo).toBe(photo);expect(sanitizeSection('personal',{photo:'data:image/svg+xml;base64,AAAA'})).toBeNull();expect(sanitizeSection('personal',{photo:'data:image/png;base64,'+'A'.repeat(300001)})).toBeNull();});
