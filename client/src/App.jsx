import React,{createContext,useContext,useState} from 'react';

import {Routes,Route,Link,Navigate,useLocation,useNavigate} from 'react-router-dom';

import {useQuery} from '@tanstack/react-query';

import {Alert,Avatar,Box,Button,Card,Chip,CircularProgress,Dialog,DialogTitle,DialogContent,Drawer,IconButton,Stack,Typography} from '@mui/material';

import {Layers,Menu,Bell,LogOut,Building2,Search,Briefcase,Users,Calendar,Gift,BarChart3,Settings,User,ShieldCheck} from 'lucide-react';

import {LayoutDashboard,UserRound,FileText,Target,BriefcaseBusiness,GraduationCap,Code2,BrainCircuit,Handshake,FolderKanban,Trophy,BadgeCheck,BookOpen,Medal,Wrench,UsersRound,Network,Languages,SlidersHorizontal,Mail} from 'lucide-react';

export const Icons={LayoutDashboard,UserRound,FileText,Target,BriefcaseBusiness,GraduationCap,Code2,BrainCircuit,Handshake,FolderKanban,Trophy,BadgeCheck,BookOpen,Medal,Wrench,UsersRound,Network,Languages,SlidersHorizontal,Mail};

import {api,setCsrf,queryClient} from './api';

import {SECTIONS} from '../../server/src/sections';

import {Landing,InfoPage,AuthPage,Contact} from './Public';

import Employee from './Employee';

import SharedProfile from './Sharing';
import ResumeDocument from './ResumeDocument';

import SharedBusiness,{BusinessDirectory} from './Business';

import Recruiter from './Recruiter';

import Admin from './Admin';

export const AuthContext=createContext(null);

export const useAuth=()=>useContext(AuthContext);

export function Logo(){return <Link className="brand" to="/"><span className="brand-symbol"><Layers size={28}/></span><span>SyncCommit <b>Profiler</b></span></Link>;}

export function Loading(){return <Box sx={{p:6,textAlign:'center'}}><CircularProgress aria-label="Loading"/></Box>;}

export function ErrorMessage({error}){return error?<Alert severity="error" sx={{my:2}}>{error.message||error}</Alert>:null;}

export function Panel({children,title,action}){return <Card sx={{p:{xs:2,md:3},mb:2.5}}>{title&&<Stack direction="row" sx={{justifyContent:"space-between",alignItems:"center",mb:2}}><Typography variant="h6">{title}</Typography>{action}</Stack>}{children}</Card>;}

export const homeFor=data=>data.user?.role==='admin'?'/admin':data.user?.role==='recruiter'?`/recruiter/${data.onboardingComplete?'company':'onboarding'}`:`/employee/${data.onboardingComplete?'personal-summary':'onboarding'}`;

function Gate({role,children}){const auth=useAuth(),location=useLocation();if(!auth.user)return <Navigate to="/login" replace/>;if(auth.user.role!==role&&!(role==='employee'&&auth.hasEmployeeProfile)&&!(role==='recruiter'&&auth.hasBusinessAccount))return <Navigate to={homeFor(auth)} replace/>;if(!(role==='employee'?(auth.employeeOnboardingComplete??auth.onboardingComplete):role==='recruiter'?(auth.businessOnboardingComplete??auth.onboardingComplete):auth.onboardingComplete)&& !location.pathname.endsWith('/onboarding')&&role!=='admin')return <Navigate to={`/${role}/onboarding`} replace/>;return children;}

const recruiterNav=[['company','Company Profile',Building2],['talent-search','Talent Search',Search],['job-requirements','Job Requirements',Briefcase],['pipeline','Candidate Pipeline',Users],['interviews','Interview Process',Calendar],['offers','Selections & Offers',Gift],['reports','Reports',BarChart3],['opportunities','Companies & Vendors',Building2],['billing','Plans & Billing',Gift],['settings','Settings',Settings]];

function Workspace({role,children}){

 const auth=useAuth(),location=useLocation(),navigate=useNavigate();const [open,setOpen]=useState(false),[notifications,setNotifications]=useState(null);

 const nav=role==='employee'?SECTIONS.map(s=>[s.key==='overview'?'personal-summary':s.key,s.label,Icons[s.icon]||User]):role==='recruiter'?recruiterNav:[['','Administration',ShieldCheck]];

 const sidebar=<><div className="sidebar-label">{role==='employee'?'YOUR PROFESSIONAL PROFILE':role==='recruiter'?'BUSINESS WORKSPACE':'PLATFORM ADMINISTRATION'}</div>{role!=='admin'&&<div className="business-workspace-links">{role==='recruiter'&&<Link to="/recruiter/business" onClick={()=>setOpen(false)}><Building2 size={17}/>My Business Page</Link>}{role==='employee'&&auth.hasBusinessAccount&&<Link to="/recruiter/company" onClick={()=>setOpen(false)}><Building2 size={17}/>Business Workspace</Link>}{role==='recruiter'&&auth.hasEmployeeProfile&&<Link to="/employee/personal-summary" onClick={()=>setOpen(false)}><User size={17}/>Employee Workspace</Link>}{role==='employee'&&<Link to="/employee/jobs" onClick={()=>setOpen(false)}><Briefcase size={17}/>Job Opportunities</Link>}</div>}<nav aria-label={`${role} navigation`}>{nav.map(([path,label,Icon])=><Link key={path} to={`/${role}/${path}`} onClick={()=>setOpen(false)} className={location.pathname===`/${role}/${path}`?'active':''}><Icon size={18}/><span>{label}</span></Link>)}</nav><div className="sidebar-foot"><ShieldCheck size={18}/><span>{role==='employee'?'Employee profiles are always free.':'Your profile. Your control.'}</span></div></>;

 return <div className="workspace"><header className="app-header"><Stack direction="row" sx={{gap:1,alignItems:"center"}}><IconButton className="mobile-menu" aria-label="Open navigation" onClick={()=>setOpen(true)}><Menu/></IconButton><Logo/>{role==='recruiter'&&<span className="portal-label">Recruiter Portal</span>}</Stack><Stack direction="row" sx={{gap:1,alignItems:"center"}}><IconButton aria-label="Notifications" onClick={async()=>{try{setNotifications((await api('/notifications')).notifications);}catch(e){setNotifications([{id:0,message:e.message}]);}}}><Bell size={21}/></IconButton><Avatar sx={{width:34,height:34,bgcolor:'primary.main'}}>{auth.user.fullName[0]}</Avatar><Button component={Link} to={role==='admin'?'/admin':`/${role}/settings`} className="account-name">{auth.user.fullName}</Button><IconButton aria-label="Logout" onClick={async()=>{await api('/auth/logout','POST');queryClient.clear();setCsrf('');navigate('/login');window.location.reload();}}><LogOut size={19}/></IconButton></Stack></header><aside className="desktop-sidebar">{sidebar}</aside><Drawer open={open} onClose={()=>setOpen(false)} PaperProps={{sx:{width:270,bgcolor:'#0B234A',color:'#fff'}}}>{sidebar}</Drawer><main className="workspace-content">{children}</main><Dialog open={notifications!==null} onClose={()=>setNotifications(null)} fullWidth><DialogTitle>Notifications</DialogTitle><DialogContent>{notifications?.length?notifications.map(n=><Box key={n.id} sx={{py:2,borderBottom:'1px solid #eee'}}><Typography>{n.message}</Typography>{!n.read_at&&n.id>0&&<Button onClick={async()=>{await api(`/notifications/${n.id}/read`,'PATCH');setNotifications((await api('/notifications')).notifications);}}>Mark as read</Button>}</Box>):<Typography>No notifications yet.</Typography>}</DialogContent></Dialog></div>;

}

export default function App(){const me=useQuery({queryKey:['auth'],queryFn:()=>api('/auth/me')});if(me.isPending)return <Loading/>;if(me.error)return <Box sx={{maxWidth:600,m:'80px auto',p:3}}><Logo/><ErrorMessage error={me.error}/><Button onClick={()=>me.refetch()}>Retry connection</Button></Box>;const auth=me.data;setCsrf(auth.user?.csrf);return <AuthContext.Provider value={auth}><Routes><Route path="/" element={<Landing/>}/>{['login','signup','forgot-password','reset-password','verify-email'].map(path=><Route key={path} path={`/${path}`} element={<AuthPage/>}/>)}<Route path="/contact" element={<Contact/>}/>{['about','privacy','terms'].map(path=><Route key={path} path={`/${path}`} element={<InfoPage type={path}/>}/>)}<Route path="/resume-document" element={<ResumeDocument/>}/><Route path="/business/:id" element={<SharedBusiness/>}/><Route path="/businesses" element={<BusinessDirectory/>}/><Route path="/shared-profile/:slug" element={<SharedProfile/>}/><Route path="/shared-profile/:slug/:module" element={<SharedProfile/>}/><Route path="/employee/:module" element={<Gate role="employee"><Workspace role="employee"><Employee/></Workspace></Gate>}/><Route path="/recruiter/:module" element={<Gate role="recruiter"><Workspace role="recruiter"><Recruiter/></Workspace></Gate>}/><Route path="/admin" element={<Gate role="admin"><Workspace role="admin"><Admin/></Workspace></Gate>}/><Route path="*" element={<Box sx={{p:6}}><Typography variant="h4">Page not found</Typography><Button component={Link} to="/">Return home</Button></Box>}/></Routes></AuthContext.Provider>;}

