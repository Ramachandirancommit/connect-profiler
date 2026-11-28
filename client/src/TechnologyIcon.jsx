import React from 'react';
import {BrainCircuit,Database,Infinity,Layers,Code2,Link,Zap} from 'lucide-react';
import {technologyInfo,localSvgIcons} from './technologyRegistry';
export default function TechnologyIcon({name,size=24}){
 const info=technologyInfo(name),style={width:size,height:size,fontSize:size,color:info.color,flexShrink:0};
 if(localSvgIcons.has(info.slug))return <img className="technology-icon" src={`/vendor/devicon/icons/${info.slug}.svg`} alt="" aria-hidden="true" style={style}/>;
 const special={sql:Database,ai:BrainCircuit,cicd:Infinity,databricks:Layers,langchain:Link,fastapi:Zap};
 const Icon=special[info.slug];
 if(Icon)return <Icon className="technology-icon" aria-hidden="true" style={{...style,color:info.slug==='databricks'?'#f43c42':info.slug==='fastapi'?'#00b6ac':'#713cff'}}/>;
 if(info.className)return <i className={`technology-icon ${info.className}`} aria-hidden="true" style={style}/>;
 return <Code2 className="technology-icon" aria-hidden="true" style={style}/>;
}
