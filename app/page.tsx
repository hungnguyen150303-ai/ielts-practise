import Studio from './studio';
import {requireChatGPTUser} from './chatgpt-auth';
import LocalLanding from './local-landing';
export const dynamic='force-dynamic';
export default async function Home(){ if(!import.meta.env.DEV)return <LocalLanding/>;await requireChatGPTUser('/'); return <Studio/>; }
