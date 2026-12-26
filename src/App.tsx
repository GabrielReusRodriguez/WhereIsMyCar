import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAparcamiento } from "./hooks/useAparcamiento";
import { Marco } from "./components/Marco";
import { SelectorTipo } from "./components/SelectorTipo";
import { FormularioParking } from "./components/FormularioParking";
import { FormularioCalle } from "./components/FormularioCalle";
import { RegistroActivo } from "./components/RegistroActivo";
import { cambiarIdioma, type Idioma } from "./i18n";
import { InstalarApp } from "./components/InstalarApp";
import type { TipoAparcamiento } from "./types/aparcamiento";

const IDIOMAS: readonly Idioma[] = ["es", "ca"];

export default function App() {
  const { t, i18n } = useTranslation();
  const { aparcamiento, cargado, guardar, recoger } = useAparcamiento();
  const [tipoSeleccionado, setTipoSeleccionado] =
    useState<TipoAparcamiento | null>(null);

  const cerrarFormulario = () => setTipoSeleccionado(null);

  const guardarYCerrar = (
    datos: Parameters<typeof guardar>[0],
    foto?: Blob,
  ) => {
    void guardar(datos, foto);
    cerrarFormulario();
  };

  return (
    <main className="app">
      <Marco
        idioma={i18n.language === "ca" ? "ca" : "es"}
        idiomas={IDIOMAS}
        etiquetaIdioma={t("idioma.etiqueta")}
        titulo={t("app.titulo")}
        onCambiarIdioma={cambiarIdioma}
        pie={t("inicio.privacidad")}
      >
        <InstalarApp />
        {!cargado ? (
          <p className="cargando" role="status">
            {t("comun.cargando")}
          </p>
        ) : aparcamiento !== null ? (
          <RegistroActivo aparcamiento={aparcamiento} onRecoger={recoger} />
        ) : tipoSeleccionado === "parking" ? (
          <FormularioParking
            onGuardar={guardarYCerrar}
            onCancelar={cerrarFormulario}
          />
        ) : tipoSeleccionado === "calle" ? (
          <FormularioCalle
            onGuardar={guardarYCerrar}
            onCancelar={cerrarFormulario}
          />
        ) : (
          <SelectorTipo onSeleccionar={setTipoSeleccionado} calleDisponible />
        )}
      </Marco>
    </main>
  );
}
