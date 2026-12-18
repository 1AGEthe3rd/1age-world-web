// Future inventory boundary. A real model is not a specific real-world listing.
export function vehicleOffer(offer,modelId,now=Date.now()){
 if(!offer||offer.modelId!==modelId||offer.status!=='available'||!['sale','rental'].includes(offer.kind)||typeof offer.providerId!=='string'||!offer.providerId||typeof offer.listingId!=='string'||!offer.listingId)return null;
 if(!Number.isFinite(offer.verifiedAt)||!Number.isFinite(offer.expiresAt)||offer.verifiedAt>now||offer.expiresAt<=now||offer.expiresAt<=offer.verifiedAt)return null;
 // Future authenticated server must verify provider and inventory; client checks alone are insufficient.
 return {providerId:offer.providerId,listingId:offer.listingId,kind:offer.kind,modelId,expiresAt:offer.expiresAt};
}
