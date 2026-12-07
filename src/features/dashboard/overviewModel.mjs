export function greetingAt(hour,lang='en') {
  const i=hour<11?0:hour<18?1:hour<22?2:3;
  return (lang==='id'?['Selamat Pagi',hour<15?'Selamat Siang':'Selamat Sore','Selamat Malam','Selamat Malam']:['Good Morning','Good Afternoon','Good Evening','Good Evening'])[i];
}
export function completion(total,done){return Number.isFinite(total)&&total>0?Math.round(Math.max(0,Math.min(total,done))/total*100):0;}
export const HUBS={personal:['Tasks','Calendar','Quick Tools','Analytics','AI Assistant'],study:['Notes','Tasks','Calendar','Quick Tools'],engineering:['Network Monitor','Network Topology','Security Posture','Network Toolkit'],coding:['Developer Tools','Configuration Library','AI Assistant','Tasks']};
