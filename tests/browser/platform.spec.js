import {test,expect} from '@playwright/test';
async function login(page,email='employee@browser.test'){await page.goto('/login');await page.getByLabel('Email address',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill('BrowserPassword123!');await page.getByRole('button',{name:'Login',exact:true}).click();}
for(const width of [375,768,1024,1440,1920])test(`public and authenticated layouts at ${width}px`,async({page})=>{await page.setViewportSize({width,height:1000});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await expect(page.getByRole('heading',{name:/Build Your Professional Profile/})).toBeVisible();await expect(page.getByRole('link',{name:'Create Your Profile',exact:true}).first()).toHaveAttribute('href','/signup');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`test-results/home-${width}.png`,fullPage:true});await login(page);await expect(page).toHaveURL(/personal-summary/);await expect(page.getByRole('table',{name:'Personal Summary'})).toBeVisible();expect(await page.locator('.desktop-sidebar nav a').count()).toBe(20);expect(await page.locator('.summary-table tr').count()).toBe(9);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`test-results/employee-${width}.png`,fullPage:true});if(width===375){await page.getByRole('button',{name:'Open navigation'}).click();await expect(page.getByRole('navigation',{name:'employee navigation'}).last()).toBeVisible();}expect(errors).toEqual([]);});
test('summary edit persists after reload and canonical modules remain usable',async({page})=>{await login(page);await page.getByRole('button',{name:'Edit summary',exact:true}).click();await page.getByLabel('Brief Bio',{exact:true}).fill('Updated biography saved through the actual API and MySQL.');await page.getByRole('button',{name:'Save summary',exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await page.reload();await expect(page.getByText('Updated biography saved through the actual API and MySQL.',{exact:true})).toBeVisible();await page.getByRole('link',{name:'Career Objective',exact:false}).click();await page.getByRole('button',{name:'Edit',exact:true}).click();await page.getByLabel('Career objective',{exact:true}).fill('Build reliable systems.');await page.getByRole('button',{name:'Save changes',exact:true}).click();await page.reload();await expect(page.getByText('Build reliable systems.',{exact:true})).toBeVisible();});
test('new employees are routed through onboarding',async({page})=>{await login(page,'new@browser.test');await expect(page).toHaveURL(/onboarding/);await page.getByLabel('Full Name',{exact:true}).fill('Draft Professional');await page.getByRole('button',{name:'Save draft',exact:true}).click();await expect(page.getByText('Draft saved to your account.')).toBeVisible();await page.reload();await expect(page.getByLabel('Full Name',{exact:true})).toHaveValue('Draft Professional');});
test('recruiter dashboard and persisted job form',async({page})=>{await login(page,'recruiter@browser.test');await expect(page).toHaveURL(/recruiter\/company/);await expect(page.getByText('Browser Technologies',{exact:true})).toBeVisible();expect(await page.locator('.desktop-sidebar nav a').count()).toBe(8);await page.screenshot({path:'test-results/recruiter.png',fullPage:true});await page.getByRole('link',{name:'Job Requirements'}).click();await page.getByRole('button',{name:'Create job',exact:true}).click();await page.getByLabel('Job title',{exact:true}).fill('Browser QA Engineer');await page.getByLabel('Location',{exact:true}).fill('Remote');await page.getByLabel('Required skills',{exact:true}).fill('Playwright');await page.getByLabel('Job description',{exact:true}).fill('Verify professional software workflows end to end.');await page.getByRole('button',{name:'Save job',exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await page.reload();await expect(page.getByRole('heading',{name:'Browser QA Engineer'}).first()).toBeVisible();});
test('signup validation and mobile auth forms',async({page})=>{await page.setViewportSize({width:375,height:900});await page.goto('/signup?role=recruiter');await expect(page.getByRole('heading',{name:'Create Your Account'})).toBeVisible();await page.getByRole('button',{name:'Sign Up',exact:true}).click();await expect(page.getByText('Please accept the terms and privacy policy.')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/signup-mobile.png',fullPage:true});await page.goto('/login');await page.screenshot({path:'test-results/login-mobile.png',fullPage:true});});

test('employee completes guided onboarding through the MUI form',async({page})=>{await login(page,'new@browser.test');await expect(page).toHaveURL(/onboarding/);for(let step=0;step<3;step++)await page.getByRole('button',{name:'Save & Continue',exact:true}).click();await page.getByLabel('I confirm that my professional information is accurate.').check();await page.getByRole('button',{name:'Complete profile',exact:true}).click();await expect(page).toHaveURL(/personal-summary/);await page.reload();await expect(page.getByRole('table',{name:'Personal Summary'})).toBeVisible();});
test('recruiter completes company onboarding and sees pending verification',async({page})=>{await login(page,'newrecruiter@browser.test');await expect(page).toHaveURL(/recruiter\/onboarding/);for(const [label,value]of [['Company name','Onboarding Test Company'],['Industry','Software'],['Location','Bengaluru'],['Employee size','1?10'],['Company website','https://example.com'],['Company description','A company created only inside rollback verification.']])await page.getByLabel(label,{exact:true}).fill(value);await page.getByRole('button',{name:'Submit for verification',exact:true}).click();await expect(page).toHaveURL(/recruiter\/company/);await expect(page.getByText('Onboarding Test Company',{exact:true})).toBeVisible();await expect(page.getByText(/Candidate search and recruitment operations require administrator approval/)).toBeVisible();await page.reload();await expect(page.getByText('Onboarding Test Company',{exact:true})).toBeVisible();});

test('signup clarifies local verification and offers resend for an existing account',async({page})=>{await page.route('**/api/auth/signup',route=>route.fulfill({json:{message:'If you already registered, sign in or request a new verification link.'}}));let requestedEmail;await page.route('**/api/auth/resend-verification',route=>{requestedEmail=route.request().postDataJSON().email;return route.fulfill({json:{message:'If verification is needed, an email has been sent.'}});});await page.goto('/signup');await expect(page.getByText(/Verification and password reset links appear in the API terminal/)).toBeVisible();for(const [label,value]of [['Full Name','Verification Example'],['Email address','verification@example.test'],['Mobile Number','9876543210'],['Create Password','BrowserPassword123!'],['Confirm Password','BrowserPassword123!']])await page.getByLabel(label,{exact:true}).fill(value);await page.getByRole('checkbox').check();await page.getByRole('button',{name:'Sign Up',exact:true}).click();await page.getByRole('button',{name:'Resend verification link',exact:true}).click();await expect(page.getByText('If verification is needed, an email has been sent.')).toBeVisible();expect(requestedEmail).toBe('verification@example.test');});

test.afterAll(async()=>{await fetch('http://127.0.0.1:4011/__test_shutdown',{method:'POST'}).catch(()=>{});});

test('Overview grants and revokes a shared profile with view-only access',async({page,browser})=>{
 await login(page);
 await expect(page.getByText('No email access grants. Restricted profiles are only visible to you until you grant access.')).toBeVisible();
 const link=await page.getByLabel('Profile link to share').inputValue();
 const viewerContext=await browser.newContext();const viewer=await viewerContext.newPage();
 try{
  await viewer.goto(link);await viewer.getByRole('link',{name:'Sign in',exact:true}).click();
  await viewer.getByLabel('Email address',{exact:true}).fill('recruiter@browser.test');
  await viewer.getByLabel('Password',{exact:true}).fill('BrowserPassword123!');
  await viewer.getByRole('button',{name:'Login',exact:true}).click();
  await expect(viewer).toHaveURL(link);
  await expect(viewer.getByText(/Ask the owner to grant access/)).toBeVisible();
  await page.getByLabel('Viewer email address').fill('recruiter@browser.test');
  await page.getByRole('button',{name:'Grant view access'}).click();
  await expect(page.getByText('View access granted. Send the profile link to this person.')).toBeVisible();
  await viewer.reload();await expect(viewer.getByRole('heading',{name:'Personal Summary',exact:true})).toBeVisible();
  await expect(viewer.getByRole('button',{name:'Edit',exact:true})).toHaveCount(0);
  await expect(viewer.getByText('Private salary',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Revoke access'}).click();
  await expect(page.getByText('View access revoked.')).toBeVisible();
  await viewer.reload();await expect(viewer.getByText(/Ask the owner to grant access/)).toBeVisible();
 }finally{await viewerContext.close();}
});

test('owner can make a profile public and restrict anonymous access again',async({page,browser})=>{
 await login(page);const link=await page.getByLabel('Profile link to share').inputValue();
 const anonymousContext=await browser.newContext();const viewer=await anonymousContext.newPage();
 try{
  await page.getByLabel('Profile visibility').click();await page.getByRole('option',{name:'Public - anyone with the link'}).click();
  await expect(page.getByText('Profile is public. Anyone with the link can view it without signing in.')).toBeVisible();
  await viewer.goto(link);await expect(viewer.getByRole('heading',{name:'Personal Summary',exact:true})).toBeVisible();
  await expect(viewer.getByRole('button',{name:'Edit',exact:true})).toHaveCount(0);
  await expect(viewer.getByText('Private salary',{exact:true})).toHaveCount(0);
  const nav=viewer.getByRole('navigation',{name:'Shared profile modules'});
  await expect(nav.getByRole('link')).toHaveCount(20);
  const sidebar=await viewer.locator('.shared-sidebar').boundingBox(),main=await viewer.locator('main').boundingBox();
  expect(sidebar.x+sidebar.width).toBeLessThanOrEqual(main.x+1);
  await expect(viewer.getByText('Shared profile: view only')).toHaveCount(0);
  await expect(viewer.getByRole('button',{name:'Copy module link'})).toHaveCount(0);
  const hrefs=await nav.getByRole('link').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  expect(new Set(hrefs).size).toBe(20);
  for(const href of hrefs){
   await nav.locator(`a[href="${href}"]`).click();
   await expect(viewer).toHaveURL(new URL(href,link).href);
   await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href',href);
   await expect(viewer.getByRole('button',{name:'Edit',exact:true})).toHaveCount(0);
  }
  await expect(viewer.getByRole('heading',{name:'Contact & Links',exact:true})).toBeVisible();
  await viewer.goto(link+'/personal');await expect(viewer.getByText('Professional email',{exact:true})).toBeVisible();
  await expect(viewer.getByText('This module contains private contact information and is not included in the shared profile.')).toHaveCount(0);
  await viewer.goto(link+'/experience');await viewer.reload();
  await expect(viewer.getByRole('heading',{name:'Work Experience',exact:true})).toBeVisible();
  await viewer.setViewportSize({width:375,height:900});
  await viewer.getByRole('button',{name:'Open profile modules'}).click();
  await viewer.getByRole('navigation',{name:'Shared profile modules'}).last().getByRole('link',{name:/Professional Summary/}).click();
  await expect(viewer).toHaveURL(link+'/summary');
  expect(await viewer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByLabel('Profile visibility').click();await page.getByRole('option',{name:'Restricted - granted emails only'}).click();
  await expect(page.getByText('Profile is restricted to people you grant access to.')).toBeVisible();
  await viewer.reload();await expect(viewer.getByRole('heading',{name:'Sign in to view this profile'})).toBeVisible();
 }finally{await anonymousContext.close();}
});

test('technical skills support searchable selections and custom values',async({page})=>{
 await login(page);await expect(page).toHaveURL(/personal-summary/);await page.goto('/employee/technical');
 await page.getByRole('button',{name:'Edit',exact:true}).click();
 await page.getByRole('button',{name:'Add entry',exact:true}).click();
 const skill=page.getByRole('combobox',{name:'Skill',exact:true});
 await skill.fill('rea');
 await expect(page.getByRole('option',{name:'React',exact:true})).toBeVisible();
 await expect(page.getByRole('option',{name:'React',exact:true}).locator('img')).toHaveAttribute('src','/vendor/devicon/icons/react.svg');
 await expect(page.getByRole('option',{name:'Java',exact:true})).toHaveCount(0);
 await skill.press('Enter');await expect(skill).toHaveValue('React');
 const category=page.getByRole('combobox',{name:'Category',exact:true});
 await category.fill('front');await category.press('Enter');await expect(category).toHaveValue('Frontend');
 const level=page.getByRole('combobox',{name:'Proficiency',exact:true});
 await level.fill('exp');await page.getByRole('option',{name:'Expert',exact:true}).click();
 await page.getByLabel('Years used',{exact:true}).fill('3');
 await page.getByRole('button',{name:'Save changes',exact:true}).click();await page.reload();
 await expect(page.getByText('React',{exact:true})).toBeVisible();await expect(page.getByText('Frontend',{exact:true})).toBeVisible();await expect(page.getByText('Expert',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Edit',exact:true}).click();
 await skill.fill('Custom Internal Framework');
 await page.getByRole('option',{name:'Add "Custom Internal Framework"',exact:true}).click();
 await expect(skill).toHaveValue('Custom Internal Framework');
 await category.fill('Other');await category.press('Enter');
 await page.getByRole('button',{name:'Save changes',exact:true}).click();await page.reload();
 await expect(page.getByText('Custom Internal Framework',{exact:true})).toBeVisible();await expect(page.getByText('Other',{exact:true})).toBeVisible();
 await page.goto('/employee/personal-summary');await page.getByRole('button',{name:'Edit summary',exact:true}).click();
 const dialog=page.getByRole('dialog');await dialog.getByRole('combobox',{name:'Key Technologies',exact:true}).fill('pyt');
 await expect(page.getByRole('option',{name:'Python',exact:true}).locator('img')).toHaveAttribute('src','/vendor/devicon/icons/python.svg');
 await page.getByRole('option',{name:'Python',exact:true}).click();await dialog.getByRole('button',{name:'Save summary',exact:true}).click();await expect(dialog).not.toBeVisible();
 await page.goto('/employee/personal');await page.getByRole('button',{name:'Edit',exact:true}).click();
 const photo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jDa0AAAAASUVORK5CYII=','base64');
 await page.locator('input[type="file"]').setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:photo});
 await expect(page.getByAltText('Profile portrait')).toBeVisible();
 await page.getByRole('button',{name:'Save changes',exact:true}).click();await expect(page.getByRole('button',{name:'Edit',exact:true})).toBeVisible();await page.reload();
 await expect(page.getByAltText('Profile portrait')).toBeVisible();
 const access=await page.request.get('/api/employee/profile/access');const {path}=await access.json();
 await page.goto(path);await expect(page.locator('.ai-profile-photo img')).toHaveAttribute('src',/^data:image\/png;base64,/);
 await expect(page.locator('.ai-all-technologies .ai-tech-chip',{hasText:'Python'}).locator('img')).toHaveAttribute('src','/vendor/devicon/icons/python.svg');

});

test('supplied resume can be previewed and saved from the current employee UI',async({page})=>{
 await page.route('**/api/employee/me',async route=>{const response=await route.fetch();const data=await response.json();await route.fulfill({json:{...data,resumeImportAvailable:true}});});
 await page.route('**/api/employee/profile/resume-draft',route=>route.fulfill({json:{accountEmail:'employee@browser.test',summary:{'Full Name':'Imported Professional'},modules:{personal:{fields:{'City':'Imported City'}},technical:{list:'skills',identity:'name',rows:[{name:'React',category:'Frontend',level:'Expert'}]}}}}));
 await login(page);await expect(page).toHaveURL(/personal-summary/);
 await page.getByRole('button',{name:'Import supplied resume',exact:true}).click();
 await expect(page.getByText(/Prepared for employee@browser.test/)).toBeVisible();
 await page.getByRole('button',{name:'Save resume to my profile'}).click();
 await expect(page.getByText(/Import complete. Saved and reloaded:/)).toBeVisible();
 await page.getByRole('button',{name:'Close',exact:true}).click();await page.reload();
 await expect(page.getByRole('heading',{name:'Imported Professional',exact:true})).toBeVisible();
 await page.goto('/employee/personal');await expect(page.getByText('Imported City',{exact:true})).toBeVisible();
 await page.goto('/employee/technical');await expect(page.getByText('React',{exact:true})).toBeVisible();
});

test('shared modules use field cards, readable paragraphs and top availability',async({page})=>{
 const {SECTIONS,initialContent}=await import('../../server/src/sections.js');
 const content=Object.fromEntries(SECTIONS.map(section=>[section.key,initialContent(section)]));
 content.personal={...content.personal,preferredName:'Card Professional',city:'Chennai',email:'cards@example.test',phone:'+91 9876543210',address:'Business District, Chennai, India'};
 content.summary.summary='First paragraph.\n\nSecond paragraph.\nThird line.';
 let status='Open to opportunities';
 await page.route('**/api/shared-profiles/card-view',route=>route.fulfill({json:{sections:SECTIONS,content,summary:{displayName:'Card Professional',headline:'LEAD AI APPLICATION ENGINEER',projectsDelivered:'1. Hyundai USA 2. MIEC (Healthcare Product) 3. Clover (US Nursing Job Portal) 4. Neptune Navigate Cybersecurity and CyberAwareness 5. Neptune Radio Player 6. ATM Trading 7. Enterprise Data Intelligence and Analytics Platform 8. Cloud Infrastructure Migration and Modernization 9. Enterprise Architecture and Microservices Implementation 10. AI Platform Governance and Security Controls 11. Data Warehouse Consolidation and Reporting Transformation',noticePeriod:'15',jobSearchStatus:status,experienceSummary:'Full-stack engineering experience. '.repeat(30),keyTechnologies:'React, TypeScript, Node.js, Python, FastAPI, SQL, AWS, Docker',domainExperience:'Banking, healthcare and education',highestQualification:'MCA, Anna University',bio:'First bio paragraph.\n\nSecond bio paragraph.'}}}));
 await page.goto('/shared-profile/card-view');
 await expect(page.locator('.shared-sidebar .nav-number')).toHaveCount(0);
 await expect(page.locator('.ai-profile-preference')).toContainText('15 days');
 await expect(page.locator('.ai-availability')).toHaveClass(/availability-success/);
 await page.setViewportSize({width:1680,height:1000});
 await expect(page.locator('.ai-profile-row')).toHaveCount(5);
 await expect(page.locator('.ai-profile-contact')).toContainText('cards@example.test');
 await expect(page.locator('.ai-profile-contact')).toContainText('+91 9876543210');
 await expect(page.locator('.ai-profile-contact')).toContainText('Business District, Chennai, India');
 const contactEmail=await page.locator('.contact-email').boundingBox(),contactLink=await page.locator('.contact-url').boundingBox(),contactPhone=await page.locator('.contact-phone').boundingBox(),contactAddress=await page.locator('.contact-address').boundingBox();
 expect(contactEmail.x).toBe(contactLink.x);expect(contactPhone.x).toBe(contactAddress.x);expect(contactPhone.x).toBeGreaterThan(contactEmail.x);
 const resumeButton=page.getByRole('button',{name:'Download Resume',exact:true});await expect(resumeButton).toHaveText('');await expect(resumeButton.locator('svg')).toBeVisible();
 const resumeBox=await resumeButton.boundingBox();expect(resumeBox.x).toBeGreaterThan(contactPhone.x);expect(resumeBox.x).toBeLessThan((await page.locator('.ai-profile-preference').boundingBox()).x);

 await expect(page.locator('.ai-profile-contact a').last()).toHaveAttribute('href',/shared-profile\/card-view$/);
 await expect(page.locator('.ai-profile-upper .ai-projects')).toHaveCount(0);
 const domainBounds=await page.locator('.row-domain').boundingBox(),projectBounds=await page.locator('.row-projects').boundingBox();expect(projectBounds.y).toBeGreaterThan(domainBounds.y+domainBounds.height);

 await expect(page.locator('.ai-skills-label>svg')).toBeVisible();
 await expect(page.locator('.ai-projects-value')).not.toContainText('1.');
 await expect(page.locator('.ai-projects-value')).toContainText('Hyundai USA, MIEC');
 expect(await page.locator('.ai-profile-skills .ai-tech-chip').first().evaluate(node=>parseFloat(getComputedStyle(node).fontSize))).toBeCloseTo(10.4,1);
 const experiencePreview=await page.locator('.row-experience .ai-expandable-content').boundingBox();
 const bioPreview=await page.locator('.row-bio .ai-expandable-content').boundingBox();
 expect(Math.abs(experiencePreview.height-bioPreview.height)).toBeLessThan(1);
 await page.getByRole('button',{name:'View full Experience Summary',exact:true}).click();
 await expect(page.getByRole('button',{name:'Collapse Experience Summary',exact:true})).toHaveAttribute('aria-expanded','true');
 expect((await page.locator('.row-experience .ai-expandable-content').boundingBox()).height).toBeGreaterThan(experiencePreview.height);
 expect((await page.locator('.row-bio .ai-expandable-content').boundingBox()).height).toBe(bioPreview.height);
 await page.getByRole('button',{name:'Collapse Experience Summary',exact:true}).click();
 await page.getByRole('button',{name:'View full Brief Bio',exact:true}).click();
 await expect(page.getByRole('button',{name:'Collapse Brief Bio',exact:true})).toHaveAttribute('aria-expanded','true');
 await page.getByRole('button',{name:'Collapse Brief Bio',exact:true}).click();

 const topBounds=await page.locator('.ai-profile-upper').boundingBox();expect(topBounds.height).toBeLessThan(230);
 const collapsed=await page.locator('.ai-projects-value').boundingBox();
 await page.getByRole('button',{name:'Expand projects'}).click();
 await expect(page.getByRole('button',{name:'Collapse projects'})).toHaveAttribute('aria-expanded','true');
 expect((await page.locator('.ai-projects-value').boundingBox()).height).toBeGreaterThan(collapsed.height);
 await page.getByRole('button',{name:'Collapse projects'}).click();
 await expect(page.locator('.row-domain .ai-detail-tags>span')).toHaveCount(2);
 await expect(page.locator('.row-qualification .ai-detail-tags>span')).toHaveCount(1);

 await expect(page.locator('.ai-all-technologies .ai-tech-chip')).toHaveCount(8);
 await expect(page.locator('.ai-all-technologies img[src="/vendor/devicon/icons/react.svg"]')).toBeVisible();
 const technologiesBounds=await page.locator('.ai-profile-skills').boundingBox();
 const bioBounds=await page.locator('.row-bio').boundingBox();
 expect(bioBounds.y).toBeGreaterThan(technologiesBounds.y+technologiesBounds.height);
 await expect(page.getByRole('button',{name:'Download Resume',exact:true})).toBeVisible();
 await page.screenshot({path:'test-results/shared-overview-ai-design.png',fullPage:false});
 await page.setViewportSize({width:375,height:900});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:'test-results/shared-overview-ai-design-mobile.png',fullPage:true});
 await page.setViewportSize({width:1280,height:900});
 await expect(page.locator('.shared-rich-text p',{hasText:'Second bio paragraph.'})).toBeVisible();
 await page.goto('/shared-profile/card-view/personal');
 await expect(page.locator('.shared-field-card dt',{hasText:'Professional email'})).toBeVisible();
 await expect(page.getByRole('link',{name:'cards@example.test'})).toHaveAttribute('href','mailto:cards@example.test');
 expect(await page.locator('.shared-field-card dt').first().evaluate(node=>Number(getComputedStyle(node).fontWeight))).toBeGreaterThanOrEqual(700);
 await page.goto('/shared-profile/card-view/summary');
 await expect(page.locator('.shared-rich-text p',{hasText:'Second paragraph.'})).toContainText('Third line.');
 status='Not looking';await page.reload();await expect(page.locator('.shared-availability')).toHaveCount(0);
 await page.goto('/shared-profile/card-view');await expect(page.locator('.ai-availability')).toHaveClass(/availability-error/);
 await expect(page.getByText('Technical Skills:',{exact:true})).toHaveCount(1);
 await expect(page.getByText('Top Technologies',{exact:true})).toHaveCount(0);
 await page.setViewportSize({width:375,height:900});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:'test-results/shared-cards-mobile.png',fullPage:true});
});

test('employee availability dropdown persists and drives shared badge colors',async({page})=>{
 await login(page);await expect(page).toHaveURL(/personal-summary/);
 const access=await page.request.get('/api/employee/profile/access');const {path}=await access.json();
 for(const [choice,color] of [['Not available','error'],['Available','success']]){
  await page.goto('/employee/personal-summary');await page.getByRole('button',{name:'Edit summary',exact:true}).click();
  const dialog=page.getByRole('dialog');await dialog.getByRole('combobox',{name:'Availability',exact:true}).click();
  await page.getByRole('option',{name:choice,exact:true}).click();
  await dialog.getByRole('button',{name:'Save summary',exact:true}).click();await expect(dialog).not.toBeVisible();
  await page.reload();await page.getByRole('button',{name:'Edit summary',exact:true}).click();
  await expect(page.getByRole('dialog').getByRole('combobox',{name:'Availability',exact:true})).toContainText(choice);
  await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
  await page.goto(path);await expect(page.locator('.ai-availability')).toHaveClass(new RegExp('availability-'+color));
  await expect(page.locator('.ai-availability')).toContainText(choice==='Available'?'Available':'Not available');
 }
});

test('shared overview fits a laptop viewport at normal zoom',async({page})=>{
 const {SECTIONS,initialContent}=await import('../../server/src/sections.js');
 const content=Object.fromEntries(SECTIONS.map(section=>[section.key,initialContent(section)]));
 content.objective.targetRole='AI APPLICATIONS ARCHITECT';
 const summary={displayName:'Sample Professional',headline:'LEAD AI APPLICATION ENGINEER',location:'CHENNAI',yearsExperience:'12',noticePeriod:'15 days',jobSearchStatus:'Available',projectsDelivered:'1. Hyundai USA 2. MIEC (Healthcare Product) 3. Clover (US Nursing Job Portal) 4. Neptune Navigate Cybersecurity and CyberAwareness 5. Neptune Radio Player 6. ATM Trading',keyTechnologies:'React, React Native, AWS, Node.js, Python, PostgreSQL, MySQL, OpenAI API',experienceSummary:'Senior Software Developer and Technical Lead with 12+ years of experience in full-stack web/mobile development using React.js, Node.js, TypeScript, Python, FastAPI, SQL, and REST APIs.',domainExperience:'Car Website, Healthcare, Job Portal, Cybersecurity, Music Player, Trading, Banking',highestQualification:'MCA',bio:'11+ Years of Software Development: Full-stack web/mobile development using React.js, React Native, Node.js, TypeScript, Python, FastAPI, SQL, AWS, Azure, Docker, CI/CD, and Databricks.\n\nGenerative AI & Agentic AI: LLM Integration, Prompt Engineering, AI Agents, RAG, LangChain, LangGraph, MCP, embeddings, vector databases, and responsible AI.'};
 await page.route('**/api/shared-profiles/normal-zoom',route=>route.fulfill({json:{summary,content,sections:SECTIONS}}));
 for(const size of [{width:1366,height:768},{width:1440,height:900}]){
  await page.setViewportSize(size);await page.goto('/shared-profile/normal-zoom');
  await expect(page.locator('.row-bio')).toBeVisible();
  const card=await page.locator('.ai-profile-card').boundingBox();expect(card.y+card.height).toBeLessThanOrEqual(size.height);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`test-results/shared-normal-zoom-${size.width}.png`,fullPage:false});
 }
});

test('employee creates a combined business page and opening through the input forms',async({page})=>{
 await login(page);await expect(page).toHaveURL(/personal-summary/);
 await page.goto('/employee/business');
 await expect(page.getByRole('combobox',{name:'Business account type',exact:true})).toContainText('Company + Employee');
 for(const [label,value] of [['Company name','Browser Business'],['Industry','Software'],['Location','Chennai'],['Employee size','11-50'],['Company website','https://example.test'],['Company description','We build reliable full-stack applications and work with paid delivery partners.'],['Business headline','Technology and delivery partners'],['Domains / industries served','Healthcare, Education'],['Services / vendor capabilities','Full-stack engineering and cloud delivery'],['Public business email','hiring@example.test']])await page.getByLabel(label,{exact:true}).fill(value);
 await page.getByRole('combobox',{name:'Business purpose',exact:true}).click();await page.getByRole('option',{name:'Hiring employees and vendors',exact:true}).click();
 await page.getByRole('combobox',{name:'Business technologies',exact:true}).fill('rea');await page.getByRole('option',{name:'React',exact:true}).click();
 await page.getByRole('combobox',{name:'Business page visibility',exact:true}).click();await page.getByRole('option',{name:'Public after approval',exact:true}).click();
 await page.getByRole('button',{name:'Save business draft',exact:true}).click();await expect(page.getByText('Business draft saved.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Add opening',exact:true}).click();
 const dialog=page.getByRole('dialog');
 for(const [label,value] of [['Role / project title','Frontend Engineer'],['Work location','Remote'],['Salary / project budget','INR 18-24 LPA'],['Experience required','3-5 years'],['Job / project description','Build accessible business applications with React and API integration.'],['Requirements / deliverables','React, testing and API integration'],['Application email','hiring@example.test']])await dialog.getByLabel(label,{exact:true}).fill(value);
 await dialog.getByRole('combobox',{name:'Required technologies',exact:true}).fill('rea');await page.getByRole('option',{name:'React',exact:true}).click();
 await dialog.getByRole('combobox',{name:'Opening status',exact:true}).click();await page.getByRole('option',{name:'Published',exact:true}).click();
 await dialog.getByRole('button',{name:'Save opening',exact:true}).click();await expect(dialog).not.toBeVisible();await page.reload();
 await expect(page.getByText('Frontend Engineer',{exact:true})).toBeVisible();
 const previewHref=await page.getByRole('link',{name:'Preview business page',exact:true}).getAttribute('href');
 const businessId=previewHref.split('/').at(-1).split('?')[0];
 expect((await page.request.get('/api/businesses/'+businessId)).status()).toBe(404);
 await page.goto(previewHref);await expect(page.getByRole('heading',{name:'Browser Business',exact:true})).toBeVisible();
 await expect(page.getByText('INR 18-24 LPA',{exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'Frontend Engineer',exact:true})).toBeVisible();
 await expect(page.getByText(/Owner preview/)).toBeVisible();
 await page.screenshot({path:'test-results/business-shared-preview.png',fullPage:true});
 await page.setViewportSize({width:375,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:'test-results/business-shared-mobile.png',fullPage:true});
 await page.setViewportSize({width:1280,height:900});await page.goto('/employee/business');
 await page.getByRole('button',{name:'Save & submit business',exact:true}).click();await expect(page.getByText('Business submitted for administrator approval.',{exact:true})).toBeVisible();
 await page.getByRole('link',{name:'Job Opportunities',exact:true}).click();await expect(page.getByRole('heading',{name:'Job Opportunities',exact:true})).toBeVisible();
});

test('all shared modules use the Overview design on desktop and mobile',async({page})=>{
 const {SECTIONS,initialContent}=await import('../../server/src/sections.js');
 const sections=SECTIONS.map(section=>({...section,fields:section.fields.filter(field=>field.key!=='salary')}));
 const content=Object.fromEntries(sections.map(section=>[section.key,initialContent(section)]));
 const long='First paragraph.\n\n'+('Detailed professional contributions and project outcomes. '.repeat(15));
 const value=field=>field.type==='textarea'?long:field.type==='photo'?'':field.type==='url'?'https://example.test/profile':field.type==='email'?'professional@example.test':field.type==='tel'?'+919876543210':field.key==='level'?'Expert':field.key==='years'?'5':field.key==='year'?'2024':field.key==='start'?'2020-01':field.key==='end'?'Present':'Professional '+field.label;
 for(const section of sections)for(const field of section.fields){
  if(field.type==='list'){
   const row=Object.fromEntries(field.fields.map(sub=>[sub.key,value(sub)]));
   row[field.fields[0].key]=section.key==='technical'?'React':section.key==='experience'?'Example Systems':section.key==='education'?'MCA':'Professional entry';
   content[section.key][field.key]=[row,{...row,[field.fields[0].key]:section.key==='technical'?'Python':row[field.fields[0].key]+' II'}];
  }else content[section.key][field.key]=value(field);
 }
 await page.route('**/api/shared-profiles/module-design',route=>route.fulfill({json:{sections,content,summary:{displayName:'Sample Professional',headline:'Technical Lead'}}}));
 for(const section of sections.filter(section=>section.key!=='overview')){
  await page.setViewportSize({width:1366,height:900});await page.goto('/shared-profile/module-design/'+section.key);
  await expect(page.locator('.shared-module-card')).toBeVisible();
  await expect(page.getByRole('heading',{name:section.label,exact:true}).first()).toBeVisible();
  expect(await page.locator('.shared-module-card .ai-profile-row').count()).toBeGreaterThan(0);
  await expect(page.getByRole('button',{name:'Edit',exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const expand=page.locator('.shared-module-card').getByRole('button',{name:/^View full/}).first();
  if(await expand.count()){await expand.click();await expect(page.locator('.shared-module-card').getByRole('button',{name:/^Collapse/}).first()).toHaveAttribute('aria-expanded','true');}
  if(['personal','summary','experience','education','technical'].includes(section.key))await page.screenshot({path:`test-results/shared-module-${section.key}.png`,fullPage:true});
  if(section.key==='technical')await expect(page.locator('.shared-module-entry-header img[src="/vendor/devicon/icons/react.svg"]')).toBeVisible();
  await page.setViewportSize({width:375,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(section.key==='experience')await page.screenshot({path:'test-results/shared-module-experience-mobile.png',fullPage:true});
 }
});

test('resume downloads a multi-page styled PDF without a print dialog',async({page,browser})=>{
 test.setTimeout(90000);
 await login(page);await expect(page).toHaveURL(/personal-summary/);
 const access=await page.request.get('/api/employee/profile/access');const {path}=await access.json();
 const slug=path.split('/').at(-1);
 const anonymous=await browser.newContext();
 try{
  expect((await anonymous.request.get('/api/shared-profiles/'+slug+'/resume.pdf')).status()).toBe(401);
  await page.goto('/employee/personal-summary');await page.getByRole('button',{name:'Edit summary',exact:true}).click();
  const summaryDialog=page.getByRole('dialog');await summaryDialog.getByLabel('Projects Delivered',{exact:true}).fill('1. Hyundai USA\n2. MIEC (Healthcare Product)\n3. Clover\n4. Neptune Navigate\n5. Neptune Radio Player\n6. ATM Trading');
  await summaryDialog.getByRole('button',{name:'Save summary',exact:true}).click();await expect(summaryDialog).not.toBeVisible();
  await page.goto('/employee/personal');await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByLabel('Professional email',{exact:true}).fill('resume@example.test');await page.getByLabel('Phone (optional)',{exact:true}).fill('+91 9876543210');await page.getByLabel('Address',{exact:true}).fill('Business District, Chennai, India');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();await expect(page.getByRole('button',{name:'Edit',exact:true})).toBeVisible();
  await page.goto('/employee/summary');await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByLabel('Professional summary',{exact:true}).fill(('Detailed engineering experience and successful project outcomes. '.repeat(60))+' END OF FULL DESCRIPTION');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();await expect(page.getByRole('button',{name:'Edit',exact:true})).toBeVisible();
  await page.goto(path);
  const pagesBefore=page.context().pages().length;
  const downloadEvent=page.waitForEvent('download',{timeout:60000});
  await page.getByRole('button',{name:'Download Resume',exact:true}).click();
  const download=await downloadEvent;
  expect(download.suggestedFilename()).toMatch(/-Resume\.pdf$/);
  await download.saveAs('test-results/styled-resume.pdf');
  const {readFile}=await import('node:fs/promises');const bytes=await readFile('test-results/styled-resume.pdf');
  expect(bytes.subarray(0,5).toString()).toBe('%PDF-');expect(bytes.length).toBeGreaterThan(10000);
  expect((bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length).toBeGreaterThan(1);
  expect(page.context().pages()).toHaveLength(pagesBefore);
  await page.goto('/employee/personal-summary');await page.getByRole('combobox',{name:'Profile visibility'}).click();await page.getByRole('option',{name:'Public - anyone with the link'}).click();
  await expect(page.getByText('Profile is public. Anyone with the link can view it without signing in.')).toBeVisible();
  const publicPdf=await anonymous.request.get('/api/shared-profiles/'+slug+'/resume.pdf',{timeout:60000});
  expect(publicPdf.status()).toBe(200);expect(publicPdf.headers()['content-type']).toContain('application/pdf');expect(publicPdf.headers()['content-disposition']).toContain('attachment;');
  await page.getByRole('combobox',{name:'Profile visibility'}).click();await page.getByRole('option',{name:'Restricted - granted emails only'}).click();
  await expect(page.getByText('Profile is restricted to people you grant access to.')).toBeVisible();
  expect((await anonymous.request.get('/api/shared-profiles/'+slug+'/resume.pdf')).status()).toBe(401);
 }finally{await anonymous.close();}
});


test('employee navigation shows jobs and business navigation shows vendors',async({page})=>{
 await login(page);await expect(page).toHaveURL(/personal-summary/);
 await expect(page.locator('.desktop-sidebar').getByRole('link',{name:'Job Opportunities',exact:true})).toBeVisible();
 await expect(page.locator('.desktop-sidebar').getByRole('link',{name:'My Business Page',exact:true})).toHaveCount(0);
 await page.goto('/employee/jobs');await expect(page.getByRole('heading',{name:'Job Opportunities',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Logout',exact:true}).click();await expect(page).toHaveURL(/login/);await page.waitForLoadState('networkidle');
 await login(page,'recruiter@browser.test');await expect(page).toHaveURL(/recruiter/);await page.goto('/recruiter/opportunities');
 await expect(page.getByRole('heading',{name:'Companies, Recruiters & Vendors',exact:true})).toBeVisible();
 await page.getByRole('combobox',{name:'Business type',exact:true}).click();await page.getByRole('option',{name:'Project vendors',exact:true}).click();
 await expect(page.getByRole('combobox',{name:'Business type',exact:true})).toContainText('Project vendors');
});

test('business billing keeps checkout disabled before Razorpay activation',async({page})=>{
 const {PLANS}=await import('../../server/src/billing.js');
 await page.route('**/api/billing',route=>route.fulfill({json:{employeeFree:true,checkoutEnabled:false,business:{trial_ends_at:'2027-11-26T00:00:00Z'},plans:PLANS}}));
 await login(page,'recruiter@browser.test');await expect(page).toHaveURL(/recruiter/);await page.goto('/recruiter/billing');
 await expect(page.getByRole('heading',{name:'Employees are always free',exact:true})).toBeVisible();
 const buttons=page.getByRole('button',{name:'Choose annual plan',exact:true});await expect(buttons).toHaveCount(4);
 for(const button of await buttons.all())await expect(button).toBeDisabled();
 await page.screenshot({path:'test-results/business-billing.png',fullPage:true});
});
