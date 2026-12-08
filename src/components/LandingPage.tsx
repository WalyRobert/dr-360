import React, { useRef, useState } from 'react';
import { Folder, Play, Volume2, Link, Upload, MousePointer2, Glasses, Film, Move3d, ShieldCheck } from 'lucide-react';

interface LandingPageProps {
  onUpload: (file: File) => void;
  onUrlSubmit?: (url: string) => void;
}

const DR360Logo = () => (
  <div className="relative w-64 h-28 md:w-80 md:h-32 flex items-center justify-center animate-fade-in-up">
    <svg viewBox="0 0 300 120" className="w-full h-full filter drop-shadow-[0_2px_10px_rgba(212,175,55,0.2)]">
      <defs>
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style={{ stopColor: '#d4af37' }} />
          <stop offset="100%" style={{ stopColor: '#8b6b1d' }} />
        </linearGradient>
      </defs>
      <text x="130" y="85" textAnchor="middle" fontFamily="Georgia, serif" fontSize="110" fontWeight="900" fill="url(#goldGrad)" style={{ letterSpacing: '-6px' }}>
        DR
      </text>
      <text x="215" y="85" textAnchor="start" fontFamily="Georgia, serif" fontSize="34" fontWeight="400" fill="url(#goldGrad)" style={{ letterSpacing: '4px' }}>
        360°
      </text>
      <rect x="215" y="95" width="45" height="1.5" fill="url(#goldGrad)" opacity="0.6" />
      <path d="M60,100 Q150,130 240,100" fill="none" stroke="url(#goldGrad)" strokeWidth="1" strokeDasharray="4 2" opacity="0.3" />
    </svg>
  </div>
);

const steps = [
  {
    icon: <Upload size={22} />,
    title: '1. Abra um vídeo',
    text: 'Clique em ABRIR VÍDEO e escolha um vídeo 360° do seu computador (MP4 ou WebM), ou cole a URL de um vídeo online.',
  },
  {
    icon: <MousePointer2 size={22} />,
    title: '2. Explore a cena',
    text: 'Arraste com o mouse ou com o dedo para olhar em todas as direções. No celular, mova o aparelho para olhar ao redor.',
  },
  {
    icon: <Glasses size={22} />,
    title: '3. Mergulhe na imersão',
    text: 'Ajuste o modo de visualização (360°, 180° ou 120°), o volume e a velocidade, ou ative a visualização estereoscópica.',
  },
];

const features = [
  { icon: <Move3d size={20} />, title: 'Vídeo em esfera 3D', text: 'Renderização panorâmica com Three.js, navegação por mouse, toque e sensores do aparelho.' },
  { icon: <Film size={20} />, title: 'MP4, WebM e URL', text: 'Abra um arquivo local ou um vídeo por link, sem precisar enviar nada para um servidor.' },
  { icon: <ShieldCheck size={20} />, title: 'Privado por padrão', text: 'O vídeo fica só no seu navegador. Nada é enviado ou armazenado em servidor.' },
  { icon: <Glasses size={20} />, title: 'Óculos VR', text: 'Use com seu óculos VR, como o Meta Quest, para uma imersão completa dentro da cena.', },
];

const LandingPage: React.FC<LandingPageProps> = ({ onUpload, onUrlSubmit }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onUpload(file);
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (videoUrl.trim() && onUrlSubmit) onUrlSubmit(videoUrl.trim());
  };

  return (
    <div className="relative w-full flex flex-col items-center p-4 md:p-8">
      {/* Hero / player de entrada */}
      <div className="relative w-full max-w-[900px] gold-border-gradient flex flex-col items-center justify-center py-10 px-6 md:px-12 shadow-[0_20px_60px_rgba(74,63,53,0.15)] overflow-hidden">
        <div className="flex flex-col items-center justify-center w-full mb-8">
          <DR360Logo />
          <h1 className="mt-2 text-4xl md:text-6xl font-serif gold-text-effect tracking-tight">
            Dodge Recian
          </h1>
          <p className="mt-2 text-dr-brown/40 text-[10px] font-bold tracking-[0.6em] uppercase">
            Luxury Immersive Vision
          </p>
          <p className="mt-6 max-w-xl text-center text-dr-offwhite/80 text-base md:text-lg leading-relaxed">
            O <strong className="text-dr-gold">DR 360°</strong> é um player web gratuito para vídeos
            panorâmicos: abra um vídeo 360° e explore a cena em todas as direções,
            como se estivesse dentro dela.
          </p>
          <p className="mt-3 max-w-xl text-center text-dr-offwhite/50 text-sm leading-relaxed">
            Ideal para rever viagens, passeios e gravações imersivas, ou para testar
            seus próprios vídeos 360° antes de publicar.
          </p>
        <p className="mt-3 max-w-xl text-center text-dr-gold text-sm leading-relaxed">
          Dica: vídeos em primeira pessoa funcionam melhor — é como estar dentro da cena.
        </p>
        </div>

        <div className="relative flex flex-col items-center justify-center w-full max-w-lg">
          {showUrlInput && (
            <div className="absolute -top-32 inset-x-0 animate-fade-in-up bg-white/95 backdrop-blur-md p-6 border border-dr-gold/30 z-30 shadow-2xl">
              <form onSubmit={handleUrlSubmit} className="flex gap-4">
                <input
                  autoFocus
                  type="url"
                  placeholder="https://exclusive-video.mp4"
                  className="flex-1 bg-transparent border-b border-dr-gold/40 text-dr-brown outline-none p-2 text-sm"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
                <button type="submit" className="text-dr-gold hover:text-dr-goldLight font-serif font-bold">GO</button>
                <button type="button" onClick={() => setShowUrlInput(false)} className="text-dr-gray hover:text-dr-brown text-xs">CLOSE</button>
              </form>
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mb-8 inline-block px-8 py-3 bg-gradient-to-r from-dr-gold to-dr-goldLight text-dr-black font-serif font-bold text-lg shadow-[0_10px_30px_rgba(212,175,55,0.3)] hover:shadow-[0_15px_40px_rgba(212,175,55,0.5)] transition-all duration-300 hover:scale-105"
            aria-label="Escolher um vídeo para abrir no DR 360"
          >
            ABRIR VÍDEO
          </button>

          <div className="flex items-center justify-center space-x-4 md:space-x-8">
            <div className="flex items-center space-x-4">
              <button onClick={() => fileInputRef.current?.click()} className="gold-icon-btn shadow-gold-glow" title="Upload File">
                <Folder size={20} />
              </button>
              <button className="gold-icon-btn shadow-gold-glow" onClick={() => setShowUrlInput(!showUrlInput)} title="Enter URL">
                <Link size={20} />
              </button>
            </div>
            <button onClick={() => fileInputRef.current?.click()} className="gold-play-btn z-10" aria-label="Select Video from PC">
              <Play size={40} fill="currentColor" />
            </button>
            <div className="flex items-center space-x-4">
              <button className="gold-icon-btn shadow-gold-glow" title="Volume">
                <Volume2 size={20} />
              </button>
              <button className="gold-icon-btn shadow-gold-glow" title="View Mode">
                <div className="w-4 h-4 border border-dr-gold/60 bg-white/80 shadow-inner"></div>
              </button>
            </div>
          </div>

          <div className="w-64 mt-12 flex items-center space-x-3 opacity-50">
            <span className="text-[10px] text-dr-brown/40 font-serif">0:00</span>
            <div className="flex-1 h-[1px] bg-dr-gold/20 relative">
              <div className="absolute top-0 left-0 h-full w-1/3 bg-dr-gold"></div>
            </div>
            <span className="text-[10px] text-dr-brown/40 font-serif">-360</span>
          </div>
        </div>

        <div className="mt-10 text-center">
          <p className="text-[8px] text-dr-brown/20 tracking-[0.8em] uppercase">
            Excellence in Motion
          </p>
        </div>
      </div>

      {/* Como usar */}
      <section className="w-full max-w-[900px] mt-12">
        <h2 className="text-2xl md:text-3xl font-serif gold-text-effect text-center">Como usar</h2>
        <p className="mt-2 text-center text-dr-offwhite/60 text-sm">Três passos, sem instalar nada e sem criar conta.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <article key={step.title} className="gold-border-gradient p-6">
              <div className="text-dr-gold mb-3">{step.icon}</div>
              <h3 className="font-serif text-lg text-dr-offwhite">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-dr-offwhite/70">{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Demonstração */}
      <section className="w-full max-w-[900px] mt-12">
        <h2 className="text-2xl md:text-3xl font-serif gold-text-effect text-center">Veja como funciona</h2>
        <p className="mt-2 text-center text-dr-offwhite/60 text-sm">Arraste para girar a cena e olhe em volta do vídeo.</p>
        <div className="mt-8 gold-border-gradient p-3 md:p-4">
          <img src="/demo.gif" alt="Demonstração do player DR 360°: vídeo panorâmico girando enquanto o usuário arrasta para olhar ao redor" className="w-full h-auto" loading="lazy" />
        </div>
      </section>

      {/* Recursos */}
      <section className="w-full max-w-[900px] mt-12 mb-8">
        <h2 className="text-2xl md:text-3xl font-serif gold-text-effect text-center">O que o player faz</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.title} className="gold-border-gradient p-6">
              <div className="text-dr-gold mb-3">{feature.icon}</div>
              <h3 className="font-serif text-lg text-dr-offwhite">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-dr-offwhite/70">{feature.text}</p>
            </article>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-dr-offwhite/40">
          Formatos aceitos: MP4 e WebM · Modos: 360°, 180° e 120° · Código aberto no{' '}
          <a className="text-dr-gold underline" href="https://github.com/WalyRobert/dr-360">GitHub</a>
        </p>
      </section>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="video/mp4,video/webm"
        className="hidden"
      />
    </div>
  );
};

export default LandingPage;
