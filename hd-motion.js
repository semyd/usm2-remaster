// HD scenery uses a 1024 × 699 reference frame beginning below the toolbar.
// Coordinates include the 42-unit top margin of the reference capture.
(() => {
  "use strict";
  const overlay = document.getElementById("overlay");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const eligible = "html.open-art[data-mode=hd]";
  let current = null;

  // Clip moving surfaces from the installed illustration at its native resolution.
  function surface(room, outline) {
    return '<clipPath id="motion-cut"><path d="'+outline+'"/></clipPath>'+
      '<image href="assets/hd/openusm/'+room+'.webp" x="0" y="111" width="1024" height="699" preserveAspectRatio="none" clip-path="url(#motion-cut)"/>';
  }
  function lift(room, outline, dx, dy, angle=0) {
    return '<g class="hd-lift" style="--lift:translate('+dx+'px,'+dy+'px) rotate('+angle+'deg)">'+
      '<path d="'+outline+'" fill="#130d09" opacity=".8"/>'+surface(room,outline)+'</g>';
  }
  function drawer(index) {
    const edges = [[341,342],[399,398],[461,459],[525,520],[601,590]];
    const [a,b]=edges[index], [c,d]=edges[index+1];
    const face='M657 '+a+'L719 '+b+'V'+d+'L657 '+c+'Z';
    return '<clipPath id="motion-slot"><path d="M630 '+a+'L719 '+b+'V'+(d+13)+'L630 '+(c+13)+'Z"/></clipPath>'+
      '<g clip-path="url(#motion-slot)"><path d="'+face+'" fill="#121414"/>'+
      '<g class="hd-lift" style="--lift:translate(-23px,12px)">'+
      '<path d="M719 '+b+'l23 -12v'+(d-b)+'l-23 12Z" fill="#30302b" stroke="#181a19"/>'+
      '<path d="M657 '+a+'l23 -12 62 '+(b-a)+' -23 12Z" fill="#171c1e"/>'+
      '<path d="M660 '+a+'l6 -6 15 0 3 -3 13 0 2 3 26 0 -7 6Z" fill="#cab383"/>'+
      surface("manager",face)+'</g></g>';
  }
  function shine(outline) {
    return '<clipPath id="motion-glass"><path d="'+outline+'"/></clipPath>'+
      '<g clip-path="url(#motion-glass)"><path d="'+outline+'" fill="#ffe39b" opacity=".1"/>'+
      '<path class="hd-shine" d="'+outline+'" fill="url(#motion-light)"/></g>';
  }
  function tv(outline) {
    return '<path d="'+outline+'" fill="#68d5ff" opacity=".22" stroke="#a4ebff" stroke-width="2"/>'+shine(outline);
  }
  function paper(x,y,angle) {
    return '<g transform="translate('+x+' '+y+') rotate('+angle+')"><g class="hd-lift" style="--lift:translate(0,-12px)">'+
      '<path fill="#fff5dc" d="M0 0H82V94H0Z"/><path fill="#86253a" d="M8 9H74V17H8Z"/>'+
      '<path stroke="#76736a" stroke-width="3" d="M9 29H54M9 39H73M9 49H73M9 59H62M9 69H71M9 80H42"/></g></g>';
  }
  function talk(x,y) {
    return '<g transform="translate('+x+' '+y+')"><g class="hd-pop">'+
      '<path d="M0 0h62q8 0 8 8v22q0 8-8 8H18L0 51l4-13q-9 0-9-8V8Q-5 0 0 0Z" fill="#091e35" stroke="#dfbe7c" stroke-width="2"/>'+
      [14,32,50].map((cx,i)=>'<circle class="hd-dot" style="animation-delay:'+i*120+'ms" cx="'+cx+'" cy="19" r="4" fill="#fff3cd"/>').join("")+'</g></g>';
  }
  function ledger(i) {
    const x=[106,256,468,638][i], color=["#8e2533","#236449","#764332","#154f81"][i];
    return '<g transform="translate('+x+' 491)"><g class="hd-pop">'+
      '<path d="M0 0l100 -16 37 26 -101 20Z" fill="'+color+'" stroke="#daaf69" stroke-width="2"/>'+
      '<path d="M36 30l101 -20v10L36 40Z" fill="#f3e3bb"/><path d="M0 0l36 30v10L0 9Z" fill="#331b16"/>'+
      '<path d="M20 2l74 -12 22 17 -74 14Z" fill="none" stroke="#e8c77d"/></g></g>';
  }
  function scene(key) {
    if (/^drawer[0-3]$/.test(key)) return drawer(Number(key.at(-1)));
    switch (key) {
      case "notice": return lift("manager","M160 272L205 271 206 345 160 345Z",4,-4,-7);
      case "fax": return '<clipPath id="motion-feed"><path d="M55 553H185V440H55Z"/></clipPath><g clip-path="url(#motion-feed)"><g class="hd-feed">'+paper(79,471,-4)+'</g></g>';
      case "phone": return '<g class="hd-ring">'+surface("manager","M114 653L121 628 143 614 194 616 230 628 258 644 261 670 229 675 193 673 161 684Z")+'</g>'+
        '<path class="hd-wave" d="M124 611q-14 3-18 17m14-28q-21 4-26 23m137-7q13 4 18 15m-13-26q17 5 24 20" fill="none" stroke="#ffedb5" stroke-width="3" stroke-linecap="round"/>';
      case "tv": return tv("M810 357L906 350 907 450 810 451Z");
      case "plant": return lift("manager","M615 303L613 279 630 267 650 248 682 260 702 274 695 296 671 308 646 307Z",4,0,6);
      case "desk": return paper(43,682,-8);
      case "sheet1": return lift("locker-room","M335 200L392 205 392 306 335 302Z",5,-4,4);
      case "sheet2": return lift("locker-room","M335 324L392 326 392 422 335 422Z",5,-4,-4);
      case "sheet3": return lift("locker-room","M593 311L637 315 637 400 593 397Z",-4,-4,-4);
      case "benchTv": return tv("M611 191L694 181 696 249 612 257Z");
      case "tacticsboard": return '<path class="hd-route" d="M432 362L463 298 515 330 551 284" fill="none" stroke="#922433" stroke-width="4" stroke-linecap="round"/>'+
        '<path d="M537 286l17 -7 -2 17Z" fill="#922433"/><circle class="hd-ball" cx="432" cy="362" r="6" fill="white" stroke="#112f48" stroke-width="3"/>';
      case "kitbag": return lift("locker-room","M416 479L430 430 449 430 452 423 468 423 471 430 481 432 474 486Z",0,-9,4);
      case "clipboard": return lift("locker-room","M85 731L217 690 265 714 119 774Z",6,-14,3);
      case "locker": return lift("locker-room","M201 319L243 321 242 485 202 486Z",-16,0);
      case "aid": return '<g transform="translate(48 347)"><path class="hd-pop" d="M-5-16H5V-5H16V5H5V16H-5V5H-16V-5H-5Z" fill="#248647" stroke="white" stroke-width="2"/></g>';
      case "door": return shine("M839 228L1013 178V566L839 538Z");
      case "shirt": return shine("M30 170L71 142 103 151 130 208 112 214 112 283 47 274 49 213 25 206Z");
      case "cabinet": return shine("M941 145L1013 142 1007 218 990 224 996 245 959 245 967 223 948 209Z");
      case "chairman": return talk(593,274);
      case "banker": return talk(569,225);
      case "tickets": return paper(261,539,10);
      case "paper": return lift("chairman","M144 595L276 581 367 631 216 652Z",0,-10,-3);
      case "glass": return shine("M836 545L961 541 963 583 834 576Z");
      case "red": case "green": case "brown": case "blue": return ledger(["red","green","brown","blue"].indexOf(key));
      default: return "";
    }
  }

  function clear() {
    if (!current) return;
    current.remove();
    current = null;
  }
  function enter(event) {
    if (event.type === "focusin" && !event.target.matches(":focus-visible")) return;
    const spot = event.target.closest(".office-spot[data-hover]");
    if (!spot || !root.matches(eligible) || reduced.matches || spot.contains(event.relatedTarget)) return;
    const art = scene(spot.dataset.hover);
    if (!art) return;
    clear();
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("class","hd-motion");
    svg.setAttribute("viewBox","0 42 1024 768");
    svg.setAttribute("aria-hidden","true");
    svg.innerHTML = '<defs><linearGradient id="motion-light" x2="1" y2=".3"><stop stop-color="#fff5cb" stop-opacity="0"/><stop offset=".5" stop-color="#fff9db" stop-opacity=".85"/><stop offset="1" stop-color="#fff5cb" stop-opacity="0"/></linearGradient></defs>'+art;
    spot.parentNode.append(svg);
    current = svg;
  }
  function leave(event) {
    const spot = event.target.closest(".office-spot");
    if (!spot || !current || spot.contains(event.relatedTarget)) return;
    const outgoing = current;
    // Reverse the travel already made, including a partially opened drawer.
    const motions = outgoing.getAnimations({subtree:true}).filter(animation =>
      ["hd-lift","hd-feed","hd-pop"].includes(animation.animationName));
    if (!motions.length) return clear();
    for (const motion of motions) {
      motion.playbackRate = -2;
      if (motion.currentTime > 0) motion.play();
      else motion.cancel();
    }
    Promise.allSettled(motions.filter(m => m.playState !== "idle").map(motion => motion.finished)).then(() => {
      if (current === outgoing) clear();
    });
  }
  overlay.addEventListener("mouseover",enter);
  overlay.addEventListener("mouseout",leave);
  overlay.addEventListener("focusin",enter);
  overlay.addEventListener("focusout",leave);
  document.getElementById("hub").addEventListener("menuopen",clear);
  reduced.addEventListener("change",clear);
})();
