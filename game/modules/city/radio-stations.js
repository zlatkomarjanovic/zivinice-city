// Radio stations people listen to around Živinice, Tuzla and Sarajevo. The addresses are the
// public streams of the stations, checked on 25 December 2026: they answer over https and allow
// an audio element with cross origin sound. Nothing is stored, copied or passed on by the game.
// source: the page of the station that names the stream, or radio-browser.info (open directory).
export const STATIONS=[
 {id:'rsg',name:'RSG Radio',place:'Sarajevo',url:'https://stream.rsgmedia.ba/listen/radio_stari_grad/radio.mp3',source:'radio.rsg.ba'},
 {id:'kameleon',name:'Radio Kameleon',place:'Tuzla',url:'https://radiokameleon.radioca.st/;',source:'radiokameleon.ba'},
 {id:'tnt',name:'TNT Tuzla',place:'Tuzla',url:'https://server1.tnt.ba/proxy/tnttuzla?mp=/stream1',source:'tntradio.ba'},
 {id:'majevica',name:'Radio Majevica',place:'Majevica',url:'https://live.radiomajevica.com:7520/live',source:'radiomajevica.com'},
 {id:'antena',name:'Antena Sarajevo',place:'Sarajevo',url:'https://stream.rsgmedia.ba/listen/antena_sarajevo/radio.mp3',source:'radio-browser.info'},
 {id:'mplus',name:'Radio M plus',place:'Sarajevo',url:'https://team-data.ba:10000/stream',source:'radio-browser.info'},
 {id:'jelah',name:'Antena Jelah',place:'Tešanj',url:'https://radio.tnt.ba/radio/8020/live',source:'radio-browser.info'},
 {id:'miljacka',name:'Radio Miljacka',place:'Sarajevo',url:'https://stream1.custom.ba/listen/radio_miljacka/radio.mp3',source:'radio-browser.info'},
 {id:'bobar',name:'Radio Bobar',place:'Bijeljina',url:'https://stream.radios.rs:9082/stream',source:'radio-browser.info'}
]
// What a content security policy has to allow under media-src.
export const HOSTS=[...new Set(STATIONS.map(s=>new URL(s.url).origin))]
