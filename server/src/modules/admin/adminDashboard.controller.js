const {db,ok,rows,visible}=require('./adminOperations.shared');
const {metrics,sum,numbers}=require('../../services/dashboard.service');
async function getDashboard(req,res) {
  const u=req.user.id;
  const [r]=await rows(db,`SELECT ${metrics},${sum("c.status IN ('Submitted','Returned')",'unassigned')} FROM complaints c WHERE ${visible}`,[u,u]);
  ok(res,numbers(r));
}
module.exports={getDashboard};
