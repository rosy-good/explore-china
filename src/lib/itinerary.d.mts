export type Pace = 'relaxed'|'balanced'|'full'
export interface PlanningPlace { id:string; point?:{lng:number;lat:number}|null; visitMinutes?:number; area?:string; timeOfDay?:string }
export const paceBudgets:Record<Pace,number>
export function distanceKm(a?:{lng:number;lat:number}|null,b?:{lng:number;lat:number}|null):number|null
export function arrangeDays(places:PlanningPlace[],dayCount:number,pace?:Pace):string[][]
export function dayWarnings(places:PlanningPlace[],pace?:Pace,legs?:({minutes:number}|null)[]):string[]
export function formatMinutes(value:number):string
