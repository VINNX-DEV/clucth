/** Fundos personalizados de servidor — gradientes monocromáticos prateados */
export const BACKGROUNDS: Record<string, { label: string; css: string }> = {
  none: { label: "Padrão", css: "" },
  steel: { label: "Steel", css: "radial-gradient(1200px 600px at 20% -10%, rgba(255,255,255,0.07), transparent 60%), radial-gradient(900px 500px at 90% 110%, rgba(255,255,255,0.05), transparent 60%)" },
  chrome: { label: "Chrome", css: "linear-gradient(115deg, rgba(255,255,255,0.06) 0%, transparent 40%), linear-gradient(295deg, rgba(255,255,255,0.05) 0%, transparent 45%)" },
  carbon: { label: "Carbon", css: "repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 14px), radial-gradient(800px 400px at 50% 0%, rgba(255,255,255,0.05), transparent 70%)" },
  platinum: { label: "Platinum", css: "radial-gradient(700px 350px at 80% 20%, rgba(255,255,255,0.09), transparent 65%), radial-gradient(600px 400px at 10% 90%, rgba(255,255,255,0.04), transparent 60%)" },
  noir: { label: "Noir", css: "radial-gradient(1000px 500px at 50% -20%, rgba(255,255,255,0.04), transparent 60%), linear-gradient(180deg, rgba(255,255,255,0.02), transparent 40%)" },
};
