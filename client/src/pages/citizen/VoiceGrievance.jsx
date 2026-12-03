import CiviVoiceForm from '../../components/ai/CiviVoiceForm';

export default function VoiceGrievance() {
  return (
    <>
      <div className="cf-page-heading">
        <span className="cf-eyebrow">CIVIVOICE</span>

        <h1>Voice grievance</h1>

        <p>
          Report civic issues using your voice in English,
          Hindi or Marathi.
        </p>
      </div>

      <CiviVoiceForm />
    </>
  );
}