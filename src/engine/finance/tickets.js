import { teamById } from "../database";
import { clamp } from "../../core/math";
import { standMode, boxCapacity } from "../ground/construction";
import { STAND_FLAG } from "../ground/map";

// Area prices come from the ticket desk. Demand is estimated separately
// for each area. Season passes reserve a seat at league games only.
// The DOS ticket desk has fifteen prices and one shared school allocation.
const TICKET_DEFAULTS={
  terraces:{League:12,Cup:16,Season:180}, coveredTerraces:{League:14,Cup:18,Season:210},
  seating:{League:16,Cup:21,Season:240}, coveredSeating:{League:18,Cup:24,Season:270},
  boxes:{League:50,Cup:66,Season:750}, school:{League:10}
};

function ticketBook(game) {
  const book=game.ticketPrices ||= {};
  for (const [area,defaults] of Object.entries(TICKET_DEFAULTS)) {
    const row=book[area] ||= {};
    for (const [comp,base] of Object.entries(defaults)) {
      const price=Number(row[comp]);
      row[comp]=Number.isFinite(price) ? clamp(Math.round(price),0,ticketLimit(area,comp)) : base;
    }
  }
  return book;
}

// Only the confirmed single-manager price fields are transferable.
function dosTickets(buffer,source) {
  if (buffer.byteLength!==1347636) throw new Error("Expected an English v1.07 .SVE file");
  const view=new DataView(buffer);
  const read=pos=>view.getUint32(pos,true);
  if (read(1347632)!==0x12345678 || view.getUint16(11,true)!==0x6e65 || view.getUint8(13)!==0)
    throw new Error("Invalid English v1.07 save");
  if (read(648048)!==1 || read(648052)!==0)
    throw new Error("Choose a single-manager DOS career");
  const copy=source ? buffer.slice(0) : null;
  const target=copy && new DataView(copy);
  const result={};
  const areas=["terraces","coveredTerraces","seating","coveredSeating","boxes","school"];
  areas.forEach((area,i)=>{
    const row=result[area]={};
    const columns=area==="school" ? ["League"] : ["League","Cup","Season"];
    columns.forEach((comp,j)=>{
      const offset=648056+(i===5?2355:63+420*i+4*j);
      const value=row[comp]=read(offset);
      const price=source ? source[area]?.[comp] : value;
      const max=ticketLimit(area,comp);
      if (value>max || !Number.isInteger(price) || price<0 || price>max)
        throw new Error("Unsupported ticket value");
      if (target) target.setUint32(offset,price,true);
    });
  });
  return copy || result;
}

function ticketLimit(area,comp) {
  return area==="school" ? 99999 : comp==="Season" ? 9999 : 500;
}

function ticketCapacity(ground) {
  const capacity={terraces:0,coveredTerraces:0,seating:0,coveredSeating:0,boxes:0};
  for (const stand of ground.stands) {
    if (!stand?.cap || stand.flags & STAND_FLAG.BUILDING) continue;
    const covered=stand.flags & STAND_FLAG.COVERED;
    const area=standMode(stand)==="terrace" ? (covered?"coveredTerraces":"terraces") :
      (covered?"coveredSeating":"seating");
    capacity[area]+=stand.cap;
    capacity.boxes+=boxCapacity(stand);
  }
  return capacity;
}

function adjustTickets(game,area,comp,dir) {
  const book=ticketBook(game),capacity=ticketCapacity(game.ground);
  if (!Object.hasOwn(TICKET_DEFAULTS,area) || !Object.hasOwn(TICKET_DEFAULTS[area],comp)) return;
  if (area!=="school" && !capacity[area]) return;
  const step=area==="school" ? 100 : (area==="boxes"?10:1)*(comp==="Season"?10:1);
  book[area][comp]=clamp(book[area][comp]+(dir<0?-step:step),0,ticketLimit(area,comp));
}

function homeGate(game,competition) {
  const f=game.finances, league=competition==="League";
  const prices=game.ticketPrices||{};
  const price=(area,comp)=>clamp(Math.round(prices[area]?.[comp]??TICKET_DEFAULTS[area][comp]),0,ticketLimit(area,comp));
  const capacity=ticketCapacity(game.ground);
  const first=league && !f.seasonTickets;
  if (first) f.seasonTickets={};
  const morale=(game.confidence.fanMorale-75)/500;
  const demand=(league ? .65+teamById(game.teamId).ratingA*.015 : .86)+morale;
  const areas={};
  let attendance=0,receipts=0,passes=0,free=price("school","League");
  for (const [area,cap] of Object.entries(capacity)) {
    if (first) {
      const rate=price(area,"Season");
      const count=rate ? Math.floor(cap*clamp(.15+morale-(rate-TICKET_DEFAULTS[area].Season)*.002,0,.4)) : 0;
      f.seasonTickets[area]=count;
      passes+=count*rate;
    }
    const reserved=league ? Math.min(f.seasonTickets[area]||0,cap) : 0;
    const tickets=area==="boxes" ? 0 : Math.min(free,cap-reserved);
    free-=tickets;
    const rate=price(area,competition);
    const fill=clamp(demand-(rate-TICKET_DEFAULTS[area][competition])*.012,0,1);
    const paying=clamp(Math.round(cap*fill)-reserved-tickets,0,cap-reserved-tickets);
    if (cap) areas[area]={attendance:reserved+tickets+paying,receipts:paying*rate};
    attendance+=reserved+tickets+paying;
    receipts+=paying*rate;
  }
  f.lastAttendance=attendance;
  f.ticketIncome=receipts;
  f.lastTicketPrice=attendance ? Math.round(receipts/attendance) : 0;
  (f.gates ||= []).push({attendance,receipts,competition,areas});
  return {attendance,receipts,passes};
}

export { homeGate, TICKET_DEFAULTS, dosTickets, ticketBook, ticketCapacity,
  adjustTickets };
