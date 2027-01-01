// The battles of other nations, and everything only they need. Models and land are fetched when such a battle is opened,
// so the game starts as quickly as before.
import {DEM} from './dem.js';
import {STREETS} from './streets.js';
import {fetchModels,filesOf} from './garage.js';
import {TABLES,MORE} from './battles.js';
export const pull=k=>TABLES[k]||{};
const LAND=new Set(MORE.map(m=>m.id)),have={};
// Every model a battle can put on the field: both sides, trucks, wrecks, helpers and aircraft.
function wants(m){const T=m.them,t=k=>TABLES[k][m.id];return filesOf([m.me.kind,m.scout,m.me.bomber,T.bomber,...[T.dive||[]].flat(),m.huntKind,...Object.values(T.mix||{}).flat(),...T.loads||[],...m.column?.cars||[],...(t('props')?.hulks||[]).map(h=>h[0]),...(t('units')||[]).map(u=>u[0]),...t('wing')||[]].filter(Boolean));}
export const need=m=>{const L=wants(m);if(!L.length&&!LAND.has(m.id))return Promise.resolve();return have[m.id]??=Promise.all([fetchModels(L),LAND.has(m.id)&&import(`./land/${m.id}.js`).then(({default:d})=>{DEM[m.id]=d.dem;if(d.streets)STREETS[m.id]=d.streets;})]).catch(e=>{have[m.id]=null;throw e;});};
