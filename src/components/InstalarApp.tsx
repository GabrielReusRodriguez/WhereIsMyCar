import { useTranslation } from "react-i18next";
import { useInstalacion } from "../hooks/useInstalacion";

/** Franja con el enlace para instalar la app; solo en móvil y si aún no está instalada. */
export function InstalarApp() {
  const { t } = useTranslation();
  const { visible, promptDisponible, mostrarGuia, instalar, descartar } =
    useInstalacion();

  if (!visible) return null;

  return (
    <aside className="instalar" role="region" aria-label={t("instalar.titulo")}>
      <div className="instalar__texto">
        <strong className="instalar__titulo">{t("instalar.titulo")}</strong>
        {mostrarGuia ? (
          <ol className="instalar__pasos">
            {["paso1", "paso2", "paso3"].map((paso) => (
              <li key={paso}>{t(`instalar.${paso}`)}</li>
            ))}
          </ol>
        ) : (
          <p className="instalar__descripcion">
            {t("instalar.descripcion")}
          </p>
        )}
      </div>
      <div className="instalar__acciones">
        {!mostrarGuia && promptDisponible && (
          <button
            type="button"
            className="boton boton--primario instalar__boton"
            onClick={instalar}
          >
            {t("instalar.boton")}
          </button>
        )}
        {mostrarGuia && !promptDisponible && (
          <span className="instalar__nota">{t("instalar.sinPrompt")}</span>
        )}
        <button
          type="button"
          className="boton boton--fantasma instalar__boton"
          onClick={descartar}
        >
          {t("instalar.ahoraNo")}
        </button>
      </div>
    </aside>
  );
}
