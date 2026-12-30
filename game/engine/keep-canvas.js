// Drawn signs, the small map and other canvases that are made once and shown for hours.
// Chrome keeps the pixels of a 2D canvas on the graphics card. When the card is reset
// (driver update, sleep, memory shortage) WebGL comes back, but those pixels are gone and
// the signs are uploaded again as black boards. A canvas that is meant for reading lives
// in normal memory and survives. It also costs no graphics memory next to its texture.
// Imported before everything else, because some modules draw while they load. A canvas
// that is part of the page is drawn again anyway and stays as fast as it is.
const proto=globalThis.HTMLCanvasElement?.prototype,original=proto?.getContext
if(original&&!original.keeps){
 proto.getContext=function(kind,options){
  return original.call(this,kind,kind==='2d'&&!options&&!this.isConnected?{willReadFrequently:true}:options)
 }
 proto.getContext.keeps=true
}
