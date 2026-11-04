import {mcp} from '../../lib/practice-store';
export const POST=mcp;
export function GET(){return new Response('IELTS Studio MCP · POST JSON-RPC requests',{status:405,headers:{Allow:'POST'}});}
