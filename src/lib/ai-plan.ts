export interface AIPlanResult {mode:'ai';title:string;summary:string;generatedAt:string;days:{theme:string;reason:string;attractionIds:string[]}[]}
export async function requestAIPlan(input:{cityId:string;dayCount:number;pace:string;transport:string;preferences:string;startDate:string;attractionIds:string[];locations:Record<string,{lng:number;lat:number}>},signal:AbortSignal):Promise<AIPlanResult>{
  const response=await fetch('/api/ai-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal})
  const result=await response.json() as AIPlanResult&{message?:string}
  if(!response.ok)throw new Error(result.message??'AI规划暂时不可用，请稍后再试。')
  if(result.mode!=='ai'||!Array.isArray(result.days))throw new Error('AI规划返回格式不正确，请重试。')
  return result
}
