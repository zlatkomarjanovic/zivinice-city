// The public build uses the street's ordinary residential footprints.
export function prepCourt(){}
export function courtyard(){
 return {tick(){},paved:()=>false,places:[],blocked:()=>false,height:()=>null}
}
