import { useEffect, useId, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";

export type FotoSeleccionada = {
  blob: Blob;
  url: string;
};

type Props = {
  foto: FotoSeleccionada | null;
  onCambio: (foto: FotoSeleccionada | null) => void;
  deshabilitado?: boolean;
};

export function FotoCoche({ foto, onCambio, deshabilitado = false }: Props) {
  const { t } = useTranslation();
  const idInput = useId();

  useEffect(() => {
    if (foto === null) return;
    const url = foto.url;
    return () => URL.revokeObjectURL(url);
  }, [foto]);

  const seleccionar = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0] ?? null;
    evento.target.value = "";

    if (archivo === null || !archivo.type.startsWith("image/")) return;
    onCambio({ blob: archivo, url: URL.createObjectURL(archivo) });
  };

  const quitar = () => {
    onCambio(null);
  };

  return (
    <div className="foto">
      <span className="foto__leyenda">{t("foto.titulo")}</span>

      <input
        id={idInput}
        className="foto__input"
        type="file"
        accept="image/*"
        capture="environment"
        onChange={seleccionar}
        disabled={deshabilitado}
      />

      {foto === null ? (
        <label
          className="marco-foto"
          htmlFor={idInput}
          aria-disabled={deshabilitado}
        >
          <CameraIcon />
          <span>{t("foto.ayuda")}</span>
        </label>
      ) : (
        <>
          <img className="foto__preview" src={foto.url} alt={t("foto.alt")} />
          <div className="foto__acciones">
            <label
              className="boton boton--secundario"
              htmlFor={idInput}
              aria-disabled={deshabilitado}
            >
              {t("foto.cambiar")}
            </label>
            <button
              type="button"
              className="boton boton--fantasma"
              onClick={quitar}
              disabled={deshabilitado}
            >
              {t("foto.quitar")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function CameraIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.6l1-1.8A1.6 1.6 0 0 1 9.6 3.4h4.8a1.6 1.6 0 0 1 1.5.8l1 1.8h1.6A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z" />
      <circle cx="12" cy="12.5" r="3.4" />
    </svg>
  );
}
