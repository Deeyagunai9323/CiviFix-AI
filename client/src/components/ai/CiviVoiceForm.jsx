import { useEffect, useRef, useState } from 'react';
import * as ai from '../../services/civicAiService';
import './CiviVoiceForm.css';

const categories = ['Pothole','Garbage','Water leakage','Streetlight','Waterlogging','Infrastructure','Other'];
const limit = 10 * 1024 * 1024;
function usePreview(file) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) { setUrl(''); return; }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}
export default function CiviVoiceForm() {
  const [form,setForm] = useState({language:'en',category:'',description:'',address:'',reportedArea:''});
  const [audio,setAudio] = useState(null), [photo,setPhoto] = useState(null);
  const [audioId,setAudioId] = useState(null), [photoId,setPhotoId] = useState(null);
  const [transcript,setTranscript] = useState(''), [coords,setCoords] = useState(null);
  const [accuracy,setAccuracy] = useState(null), [assessment,setAssessment] = useState(null);
  const [snapshot,setSnapshot] = useState(null), [confirmed,setConfirmed] = useState(false), [link,setLink] = useState(false);
  const [busy,setBusy] = useState(''), [error,setError] = useState(''), [result,setResult] = useState(null);
  const [recording,setRecording] = useState(false);
  const recorder = useRef(null), stream = useRef(null), timer = useRef(null), mounted = useRef(false), locked = useRef(false);
  const audioUrl = usePreview(audio), photoUrl = usePreview(photo);
  useEffect(() => { mounted.current = true; return () => {
    mounted.current = false; clearTimeout(timer.current);
    if(recorder.current?.state === 'recording') recorder.current.stop();
    stream.current?.getTracks().forEach(t=>t.stop());
  }; }, []);
  function invalidate(){setAssessment(null);setSnapshot(null);setConfirmed(false);setLink(false);}
  function change(key,value){setForm(f=>({...f,[key]:value}));invalidate();}
  async function run(label, action) {
    if(locked.current) return;
    locked.current=true;setBusy(label);setError('');
    try { await action(); } catch(e) { if(mounted.current)setError(e.message || 'Request failed'); }
    finally { locked.current=false;if(mounted.current)setBusy(''); }
  }
  function selectAudio(file) {
    if(file && (!file.size || file.size>limit || !/\.(wav|webm|ogg)$/i.test(file.name))) {setError('Choose a nonempty WAV, WebM or Ogg file up to 10 MB.');return;}
    setAudio(file);setAudioId(null);setTranscript('');setForm(f=>({...f,category:'',description:'',address:'',reportedArea:''}));invalidate();setError('');
  }
  function selectPhoto(file) {
    if(file && (!file.size || file.size>limit || !['image/jpeg','image/png','image/webp'].includes(file.type))) {setError('Choose a JPEG, PNG or WebP image up to 10 MB.');return;}
    setPhoto(file);setPhotoId(null);invalidate();setError('');
  }
  async function startRecording(){
    if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Error('Microphone recording is unavailable. Upload a recording instead.');
    const mime=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/webm','audio/ogg'].find(x=>MediaRecorder.isTypeSupported(x));
    if(!mime) throw Error('This browser cannot record a supported audio format. Upload a WAV, WebM or Ogg file.');
    const media=await navigator.mediaDevices.getUserMedia({audio:true});
    if(!mounted.current){media.getTracks().forEach(t=>t.stop());return;}
    stream.current=media;
    try {
      const r=new MediaRecorder(media,{mimeType:mime});recorder.current=r;const chunks=[];let failed=false;
      r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      r.onerror=()=>{failed=true;clearTimeout(timer.current);media.getTracks().forEach(t=>t.stop());if(mounted.current){setRecording(false);setError('Recording failed. Try uploading audio.');}};
      r.onstop=()=>{clearTimeout(timer.current);media.getTracks().forEach(t=>t.stop());if(!mounted.current)return;setRecording(false);if(failed)return;const type=r.mimeType.split(';')[0];const ext=type==='audio/ogg'?'ogg':'webm';selectAudio(new File(chunks,`recording.${ext}`,{type}));};
      r.start();setRecording(true);timer.current=setTimeout(()=>{if(r.state==='recording')r.stop();},25000);
    } catch(e){media.getTracks().forEach(t=>t.stop());throw e;}
  }
  async function transcribe(){
    if(!audio)throw Error('Record or upload audio first.');invalidate();
    const id=audioId || await ai.uploadEvidence(audio,true);setAudioId(id);
    const speech=await ai.transcribe(id);
    if(!speech.transcript)throw Error('No speech detected. Try another recording.');
    const language=['en','hi','mr'].includes(speech.language)?speech.language:form.language;
    setTranscript(speech.transcript);setForm(f=>({...f,language,description:speech.transcript}));
    try {const d=await ai.extractVoice(speech.transcript,language);setForm(f=>({...f,category:d.category||f.category,description:d.description||speech.transcript,address:d.address||f.address}));}
    catch(e){throw Error('Transcript saved, but AI extraction failed: '+e.message+'. You can retry or fill details manually.');}
  }
  async function locate(){
    if(!navigator.geolocation)throw Error('Location capture is not supported by this browser.');
    invalidate();setCoords(null);setAccuracy(null);
    const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,e=>reject(Error(e.code===1?'Location permission denied. Allow access in browser settings and try again.':'Unable to capture location. Try again with location services enabled.')),{enableHighAccuracy:true,timeout:15000,maximumAge:0}));
    if(!mounted.current)return;
    setCoords({lat:position.coords.latitude,lng:position.coords.longitude});setAccuracy(position.coords.accuracy);
  }
  async function generate(){
    invalidate();if(!audio||!photo)throw Error('Audio and a supporting photograph are required.');
    if(!coords)throw Error('Capture the current location first.');
    if(!categories.includes(form.category)||!form.description.trim()||!form.address.trim()||!form.reportedArea.trim())throw Error('Complete the category, description, address and reported area.');
    const aid=audioId||await ai.uploadEvidence(audio,true);setAudioId(aid);
    const pid=photoId||await ai.uploadEvidence(photo);setPhotoId(pid);
    const input={photoId:pid,audioId:aid,source:'voice',language:form.language,category:form.category,description:form.description.trim(),address:form.address.trim(),reportedArea:form.reportedArea.trim(),coords};
    const data=await ai.assess(input);setSnapshot(input);setAssessment(data);
  }
  async function submit(){if(!confirmed||!snapshot||!assessment?.assessmentId)throw Error('Confirm the assessment first.');setResult(await ai.submit(snapshot,assessment.assessmentId,link));invalidate();}
  if(result)return <section className="cv-voice"><h2>Complaint submitted</h2><p role="status">Complaint ID: {result.id}</p><p>Status: {result.status}</p><p>Priority: {result.priority||'Pending'}</p><p>{result.method}</p><a href="/citizen/complaints">View my complaints</a></section>;
  return <section className="cv-voice"><header><h2>CiviVoice — Voice Grievance</h2><p>Report a civic issue in your preferred language.</p></header>
    <fieldset disabled={!!busy}><legend>Voice evidence</legend><div className="cv-voice-grid">
      <div className="cv-voice-panel"><h3>Record voice</h3><p>Speak directly using your microphone. Recording stops after 25 seconds.</p><button type="button" onClick={()=>recording?recorder.current?.stop():run('Opening microphone…',startRecording)}>{recording?'Stop recording':'Start recording'}</button>{recording&&<p role="status">Recording…</p>}</div>
      <div className="cv-voice-panel"><h3>Upload voice</h3><p>Upload a previously recorded audio file.</p><label htmlFor="cv-audio">Choose audio file</label><input id="cv-audio" type="file" accept=".wav,.webm,.ogg,audio/wav,audio/webm,audio/ogg" disabled={recording} onChange={e=>selectAudio(e.target.files[0]||null)}/><small>WAV, WebM or Ogg · up to 10 MB · use clips up to 30 seconds</small></div>
    </div><p>Supported languages: English, Hindi and Marathi</p>{audioUrl&&<><small>Selected: {audio.name}</small><audio controls src={audioUrl}/></>}
    <label htmlFor="cv-transcript">Audio transcript</label><textarea id="cv-transcript" readOnly rows={4} value={transcript} placeholder="Your AI-generated transcript will appear here."/>
    <button type="button" disabled={!audio||recording} onClick={()=>run('Transcribing and extracting…',transcribe)}>Transcribe and extract details</button></fieldset>
    <fieldset disabled={!!busy||recording}><legend>Review complaint details</legend>
    <label htmlFor="cv-language">Language</label><select id="cv-language" value={form.language} onChange={e=>change('language',e.target.value)}><option value="en">English</option><option value="hi">Hindi</option><option value="mr">Marathi</option></select>
    <label htmlFor="cv-category">Complaint category</label><select id="cv-category" value={form.category} onChange={e=>change('category',e.target.value)}><option value="">Choose category</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
    {['description','address','reportedArea'].map(k=><div className="cv-voice-field" key={k}><label htmlFor={'cv-'+k}>{({description:'Description',address:'Address or landmark',reportedArea:'Reported area'})[k]}</label>{k==='description'?<textarea id={'cv-'+k} rows={4} maxLength={1500} value={form[k]} onChange={e=>change(k,e.target.value)}/>:<input id={'cv-'+k} maxLength={250} value={form[k]} onChange={e=>change(k,e.target.value)}/>}</div>)}
    <label htmlFor="cv-photo">Upload supporting photograph</label><input id="cv-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>selectPhoto(e.target.files[0]||null)}/>{photoUrl&&<img className="cv-voice-photo" src={photoUrl} alt="Supporting evidence preview"/>}
    <div className="cv-voice-panel"><h3>Capture current location</h3><p>Capture GPS only while you are at the complaint location.</p><button type="button" onClick={()=>run('Capturing location…',locate)}>{coords?'Capture location again':'Use my current location'}</button><p role="status">{coords?`Location captured (estimated accuracy ${Math.round(accuracy)} m).`:'Location not captured'}</p></div>
    <button type="button" onClick={()=>run('Generating AI assessment…',generate)}>Generate AI assessment</button></fieldset>
    {busy&&<p role="status">{busy}</p>}{error&&<p role="alert" className="cv-voice-error">{error}</p>}
    {assessment&&<fieldset disabled={!!busy||recording}><legend>Review AI assessment</legend><dl>{Object.entries({Category:assessment.category,Department:assessment.department,Severity:assessment.severity||'Pending review',Location:assessment.location?.locationStatus||'Not assessed',Evidence:assessment.authenticity?.evidenceStatus||'Not assessed',Priority:assessment.priority?.priority||'Pending review',Duplicate:assessment.duplicate?.possibleDuplicate===true?'Potential duplicate':assessment.duplicate?.possibleDuplicate===false?'No match found':'Not assessed'}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{assessment.location?.mappedAddress&&<p>Mapped address: {assessment.location.mappedAddress}</p>}{assessment.needsManualReview&&<p>Manual review required. AI does not independently verify the incident.</p>}{assessment.reviewReasons?.map((r,i)=><p key={i}>{r}</p>)}{assessment.duplicate?.searchTruncated&&<p>Duplicate search was limited.</p>}{assessment.duplicate?.possibleDuplicate===true&&<label className="cv-voice-check"><input type="checkbox" checked={link} onChange={e=>setLink(e.target.checked)}/> Link to a matching active complaint if eligible</label>}<label className="cv-voice-check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I confirm the complaint details are correct</label><button type="button" disabled={!confirmed} onClick={()=>run('Submitting complaint…',submit)}>Submit complaint</button></fieldset>}
  </section>;
}
