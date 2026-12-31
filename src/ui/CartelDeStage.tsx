import estilos from './CartelDeStage.module.css';

/** Avisa en todas las pantallas que es la versión de prueba. No ocupa lugar ni tapa los toques: la app se ve como la de verdad. */
export function CartelDeStage() {
  return (
    <p className={estilos.cartel}>
      <span>Stage · prueba</span>
    </p>
  );
}
