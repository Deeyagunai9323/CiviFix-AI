import { useEffect, useRef, useState } from 'react';
import { Mic, Square, MessageSquare, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { KEYS, readStorage, writeStorage } from '../../services/storageService.js';
import { categories } from '../../services/complaintService.js';
import EvidencePicker from '../../components/common/EvidencePicker';
import ReportIssue from './ReportIssue';
const prompts = {
  en: ['Describe the civic issue and its impact.', 'Where is the issue? Include a nearby landmark.', 'Confirm your contact number (optional).'],
  hi: ['समस्या और उसके प्रभाव के बारे में बताएं।', 'समस्या कहाँ है? पास का कोई स्थल बताएं।', 'अपना संपर्क नंबर बताएं (वैकल्पिक)।'],
  mr: ['समस्या आणि तिचा परिणाम सांगा.', 'समस्या कुठे आहे? जवळची खूण सांगा.', 'आपला संपर्क क्रमांक सांगा (ऐच्छिक).']
};
const locales = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN'
};
const words = [['Pothole', /pothole|खड्ड|गड्ढ/iu], ['Garbage', /garbage|waste|कचरा|कूड़ा/iu], ['Water leakage', /leak|गळती|रिसाव/iu], ['Streetlight', /street\s*light|पथदिव|स्ट्रीट लाइट/iu], ['Waterlogging', /waterlog|flood|पाणी साच|जलभराव/iu]];
export default function VoiceGrievance() {
  const {
    user
  } = useAuth();
  const [lang, setLang] = useState('en'),
    [photo, setPhoto] = useState(''),
    [answers, setAnswers] = useState(['', '', user.phone || '']),
    [step, setStep] = useState(0),
    [text, setText] = useState(''),
    [recording, setRecording] = useState(false),
    [error, setError] = useState(''),
    [review, setReview] = useState(false),
    [category, setCategory] = useState('');
  const recognition = useRef(null);
  const supported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  useEffect(() => () => {
    recognition.current?.abort();
  }, []);
  function speak() {
    if (!supported) {
      setError('Speech recognition is not supported in this browser. Enter your answer using the text field.');
      return;
    }
    setError('');
    try {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition;
      const r = new R();
      recognition.current = r;
      r.lang = locales[lang];
      r.interimResults = false;
      r.continuous = false;
      r.onresult = e => setText(old => [old, e.results[0][0].transcript].filter(Boolean).join(' '));
      r.onerror = e => {
        setError(`Speech recognition unavailable (${e.error}). You can type instead.`);
        setRecording(false);
      };
      r.onend = () => setRecording(false);
      r.start();
      setRecording(true);
    } catch (e) {
      setError(e.message);
      setRecording(false);
    }
  }
  function next() {
    if (step < 2 && !text.trim()) {
      setError('Provide an answer before continuing.');
      return;
    }
    const updated = [...answers];
    updated[step] = text.trim() || (step === 2 ? answers[2] : '');
    setAnswers(updated);
    setText('');
    setError('');
    if (step === 2) {
      setCategory(words.find(([, p]) => p.test(updated[0]))?.[0] || 'Other');
      setStep(3);
    } else setStep(s => s + 1);
  }
  if (review) return <ReportIssue voiceDraft={{
    photo,
    category,
    description: answers[0],
    address: answers[1],
    source: 'voice',
    language: lang,
    contact: answers[2]
  }} />;
  return <><div className="cf-page-heading"><span className="cf-eyebrow">CIVIVOICE</span><h1>Voice grievance</h1><p>Speak in your preferred language and review the captured complaint.</p></div><div className="cf-panel c2-form cf-form"><EvidencePicker value={photo} onChange={setPhoto} /><label>Language<select value={lang} disabled={recording || step > 0} onChange={e => setLang(e.target.value)}><option value="en">English</option><option value="hi">हिंदी</option><option value="mr">मराठी</option></select></label><p className="cf-small">Browser speech recognition may use an external speech service and may not support every language or device. No audio is stored by CiviFix in this version. Use fictional details while testing.</p><div className="c2-chat" aria-live="polite">{prompts[lang].slice(0, Math.min(step + 1, 3)).map((p, i) => <div key={i}><div className="c2-bubble"><MessageSquare size={16} /> {p}</div>{i < step && <div className="c2-bubble user">{answers[i] || 'Not provided'}</div>}</div>)}</div>{step < 3 ? <><div className="c2-voice-controls"><button type="button" className={`c2-mic ${recording ? 'recording' : ''}`} onClick={() => recording ? recognition.current?.stop() : speak()} aria-label={recording ? 'Stop speech recognition' : 'Tap to speak'}>{recording ? <Square size={28} /> : <Mic size={30} />}</button><strong>{recording ? 'Listening…' : 'Tap to speak'}</strong></div><label>{step === 2 ? 'Confirm contact (optional)' : 'Your answer'}<textarea rows={3} value={text} onChange={e => setText(e.target.value)} placeholder={step === 2 ? answers[2] : 'Your transcript appears here'} /></label><button type="button" className="cf-button" disabled={recording} onClick={next}>Continue <ArrowRight size={17} /></button></> : <><h2>Review extracted information</h2><p className="cf-small">Category suggestion uses keyword matching, not a trained language model.</p><label>Category<select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>{['Description', 'Location', 'Contact number (optional)'].map((label, i) => <label key={label}>{label}<textarea rows={i === 0 ? 3 : 1} value={answers[i]} onChange={e => setAnswers(a => a.map((v, j) => j === i ? e.target.value : v))} /></label>)}<button type="button" className="cf-button" onClick={() => {
          if (!photo || !answers[0].trim() || !answers[1].trim()) {
            setError('Add a photo, description and location.');
            return;
          }
          setReview(true);
        }}>Review complaint and location</button></>}{error && <p className="cf-error" role="alert">{error}</p>}<button type="button" className="c2-outline" disabled={recording} onClick={() => {
        setStep(0);
        setAnswers(['', '', user.phone || '']);
        setText('');
        setError('');
      }}>Start conversation again</button></div></>;
}
