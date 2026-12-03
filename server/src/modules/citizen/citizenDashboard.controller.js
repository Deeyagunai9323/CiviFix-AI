const s=require('../../services/complaint.service');
const {wrap}=require('./citizenComplaint.controller');
const {countReports}=require('../../services/dashboard.service');
exports.dashboard=wrap(async r=>{
  const reports=await s.list(r.user.id);
  return {...countReports(reports),recentComplaints:reports.slice(0,5)};
});
