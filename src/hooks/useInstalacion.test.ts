import { renderHook, act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  INSTALAR_DESCARTADO_KEY,
  useInstalacion,
} from "./useInstalacion";

type PromptEvent = Event & {
  prompt: ReturnType<typeof vi.fn>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function dispatchPromptEvent(outcome: "accepted" | "dismissed" = "accepted") {
  const evento = new Event("beforeinstallprompt") as PromptEvent;
  evento.prompt = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(evento, "userChoice", {
    value: Promise.resolve({ outcome }),
  });
  act(() => {
    window.dispatchEvent(evento);
  });
  return evento;
}

describe("useInstalacion", () => {
  beforeEach(() => {
    localStorage.clear();
    // Entorno jsdom: no es standalone y el UA es de escritorio → no visible.
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (consulta: string) => ({
        matches: false,
        media: consulta,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        onchange: null,
        dispatchEvent: vi.fn(),
      }),
    });
  });

  it("no se ve en escritorio aunque llegue beforeinstallprompt", () => {
    const { result } = renderHook(() => useInstalacion());
    dispatchPromptEvent();
    expect(result.current.visible).toBe(false);
  });

  it("en Android sin evento aún no se muestra nada", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (consulta: string) => ({
        matches: consulta === "(pointer: coarse)",
        media: consulta,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        onchange: null,
        dispatchEvent: vi.fn(),
      }),
    });
    Object.defineProperty(window.navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (Linux; Android 14) Chrome/120.0",
    });
    const { result } = renderHook(() => useInstalacion());
    expect(result.current.visible).toBe(false); // sin evento aún
    dispatchPromptEvent();
    expect(result.current.visible).toBe(true);
    expect(result.current.promptDisponible).toBe(true);
    expect(result.current.mostrarGuia).toBe(false);
  });

  it("en iPhone muestra la guía sin esperar evento", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (consulta: string) => ({
        matches: consulta === "(pointer: coarse)",
        media: consulta,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        onchange: null,
        dispatchEvent: vi.fn(),
      }),
    });
    Object.defineProperty(window.navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/605.1",
    });
    const { result } = renderHook(() => useInstalacion());
    expect(result.current.visible).toBe(true);
    expect(result.current.mostrarGuia).toBe(true);
  });

  it("instalar lanza prompt y se oculta si el usuario acepta", async () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (consulta: string) => ({
        matches: consulta === "(pointer: coarse)",
        media: consulta,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        onchange: null,
        dispatchEvent: vi.fn(),
      }),
    });
    Object.defineProperty(window.navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (Linux; Android 14) Chrome/120.0",
    });
    const { result } = renderHook(() => useInstalacion());
    const evento = dispatchPromptEvent();
    act(() => {
      result.current.instalar();
    });
    expect(evento.prompt).toHaveBeenCalledOnce();
    await act(async () => {
      await evento.userChoice;
    });
    expect(result.current.promptDisponible).toBe(false);
    expect(result.current.visible).toBe(false);
  });

  it("descartar persiste y oculta el enlace", () => {
    const { result } = renderHook(() => useInstalacion());
    act(() => {
      result.current.descartar();
    });
    expect(localStorage.getItem(INSTALAR_DESCARTADO_KEY)).toBe("1");
    expect(result.current.visible).toBe(false);
  });

  it("tras appinstalled el prompt deja de estar disponible", () => {
    const { result } = renderHook(() => useInstalacion());
    dispatchPromptEvent();
    expect(result.current.promptDisponible).toBe(true);
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(result.current.promptDisponible).toBe(false);
  });
});
