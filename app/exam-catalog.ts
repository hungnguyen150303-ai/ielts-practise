import * as original from './exam-data';
import {academic02} from './exams/academic-02';
import {academic03} from './exams/academic-03';
import {academic04} from './exams/academic-04';
import {academic05} from './exams/academic-05';
import {academic06} from './exams/academic-06';
import {academic07} from './exams/academic-07';
import {academic08} from './exams/academic-08';
import {academic09} from './exams/academic-09';
import {academic10} from './exams/academic-10';
import type {TaskVisual} from './writing-visual';
export type ExamDefinition={id:string;title:string;theme:string;description:string;passages:typeof original.passages;listening:typeof original.listening;writing:typeof original.writing;speaking:typeof original.speaking;chartData:typeof original.chartData;chart:{title:string;unit:string;years:[number,number];max:number};visual?:TaskVisual};
export const defaultExamId='academic-01';
export const exams:ExamDefinition[]=[{id:defaultExamId,title:'Academic 01',theme:'Cities & Learning',description:'Đô thị, chuyên môn và cách học kỹ năng.',passages:original.passages,listening:original.listening,writing:original.writing,speaking:original.speaking,chartData:original.chartData,chart:{title:'Commuting in Bellford',unit:'Percentage of commuters (%)',years:[2000,2020],max:60}},academic02,academic03,academic04,academic05,academic06,academic07,academic08,academic09,academic10];
export function getExam(id:unknown=defaultExamId){const exam=exams.find(x=>x.id===(id||defaultExamId));if(!exam)throw new Error('Bộ đề không hợp lệ');return exam;}

export function task1Material(exam:ExamDefinition){return exam.visual||{kind:'bar' as const,...exam.chart,data:exam.chartData};}
