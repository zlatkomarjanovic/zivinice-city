// The player's car. The model is in car-physics.js, the figures of the cars in car-specs.js and
// the hits in car-bodies.js. This name stays for everything that already asks for it.
import {createCar as build} from './car-physics.js'
export const createCar=build
export {slipCurve,H} from './car-physics.js'
export {specOf,SPECS,torqueAt} from './car-specs.js'
