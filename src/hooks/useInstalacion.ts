import { useCallback, useEffect, useRef, useState } from "react";

export const INSTALAR_DESCARTADO_KEY = "whereismycar.instalar-descartado";

type EventoInstalacion = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type EstadoInstalacion = {
  /** Debe verse el enlace/botón de instalación. */
  visible: boolean;
  /** Hay prompt nativo disponible (Android/Chromium). */
  promptDisponible: boolean;
  /** Guía de pasos para iOS o navegadores sin prompt. */
  mostrarGuia: boolean;
  instalar: () => void;
  descartar: () => void;
};

function esStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    Boolean((window.navigator as { standalone?: boolean }).standalone)
  );
}

function esMovil(): boolean {
  if (typeof window === "undefined") return false;
  const punteroTactil = window.matchMedia("(pointer: coarse)").matches;
  return (
    punteroTactil &&
    /Android|iPhone|iPad|iPod/i.test(window.navigator.userAgent)
  );
}

function esIOS(): boolean {
  return /iPhone|iPad|iPod/i.test(window.navigator.userAgent);
}

/** Detecta cuándo ofrecer instalar la app y lanza el prompt nativo. */
export function useInstalacion(): EstadoInstalacion {
  const eventoRef = useRef<EventoInstalacion | null>(null);
  const [promptDisponible, setPromptDisponible] = useState(false);
  const [instalada, setInstalada] = useState(false);
  const [descartado, setDescartado] = useState<boolean>(() => {
    try {
      return localStorage.getItem(INSTALAR_DESCARTADO_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const alPedir = (evento: Event) => {
      evento.preventDefault();
      eventoRef.current = evento as EventoInstalacion;
      setPromptDisponible(true);
    };
    const alInstalar = () => {
      eventoRef.current = null;
      setPromptDisponible(false);
      setInstalada(true);
    };
    window.addEventListener("beforeinstallprompt", alPedir);
    window.addEventListener("appinstalled", alInstalar);
    return () => {
      window.removeEventListener("beforeinstallprompt", alPedir);
      window.removeEventListener("appinstalled", alInstalar);
    };
  }, []);

  const instalar = useCallback(() => {
    const evento = eventoRef.current;
    if (!evento) return;
    void evento.prompt().then(() =>
      evento.userChoice.then(({ outcome }) => {
        if (outcome === "accepted") {
          eventoRef.current = null;
          setPromptDisponible(false);
          setInstalada(true);
        }
      }),
    );
  }, []);

  const descartar = useCallback(() => {
    setDescartado(true);
    try {
      localStorage.setItem(INSTALAR_DESCARTADO_KEY, "1");
    } catch {
      // Sin localStorage no persistimos, pero sí se oculta en esta sesión.
    }
  }, []);

  if (instalada || esStandalone() || descartado) {
    return {
      visible: false,
      promptDisponible,
      mostrarGuia: false,
      instalar,
      descartar,
    };
  }

  const movil = esMovil();
  // La guía solo para iOS (no hay prompt); en Android se espera el evento.
  const guia = movil && !promptDisponible && esIOS();
  return {
    visible: movil && (promptDisponible || guia),
    promptDisponible,
    mostrarGuia: guia,
    instalar,
    descartar,
  };
}
