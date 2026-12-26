import { useEffect, useRef, useState } from 'react';

type SensorOrientacao = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

export function FundoFinanceiro() {
  const camada = useRef<HTMLDivElement>(null);
  const alvo = useRef({ x: 0, y: 0 });
  const [movimento, setMovimento] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const preferencia = window.matchMedia('(prefers-reduced-motion: reduce)');
    let quadro = 0;
    let x = 0;
    let y = 0;
    const atualizar = () => {
      quadro = 0;
      if (preferencia.matches || document.hidden || !camada.current) return;
      x += (alvo.current.x - x) * .075;
      y += (alvo.current.y - y) * .075;
      camada.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      if (Math.abs(alvo.current.x - x) + Math.abs(alvo.current.y - y) > .12) quadro = requestAnimationFrame(atualizar);
    };
    const mover = (novoX: number, novoY: number) => {
      if (preferencia.matches) return;
      alvo.current = { x: Math.max(-65, Math.min(65, novoX)), y: Math.max(-45, Math.min(45, novoY)) };
      if (!quadro) quadro = requestAnimationFrame(atualizar);
    };
    const ponteiro = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') mover((e.clientX / window.innerWidth - .5) * 130, (e.clientY / window.innerHeight - .5) * 90);
    };
    const inclinar = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      const horizontal = Math.max(-1, Math.min(1, e.gamma / 35));
      const vertical = Math.max(-1, Math.min(1, (e.beta - 45) / 45));
      const angulo = window.screen.orientation?.angle ?? 0;
      const rad = angulo * Math.PI / 180;
      mover((horizontal * Math.cos(rad) + vertical * Math.sin(rad)) * 65, (vertical * Math.cos(rad) - horizontal * Math.sin(rad)) * 45);
    };
    const centralizar = () => mover(0, 0);
    const mudarPreferencia = () => {
      if (preferencia.matches) {
        if (quadro) cancelAnimationFrame(quadro);
        quadro = 0; x = 0; y = 0; alvo.current = { x: 0, y: 0 };
        if (camada.current) camada.current.style.transform = '';
      }
    };
    window.addEventListener('pointermove', ponteiro, { passive: true });
    document.documentElement.addEventListener('pointerleave', centralizar);
    window.addEventListener('blur', centralizar);
    if (movimento) window.addEventListener('deviceorientation', inclinar, { passive: true });
    preferencia.addEventListener('change', mudarPreferencia);
    return () => {
      if (quadro) cancelAnimationFrame(quadro);
      window.removeEventListener('pointermove', ponteiro);
      document.documentElement.removeEventListener('pointerleave', centralizar);
      window.removeEventListener('blur', centralizar);
      window.removeEventListener('deviceorientation', inclinar);
      preferencia.removeEventListener('change', mudarPreferencia);
    };
  }, [movimento]);

  async function alternarMovimento() {
    if (movimento) { setMovimento(false); setAviso(''); return; }
    if (!('DeviceOrientationEvent' in window)) { setAviso('Este aparelho não disponibiliza dados de inclinação.'); return; }
    try {
      const sensor = DeviceOrientationEvent as SensorOrientacao;
      if (sensor.requestPermission && await sensor.requestPermission() !== 'granted') {
        setAviso('A permissão de movimento não foi concedida.'); return;
      }
      setMovimento(true); setAviso('');
    } catch { setAviso('Não foi possível ativar o movimento neste navegador.'); }
  }

  return <>
    <div className="fundo-financeiro" aria-hidden="true">
      <div className="camada-financeira" ref={camada}>
        <svg className="modelos-dolar" aria-hidden="true">
          <defs>
            <linearGradient id="metal-dolar" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e7ffbd" />
              <stop offset=".19" stopColor="#92df90" />
              <stop offset=".38" stopColor="#41aa6b" />
              <stop offset=".53" stopColor="#d4f5a0" />
              <stop offset=".72" stopColor="#65be79" />
              <stop offset="1" stopColor="#238052" />
            </linearGradient>
            <g id="forma-dolar" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M81 36C73 26 59 22 46 26C30 30 23 41 26 54C29 68 44 72 58 77C74 82 85 89 84 104C83 121 68 132 49 131C35 130 24 124 18 114" />
              <path d="M56 10V146" strokeWidth="9" />
            </g>
           <g id="dolar-volume">
             <use href="#forma-dolar" transform="translate(5 7)" stroke="#246642" strokeWidth="15" />
             <use href="#forma-dolar" transform="translate(3 4)" stroke="#4c9d62" strokeWidth="15" />
             <use href="#forma-dolar" stroke="url(#metal-dolar)" strokeWidth="15" />
             <path d="M77 32C67 25 57 24 47 28C36 31 30 37 28 45M22 115C28 123 38 128 47 129" fill="none" stroke="#efffd5" strokeWidth="2.5" strokeLinecap="round" opacity=".8" />
           </g>
          </defs>
        </svg>
        <div className="dolar-flutuante dolar-direita"><svg viewBox="0 0 112 160"><use href="#dolar-volume" /></svg></div>
        <div className="dolar-flutuante dolar-esquerda"><svg viewBox="0 0 112 160"><use href="#dolar-volume" /></svg></div>
        <div className="dolar-flutuante dolar-menor"><svg viewBox="0 0 112 160"><use href="#dolar-volume" /></svg></div>
      </div>
    </div>
    <div className="controle-movimento">
      <button type="button" aria-pressed={movimento} onClick={alternarMovimento}>{movimento ? 'Desativar movimento' : 'Ativar movimento'}</button>
      {aviso && <span role="status">{aviso}</span>}
    </div>
  </>;
}

