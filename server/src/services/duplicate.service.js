function distance(a,b){const r=Math.PI/180;const h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)));}
async function candidates(db,d,categoryId){
 const [rows]=await db.execute(`SELECT id,address,latitude,longitude,status FROM complaints WHERE category_id=? AND master_id IS NULL AND status IN ('Submitted','Assigned','In progress','Awaiting approval','Returned')`,[categoryId]);
 return rows.flatMap(x=>{const coords=x.latitude===null?null:{lat:Number(x.latitude),lng:Number(x.longitude)};const meters=d.coords&&coords?distance(d.coords,coords):null;const match=meters!==null?meters<=100:x.address.trim().toLowerCase()===d.address.trim().toLowerCase();return match?[{id:x.id,address:x.address,coords,status:x.status,category:d.category,distanceMeters:meters===null?null:Math.round(meters)}]:[];});
}
module.exports={candidates};
