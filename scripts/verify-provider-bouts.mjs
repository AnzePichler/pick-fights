import assert from 'node:assert/strict';

// No real database, provider credentials or network access. Model transaction
// rollback and exercise the actual addition, save and approval service functions.
process.env.DATABASE_URL = 'postgresql://fixture@127.0.0.1:1/fixture';
process.env.UFCALENDAR_API_KEY = 'fixture-only';
const startsAt = new Date('2035-01-20T18:00:00.000Z');
const lockAt = new Date('2035-01-20T17:00:00.000Z');
let state, provider, html, providerCalls = 0;
const remote = (n) => ({ id: String(100 + n), status: 'confirmed', ordering: n, is_main: false,
  fighter_a: { id: String(200 + n * 2), name: `Fixture Fighter A${n}` },
  fighter_b: { id: String(201 + n * 2), name: `Fixture Fighter B${n}` }, result: null });
const officialHtml = (card) => `<title>Fixture UFC | UFC</title><div class="c-event-fight-card-broadcaster__time" data-timestamp="${startsAt.getTime()/1000}"></div>` + card.map(fight => `<div class="c-listing-fight"><span class="c-listing-fight__corner-name--red">${fight.fighter_a.name}</span><span class="c-listing-fight__corner-name--blue">${fight.fighter_b.name}</span></div>`).join('');
globalThis.fetch = async (url) => {
  if (String(url) === 'https://api.ufcalendar.com/v1/events/900') { providerCalls++; return Response.json({ data: provider }); }
  if (String(url) === 'https://www.ufc.com/event/fixture-event') return new Response(html);
  throw Error('Unexpected network access: ' + url);
};
const eventWithFights = id => {
  const event = state.events.find(event => event.id === id);
  if (!event) throw Error('Missing event');
  return structuredClone({ ...event, _count: event._count ?? { submissions: 0, fantasyLineups: 0 },
    fights: state.fights.filter(fight => fight.eventId === id).map(fight => ({ ...fight,
      fighterA: state.fighters.find(fighter => fighter.id === fight.fighterAId),
      fighterB: state.fighters.find(fighter => fighter.id === fight.fighterBId),
      result: state.results.find(result => result.fightId === fight.id) ?? null })) });
};
const tx = {
  $executeRaw: async () => 0, $queryRaw: async () => [],
  eventPreparation: {
    findUniqueOrThrow: async ({where}) => { if(where.id !== 'prep') throw Error('Missing preparation'); return structuredClone(state.preparation); },
    update: async ({data}) => Object.assign(state.preparation, structuredClone(data)),
  },
  event: {
    findUniqueOrThrow: async ({where}) => eventWithFights(where.id),
    findFirst: async () => state.events.find(event => event.isActive && event.status !== 'COMPLETED') ?? null,
    update: async ({where,data}) => Object.assign(state.events.find(event => event.id === where.id), structuredClone(data)),
    updateMany: async ({data}) => { for(const event of state.events) if(event.isActive) Object.assign(event, structuredClone(data)); },
  },
  fighter: {
    findMany: async ({where} = {}) => structuredClone(where ? state.fighters.filter(fighter => where.id.in.includes(fighter.id)) : state.fighters),
    create: async ({data}) => { const fighter = { id: `fighter-${state.fighters.length}`, ...data }; state.fighters.push(fighter); return structuredClone(fighter); },
  },
  fight: {
    create: async ({data}) => { if(state.fights.some(fight => fight.providerFightId === data.providerFightId)) throw Error('Unique provider bout'); const fight = { id: `fight-${state.fights.length}`, status: 'ACTIVE', fighterAOdds: null, fighterBOdds: null, ...data }; state.fights.push(fight); return structuredClone(fight); },
    findMany: async ({where}) => structuredClone(state.fights.filter(fight => fight.eventId === where.eventId)),
    updateMany: async ({where,data}) => { for(const fight of state.fights) if(fight.eventId === where.eventId) Object.assign(fight, structuredClone(data)); },
    update: async ({where,data}) => Object.assign(state.fights.find(fight => fight.id === where.id), structuredClone(data)),
  },
  fighterAdminChange: {
    create: async ({data}) => { state.audits.push(structuredClone(data)); },
    findMany: async () => structuredClone(state.audits),
  },
  fightResult: { upsert: async ({where,create,update}) => { const result = state.results.find(result => result.fightId === where.fightId); if(result) Object.assign(result, update); else state.results.push(structuredClone(create)); } },
  fightResultChange: { create: async ({data}) => state.resultAudits.push(structuredClone(data)) },
};
globalThis.prisma = { ...tx, $transaction: async (callback) => { const before = structuredClone(state); try { return await callback(tx); } catch(error) { state = before; throw error; } } };
const { parseEventCard } = await import('../lib/event-card.ts');
const { addProviderBouts, previewProviderBouts } = await import('../lib/add-provider-bouts.ts');
const { approvePreparedEvent } = await import('../lib/approve-event.ts');
const { savePreparedEventDraft } = await import('../lib/preparation-review.ts');
const { assertProviderBout } = await import('../lib/provider-additions.ts');
function reset() {
  provider = { id: '900', title: 'Fixture UFC', org: 'ufc', starts_at: startsAt.toISOString(), status: 'scheduled', card: Array.from({length:7}, (_,i) => remote(i+1)) };
  html = officialHtml(provider.card.slice(0,5));
  const fighters = provider.card.slice(0,5).flatMap(fight => [fight.fighter_a, fight.fighter_b]).map(fighter => ({ id: fighter.id, name: fighter.name, record: '10-0-0' }));
  // Existing profile reuse must preserve details, even if not on this card yet.
  fighters.push({ id:'existing-extra', name: remote(6).fighter_a.name, record:'20-1-0' });
  state = { events: [{ id:'parent', slug:'fixture-parent', status:'COMPLETED', isActive:true }, { id:'draft', slug:'fixture-event', providerEventId:'900', status:'DRAFT', isActive:false, syncEnabled:false, startsAt, lockAt }],
    fights: provider.card.slice(0,5).map((fight,i) => ({ id:`official-${i}`, eventId:'draft', status:'ACTIVE', order:i+1, fighterAId:fight.fighter_a.id, fighterBId:fight.fighter_b.id, providerFightId:fight.id, providerFighterAId:fight.fighter_a.id, providerFighterBId:fight.fighter_b.id, fighterAOdds:-150, fighterBOdds:130 })),
    fighters, results:[], audits:[], resultAudits:[], preparation: { id:'prep', sourceEventId:'parent', draftEventId:'draft', state:'REVIEW', snapshot: { card:parseEventCard(html,'https://www.ufc.com/event/fixture-event'), provider:structuredClone(provider), scrapedAt:new Date().toISOString(), warnings:[] } } };
  // A settled parent bout is required by approval.
  state.fighters.push({id:'parent-a',name:'Parent A'},{id:'parent-b',name:'Parent B'});
  state.fights.push({id:'parent-fight',eventId:'parent',status:'ACTIVE',order:1,fighterAId:'parent-a',fighterBId:'parent-b'});
  state.results.push({fightId:'parent-fight',status:'WINNER',source:'MANUAL'});
}
const additionInput = () => ({preparationId:'prep', version:0, reviewed:true, reason:'Confirmed UFCalendar bouts absent from the UFC page', fights:provider.card.slice(5).map(fight => ({providerFightId:fight.id,fighterA:fight.fighter_a,fighterB:fight.fighter_b}))});
const reviewInput = version => ({ preparationId:'prep', version, reviewed:true, lockAt:lockAt.toISOString(), fights:state.fights.filter(fight => fight.eventId === 'draft').map(fight => ({fightId:fight.id,status:'ACTIVE',providerFightId:fight.providerFightId,swap:false,cancellationReason:'',fighterAOdds:fight.fighterAOdds,fighterBOdds:fight.fighterBOdds})) });
const add = () => addProviderBouts(additionInput(),'fixture-admin');
let checks=0;
async function rejectsUnchanged(action, pattern) { const before = structuredClone(state); await assert.rejects(action,pattern); assert.deepEqual(state,before,'Rejected action must leave all tables unchanged'); checks++; }

reset(); const before = structuredClone(state); const preview = await previewProviderBouts('prep',0); assert.equal(preview.fights.length,2); assert.deepEqual(state,before); checks++;
const callsBefore=providerCalls; assert.equal((await add()).added,2); assert.equal(providerCalls,callsBefore+1,'Confirmation fetches exactly once');
assert.equal(state.preparation.snapshot.providerAdditions.length,2); assert.equal(state.audits.length,2); assert.equal(state.events[1].status,'DRAFT'); assert.equal(state.events[1].syncEnabled,false);
assert.equal(state.fighters.find(fighter=>fighter.id==='existing-extra').record,'20-1-0'); assert.equal(state.fights.find(fight=>fight.providerFightId==='106').fighterAId,'existing-extra');
assert.ok(state.fights.filter(fight=>['106','107'].includes(fight.providerFightId)).every(fight=>fight.fighterAOdds===null&&fight.fighterBOdds===null)); checks++;
await rejectsUnchanged(add,/newer draft/);
await rejectsUnchanged(()=>addProviderBouts({...additionInput(),version:1},'fixture-admin'),/already on/);
await rejectsUnchanged(()=>approvePreparedEvent(reviewInput(1),'fixture-admin'),/both odds/);
let review=reviewInput(1); review.fights.forEach(fight=>{fight.fighterAOdds=-150;fight.fighterBOdds=130;}); await savePreparedEventDraft(review,'fixture-admin');
assert.equal(state.preparation.snapshot.providerAdditions.length,2,'Save preserves addition audit');
await approvePreparedEvent({...review,version:2},'fixture-admin'); assert.equal(state.events[1].status,'OPEN'); assert.equal(state.events[1].syncEnabled,true); assert.equal(state.results.filter(result=>result.source==='UFCALENDAR').length,7); checks++;
await rejectsUnchanged(()=>addProviderBouts({...additionInput(),version:3},'fixture-admin'),/unpublished draft/);

for(const [name,mutate,pattern] of [
 ['cancelled',()=>provider.card[5].status='cancelled',/cancelled/],
 ['opponent changed',()=>provider.card[5].fighter_b.id='99999',/changed/],
 ['corner changed',()=>{const fight=provider.card[5];[fight.fighter_a,fight.fighter_b]=[fight.fighter_b,fight.fighter_a];},/changed/],
 ['same fighter',()=>provider.card[5].fighter_b=provider.card[5].fighter_a,/uncertain/],
 ['duplicate fighter on card',()=>provider.card[5].fighter_a=provider.card[0].fighter_a,/changed|already on/],
 ['ambiguous stored identity',()=>state.fighters.push({id:'ambiguous',name:remote(6).fighter_a.name.toUpperCase()}),/Multiple stored/],
 ['protected result',()=>state.results.push({fightId:'official-0',status:'PENDING',source:'MANUAL'}),/protected/],
 ['saved picks',()=>state.events[1]._count={submissions:1,fantasyLineups:0},/entries/],
 ['saved fantasy',()=>state.events[1]._count={submissions:0,fantasyLineups:1},/entries/],
 ['published event',()=>state.events[1].status='OPEN',/published/],
 ['provider timing',()=>provider.starts_at='2036-01-20T18:00:00.000Z',/date changed/],
 ['wrong parent',()=>state.events[0].isActive=false,/current completed/],
]) { reset(); const input=structuredClone(additionInput()); mutate(); await rejectsUnchanged(()=>addProviderBouts(input,'fixture-admin'),pattern); }
reset(); const duplicate=additionInput(); duplicate.fights.push(duplicate.fights[0]); await rejectsUnchanged(()=>addProviderBouts(duplicate,'fixture-admin'),/already on/);
reset(); const unknown=remote(8); unknown.fighter_a.name='TBA'; assert.throws(()=>assertProviderBout(unknown,{fighterA:unknown.fighter_a,fighterB:unknown.fighter_b}),/uncertain/); checks++;

async function ready() { reset(); await add(); const review=reviewInput(1);review.fights.forEach(fight=>{fight.fighterAOdds=-150;fight.fighterBOdds=130;});return review; }
review=await ready(); html=officialHtml(provider.card); await approvePreparedEvent(review,'fixture-admin'); assert.equal(state.events[1].status,'OPEN','UFC later listing reviewed additions works');checks++;
review=await ready(); const changed=structuredClone(provider.card.slice(0,5));changed[0].fighter_a.name='Unexpected Opponent';html=officialHtml(changed);await rejectsUnchanged(()=>approvePreparedEvent(review,'fixture-admin'),/official card/);
review=await ready(); html=officialHtml(provider.card.slice(0,4));await rejectsUnchanged(()=>approvePreparedEvent(review,'fixture-admin'),/Too small|at least|>=5/);
review=await ready(); provider.card[5].fighter_b.id='99999';await rejectsUnchanged(()=>approvePreparedEvent(review,'fixture-admin'),/changed/);
review=await ready(); provider.card[5].status='cancelled';await rejectsUnchanged(()=>approvePreparedEvent(review,'fixture-admin'),/cancelled/);
review=await ready(); review.fights[5].status='CANCELLED';review.fights[5].cancellationReason='Confirmed withdrawal';review.fights[5].providerFightId=review.fights[0].providerFightId;review.fights[0].providerFightId='';await rejectsUnchanged(()=>approvePreparedEvent(review,'fixture-admin'),/verified provider mapping|mapping|both odds/);
review=await ready(); review.fights[5].swap=true;await rejectsUnchanged(()=>approvePreparedEvent(review,'fixture-admin'),/mapping/);
review=await ready(); review.fights[5].status='CANCELLED';review.fights[5].cancellationReason='Confirmed withdrawal';provider.card[5].status='cancelled';await approvePreparedEvent(review,'fixture-admin');assert.equal(state.resultAudits.length,1);assert.equal(state.results.find(result=>result.fightId===review.fights[5].fightId).source,'MANUAL');checks++;
console.log(`PASS ${checks} provider-bout fixtures: preview, atomic additions, retries, duplicate/identity protections, saved-entry safeguards, odds gate, fresh approval, official card changes and cancellations. No external calls or database writes.`);
