import * as original from './exam-data';
import {academic02} from './exams/academic-02';
import {academic03} from './exams/academic-03';
export type ExamDefinition={id:string;title:string;theme:string;description:string;passages:typeof original.passages;listening:typeof original.listening;writing:typeof original.writing;speaking:typeof original.speaking;chartData:typeof original.chartData;chart:{title:string;unit:string;years:[number,number];max:number}};
export const defaultExamId='academic-01';
export const exams:ExamDefinition[]=[{id:defaultExamId,title:'Academic 01',theme:'Cities & Learning',description:'Đô thị, chuyên môn và cách học kỹ năng.',passages:original.passages,listening:original.listening,writing:original.writing,speaking:original.speaking,chartData:original.chartData,chart:{title:'Commuting in Bellford',unit:'Percentage of commuters (%)',years:[2000,2020],max:60}},academic02,academic03];
export function getExam(id:unknown=defaultExamId){const exam=exams.find(x=>x.id===(id||defaultExamId));if(!exam)throw new Error('Bộ đề không hợp lệ');return exam;}
