import type { ReactNode } from "react";
import type { Idioma } from "../i18n";

type Props = {
  idioma: Idioma;
  idiomas: readonly Idioma[];
  etiquetaIdioma: string;
  titulo: string;
  onCambiarIdioma: (idioma: Idioma) => void;
  children: ReactNode;
  pie: ReactNode;
};

/** Marco de la app: cabecera con marca e idioma, escenario y pie de privacidad. */
export function Marco({
  idioma,
  idiomas,
  etiquetaIdioma,
  titulo,
  onCambiarIdioma,
  children,
  pie,
}: Props) {
  return (
    <>
      <header className="cabecera">
        <div className="cabecera__marca">
          <img
            className="cabecera__logo"
            src="/icon.svg"
            alt=""
            width={28}
            height={28}
          />
          <h1 className="cabecera__titulo">{titulo}</h1>
        </div>
        <div className="idioma" role="group" aria-label={etiquetaIdioma}>
          {idiomas.map((opcion) => (
            <button
              key={opcion}
              type="button"
              className={
                idioma === opcion
                  ? "idioma__boton idioma__boton--activo"
                  : "idioma__boton"
              }
              aria-pressed={idioma === opcion}
              onClick={() => onCambiarIdioma(opcion)}
            >
              {opcion.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <section className="escenario">{children}</section>

      <footer className="pie">
        <svg
          className="pie__candado"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="10.5" width="16" height="10.5" rx="2.5" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
        </svg>
        <span>{pie}</span>
      </footer>
    </>
  );
}
