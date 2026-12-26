import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Aparcamiento, Direccion } from "../types/aparcamiento";
import { useAhora } from "../hooks/useAhora";
import { formatearDuracion, formatearFecha } from "../utils/fecha";
import { formatearCoordenadas, urlGoogleMaps } from "../utils/googleMaps";
import { DialogoConfirmacion } from "./DialogoConfirmacion";
import { FotoGuardada } from "./FotoGuardada";
import type { Idioma } from "../i18n";

type Props = {
  aparcamiento: Aparcamiento;
  onRecoger: () => void;
};

function formatearDireccion(direccion: Direccion): string {
  const base = `${direccion.calle} ${direccion.numero}`;
  return direccion.ciudad === undefined ? base : `${base}, ${direccion.ciudad}`;
}

const UNIDADES_TIEMPO = ["d", "h", "min", "s"] as const;
const PATRON_DURACION = /(\d+)\s*(d|h|min|s)/g;

/** Trocea "2 h 15 min" en pares [valor, unidad] para dar jerarquía visual. */
function partesDuracion(texto: string): { valor: string; unidad: string }[] {
  const partes: { valor: string; unidad: string }[] = [];
  for (const coincidencia of texto.matchAll(PATRON_DURACION)) {
    const unidad = coincidencia[2];
    if ((UNIDADES_TIEMPO as readonly string[]).includes(unidad)) {
      partes.push({ valor: coincidencia[1], unidad });
    }
  }
  return partes;
}

export function RegistroActivo({ aparcamiento, onRecoger }: Props) {
  const { t, i18n } = useTranslation();
  const [confirmando, setConfirmando] = useState(false);
  const ahora = useAhora();
  const idioma: Idioma = i18n.language === "ca" ? "ca" : "es";

  const confirmar = () => {
    setConfirmando(false);
    void onRecoger();
  };

  const duracion = formatearDuracion(ahora - aparcamiento.guardadoEn, idioma);

  return (
    <section className="registro" aria-labelledby="registro-titulo">
      <div className="registro__cabecera">
        <p className="registro__etiqueta">{t("guardado.titulo")}</p>
        <h2 id="registro-titulo" className="registro__tipo">
          {aparcamiento.tipo === "parking"
            ? t("guardado.tipoParking")
            : t("guardado.tipoCalle")}
        </h2>
        <p className="registro__hora">
          {t("guardado.hora", {
            fecha: formatearFecha(aparcamiento.guardadoEn, idioma),
          })}
        </p>
      </div>

      <p className="registro__tiempo">
        <span className="registro__tiempo-valor" aria-hidden="true">
          {partesDuracion(duracion).map(({ valor, unidad }) => (
            <span key={unidad} className="registro__tiempo-parte">
              {valor}
              <span className="registro__tiempo-unidad">{unidad}</span>
            </span>
          ))}
        </span>
        <span className="registro__tiempo-etiqueta" role="timer">
          {t("guardado.tiempoTranscurrido", { tiempo: duracion })}
        </span>
      </p>

      {aparcamiento.fotoId !== undefined && (
        <FotoGuardada fotoId={aparcamiento.fotoId} />
      )}

      {aparcamiento.tipo === "parking" && (
        <>
          <dl className="registro__datos">
            <div className="registro__dato">
              <dt>{t("parking.planta")}</dt>
              <dd>{aparcamiento.planta}</dd>
            </div>
            {aparcamiento.zona !== undefined && (
              <div className="registro__dato">
                <dt>{t("parking.zona")}</dt>
                <dd>{aparcamiento.zona}</dd>
              </div>
            )}
            <div className="registro__dato">
              <dt>{t("parking.plaza")}</dt>
              <dd>{aparcamiento.plaza}</dd>
            </div>
            {aparcamiento.ubicacion?.modo === "direccion" && (
              <div className="registro__dato registro__dato--ancho">
                <dt>{t("guardado.direccion")}</dt>
                <dd>{formatearDireccion(aparcamiento.ubicacion.direccion)}</dd>
              </div>
            )}
            {aparcamiento.ubicacion?.modo === "gps" && (
              <div className="registro__dato registro__dato--ancho">
                <dt>{t("guardado.coordenadas")}</dt>
                <dd>
                  {formatearCoordenadas(
                    aparcamiento.ubicacion.gps.lat,
                    aparcamiento.ubicacion.gps.lng,
                  )}
                </dd>
              </div>
            )}
          </dl>
        </>
      )}

      {aparcamiento.tipo === "calle" && (
        <dl className="registro__datos">
          {aparcamiento.modo !== "gps" && (
            <div className="registro__dato registro__dato--ancho">
              <dt>{t("guardado.direccion")}</dt>
              <dd>{formatearDireccion(aparcamiento.direccion)}</dd>
            </div>
          )}
          <div className="registro__dato">
            <dt>{t("guardado.pago")}</dt>
            <dd>
              {aparcamiento.dePago
                ? t("guardado.pagoSi")
                : t("guardado.pagoNo")}
            </dd>
          </div>
          {aparcamiento.modo !== "direccion" && (
            <div className="registro__dato registro__dato--ancho">
              <dt>{t("guardado.coordenadas")}</dt>
              <dd>
                {formatearCoordenadas(
                  aparcamiento.gps.lat,
                  aparcamiento.gps.lng,
                )}
              </dd>
            </div>
          )}
        </dl>
      )}

      <div className="registro__acciones">
        {aparcamiento.tipo === "parking" &&
          aparcamiento.ubicacion?.modo === "gps" && (
            <a
              className="boton boton--secundario boton--ancho"
              href={urlGoogleMaps(
                aparcamiento.ubicacion.gps.lat,
                aparcamiento.ubicacion.gps.lng,
              )}
              target="_blank"
              rel="noreferrer"
            >
              <IconoMapa />
              {t("guardado.verEnMaps")}
            </a>
          )}

        {aparcamiento.tipo === "calle" && aparcamiento.modo !== "direccion" && (
          <a
            className="boton boton--secundario boton--ancho"
            href={urlGoogleMaps(aparcamiento.gps.lat, aparcamiento.gps.lng)}
            target="_blank"
            rel="noreferrer"
          >
            <IconoMapa />
            {t("guardado.verEnMaps")}
          </a>
        )}

        <button
          type="button"
          className="boton boton--peligro boton--ancho"
          onClick={() => setConfirmando(true)}
        >
          {t("guardado.recoger")}
        </button>
      </div>

      <DialogoConfirmacion
        abierto={confirmando}
        titulo={t("guardado.confirmarTitulo")}
        texto={t("guardado.confirmarTexto")}
        etiquetaConfirmar={t("guardado.confirmarSi")}
        etiquetaCancelar={t("guardado.confirmarNo")}
        onConfirmar={confirmar}
        onCancelar={() => setConfirmando(false)}
      />
    </section>
  );
}

function IconoMapa() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}
