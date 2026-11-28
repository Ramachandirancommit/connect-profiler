// Canonical server-side allowlist for the 20 supported sections and their fields.
const field = (key, label, type = 'text', extra = {}) => ({ key, label, type, ...extra });
const group = (key, label, fields) => ({ key, label, type: 'list', fields });
export const SECTIONS = [
 {key:'overview',label:'Overview',icon:'LayoutDashboard',description:'The first impression employers see.',fields:[field('displayName','Full name'),field('headline','Professional headline'),field('location','City / Country'),field('intro','Short introduction','textarea'),field('yearsExperience','Total experience (years)'),field('currentRole','Current role')]},
 {key:'personal',label:'Profile Details',icon:'UserRound',description:'Professional contact and location details.',fields:[field('preferredName','Preferred name'),field('city','City'),field('country','Country'),field('email','Professional email','email'),field('phone','Phone (optional)','tel'),field('website','Portfolio URL','url'),field('photo','Profile photo','photo')]},
 {key:'summary',label:'Professional Summary',icon:'FileText',description:'Highlight your expertise and professional value.',fields:[field('summary','Professional summary','textarea'),field('specialization','Specialization'),field('industries','Industries / domains'),field('uniqueValue','What makes you stand out?','textarea')]},
 {key:'objective',label:'Career Objective',icon:'Target',description:'Share the next step you want to take.',fields:[field('objective','Career objective','textarea'),field('targetRole','Target role'),field('targetDomain','Target domain'),field('futureGoals','Long-term professional goals','textarea')]},
 {key:'experience',label:'Work Experience',icon:'BriefcaseBusiness',description:'Record companies, roles and measurable impact.',fields:[group('jobs','Employment history',[field('company','Company'),field('title','Job title'),field('start','Start (YYYY-MM)'),field('end','End (YYYY-MM or Present)'),field('location','Location'),field('description','Responsibilities & results','textarea')])]},
 {key:'education',label:'Education',icon:'GraduationCap',description:'Degrees, institutions and qualifications.',fields:[group('degrees','Education history',[field('degree','Degree / qualification'),field('institution','Institution'),field('field','Major / specialization'),field('year','Graduation year'),field('grade','Grade / score (optional)')])]},
 {key:'technical',label:'Technical Skills',icon:'Code2',description:'Programming, frontend, backend and databases.',fields:[group('skills','Technical skills',[field('name','Skill'),field('category','Category'),field('level','Proficiency'),field('years','Years used')])]},
 {key:'ai',label:'AI & Emerging Tech',icon:'BrainCircuit',description:'AI engineering, LLM integration and RAG.',fields:[group('skills','AI technologies',[field('name','Technology'),field('experience','How you used it','textarea'),field('level','Proficiency')])]},
 {key:'soft',label:'General Skills',icon:'Handshake',description:'Collaboration, leadership and communication.',fields:[group('skills','Professional skills',[field('name','Skill'),field('example','Evidence / example','textarea')])]},
 {key:'projects',label:'Projects',icon:'FolderKanban',description:'Showcase your best work and outcomes.',fields:[group('projects','Featured projects',[field('name','Project name'),field('role','Your role'),field('stack','Technology stack'),field('summary','Summary & impact','textarea'),field('link','Live demo / repository','url')])]},
 {key:'achievements',label:'Achievements',icon:'Trophy',description:'Quantified business and technical accomplishments.',fields:[group('items','Key achievements',[field('title','Achievement'),field('impact','Result / metric'),field('year','Year')])]},
 {key:'certifications',label:'Certifications',icon:'BadgeCheck',description:'Accredited credentials and verification links.',fields:[group('items','Certificates',[field('name','Certificate'),field('issuer','Issuing organization'),field('date','Issued (YYYY-MM)'),field('url','Credential URL','url')])]},
 {key:'training',label:'Training & Courses',icon:'BookOpen',description:'Courses, bootcamps and professional training.',fields:[group('items','Training records',[field('course','Course / training'),field('provider','Provider'),field('year','Year'),field('notes','What you learned','textarea')])]},
 {key:'awards',label:'Awards',icon:'Medal',description:'Professional recognition and honors.',fields:[group('items','Awards & recognition',[field('name','Award'),field('organization','Organization'),field('year','Year'),field('context','Description','textarea')])]},
 {key:'tools',label:'Tools & Platforms',icon:'Wrench',description:'Developer tools, cloud platforms and environments.',fields:[group('items','Tools & platforms',[field('name','Tool / platform'),field('category','Category'),field('experience','Usage / experience')])]},
 {key:'leadership',label:'Leadership',icon:'UsersRound',description:'Technical leadership and people development.',fields:[field('leadershipSummary','Leadership overview','textarea'),field('teamSize','Largest team size led'),group('items','Leadership highlights',[field('title','Responsibility'),field('outcome','Result / impact','textarea')])]},
 {key:'architecture',label:'System Design',icon:'Network',description:'Architecture choices, tradeoffs and scale.',fields:[group('items','Architecture case studies',[field('system','System / product'),field('architecture','Architecture / pattern'),field('tradeoffs','Design decisions','textarea'),field('scale','Scale / impact')])]},
 {key:'languages',label:'Languages',icon:'Languages',description:'Languages you can use professionally.',fields:[group('items','Spoken languages',[field('language','Language'),field('proficiency','Proficiency')])]},
 {key:'preferences',label:'Job Preferences',icon:'SlidersHorizontal',description:'Recruiter-facing employment preferences.',fields:[field('preferredRoles','Preferred roles'),field('workMode','Work arrangement (remote / hybrid / onsite)'),field('locations','Preferred locations'),field('noticePeriod','Notice period / availability'),field('employmentType','Employment type'),field('salary','Salary expectation (private; do not publish)')]},
 {key:'contact',label:'Contact & Links',icon:'Mail',description:'Make it easy for employers to reach you.',fields:[field('email','Professional email','email'),field('linkedin','LinkedIn profile','url'),field('github','GitHub profile','url'),field('portfolio','Portfolio website','url'),field('message','Contact statement','textarea'),group('links','Other professional links',[field('label','Platform / label'),field('url','URL','url')])]}
];
export const sectionByKey = Object.fromEntries(SECTIONS.map(x => [x.key, x]));
export const initialContent = (section) => Object.fromEntries(section.fields.map(f=>[f.key, f.type==='list'?[]:'']));
export function sanitizeSection(key, input) {
 const section = sectionByKey[key];
 if (!section || !input || typeof input !== 'object' || Array.isArray(input)) return null;
 const out = {};
 for (const f of section.fields) {
   const value = input[f.key];
   if (f.type === 'list') {
     if (value != null && !Array.isArray(value)) return null;
     if ((value?.length ?? 0) > 100) return null;
     out[f.key] = (value || []).map(item => {
       if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
       return Object.fromEntries(f.fields.map(sub=>[sub.key,typeof item[sub.key]==='string'?item[sub.key].slice(0,5000):'']));
     });
     if (out[f.key].some(x=>x===null)) return null;
   } else {
     if(f.type==='photo'){if(value&&!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value))return null;if((value?.length||0)>300000)return null;out[f.key]=value||'';continue;}
     if (value != null && typeof value !== 'string') return null;
     out[f.key] = (value || '').slice(0,5000);
   }
 }
 return out;
}
