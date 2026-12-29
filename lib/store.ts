import { create } from 'zustand';
type Store={selectedAgentId:string;tab:string;setSelectedAgentId:(id:string)=>void;setTab:(tab:string)=>void};
export const useUiStore=create<Store>((set)=>({selectedAgentId:'max',tab:'jobs',setSelectedAgentId:(selectedAgentId)=>set({selectedAgentId}),setTab:(tab)=>set({tab})}));
