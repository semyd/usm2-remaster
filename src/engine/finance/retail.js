import { facilityType, facilityShape, GROUND_MAP_COLS } from "../ground/map";

// Purchase and suggested retail prices in pence from the DOS till.
const PRODUCTS = {
  Programmes:[134,200], Badges:[67,100], Pens:[100,150], Hats:[300,500], Scarves:[480,800],
  Gloves:[360,600], Balls:[960,1500], "Sports Bags":[1320,2000], Shorts:[960,1500],
  "Soft Drinks":[100,150], Burgers:[134,200], "Hot Dogs":[134,200], Pies:[100,150],
  "Hot Drinks":[100,150], Beer:[134,200], Lager:[134,200], Spirits:[120,180], Meals:[1320,2000]
};
const OUTLETS={
  programmes:["Programmes"],stalls:["Badges","Pens","Hats","Scarves","Gloves"],
  smallShops:["Badges","Pens","Hats","Scarves","Gloves","Balls"],
  largeShops:["Pens","Scarves","Gloves","Balls","Sports Bags","Shorts"],
  burgerBars:["Soft Drinks","Burgers","Hot Dogs"],cafes:["Soft Drinks","Burgers","Hot Dogs","Pies","Hot Drinks"],
  bars:["Beer","Lager","Spirits","Soft Drinks"],restaurants:["Meals"]
};
function outletList(ground) {
  const outlets=[];
  for (const id of Object.keys(OUTLETS)) {
    const type=facilityType(id).typeId;
    const codes=facilityShape(type,0).grid.filter(v=>v!==255).sort((a,b)=>a-b);
    let number=0;
    ground.map.forEach((v,index)=>{
      if (v!==codes[0]) return;
      const row=Math.floor(index/GROUND_MAP_COLS),col=index%GROUND_MAP_COLS;
      const shape=facilityShape(type,0,row);
      const cells=[];
      shape.grid.forEach((c,i)=>{
        if (c!==255) cells.push(index+Math.floor(i/shape.w)*GROUND_MAP_COLS+i%shape.w);
      });
      outlets.push({key:id+"-"+index,id,cells,number:++number,row,col});
    });
  }
  return outlets;
}

function groundMatchdayIncome(ground, attendance, record=false) {
  if (!ground || !ground.facilities || !attendance) return {total:0,lines:[]};
  const lines=[], totals={}, sales={};
  const demand={programmes:.10,stalls:.10,smallShops:.09,largeShops:.12,burgerBars:.09,cafes:.08,bars:.09,restaurants:.07};
  const limits={programmes:.45,stalls:.4,smallShops:.5,largeShops:.65,burgerBars:.35,cafes:.30,bars:.40,restaurants:.25};
  const active={...ground.facilities};
  for (const b of ground.buildings || []) {
    if (b.weeks>0) active[b.facilityId]=Math.max(0,active[b.facilityId]-1);
  }
  for (const {id,key} of outletList(ground)) {
    const products=OUTLETS[id], count=Math.max(1,active[id]);
    const base=attendance*Math.min(demand[id],limits[id]/count)/products.length;
    const order=sales[key]={};
    for (const name of products) {
      const [cost,standard]=PRODUCTS[name];
      const price=ground.prices?.[key]?.[name] ?? standard;
      const sold=Math.round(base*Math.max(0,2-price/standard));
      order[name]=[sold,price];
      totals[id]=(totals[id]||0)+sold*(price-cost);
    }
  }
  if (record) {
    ground.sales ||= [];
    ground.sales.push(sales);
    if (ground.sales.length>40) ground.sales.shift();
  }
  for (const [id,pence] of Object.entries(totals))
    lines.push({id,name:facilityType(id).name,amount:Math.round(pence/100)});
  const parking=Math.round(Math.min(attendance*.35,active.carParks*150)*2);
  if (parking) lines.push({id:"carParks",name:"Car park income",amount:parking});
  return {total:lines.reduce((n,line)=>n+line.amount,0),lines};
}

export { groundMatchdayIncome, PRODUCTS, OUTLETS, outletList };
