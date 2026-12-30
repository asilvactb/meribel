import {terrain,flag} from './relief.js?v=ski6';
// Itinemap, map 44. Station elevations, independent of opening status.
const stations=[["Orelle",[45.20783,6.54628,888],[45.24606,6.56973,2344]],["Pointe de la Masse",[45.31849,6.53546,1732],[45.29677,6.50954,2787]],["Cime Caron",[45.2805,6.5626,2318],[45.26329,6.56018,3175]],["Orelle-Caron",[45.24636,6.56952,2354],[45.26293,6.55992,3172]],["Mont Vallon",[45.341,6.59047,2114],[45.32874,6.60935,2904]],["Mont de la Chambre",[45.31993,6.55023,2060],[45.31904,6.57857,2835]],["Tyrolienne Val Thorens",[45.45409,6.49876,1222],[45.234,6.67273,1969]],["Plan des Mains",[45.45409,6.49876,1222],[45.234,6.67273,1969]],["Cime Caron (portion cachée)",[45.45409,6.49876,1222],[45.234,6.67273,1969]],["Plattières",[45.37096,6.58068,1690],[45.34361,6.5775,2420]],["Plan de l'Eau",[45.30276,6.54424,1825],[45.28661,6.54952,2513]],["Péclet",[45.29544,6.57621,2241],[45.29169,6.61379,2927]],["Forêt",[45.43091,6.61977,1264],[45.41801,6.61081,1906]],["Sunny Express",[45.31317,6.54441,1877],[45.32417,6.56477,2516]],["Saulire 1",[45.3914,6.56727,1437],[45.38927,6.58803,2071]],["Rosaël",[45.24686,6.57025,2356],[45.26591,6.57533,2987]],["Saulire 2",[45.38927,6.58803,2071],[45.38345,6.61015,2690]],["Bruyères 2",[45.31276,6.55839,2226],[45.31843,6.57876,2838]],["Saulire",[45.3964,6.61947,2075],[45.38353,6.61054,2686]],["Adret",[45.39668,6.57135,1588],[45.38904,6.59299,2187]],["St-Martin Express",[45.37252,6.52909,1798],[45.36471,6.55703,2397]],["Legends",[45.39098,6.56734,1438],[45.38041,6.55427,2015]],["Boismint",[45.29496,6.56138,2080],[45.28142,6.55138,2657]],["Vizelle",[45.39569,6.62016,2081],[45.3826,6.61519,2654]],["Suisses",[45.39041,6.62997,2098],[45.38232,6.61565,2657]],["Bouc Blanc",[45.42255,6.60376,1678],[45.40839,6.61375,2229]],["Marmottes",[45.37883,6.63265,2112],[45.38205,6.61571,2655]],["Tania",[45.4316,6.59771,1349],[45.41725,6.6093,1888]],["Cote Brune",[45.33587,6.58178,2304],[45.31939,6.57999,2840]],["Grand Fond",[45.28064,6.56838,2461],[45.26655,6.58018,2996]],["Pas du Lac 1",[45.37225,6.58025,1688],[45.37992,6.59707,2213]],["Olympic",[45.39071,6.55243,1795],[45.39265,6.53634,2291]],["Plantrey",[45.42028,6.63243,1693],[45.41113,6.61619,2188]],["Olympe 1",[45.45055,6.56576,619],[45.42851,6.55765,1112]],["Roc 1",[45.32257,6.53915,1825],[45.33035,6.55458,2316]],["Tougnète 2",[45.37658,6.56304,1918],[45.3642,6.55804,2406]],["Loze",[45.40248,6.58695,1819],[45.40759,6.60222,2305]],["Chenus",[45.41447,6.63211,1763],[45.40628,6.61408,2241]],["Lac Blanc",[45.29426,6.58224,2286],[45.29661,6.60645,2763]],["Tougnète 1",[45.39069,6.56797,1439],[45.37724,6.56352,1913]],["Praz",[45.43161,6.61927,1262],[45.41643,6.63474,1734]],["Pas du Lac 2",[45.37992,6.59707,2213],[45.38123,6.60963,2683]],["Bouchet",[45.25059,6.58698,2754],[45.25559,6.59995,3220]],["Moraine",[45.28752,6.58357,2351],[45.27291,6.60603,2811]],["Ariondaz",[45.41691,6.6523,1591],[45.39593,6.6573,2044]],["Chapelets",[45.40011,6.66672,1799],[45.38606,6.66172,2248]],["Granges",[45.35384,6.55397,2254],[45.33847,6.57249,2697]],["Dent Burgin",[45.39869,6.58877,1876],[45.38905,6.59845,2313]],["Dou des Lanches",[45.41589,6.60708,1868],[45.40773,6.60288,2305]],["Portette",[45.28648,6.58348,2358],[45.27201,6.59125,2791]],["Peyron",[45.24613,6.57098,2352],[45.25129,6.58769,2783]],["Chanrossa",[45.37854,6.6335,2111],[45.37154,6.645,2542]],["Moutière",[45.29485,6.56243,2081],[45.28261,6.57281,2509]],["Becca",[45.32651,6.55292,2245],[45.33121,6.5709,2667]],["Loze B",[45.41409,6.63172,1772],[45.41061,6.61614,2187]],["Loze A",[45.41402,6.63175,1772],[45.4105,6.61619,2186]],["Roc 2",[45.3342,6.55552,2296],[45.33745,6.57102,2699]],["Aiguille du Fruit",[45.392,6.64208,1835],[45.38422,6.63055,2236]],["Bruyères 1",[45.31226,6.54286,1832],[45.31276,6.55839,2226]],["Roc de Tougne",[45.36383,6.56809,2144],[45.35403,6.56721,2537]],["Stade",[45.32345,6.54179,1855],[45.32606,6.55277,2236]],["Plein Sud",[45.29531,6.57218,2211],[45.3055,6.58856,2584]],["St-Martin 1",[45.37669,6.5047,1426],[45.37322,6.5285,1798]],["Bettex",[45.33932,6.52601,1569],[45.32891,6.54187,1939]],["Signal",[45.40014,6.65374,1891],[45.38552,6.66009,2253]],["Biollay",[45.4064,6.62952,1865],[45.39223,6.62349,2226]],["Chatelet",[45.35728,6.57988,2050],[45.343,6.57874,2409]],["Roc mugnier",[45.39223,6.6435,1832],[45.38566,6.65419,2188]],["Pralong",[45.40463,6.63614,1870],[45.392,6.62426,2225]],["Gros Murger",[45.43136,6.59736,1351],[45.42153,6.60339,1699]],["Doron",[45.31937,6.53519,1727],[45.31932,6.55005,2059]],["Face Nord",[45.27585,6.59892,2679],[45.266,6.59567,3001]],["Verdons",[45.41481,6.63312,1760],[45.39622,6.62031,2077]],["Deux Lacs",[45.29633,6.57127,2193],[45.28212,6.57397,2510]],["Cherferie",[45.38403,6.55382,1955],[45.37415,6.55087,2268]],["Cascades",[45.29508,6.57765,2255],[45.29121,6.59428,2568]],["Golf",[45.4153,6.56551,1421],[45.40517,6.57788,1718]],["Bouquetin",[45.34292,6.58005,2401],[45.33891,6.57314,2698]],["Plan des Mains",[45.34103,6.58899,2117],[45.34206,6.57947,2407]],["Teppes",[45.35424,6.55375,2255],[45.35369,6.56645,2542]],["3 Vallées",[45.30517,6.58624,2546],[45.31221,6.58694,2830]],["Combes 1",[45.37243,6.58013,1688],[45.36839,6.573,1964]],["Pionniers",[45.29535,6.58207,2280],[45.30491,6.58679,2553]],["Grangettes",[45.42169,6.64269,1485],[45.4152,6.63335,1756]],["Altiport",[45.40472,6.57904,1720],[45.39448,6.58828,1988]],["Menuires",[45.32344,6.53893,1818],[45.32013,6.55144,2081]],["3 Vallées",[45.3051,6.58596,2544],[45.31245,6.58173,2806]],["Rhodos",[45.39213,6.56844,1445],[45.39395,6.57563,1702]],["Masse",[45.31014,6.51833,2282],[45.30387,6.52017,2537]],["Pyramides 1",[45.38652,6.65322,2155],[45.37295,6.65286,2406]],["Pyramides 2",[45.38652,6.65313,2155],[45.37295,6.65274,2405]],["Tovets",[45.42347,6.64009,1478],[45.4168,6.63465,1728]],["Jardin Alpin",[45.41481,6.63362,1760],[45.40097,6.62967,1996]],["Mûres Rouges",[45.34957,6.59228,1907],[45.3423,6.59075,2126]],["Sources",[45.40432,6.62638,1892],[45.39561,6.61657,2103]],["Rocher de l'Ombre",[45.40439,6.62634,1892],[45.39564,6.61648,2103]],["Caron",[45.29393,6.56448,2104],[45.28092,6.56266,2313]],["Thorens",[45.27252,6.59166,2789],[45.26586,6.59531,2997]],["Olympe 2",[45.42827,6.55764,1115],[45.40804,6.5609,1321]],["Tortollet",[45.32569,6.53074,1662],[45.3261,6.54023,1868]],["RHODOS",[45.39395,6.57563,1702],[45.39632,6.58518,1906]],["Arpasson",[45.38193,6.56321,1810],[45.38034,6.55479,2011]],["Morel",[45.40257,6.56999,1540],[45.40246,6.57757,1741]],["Combes 2",[45.36839,6.573,1964],[45.36552,6.56792,2165]],["Granges",[45.4072,6.66067,1727],[45.39934,6.65604,1922]],["Cairn",[45.29442,6.56497,2104],[45.29858,6.57756,2290]],["Stade Tania",[45.42196,6.60396,1685],[45.41644,6.60734,1868]],["Epicéa",[45.42021,6.63162,1693],[45.4173,6.62465,1876]],["Belvédère",[45.41674,6.65379,1596],[45.40786,6.6564,1773]],["Grandes Combes",[45.41485,6.64654,1504],[45.41793,6.63761,1678]],["Bellecôte",[45.41356,6.63378,1778],[45.4034,6.63178,1941]],["Plateaux 1",[45.28024,6.57279,2482],[45.27637,6.57962,2645]],["Plateaux 2",[45.28026,6.57282,2482],[45.27642,6.57968,2645]],["Reberty",[45.31852,6.5356,1732],[45.31371,6.54381,1879]],["Roc Merlet",[45.37231,6.65131,2402],[45.37115,6.64514,2541]],["Aigle",[45.37265,6.58107,1688],[45.37328,6.58641,1810]],["Olympe 2",[45.40804,6.5609,1321],[45.39451,6.56555,1443]],["Cospillot",[45.4117,6.64006,1749],[45.40458,6.63678,1870]],["Altiport",[45.40387,6.63715,1872],[45.39789,6.63285,1983]],["Chalets",[45.37414,6.58013,1673],[45.37392,6.57316,1783]],["Croisette",[45.31947,6.53503,1726],[45.32193,6.5378,1814]],["Inuits",[45.40473,6.57854,1720],[45.40107,6.58249,1802]],["Preyerand",[45.32706,6.53506,1758],[45.3254,6.53946,1827]],["Petite Bosse",[45.40076,6.65338,1892],[45.39821,6.64939,1958]],["Caves",[45.3839,6.55304,1961],[45.37955,6.5539,2022]],["Côtes",[45.3956,6.57512,1659],[45.39387,6.57696,1715]],["TK Village",[45.37946,6.50488,1388],[45.37726,6.50596,1443]]];
// Local OpenSkiData geometry. Draw independently of raster tile availability.
const colors={novice:'#168052',easy:'#075ecc',intermediate:'#d32739',advanced:'#191b27',expert:'#191b27'};
export function drawSlopes(map,data){
 const L=window.L;
 map.once('showgps',()=>terrain(map));
 const pane=map.createPane('resort');
 pane.style.zIndex=350;
 const renderer=L.canvas({pane:'resort',padding:.35}).addTo(map);
 const labels=L.layerGroup().addTo(map);
 const decoded=[];
 for(const [name,grade,points] of data){
  if(grade!=='lift'&&!colors[grade])continue;
  const path=[];
  let x=0,y=0;
  for(let i=0;i<points.length;i+=2){
   y+=points[i];x+=points[i+1];path.push([y/1e5,x/1e5]);
  }
  decoded.push({name,grade,path,bounds:L.latLngBounds(path),lift:grade==='lift'});
 }
 const strokes=[];
 function line(d,color,width,dashArray){
  const stroke=L.polyline(d.path,{renderer,pane:'resort',interactive:false,weight:width,color,opacity:1,dashArray,smoothFactor:.6}).addTo(map);
  strokes.push([stroke,width]);
 }
 for(const d of decoded)if(!d.lift)line(d,'#fff',6);
 for(const d of decoded)if(!d.lift)line(d,colors[d.grade],3.4);
 for(const d of decoded)if(d.lift)line(d,'#535866',1.45,'5 5');
 let previous=0,people=[];
 function refresh(){
  labels.clearLayers();
  const z=map.getZoom(),size=map.getSize();
  if(previous!==z){
   previous=z;
   const factor=z<12?.36:z===12?.55:z===13?.78:z>15?1.5:1;
   for(const [stroke,width] of strokes)stroke.setStyle({weight:width*factor});
  }
  if(z<12&&!map.routeHeights?.length||!size.x)return;
  const used=people.map(ll=>{
   const pt=map.latLngToContainerPoint(ll);return {x:pt.x,y:pt.y-30,width:106,rider:true};
  }),seen=new Set(),bounds=map.getBounds();
  const targets=map.routeHeights||[];
  let count=0;
  for(const [name,base,top] of [...targets,...stations]){
   const important=targets.some(t=>t[0]===name);
   if(targets.length&&!important)continue;
   if(!important&&z<14&&top[2]-base[2]<400)continue;
   for(const [pos,high] of [[top,true],[base,false]]){
    const pt=map.latLngToContainerPoint(pos),width=112;
    const x=pt.x,y=pt.y+(important?44:-27);
    if(x<62||x>size.x-62||y<(targets.length?165:100)||y>size.y-200||x<118&&y<200)continue;
    if(used.some(p=>Math.abs(p.y-y)<(important?57:65)&&Math.abs(p.x-x)<(width+p.width)/2+4))continue;
    const badge=flag(name,pos[2],high);if(important)badge.classList.add('under');
    const icon=L.divIcon({html:badge,className:'elevation-pin',iconSize:[width,48],iconAnchor:[width/2,important?-18:52]});
    L.marker(pos,{icon,interactive:false,keyboard:false,pane:'resort'}).addTo(labels);
    used.push({x,y,width,rider:true});count++;
   }
   if(count>=(z<14?3:6))break;
  }
  const limit=Math.ceil(size.x*size.y/(z<14?38000:20500));
  const visible=decoded.filter(d=>d.name&&bounds.intersects(d.bounds));
  visible.sort((a,b)=>a.lift-b.lift||b.path.length-a.path.length);
  for(const d of visible){
   if(seen.size>=limit)break;
   if(seen.has(d.name)||d.lift&&z<15)continue;
   const width=d.name.length*6.5+14;
   const pts=d.path.map(pt=>map.latLngToContainerPoint(pt)).filter(pt=>pt.x>width/2+6&&pt.x<size.x-width/2-6&&pt.y>85&&pt.y<size.y-158&&!(pt.x<width/2+68&&pt.y<183));
   if(!pts.length)continue;
   for(const fraction of [.5,.2,.8]){
    const pt=pts[Math.floor(pts.length*fraction)];
    if(used.some(p=>Math.abs(p.y-pt.y)<(p.rider?54:z<14?60:42)&&Math.abs(p.x-pt.x)<(width+p.width)/2+12))continue;
    const tag=document.createElement('span');
    tag.textContent=d.name;tag.style.color=({novice:'#006235',easy:'#064995',intermediate:'#a41529'})[d.grade]||'#222c39';
    const icon=L.divIcon({html:tag,className:'run-name',iconSize:[width,20],iconAnchor:[width/2,10]});
    L.marker(map.containerPointToLatLng(pt),{icon,interactive:false,keyboard:false,pane:'resort'}).addTo(labels);
    used.push({x:pt.x,y:pt.y,width});seen.add(d.name);break;
   }
  }
 }
 map.on('riderschange',e=>{
  if(JSON.stringify(people)===JSON.stringify(e.points))return;
  people=e.points;refresh();
 });
 map.on('moveend resize routechange',refresh);refresh();
 map.attributionControl.addAttribution('<a href="https://openskimap.org/">OpenSkiData</a>');
}
