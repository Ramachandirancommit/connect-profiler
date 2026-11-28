// @vitest-environment jsdom
import React from 'react';
import {it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {ModuleEditor,SummaryFields} from '../client/src/Employee.jsx';
afterEach(cleanup);
it('preserves privacy guidance while editing compensation',()=>{let changed;render(<SummaryFields value={{currentSalary:'10 LPA',expectedSalary:'15 LPA'}} onChange={v=>changed=v} keys={['currentSalary','expectedSalary']}/>);expect(screen.getAllByText('Private — excluded from recruiter discovery')).toHaveLength(2);fireEvent.change(screen.getByLabelText('Expected Salary'),{target:{value:'18 LPA'}});expect(changed.currentSalary).toBe('10 LPA');expect(changed.expectedSalary).toBe('18 LPA');});
it('keeps independent onboarding fields while editing one value',()=>{let changed;render(<SummaryFields value={{displayName:'Existing Name',headline:'Engineer'}} onChange={v=>changed=v} keys={['displayName','headline']}/>);fireEvent.change(screen.getByLabelText('Professional Title'),{target:{value:'Senior Engineer'}});expect(changed).toEqual({displayName:'Existing Name',headline:'Senior Engineer'});});

import {SECTIONS,initialContent} from '../server/src/sections.js';
it('lets the owner edit each module and keeps shared modules read only',()=>{
 for(const section of SECTIONS){
  render(<ModuleEditor section={section} initial={initialContent(section)} onSaved={()=>{}}/>);
  fireEvent.click(screen.getByRole('button',{name:'Edit'}));
  expect(screen.getByRole('button',{name:'Save changes'})).toBeTruthy();
  cleanup();
  render(<ModuleEditor section={section} initial={initialContent(section)} readOnly/>);
  expect(screen.queryByRole('button',{name:'Edit'})).toBeNull();
  expect(screen.queryByRole('button',{name:'Save changes'})).toBeNull();
  expect(screen.queryByRole('textbox')).toBeNull();
  cleanup();
 }
});
