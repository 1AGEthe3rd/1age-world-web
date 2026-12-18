// Same-origin, server-published snapshot. No client-supplied verification or application credentials.
export async function loadEmploymentSnapshot({fetcher=fetch,signal,snapshotUrl=new URL('../../hq2/employment/snapshot.json',import.meta.url)}={}){
 const response=await fetcher(snapshotUrl,{signal,cache:'no-store',credentials:'same-origin'});
 if(!response.ok)throw Error('Employment snapshot unavailable');
 const data=await response.json();
 if(data.version!==1||!Array.isArray(data.businesses)||!Array.isArray(data.openings))throw Error('Invalid employment snapshot');
 const businesses=data.businesses.filter(b=>b&&b.entranceVerified===true&&typeof b.id==='string'&&b.id&&[b.x,b.y,b.z].every(Number.isFinite));
 const ids=new Set(businesses.map(b=>b.id));
 return {businesses,openings:data.openings.filter(j=>j&&ids.has(j.businessId))};
}
