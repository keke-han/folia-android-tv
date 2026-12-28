import React from 'react';
import { useTranslation } from 'react-i18next';
import type { GridItem } from '../shared/PolaroidCard';
import { formatTime } from '../../../../utils/appPlaybackHelpers';

// Render just the visible slice, including when the source is a lazy playlist.
export function TvShelf({items,index,list,select}: {
    items: GridItem[]; index: number; list: boolean; select: (i:number)=>void;
}) {
    const { t } = useTranslation();
    const current = items[index];
    if (!current) return null;
    const start = list ? Math.max(0,Math.min(index-3,items.length-7)) : Math.max(0,index-2);
    const end = Math.min(items.length,list ? start+7 : index+3);
    return <div className={'tv-shelf '+(list?'tv-rows':'tv-flow')}>
        <div className="tv-counter">{index+1} / {items.length}</div>
        {Array.from({length:end-start},(_,offset)=>{
            const i = start+offset, item = items[i], d = i-index;
            const track = item.rawTrack;
            return <div key={i} className="tv-record" data-tv-card-current={d===0?'true':undefined}
                onClick={()=>select(i)}
                style={list?undefined:{zIndex:3-Math.abs(d),transform:'translateX('+d*18+'vw) scale('+(1-Math.abs(d)*.21)+') rotateY('+(-Math.sign(d)*32)+'deg)',opacity:1-Math.abs(d)*.29}}>
                {list && <small>{i+1}</small>}
                {item.coverUrl ? <img src={item.coverUrl} alt=""/> : <span>♫</span>}
                {list && <><b>{track?.name ?? item.name}</b><em>{track?.artists?.map(a=>a.name).join(' / ')}</em>
                <small>{track?.durationMs ? formatTime(track.durationMs/1000):''}</small></>}
            </div>;
        })}
        {!list && <div className="tv-caption"><b>{current.rawTrack?.name ?? current.name}</b>
            <div>{current.rawTrack?.artists?.map(a=>a.name).join(' / ')}</div></div>}
        <div className="tv-guide">{t(list?'tvViews.listHint':'tvViews.flowHint')}</div>
    </div>;
}
