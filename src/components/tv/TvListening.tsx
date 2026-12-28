import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { selectDisplayLyrics, usePlaybackStore } from '../../stores/usePlaybackStore';
import { currentTime, lyricCurrentTime, spectrum } from '../../stores/motionSignals';
import { formatTime } from '../../utils/appPlaybackHelpers';
import type { SongResult } from '../../types';
import { extractRepresentativeColors } from '../../utils/colorExtractor';
import { useTvViews } from '../../stores/useTvViews';
import './tvListening.css';

const rainbow = ['#449aff','#2fdfed','#63e997','#f9e44b','#ff9846','#ff575e'];
const aurora = ['#9866ff','#558bff','#3cd8ff','#58ffd0'];
const fallback = ['#327586','#ef9961','#81cfc6'];

// Lift dark swatches enough to keep the spectrum readable on graphite.
function brighten(hex:string) {
    const rgb = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const lift = Math.max(0, 180-Math.max(...rgb));
    return 'rgb('+rgb.map(v=>v+lift).join(',')+')';
}

// Fullscreen TV player alternatives. Timing stays on the shared playback clock.
function Lines() {
    const lines = usePlaybackStore(selectDisplayLyrics)?.lines;
    const [index,setIndex] = useState(-1);
    useEffect(()=>{
        if (!lines?.length) return;
        let previous = -2;
        const update = (time:number)=>{
            let lo=0, hi=lines.length;
            while(lo<hi) {
                const mid=(lo+hi)>>>1;
                if(lines[mid].startTime<=time) lo=mid+1;
                else hi=mid;
            }
            if(previous!==lo-1) { previous=lo-1; setIndex(previous); }
        };
        update(lyricCurrentTime.get());
        return lyricCurrentTime.on('change',update);
    },[lines]);
    if(!lines?.length) return null;
    return <div className="tv-lines">{[-2,-1,0,1,2].map(d=>
        <div key={index+d} data-distance={Math.abs(d)} style={{opacity:[1,.59,.34][Math.abs(d)]}}>{lines[index+d]?.fullText}</div>
    )}</div>;
}

// Tap the existing output without changing its destination or gain.
function Meters({source,colors}:{colors:string[]; source:React.RefObject<AnalyserNode|null>}) {
    const stops = useRef(colors);
    useEffect(()=>{ stops.current=colors; },[colors]);
    const canvas=useRef<HTMLCanvasElement>(null);
    useEffect(()=>{
        const ctx=canvas.current?.getContext('2d');
        if(!ctx) return;
        let node:AnalyserNode|null=null, split:ChannelSplitterNode|undefined;
        let channels:AnalyserNode[]=[];
        const samples=new Float32Array(1024);
        const detach=()=>{
            if(split && node) { try { node.disconnect(split); } catch { /* Graph already released. */ } split.disconnect(); }
            channels=[]; split=undefined;
        };
        const peaks = new Float32Array(72);
        const held = new Float32Array(72);
        let last:string[]|undefined;
        let gradient:CanvasGradient;
        const draw=()=>{
            if(document.hidden) return;
            if(node!==source.current){
                detach(); node=source.current;
                if(node){
                    split=node.context.createChannelSplitter(2);
                    node.connect(split);
                    for(let i=0;i<2;i++){
                        const meter=node.context.createAnalyser();
                        meter.fftSize=samples.length; split.connect(meter,i); channels.push(meter);
                    }
                }
            }
            const bins=spectrum.get();
            if(last!==stops.current){
                last=stops.current;
                gradient=ctx.createLinearGradient(0,0,800,0);
                last.forEach((color,i)=>gradient.addColorStop(i/Math.max(1,last!.length-1),color));
            }
            ctx.clearRect(0,0,800,350);
            ctx.font='bold 21px monospace';
            channels.forEach((meter,i)=>{
                meter.getFloatTimeDomainData(samples);
                let power=0;
                for(const v of samples) power+=v*v;
                const db=bins.length ? 10*Math.log10(power/samples.length) : -Infinity;
                const y=32+i*49;
                ctx.fillStyle='#eee'; ctx.fillText(i?'R':'L',0,y);
                for(let j=0;j<60;j++){
                    ctx.fillStyle=j-60>=db?'#ffffff20':j>=51?'#ff645d':j>=39?'#ffd35c':'#64e7a6';
                    ctx.fillRect(36+j*11,y-17,8,18);
                }
                ctx.fillStyle='#ccc';ctx.fillText(db>-60?Math.round(db)+' dB':'—',710,y);
            });
            // Logarithmic frequency groups, at least one sample per column.
            ctx.fillStyle=gradient;
            const end=Math.min(bins.length,Math.ceil(32000*bins.length/(node?.context.sampleRate||48000)));
            const edge=(j:number)=>Math.floor(4*(Math.pow(1+end/4,j/72)-1));
            for(let j=0;j<72;j++){
                const first=edge(j);
                let level=0;
                for(let k=first;k<Math.max(first+1,edge(j+1)) && k<bins.length;k++) level=Math.max(level,bins[k]);
                const height=level*.86;
                if(height>=peaks[j]) { peaks[j]=height; held[j]=4; }
                else if(held[j]>0) held[j]--;
                else peaks[j]=Math.max(height,peaks[j]-6);
                ctx.fillRect(j*11.1,343,7.6,-Math.max(3,height));
                if(peaks[j]) ctx.fillRect(j*11.1,334-peaks[j],7.6,3);
            }
        };
        const timer=setInterval(draw,50);
        return ()=>{ clearInterval(timer); detach(); };
    },[source]);
    return <canvas width="800" height="350" ref={canvas}/>;
}

export function TvListening({song,cover,hifi,source,duration}:{
    song:SongResult; cover?:string|null; hifi:boolean; source:React.RefObject<AnalyserNode|null>; duration:number;
}){
    const {t}=useTranslation();
    const clock=useRef<HTMLSpanElement>(null);
    const fill=useRef<HTMLDivElement>(null);
    useEffect(()=>{
        const update=()=>{
            if(clock.current) clock.current.textContent=formatTime(currentTime.get());
            if(fill.current) fill.current.style.transform='scaleX('+Math.max(0,Math.min(1,currentTime.get()/(duration||1)))+')';
        };
        update(); const timer=setInterval(update,250); return ()=>clearInterval(timer);
    },[duration]);
    const image=cover||song.album?.coverUrl;
    const palette=useTvViews(s=>s.palette);
    const [swatches,setSwatches]=useState(fallback);
    useEffect(()=>{
        let active=true;
        if(!image) setSwatches(fallback);
        else extractRepresentativeColors(image,5).then(colors=>{
            if(active) setSwatches(colors.length ? colors : fallback);
        }).catch(()=>{ if(active) setSwatches(fallback); });
        return ()=>{active=false;};
    },[image]);
    const colors=palette==='rainbow'?rainbow:palette==='aurora'?aurora:swatches.map(brighten);
    const hasLyrics=usePlaybackStore(s=>!!selectDisplayLyrics(s)?.lines.length);
    return <div className={'tv-listen '+(hifi?'tv-hifi':'tv-soft')}>
        <div className="tv-wash" aria-hidden="true">
            {[0,1,2].map(i=><i key={i} style={{backgroundColor:swatches[i%swatches.length]}}/>)}
        </div>
        <div className="tv-brand"><strong>Folia</strong>{hifi?'HI-FI　 /　'+t(`tvViews.${palette}`):'NOW PLAYING'}</div>
        <div className="tv-jacket">{image?<img key={image} src={image} alt=""/>:'♫'}
            {!hifi && hasLyrics && <><b>{song.name}</b><small>{song.artists?.map(a=>a.name).join(' / ')}　{song.album?.name}</small></>}
        </div>
        {hifi || !hasLyrics ? <div className="tv-deck">

            <b>{song.name}</b><small>{song.artists?.map(a=>a.name).join(' / ')} · {song.album?.name}</small>
            {hifi && <Meters source={source} colors={colors}/>}
            <div className="tv-clock"><span ref={clock}/><div><div ref={fill}/></div>{formatTime(duration)}</div>
        </div> : <Lines/>}
    </div>;
}
