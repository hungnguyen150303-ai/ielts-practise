export const mockOrder=['listening','reading','writing','speaking'] as const;
export type MockSkill=typeof mockOrder[number];
export function nextMockSkill(completed:readonly string[]):MockSkill|null{return mockOrder.find(s=>!completed.includes(s))||null;}
export function mockComplete(completed:readonly string[]){return nextMockSkill(completed)===null;}
export function randomUnseenExam(ids:readonly string[],used:readonly string[],random=Math.random){const unseen=ids.filter(id=>!used.includes(id));const pool=unseen.length?unseen:ids;if(!pool.length)throw new Error('Chưa có đề thi');return {id:pool[Math.min(pool.length-1,Math.max(0,Math.floor(random()*pool.length)))],repeating:!unseen.length};}
