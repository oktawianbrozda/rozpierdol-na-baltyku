import config from '../data/online-config.js'
export const firebaseEnabled=config.enabled&&!!config.firebase.databaseURL&&!!config.firebase.apiKey
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const makeCode=()=>String(100000+random()%900000)
const failText='Nie udało się połączyć. Sprawdź internet i kod pokoju lub spróbuj innej sieci.'
// Cumulative ACK + bounded, ordered retransmission after a mobile connection wakes up.
// Each Firebase mailbox contains only the latest unacknowledged packet.
export function connect(code,hooks){
 const guest=!!code
 let received=0,sent=0,stopped=false,up=false,last=Date.now(),out=[],transport
 function emit(){if(!stopped)transport?.write({ack:received,...out[0]})}
 function state(on){if(!stopped&&up!==on){up=on;hooks.status(on)}}
 function receive(p){
   if(stopped||!p||!Number.isSafeInteger(p.ack))return
   if(p.bye){hooks.error('Przeciwnik opuścił pokój.');return}
   const fresh=!up;last=Date.now();state(true)
   const acked=out.length&&p.ack===out[0].seq
   if(acked)out.shift()
   if(p.seq===received+1&&typeof p.body?.type==='string'){
     received++;hooks.data(p.body)
   }
   if(fresh||acked||p.seq)emit()
 }
 function fail(msg=failText){if(!stopped)hooks.error(msg)}
 const api={receive,fail,state,ready:n=>{if(!stopped){hooks.room(n);emit()}},dead:()=>stopped}
 transport=firebaseEnabled?firebaseTransport(code,api):peerTransport(code,api)
 function pulse(){
   if(Date.now()-last>12500&&up){state(false);transport.retry()}
   if(!up)transport.retry()
   emit()
 }
 const interval=setInterval(pulse,4000)
 function wake(){if(!document.hidden)pulse()}
 document.addEventListener('visibilitychange',wake);window.addEventListener('online',wake)
 return {send(body){if(stopped)return;out.push({seq:++sent,body});if(out.length===1)emit()},
 close(){if(stopped)return;stopped=true;clearInterval(interval)
 document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake)
 transport.close()}}
}
function peerTransport(code,api){
 const guest=!!code,guestId='rnb-g-'+random()+'-'+random()
 let peer,link,partner,opening=false,since=Date.now(),attempts=0,ever=false
 const hostId=()=>'rnb-pl-v1-'+code
 function bind(c){
  if(!c)return
  c.on('error',()=>{if(link===c){link=null;api.state(false)}})
  c.on('open',()=>{
    if(api.dead()||(!guest&&partner&&partner!==c.peer)||guest&&link!==c){c.send({full:true});setTimeout(()=>c.close(),300);return}
    const old=link;link=c;partner=c.peer;ever=true
    if(old&&old!==c)old.close()
    c.send({ack:0})
  })
  c.on('data',p=>{if(link!==c)return;if(p?.full)api.fail('Pokój jest pełny.');else api.receive(p)})
  c.on('close',()=>{if(link===c){link=null;api.state(false)}})
 }
 function dial(){since=Date.now();link=peer.connect(hostId(),{reliable:true,serialization:'json'});bind(link)}
 function boot(){
   if(api.dead()||opening)return
   opening=true
   if(!code)code=makeCode()
   const p=peer=new window.Peer(guest?guestId:hostId(),{debug:0,...config.peerOptions})
   p.on('open',()=>{if(peer!==p||api.dead())return;opening=false;api.ready(code);if(guest&&!link?.open)dial()})
   p.on('connection',c=>{if(guest)c.close();else bind(c)})
   p.on('error',e=>{
    if(p!==peer||api.dead())return
    opening=false
    if(e.type==='unavailable-id'&&!guest&&!partner&&attempts++<4){p.destroy();code='';boot();return}
    if(!ever)api.fail(e.type==='peer-unavailable'?'Nie znaleziono pokoju. Sprawdź kod.':failText)
   })
 }
 import('./peerjs.min.js').then(boot).catch(()=>api.fail())
 const timeout=setTimeout(()=>{if(!ever&&(guest||!peer?.open))api.fail()},20000)
 return {write:p=>{if(link?.open)link.send(p)},retry(){
   if(!peer||opening)return
   if(peer.destroyed)boot()
   else if(peer.disconnected){try{peer.reconnect()}catch{}}
   else if(guest&&peer.open&&(!link||Date.now()-since>12000)){link?.close();dial()}
 },close(){clearTimeout(timeout);if(link?.open)link.send({bye:true,ack:0});setTimeout(()=>peer?.destroy(),180)}}
}
function firebaseTransport(code,api){
 let send,cleanup,closed=false
 const guest=!!code
 const start=async()=>{
  const sdk=name=>import('https://www.gstatic.com/firebasejs/11.10.0/firebase-'+name+'.js')
  const [core,A,D]=await Promise.all(['app','auth','database'].map(sdk))
  if(closed)return
  const app=core.initializeApp(config.firebase,'rnb'+random())
  const auth=A.initializeAuth(app,{persistence:A.inMemoryPersistence}),db=D.getDatabase(app)
  const unsub=[]
  cleanup=()=>{unsub.forEach(off=>off());core.deleteApp(app).catch(()=>{})}
  if(config.emulator&&location.hostname==='127.0.0.1'){
    A.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
    D.connectDatabaseEmulator(db,'127.0.0.1',19001)
  }
  const uid=(await A.signInAnonymously(auth)).user.uid
  if(closed)return
  const ref=path=>D.ref(db,'rooms/'+code+path)
  if(guest)await D.set(ref('/guest'),uid)
  else{
   for(let i=0;i<5;i++){
    code=makeCode()
    try{await D.set(ref(''),{host:uid,created:D.serverTimestamp()});break}
    catch(e){if(i===4)throw e}
   }
  }
  if(closed){await D.remove(ref(''));return}
  const my=ref(guest?'/b':'/a'),their=ref(guest?'/a':'/b')
  const error=()=>api.fail('Pokój wygasł lub został zamknięty.')
  cleanup=()=>{unsub.forEach(off=>off());D.remove(ref('')).catch(()=>{}).finally(()=>core.deleteApp(app))}
  unsub.push(D.onValue(D.ref(db,'.info/connected'),async snap=>{
   if(!snap.val()){api.state(false);return}
   try{await D.onDisconnect(my).remove()}catch{if(!closed)api.state(false)}
  }))
  send=p=>D.set(my,JSON.stringify(p)).catch(error)
  api.ready(code)
  unsub.push(D.onValue(their,s=>{
    if(!s.exists()){api.state(false);return}
    try{api.receive(JSON.parse(s.val()))}catch{api.fail('Uszkodzony meldunek. Opuść pokój.')}
  },error))
 }
 const timer=setTimeout(()=>{if(!send)api.fail()},22000)
 start().catch(()=>api.fail(guest?'Pokój pełny, wygasł lub kod jest błędny.':'Sprawdź konfigurację Firebase i dostęp do sieci.'))
 return {write:p=>send?.(p),retry(){},close(){closed=true;clearTimeout(timer);cleanup?.()}}
}
