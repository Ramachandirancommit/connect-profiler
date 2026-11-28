import {it,expect} from 'vitest';
import {profileAvailability,noticePeriodLabel} from '../client/src/profileAvailability.js';
it('shows green for an explicit open-to-work status',()=>{expect(profileAvailability('Open to opportunities').color).toBe('success');expect(profileAvailability('Available').color).toBe('success');});
it('shows red for a negative job-search status',()=>{for(const value of ['Not available','Not looking','Not currently looking','Not actively looking','Not open to opportunities','Unavailable'])expect(profileAvailability(value).color).toBe('error');});
it('does not infer availability from a job title or empty status',()=>{expect(profileAvailability('Technical Lead').color).toBe('default');expect(profileAvailability('').color).toBe('default');});
it('formats notice periods without changing existing units',()=>{expect(noticePeriodLabel('15')).toBe('Notice period: 15 days');expect(noticePeriodLabel('Immediate')).toBe('Notice period: Immediate');expect(noticePeriodLabel('30 days')).toBe('Notice period: 30 days');});
