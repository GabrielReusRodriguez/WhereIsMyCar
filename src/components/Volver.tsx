import { useTranslation } from "react-i18next";

type Props = {
  onVolver: () => void;
};

/** Volver atrás de un formulario. */
export function Volver({ onVolver }: Props) {
  const { t } = useTranslation();

  return (
    <button type="button" className="volver" onClick={onVolver}>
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
        <path d="M15 6l-6 6 6 6" />
      </svg>
      {t("comun.volver")}
    </button>
  );
}
