"use client";
import type { CosmeticKind } from "@/lib/cosmetics";
const G: Record<string,string> = {
  neon:"radial-gradient(circle at 30% 30%,#7df9ff,#00a3b5 40%,#08131a 75%)",
  fire:"radial-gradient(circle at 40% 70%,#ffd08a,#ff5a1f 40%,#1a0900 75%)",
  ice:"radial-gradient(circle at 30% 30%,#eaffff,#6fdcff 40%,#06131a 75%)",
  toxic:"radial-gradient(circle at 30% 30%,#e6ff9a,#6dff3a 40%,#081206 75%)",
  royal:"radial-gradient(circle at 30% 30%,#fff0b8,#e0b84a 38%,#2a1700 75%)",
  glitch:"repeating-linear-gradient(90deg,#00f5ff22 0 3px,#ff4da622 3px 6px),radial-gradient(circle,#2a2a35,#0b0b0d 70%)",
  storm:"radial-gradient(circle at 40% 30%,#d8ecff,#6b7f96 40%,#0a0d12 75%)",
  aurora:"linear-gradient(135deg,#34d39955,#22d3ee44,#a78bfa55),radial-gradient(circle,#1a2030,#0a0d12 75%)",
  gold:"radial-gradient(circle at 30% 30%,#fff0b8,#d4a017 45%,#2a1a00 75%)",
  carbon:"repeating-linear-gradient(45deg,#2a2a2f 0 6px,#141418 6px 12px)",
};
export default function CosmeticArt({kind,code,className=""}:{kind:CosmeticKind;code?:string;className?:string}){
  const bg = G[code||"neon"] || G.neon;
  if(kind==="decoration") return <div className={`relative grid place-items-center overflow-hidden ${className}`} style={{background:"radial-gradient(circle,#1a1a22,#0b0b0d)"}}><div className="absolute inset-[10%] rounded-full" style={{background:bg,boxShadow:"0 0 30px #00f5ff22"}}/><div className="absolute inset-[24%] rounded-full border border-white/10 bg-black/45"/><div className="absolute inset-[8%] rounded-full border-2 border-white/10"/></div>;
  if(kind==="profileEffect") return <div className={`relative overflow-hidden ${className}`} style={{background:"#0b0b0d"}}><div className="absolute inset-0 opacity-90" style={{background:bg}}/><div className="absolute inset-0" style={{background:"radial-gradient(circle at 50% 120%,transparent 20%,#0b0b0d 75%)"}}/></div>;
  if(kind==="frame") return <div className={`relative overflow-hidden p-3 ${className}`} style={{background:"#0b0b0d"}}><div className="absolute inset-2 rounded-xl border-2" style={{borderColor:"#ffffff30",background:bg,opacity:.35}}/><div className="absolute inset-5 rounded-lg border border-white/10 bg-black/45"/></div>;
  return <div className={`relative overflow-hidden ${className}`} style={{background:"#0b0b0d"}}><div className="absolute inset-0 opacity-90" style={{background:bg}}/><div className="absolute inset-y-2 left-2 right-2 rounded-lg border border-white/10 bg-black/25"/></div>;
}
