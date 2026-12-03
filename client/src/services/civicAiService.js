import { api } from './api';
export async function uploadEvidence(file, voice = false) {
  const form = new FormData();
  form.append('purpose', voice ? 'VOICE' : 'COMPLAINT');
  form.append('file', file);
  return (await api.upload('/media', form)).data.mediaId;
}
export const transcribe = async mediaId => (await api.post('/citizen/ai/transcribe', {mediaId})).data;
export const extractVoice = async (transcript, language) => (await api.post('/citizen/ai/extract', {transcript, language})).data;
export const assess = async input => (await api.post('/citizen/ai/assess', input)).data;
export const submit = async (input, assessmentId, linkDuplicate) => (await api.post('/citizen/complaints', {...input, assessmentId, confirmed:true, linkDuplicate})).data;
