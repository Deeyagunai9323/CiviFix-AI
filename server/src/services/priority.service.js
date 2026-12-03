const band = s => s >= 85 ? 'Critical' : s >= 65 ? 'High' : s >= 40 ? 'Medium' : 'Low';
const priorities = Object.freeze(['Critical', 'High', 'Medium', 'Low']);
function assess(d) {
  const s = {Minor:3, Moderate:6, Severe:10}[d.impact];
  const score = 4*s + 3*(d.hazard?10:3) + 2*(d.locationImpact==='Sensitive'?10:6);
  return {score, severity:s>=8?'High':s>=5?'Medium':'Low', priority:band(score), method:'Rule-based estimate', reasons:[`Reported extent: ${d.impact}`,d.hazard?'Reported public safety hazard':'No immediate hazard reported',`Reported location impact: ${d.locationImpact} (not GIS-verified)`]};
}
module.exports={assess,band,priorities};
