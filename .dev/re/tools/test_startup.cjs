const puppeteer = require('puppeteer-core');
const assert = require('node:assert/strict');

(async () => {
  const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',
    args:[...(process.env.URL.startsWith('file:') ? ['--allow-file-access-from-files'] : []),'--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
  try {
    const p = await b.newPage();
    await require('/site/.dev/re/tools/trace_ui.cjs')(p);
    const errors = [];
    p.on('pageerror', e => { errors.push(String(e)); console.error(e); });
    p.setDefaultTimeout(5000);
    await p.setViewport({width:640,height:522});
    await p.goto(process.env.URL, {timeout:45000});
    const shot = async name => {
      await p.screenshot({path:'/out/'+name+'.png',clip:{x:0,y:42,width:640,height:480}});
      console.log(name, await p.evaluate(()=>document.body.dataset.screen));
    };
    const click = selector => p.click(selector);
    const action = key => click('[data-action="'+key+'"]');
    const esc = () => p.keyboard.press('Escape');
    const buttons = () => p.$$eval('.dos-start button', els=>els.map(e=>e.innerText.trim()));
    await click('#hubStart');
    await shot('menu');
    assert.deepEqual(await buttons(), ['Start New Game','Load Old Game']);
    await esc(); await shot('exit'); await action('closeModal');
    await action('continueSave'); await shot('load');
    assert.equal(await p.$eval('[data-action=confirmLoadGame]',e=>e.disabled),true);
    await action('closeModal');
    await click('[data-step=players]'); await shot('players');
    assert.deepEqual(await buttons(),['1','2','3','4','5','6','7','8','OK']);
    await click('[data-count="3"]'); await click('[data-count="1"]');
    await click('[data-step=manager]'); await shot('manager');
    await p.type('#managerNameInput','A Test');
    await p.keyboard.press('Enter'); await shot('team');
    assert.equal(await p.$$eval('[data-team]',e=>e.length),114);
    await click('[data-dir="1"]');
    assert(await p.$eval('.dos-teams',e=>e.scrollTop>0));
    await click('[data-dir="-1"]');
    await click('[data-team="2"]');
    await action('teamEdit');await shot('edit');
    await action('editPlayer');await shot('edit-player');
    const before = await p.$eval('[data-stat="1"]',e=>e.valueAsNumber);
    await click('[aria-label="Increase Tackling"]');
    await action('acceptPlayer');
    await p.$eval('[data-club-field=stadium]',el=>{
      el.value='Test Stadium'; el.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await action('saveTeamEdit');
    await action('teamFree');await shot('files');
    await p.type('#customDataName','Test data');
    await click('[data-op=save]');
    await action('chooseFile');await click('[data-op=load]');
    assert.equal(await p.evaluate(()=>window.USM2Engine.teamById(2).stadium),'Villa Park');
    await action('teamFree');await click('.dos-saves button:last-child');await click('[data-op=load]');
    assert.equal(await p.evaluate(()=>window.USM2Engine.teamById(2).stadium),'Test Stadium');
    await action('teamEdit');await action('editPlayer');
    assert.equal(await p.$eval('[data-stat="1"]',e=>e.valueAsNumber),before+1);
    await esc();await esc();
    await click('[data-step=cash]');await shot('cash');
    assert.equal((await buttons()).length,6);
    await click('[data-amount="1000000"]');await shot('options');
    await click('[data-key=rigging]');
    assert((await buttons()).includes('Rigging Is On'));
    await click('[data-key=rigging]');
    await action('startGame');
    await p.waitForSelector('body[data-screen=ground]');
    await new Promise(resolve=>setTimeout(resolve,1200));
    await shot('ground');
    assert.equal(await p.$$eval('#toolbar button',els=>els.length),24);
    await click('[data-tool="23"]');
    await action('doSave');
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert.equal(saved.teamId,2);
    assert.equal(saved.finances.balance,1000000);
    assert.equal(saved.managerName,'A Test');
    // Simulate two weeks in a copy of the isolated browser save.
    const match = await p.evaluate(raw=>{
      const engine=window.USM2Engine;
      const game=engine.deserializeGame(raw);
      engine.advanceRound(game);engine.advanceRound(game);
      localStorage.setItem('usm2-hd-save',engine.serializeGame(game));
      return game.lastMatch;
    },saved);
    await p.reload({timeout:45000});await click('#hubStart');await action('continueSave');
    await action('selectSave');await action('confirmLoadGame');
    await click('[data-tool="2"]');
    await p.$eval('img[src$="office_newspaper.png"]',img=>img.decode());
    await shot('desk-paper');
    await click('.ob-desk');
    await p.$eval('#screenBg',img=>img.decode());
    assert.match(await p.$eval('#screenBg',el=>el.src),/classic\/news\.png$/);
    const copy=()=>p.$eval('.paper-copy',el=>el.innerText);
    const firstStory=await copy();
    assert.deepEqual(await p.$$eval('.paper-score > span',els=>els.map(el=>el.textContent)),[
      match.homeName+' '+match.homeGoals,match.awayName+' '+match.awayGoals]);
    await shot('sports-page');
    await p.keyboard.press('ArrowRight');assert.notEqual(await copy(),firstStory);
    await p.keyboard.press('ArrowLeft');assert.equal(await copy(),firstStory);
    await click('.sports-page button');
    assert.equal(await p.evaluate(()=>document.body.dataset.screen),'manascr');
    await click('[data-tool="7"]');assert.equal(await copy(),firstStory);await esc();
    assert.equal(await p.evaluate(()=>document.body.dataset.screen),'manascr');
    await p.evaluate(raw=>localStorage.setItem('usm2-hd-save',JSON.stringify(raw)),saved);
    console.log('Desk newspaper, latest result, browsing, Exit and toolbar passed.');
    await p.reload({timeout:45000});await click('#hubStart');await action('continueSave');
    await action('selectSave');await shot('load-selected');
    await action('deleteSavePrompt'); await action('deleteSaveCancel');
    await action('confirmLoadGame');
    assert.equal(await p.evaluate(()=>document.body.dataset.screen),'manascr');
    assert.equal(await p.evaluate(()=>window.USM2Engine.teamById(2).stadium),'Test Stadium');
    await p.reload({timeout:45000});await click('#hubStart');
    await click('[data-step=players]');await click('[data-step=manager]');
    await action('names');await action('useName');
    assert.equal(await p.$eval('#managerNameInput',e=>e.value),'A Test');
    await p.reload({timeout:45000});await click('#hubStart');await action('continueSave');
    await action('selectSave');await action('confirmLoadGame');
    const tool = i => click('[data-tool="'+i+'"]');
    const screen = () => p.evaluate(()=>document.body.dataset.screen);
    // Test the actual return path, without using Main Screen as a reset.
    await esc();assert.equal(await screen(),'ground');
    await tool(1);
    await shot('improvements');
    assert.equal(await p.$$eval('.gi-grid button',els=>els.length),10);
    await action('groundStats');await shot('building-stats');
    await action('closeGroundStats');assert(await p.$('.gi-grid'));
    await click('.gi-stand [data-dir="1"]');
    assert.equal(await p.$eval('.gi-stand button[data-stand]',el=>el.dataset.stand),'1');
    await click('.gi-stand [data-dir="-1"]');
    await click('.gi-info button:enabled');
    await action('groundStand');assert(await p.$('[data-action=cancelGroundConfirm]'));
    await esc();assert(await p.$('.gi-grid'));
    await click('.gi-grid [data-facility=road]');assert(await p.$('[data-action=groundCancelBuild]'));
    await esc();assert(await p.$('.gi-grid'));
    await click('.gi-grid [data-facility=road]');
    await p.mouse.click(180,340,{button:'right'});assert(await p.$('.gi-grid'));
    await click('.gi-grid [data-facility=road]');
    await p.mouse.click(490,475);
    assert(await p.$(".placing"));await esc();await action("groundRemove");
    await action('groundDemolishBuilding');
    await action('cancelGroundConfirm');
    assert(await p.$('[data-action=groundDemolishBuilding]'));
    await tool(1);await action('groundRemove');await action('groundDemolishBuilding');
    await action('confirmGround');assert(await p.$('.gi-grid'));
    await action('groundClosePanel');
    console.log('Construction, demolition cancellation and confirmation passed.');
    console.log('Ground stats, stand switch, confirmation and placement cancellation passed.');

    await tool(8);await shot('transfers');
    const chosen=()=>p.$eval('.transfer-classic-body .selected',e=>e.dataset.player);
    const first=await chosen();
    await action('transferView');assert(await p.$('.player-detail-classic'));await esc();
    await click('[data-action=transferScroll][data-dir="1"]');assert.notEqual(await chosen(),first);
    await click('.transfer-classic-body > :nth-child(4)');
    const target=await chosen();
    await action('transferStatsToggle');assert.equal(await chosen(),target);await shot('transfer-stats');
    await action('transferStatsToggle');
    await action('transferApproach');await action('transferOfferView');
    assert(await p.$('.player-detail-classic'));await esc();assert(await p.$('.offer-classic'));
    await tool(22);assert.equal(await p.$('.modal-backdrop'),null);assert.equal(await chosen(),target);
    await action('transferPrint');assert(await p.$('.transfer-print-classic'));await esc();
    await action('openTransferFilter');
    await click('[data-action=transferFilterPos][data-value=GK]');await action('transferFilterOk');
    assert(await p.$('.transfer-classic-body .selected'));
    await action('transferView');assert(await p.$('.player-detail-classic'));await esc();
    await click('.tcf-exit');assert.equal(await screen(),'manascr');
    await p.hover('.ob-phone');assert.equal(await p.$eval('.office-help',e=>e.textContent),'Telephone');
    await esc();assert.equal(await screen(),'ground');
    for(const i of [13,10,19]) {
      await tool(i);await tool(22);assert.equal(await screen(),'ground');
    }
    await tool(16);await tool(22);assert.equal(await screen(),'benchscr');
    await tool(22);assert.equal(await screen(),'ground');
    await tool(19);await shot('bank');
    await click('[data-book=blue]');assert(await p.$('.bank-transfer-panel'));
    await action('bankTransferAmount');await esc();
    assert.equal(await screen(),'bankscr');assert.equal(await p.$('.bank-transfer-panel'),null);
    await click('[data-book=brown]');await shot('accounts');
    assert.equal(await screen(),'accounts');
    await click('.book-footer [data-period=season]');await shot('season-accounts');
    await action('accountRow');await action('accountEntryClose');
    assert(await p.$('.book-footer [data-period=week]'));
    await click('.book-footer [data-period=week]');await click('.book-footer [data-action=bankscr]');
    assert.equal(await screen(),'bankscr');await tool(22);assert.equal(await screen(),'ground');
    await tool(20);await tool(22);assert.equal(await screen(),'bankscr');
    await esc();assert.equal(await screen(),'ground');
    console.log('Transfer return paths, room exits, bank and accounts passed.');
    await tool(12);await click('.advert-exit-btn');assert.equal(await screen(),'chairscr');
    await shot('chair');await tool(22);assert.equal(await screen(),'ground');
    await tool(2);await click('.ob-fax');await click('[data-target=loanList]');
    const loanChoice = () => p.$eval('.loan-classic-player.selected',el=>el.dataset.player);
    const loanPlayer=await loanChoice();
    await action('loanListView');await esc();assert.equal(await loanChoice(),loanPlayer);
    await action('loanListEnquire');await action('loanEnquiryViewPlayer');await tool(22);
    assert(await p.$('[data-action=loanEnquiryClose]'));await esc();
    assert.equal(await loanChoice(),loanPlayer);
    await esc();assert.equal(await screen(),'manascr');await esc();assert.equal(await screen(),'ground');
    const dateText = () => p.$eval('.dos-date',el=>el.textContent);
    assert.match(await dateText(),/^Sat 17th Aug 1996$/);
    assert.equal(await p.$eval('.dos-club',el=>el.textContent.replace(/\s+/g,' ')),'A - Aston Villa');
    for (const [i,label] of [[1,'Ground Improvements'],[6,'Notice Board'],[7,'Newspaper'],[20,'Look at Accounts'],[23,'Save And Quit Game']]) {
      await p.hover('[data-tool="'+i+'"]');
      const tip=await p.$eval('.hotspot:hover .dos-tip',el=>[el.innerText,el.getBoundingClientRect().right,el.getBoundingClientRect().top]);
      assert.equal(tip[0],label);
      assert(Math.abs(tip[1]-616)<1 && Math.abs(tip[2]-45)<1,JSON.stringify(tip));
      if(i===6) await shot('notice-hover');
    }
    await p.mouse.move(350,300);
    assert.equal(await p.$$eval('.dos-tip',els=>els.filter(e=>e.offsetWidth).length),0);
    for(const exit of [esc,()=>tool(22)]) {
      await tool(1); await exit();
      assert.equal(await screen(),'ground');
      assert.equal(await p.$('.gp-head,.modal-backdrop'),null);
      await tool(5);
      if(exit!==esc) {assert.equal(await screen(),'ground');continue;}
      assert.match(await p.$eval('.fax-letter section',e=>e.textContent),/Business Rates/);
      await exit();
      assert(await p.$(".office-menu"));await exit();
      assert.equal(await screen(),'manascr');
      assert.equal(await p.$('.modal-backdrop'),null);
      await exit();assert.equal(await screen(),'ground');
    }
    console.log('Status, hover help and exit paths passed.');
    await tool(2);
    const officeButtons = () => p.$$eval('.office-menu button',els=>els.map(e=>e.innerText));
    await p.hover('.ob-fax');
    assert.equal(await p.$eval('.office-help',e=>e.textContent),'Fax Machine');
    assert.equal(await p.$eval('.dos-date',e=>getComputedStyle(e).visibility),'hidden');
    await shot('office');
    assert.equal(await p.$(".ob-desk"),null);
    for (const [target,selector] of [['transferList','.transfer-classic'],['loanList','.loan-classic'],['arrangeFriendlies','.friendly-classic'],['approachPlayer','.transfer-classic']]) {
      await click('.ob-fax');await click('[data-target='+target+']');
      assert(await p.$(selector),target);
      await esc();assert.equal(await screen(),'manascr');
    }
    await click('.ob-fax');await shot('fax');
    assert.deepEqual(await officeButtons(),['Transfer List','Loan List','Arrange Friendlies','Approach Player','View Faxes','Exit']);
    await click('[data-target=viewFaxes]');
    assert.match(await p.$eval('.dos-injuries',e=>e.textContent),/No Faxes Received/);
    await action('closeModal');await click('[data-target=exit]');
    await click('.ob-phone');await shot('telephone');
    assert.deepEqual(await officeButtons(),['Rig Match',"Offer 'Bung'",'Place Bet','Answerphone','Exit']);
    await click('[data-target=bet]');assert(await p.$('.bet-classic'));await esc();
    await click('.ob-phone');
    await click('.office-menu [data-modal=phone]');
    await shot('answerphone');
    assert.equal(await p.$eval('.office-popup button',el=>el.innerText),'No Phone Calls Received');
    await action('closeModal');
    await click('.ob-notice');
    assert.equal(await p.$eval('.office-popup button',el=>el.innerText),'No Messages Received');
    await action('closeModal');
    await click('.ob-plant');assert.equal(await p.$('.modal-backdrop'),null);
    const files=['Players','Club','Manager','Misc'];
    for(const [i,name] of files.entries()) {
      await click('.ob-drawer[data-hover=drawer'+i+']');
      await shot('drawer-'+i);
      assert.deepEqual(await p.$$eval('.mfc-tab',els=>els.map(e=>e.innerText)),files);
      assert.equal(await p.$eval('.mfc-tab.active',e=>e.innerText),name);
      await esc();
    }
    await tool(4);
    const tab = name=>click('.dos-roster .mfc-tab[data-modal=file'+name+']');
    const tabsRect = ()=>p.$eval('.dos-roster .mfc-tabs',el=>{
      const {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height];
    });
    const origin=await tabsRect();
    for(const name of ['Club','Manager','Misc','Player','Misc','Manager','Club']) {
      await tab(name);
      assert.deepEqual(await tabsRect(),origin);
      assert(await p.$('.mfc-tab.active[data-modal=file'+name+']'));
    }
    await click('.file-title button');await shot('club-page2');assert(await p.$('.cab-more'));
    await click('.file-title button');assert(await p.$('.cab-results'));
    await action('cabinetSelectTeam');await shot('select-club');
    for(let div=1;div<=4;div++) await click('.cab-picker [data-dir="1"]');
    await click('.cab-picker [data-team="0"]');
    assert.match(await p.$eval('.cab-team',el=>el.textContent),/Altrincham/);
    await click('[data-view=graph]');await shot('club-graph');await esc();
    await click('[data-view=history]');await shot('club-transfers');await click('.cab-transfers footer button');
    assert(await p.$('.cab-results'));
    await tab('Manager');await click('.fileManager footer button');
    assert.equal(await p.$('.modal-backdrop'),null);
    await tool(4);await tab('Misc');await click('.cab-ratings');
    assert.equal(await p.$('.modal-backdrop'),null);
    await tool(4);
    console.log('Cabinet tabs, pages, team choice and return paths passed.');
    for(const view of ['Stats','Apprs','Morale','Wages']) {
      await click('[data-view="'+view+'"]');
      assert(await p.$('[data-view="'+view+'"][aria-pressed=true]'));
      assert(await p.$('.file-body button'));
    }
    await click('.file-body button');
    await click('[data-do=list]');await action('confirmCabPlayerAction');
    await esc();assert.match(await p.$eval('.file-body',el=>el.innerText),/Listed/);
    await click('.file-body button');await click('[data-do=list]');await action('confirmCabPlayerAction');
    await shot('details');
    await click('.mfc-footer .exit');
    await click('.file-options [data-action=closeModal]');
    assert.equal(await screen(),'manascr');
    console.log('Office, fax, telephone, messages, cabinet and player views passed.');
    await tool(13);await click('.ob-firstaid');assert(await p.$('.dos-injuries'));
    await click('.dos-injuries');await click('.ob-door');assert.equal(await screen(),'manascr');
    await tool(14);await shot('tactics');
    for (const mode of ['Attack Posn','Defend Posn','Move','Set Piece']) {
      await click('[data-mode="'+mode+'"]');
      assert(await p.$('.strategy nav [aria-pressed=true]'));
      assert.equal(await p.$('.modal-backdrop'),null);
    }
    await click('.tactic-token[data-slot="3"]');
    assert(await p.$('.tactic-token.selected[data-slot="3"]'));
    await click('.strategy [data-modal=saveTactics]');assert(await p.$('.modal-backdrop'));await esc();
    await click('.strategy [data-action=benchscr]');assert.equal(await screen(),'benchscr');
    await tool(15);await shot('training');
    await click('.team-line:nth-child(2) [data-action=trainingSelect]');
    await click('.team-line:nth-child(2) [data-action=cycleTraining]');
    await click('[data-action=trainingFocusPick][data-value=Fitness]');
    await action('trainingFocusConfirm');
    assert.equal(await p.$eval('.team-line:nth-child(2) button:last-child',e=>e.innerText),'Fitness');
    await action('openTeamTraining');assert(await p.$('.team-training-classic'));await esc();
    await click('.team-actions [data-action=benchscr]');assert.equal(await screen(),'benchscr');
    await tool(16);await shot('selection');
    const order = () => p.$$eval('.team-line button',els=>els.map(e=>[e.dataset.player,e.firstElementChild.textContent]));
    const original = await order();
    await action('teamSelSort');await click('[data-action=teamSortPick][data-value=name]');await action('teamSortConfirm');
    assert.deepEqual(Object.fromEntries(await order()),Object.fromEntries(original));
    await action('teamSelSelect');await action('teamSelView');assert(await p.$('.modal-backdrop'));await esc();
    await action('teamSelSwap');assert(await p.$('#carry-name'));
    const fromId=(await order())[0][0];
    const to=original.slice(0,11).find(([id])=>id!==fromId)[0];
    await click('[data-action=teamSelSelect][data-player="'+to+'"]');
    assert(!await p.$('#carry-name'));
    assert.notDeepEqual(Object.fromEntries(await order()),Object.fromEntries(original));
    await action('classicTeamTalk');assert(await p.$('.modal-backdrop'));
    await click('.ctt-footer-btn[data-action=closeModal]');assert.equal(await screen(),'squad');
    assert.equal(await p.$('.modal-backdrop'),null);
    await click('.team-actions [data-action=benchscr]');assert.equal(await screen(),'benchscr');
    console.log('Changing room, tactics tabs, training focus, sorting, swap and team talk passed.');
    await tool(18);
    await shot('scouts');
    assert(await p.$('[data-action=scoutSearch]:disabled'));
    await action('scoutSelect');await action('scoutSearch');
    await click('.sc-fields [data-key=position]');
    await shot('criteria');
    await esc();assert.equal(await screen(),'scouts');
    assert.equal(await p.$('.sc-fields'),null);
    await action('scoutSearch');await action('scoutRun');
    await shot('scouted');
    await action('scoutView');assert(await p.$('.modal-backdrop'));
    await esc();assert(await p.$('[data-action=scoutWatch]'));
    await action('scoutWatch');await shot('watch');
    await click('.sc-name[data-index="1"]');await action('scoutSearch');
    await click('[data-key=position]');await action('scoutRun');
    assert(await p.$('.sc-watch'));
    await click('section:not(.dim) [data-action=scoutReportDetail]');
    await action('scoutReportPrev');await action('scoutReportClose');
    assert(await p.$('section:not(.dim) .sc-watch'));
    await click('.sc-name[data-index="1"]');await click('section:not(.dim) [data-action=scoutCancel]');
    await action('scoutExit');assert.equal(await screen(),'benchscr');
    await tool(18);await action('scoutSelect');
    assert(await p.$('.sc-watch'));
    assert(await p.$("[data-action=scoutApproach]:disabled"));assert(await p.$("[data-action=scoutView]:disabled"));
    await click('.sc-name[data-index="1"]');await action("scoutSearch");await action("scoutCancel");
    await tool(22);assert.equal(await screen(),'benchscr');
    await tool(18);await esc();assert.equal(await screen(),'benchscr');
    console.log('Scout selection, criteria, view, watch and return paths passed.');
    const expected = 'ground ground manascr tv manascr ground ground ground transfers fixtures chairscr chairscr advertising benchscr tactics training squad physio scouts bankscr accounts matchscr ground ground'.split(' ');
    for (const i of [...Array(21).keys(),22,23,21]) {
      await tool(0);
      if (i===0) await tool(2);
      await tool(i);
      console.log('Toolbar',i,await screen());
      await shot("tool_"+String(i).padStart(2,"0"));
      assert.equal(await screen(),expected[i],'toolbar '+i);
      if ([0,6,7,22].includes(i)) assert.equal(await p.$('.modal-backdrop,.gp-head'),null);
      if (i===1) assert(await p.$('.gp-head'));
      if (i===3) assert.match(await p.$eval('#overlay',e=>e.innerText),/P300/);
      if (i===4) assert(await p.$(".dos-roster"));
      if (i===5) {
        assert(await p.$('[data-tool="5"][aria-disabled=true]'));
        assert.equal(await p.$('[data-action=nextFax]'),null);
      }
      if (i===11) assert(await p.$('.ticket-backdrop'));
      if (i===17) {
        await shot('injuries');
        await click('.dos-injuries');
        assert.equal(await screen(),'benchscr');
      }
      if (i===22) {
        for(const from of [4,8]) {
          await tool(from);await tool(22);assert.equal(await screen(),'manascr');
          await tool(22);assert.equal(await screen(),'ground');
        }
      }
      if (i===23) assert(await p.$('[data-action=doSave]'));
      if ([4,5,11,23].includes(i)) await esc();
    }
    await shot('match');
    assert.deepEqual(errors,[]);
    console.log('Setup, save, reload, history and toolbar checks passed.');
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
