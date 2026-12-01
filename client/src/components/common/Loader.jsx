export default function Loader({ label = "Loading…" }) {
  return <div className="cf-loading" role="status"><span className="cf-spinner" aria-hidden="true" />{label}</div>;
}
