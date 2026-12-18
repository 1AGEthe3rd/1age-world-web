// Same local equirectangular frame as geography/index.json. North = negative z.
export const geographicFrame=Object.freeze({longitude:-76.98865,latitude:38.86735,metersX:86810,metersZ:-111000,tileSize:320});
export function projectCoordinates(latitude,longitude){const g=geographicFrame;return [(longitude-g.longitude)*g.metersX,(latitude-g.latitude)*g.metersZ];}
export function unprojectCoordinates(x,z){const g=geographicFrame;return [g.latitude+z/g.metersZ,g.longitude+x/g.metersX];}
export function anchorPoint(id){const a=geographicAnchors[id];return projectCoordinates(a.latitude,a.longitude).map(Math.round);}
export const geographicAnchors=Object.freeze({
 'washington-monument':{latitude:38.889463,longitude:-77.035237,source:'https://www.nps.gov/wamo/planyourvisit/basicinfo.htm',quality:'published GPS'},
 'lincoln-memorial':{latitude:38.889321,longitude:-77.050166,source:'https://www.recreation.gov/camping/gateways/13957',quality:'published GPS'},
 'reflecting-pool':{latitude:38.88936,longitude:-77.04466,source:'https://mapcarta.com/W990979896',quality:'mapped water center'},
 'national-mall':{latitude:38.89,longitude:-77.02361,source:'https://en.wikipedia.org/wiki/National_Mall',quality:'approximate park reference'},
 'friendship-archway':{latitude:38.89982,longitude:-77.02165,source:'https://mapcarta.com/W48041375',quality:'OSM mapped center, way 48041375'},
 'capital-one-arena':{latitude:38.89809,longitude:-77.02094,source:'https://mapcarta.com/W48041466',quality:'OSM mapped center, way 48041466'},
 "national-harbor":{"latitude":38.7835,"longitude":-77.0156,"source":"https://mapcarta.com/W131939897","quality":"OSM commercial-area reference"},
 "harbor-capital-wheel":{"latitude":38.78565,"longitude":-77.01913,"source":"https://mapcarta.com/W718457963","quality":"OSM mapped wheel"},
 "mgm-national-harbor":{"latitude":38.79506,"longitude":-77.00891,"source":"https://mapcarta.com/W291611588","quality":"OSM mapped resort center"},
 "harbor-gaylord":{"latitude":38.78111,"longitude":-77.01861,"source":"https://mapcarta.com/26700606","quality":"GeoNames building reference"},
 "harbor-tanger":{"latitude":38.79471,"longitude":-77.00156,"source":"https://mapcarta.com/W291611590","quality":"OSM retail-area center"},
 "harbor-marina":{"latitude":38.78449,"longitude":-77.01708,"source":"https://boatmap.app/en/place/national-harbor-marina","quality":"marina reference"},
 "old-town-alexandria":{"latitude":38.8041424,"longitude":-77.0392977,"source":"https://www.franconiahistory.com/historic-sites/foot-of-king-street-%28historical-marker%29","quality":"foot of King Street marker"},
 "jones-point-park":{"latitude":38.793664,"longitude":-77.041411,"source":"https://www.nps.gov/gwmp/planyourvisit/gps.htm","quality":"NPS park GPS"},
 "woodrow-wilson-bridge":{"latitude":38.792905,"longitude":-77.033521,"source":"https://www.nps.gov/thingstodo/potomac-heritage-trail.htm","quality":"NPS approximate bridge reference"},
 "king-street-metro":{"latitude":38.80660864,"longitude":-77.0609744,"source":"https://publictransit.systems/wmata/stations/king-street","quality":"station reference"}
});
