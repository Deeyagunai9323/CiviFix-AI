export default function StatusBadge({ value = "Pending" }) {
  const key = String(value).toLowerCase().replaceAll("_", " ");
  const type = ["resolved", "approved", "closed", "active"].includes(key) ? "green" : ["critical", "high", "overdue", "rejected", "inactive"].includes(key) ? "red" : ["medium", "pending", "in progress", "under review"].includes(key) ? "amber" : "blue";
  return <span className={`cf-badge cf-badge--${type}`}>{key}</span>;
}
