import React from 'react';
import {Box,MenuItem,TextField} from '@mui/material';
import {profileAvailability} from './profileAvailability';

function AvailabilityValue({available}){
 return <Box component="span" sx={{display:'inline-flex',alignItems:'center',gap:1,borderRadius:5,px:1.5,py:.5,bgcolor:available?'#def7e5':'#ffe6e6',color:available?'#107d32':'#b42b32',fontWeight:650,fontSize:14}}><Box component="span" sx={{width:9,height:9,borderRadius:'50%',bgcolor:'currentColor'}}/>{available?'Available':'Not available'}</Box>;
}

export default function AvailabilitySelect({value,onChange}){
 const status=profileAvailability(value);
 const selected=status.color==='success'?'Available':status.color==='error'?'Not available':'';
 return <TextField select label="Availability" value={selected} onChange={event=>onChange(event.target.value)} helperText="Shown on your shared profile: green for available, red for not available." slotProps={{select:{displayEmpty:true,renderValue:choice=>choice?<AvailabilityValue available={choice==='Available'}/>:<Box component="span" sx={{color:'text.secondary'}}>Select availability</Box>},inputLabel:{shrink:true}}}><MenuItem value="" disabled>Select availability</MenuItem><MenuItem value="Available"><AvailabilityValue available/></MenuItem><MenuItem value="Not available"><AvailabilityValue available={false}/></MenuItem></TextField>;
}
