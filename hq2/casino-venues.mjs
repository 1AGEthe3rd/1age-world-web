// Real-world references, independent original free-play lounges. No affiliation or surveyed layout.
export const casinoVenues=Object.freeze({
 liveArundel:Object.freeze({id:'live-casino-arundel',name:'Live! Casino & Hotel Maryland',title:'1AGE · Arundel Mills casino concept',address:'7002 Arundel Mills Circle, Hanover, Maryland',cityId:'us-md-anne-arundel',district:'Arundel Mills · Hanover, Maryland',source:'https://www.livech.com/maryland/casino-and-gaming',palette:Object.freeze({carpet:'#414e65',trim:'#bca77c',lounge:'#53687a',wall:'#c5c9ce'})}),
 horseshoeBaltimore:Object.freeze({id:'horseshoe-baltimore',name:'Horseshoe Casino Baltimore',title:'1AGE · Baltimore casino concept',address:'1525 Russell Street, Baltimore, Maryland',cityId:'us-md-baltimore',district:'South Baltimore, Maryland',source:'https://baltimore.org/listings/horseshoe-baltimore/',palette:Object.freeze({carpet:'#573d36',trim:'#b88c55',lounge:'#72564b',wall:'#c9b6a4'})})
});
export const casinoVenueForId=id=>Object.values(casinoVenues).find(v=>v.id===id);
export const casinoSuiteForId=id=>Object.keys(casinoVenues).find(key=>casinoVenues[key].id===id);
export const sharedCasinoGames=Object.freeze(['blackjack','roulette','reels','holdem','omaha','draw','stud']);
