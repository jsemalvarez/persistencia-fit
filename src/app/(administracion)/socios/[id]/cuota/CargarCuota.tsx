'use client';

import { Formulario, useFormulario } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { type AntesDeCargar, limitesDeLaCuota, MEDIOS, revisarCuota, seEncima, sigueEl, venceEl } from '@/comun/cuota';
import { esFecha, fechaConMes } from '@/comun/fecha';
import { enPesos, escribirPrecio, limpiarPrecio, VENCIMIENTOS } from '@/comun/plan';
import { enUnaFrase } from '@/comun/texto';
import type { Plan } from '@/servidor/planes';
import { Campo } from '@/ui/Campo';
import { Opciones } from '@/ui/Opciones';
import estilos from './CargarCuota.module.css';

const MEDIOS_PARA_ELEGIR = Object.entries(MEDIOS).map(([valor, { nombre }]) => ({ valor, nombre }));

/** Cuándo empieza: donde termina la anterior, hoy, o el día que se escriba. */
type Escrito = { plan: string; precio: string; medio: string; empieza: string; dia: string };

type Props = { socio: { id: string; nombre: string }; antes: AntesDeCargar; planes: Plan[] };

/** Para anotar que un socio pagó. Antes de guardar dice hasta cuándo queda al día. */
export function CargarCuota({ socio, antes, planes }: Props) {
  const { hoy, vence } = antes;
  const { min, max } = limitesDeLaCuota(antes);
  const corriendo = vence !== null && vence >= hoy; // si paga antes, la nueva arranca cuando termina esta
  const puedeSeguir = vence !== null && vence >= min;
  const ultimo = planes.find(({ id }) => id === antes.plan) ?? (planes.length === 1 ? planes[0] : undefined);

  /** Desde cuándo y hasta cuándo cubre lo que está elegido, o null si todavía falta algo. */
  function queCubre({ plan, empieza, dia }: Escrito) {
    const elegido = planes.find(({ id }) => id === plan);
    if (!elegido) return null;
    const desde = empieza === 'sigue' && vence ? sigueEl(elegido.vencimiento, vence) : empieza === 'hoy' ? hoy : dia;
    return esFecha(desde) ? { desde, hasta: venceEl(elegido.vencimiento, desde) } : null;
  }
  const enLaApi = (datos: Escrito) => ({ plan: datos.plan, precio: datos.precio, medio: datos.medio, desde: queCubre(datos)?.desde ?? '' });

  const { datos, de, escribir, formulario } = useFormulario<keyof Escrito, { hasta: string }>({
    inicial: {
      plan: ultimo?.id ?? '',
      precio: ultimo ? escribirPrecio(ultimo.precio) : '',
      medio: '',
      // Si hace más de un mes que venció, seguir desde ese día no alcanza para ponerlo al día.
      empieza: puedeSeguir && venceEl(ultimo?.vencimiento ?? 'mes_desde_alta', vence) >= hoy ? 'sigue' : 'hoy',
      dia: '',
    },
    limpiar: (datos) => ({ ...datos, precio: limpiarPrecio(datos.precio) }),
    revisar: (datos) => {
      const { desde, ...errores } = revisarCuota(enLaApi(datos), antes);
      const cubre = queCubre(datos);
      const encimada = cubre && seEncima(antes, cubre.desde, cubre.hasta) && vence ? `Ya tiene pago hasta el ${fechaConMes(vence, hoy)}.` : undefined;
      const dia = datos.plan ? (desde ?? encimada) : undefined; // sin plan no se sabe qué días cubre
      return dia ? { ...errores, [datos.empieza === 'otro' ? 'dia' : 'empieza']: dia } : errores;
    },
    guardar: (datos) => mandar(`socios/${socio.id}/cuotas`, enLaApi(datos)),
    rechazos: { plan: { plan: 'Ese plan ya no está en venta. Recargá la página.' } },
    avisos: { encimada: { titulo: 'Ya le cargaron una cuota', texto: 'Recargá la página para ver hasta cuándo está al día.' } },
    alGuardar: () => window.location.replace(`/socios/${socio.id}`),
  });
  const cubre = queCubre(datos);
  const vencimiento = planes.find(({ id }) => id === datos.plan)?.vencimiento ?? 'mes_desde_alta';

  return (
    <Formulario {...formulario} titulo={`Cuota de ${socio.nombre}`} boton="Cargar la cuota" esperando="Cargando…" volver={`/socios/${socio.id}`}>
      <Opciones
        {...de('plan')}
        onChange={({ target: { value } }) => {
          const elegido = planes.find(({ id }) => id === value);
          if (elegido) escribir({ plan: value, precio: escribirPrecio(elegido.precio) });
        }}
        rotulo="Plan"
        opciones={planes.map(({ id, nombre, precio, vencimiento }) => ({
          valor: id,
          nombre,
          detalle: `${enPesos(precio)} · Vence ${enUnaFrase(VENCIMIENTOS[vencimiento].nombre)}`,
        }))}
      />
      <Campo
        {...de('precio')}
        rotulo="Cuánto pagó, en pesos"
        ayuda={datos.plan ? 'Es el precio del plan. Cambialo si le hiciste un descuento.' : 'Se completa solo al elegir el plan.'}
        inputMode="decimal"
      />
      <Opciones {...de('medio')} rotulo="Con qué pagó" opciones={MEDIOS_PARA_ELEGIR} cortas />
      {!corriendo && (
        <Opciones
          {...de('empieza')}
          rotulo="Desde cuándo"
          opciones={[
            ...(puedeSeguir ? [{ valor: 'sigue', nombre: 'Desde que venció', detalle: `El ${fechaConMes(sigueEl(vencimiento, vence), hoy)}.${vencimiento === 'mes_desde_alta' ? ' Conserva su día de siempre.' : ''}` }] : []),
            { valor: 'hoy', nombre: 'Desde hoy', detalle: `El ${fechaConMes(hoy, hoy)}.` },
            { valor: 'otro', nombre: 'Otro día', detalle: 'Por ejemplo, si pagó antes y no se cargó.' },
          ]}
        />
      )}
      {datos.empieza === 'otro' && <Campo {...de('dia')} rotulo="Qué día" type="date" min={vence && vence > min ? vence : min} max={max} />}
      <Resumen cubre={cubre} hoy={hoy} corriendo={corriendo} />
    </Formulario>
  );
}

/** Lo que va a pasar al guardar. Lo lee en voz alta el lector de pantalla cada vez que cambia. */
function Resumen({ cubre, hoy, corriendo }: { cubre: { desde: string; hasta: string } | null; hoy: string; corriendo: boolean }) {
  const dia = (fecha: string) => fechaConMes(fecha, hoy);
  return (
    <p role="status" className={estilos.resumen} data-vencida={(cubre && cubre.hasta < hoy) || undefined}>
      {!cubre ? null : cubre.hasta < hoy ? (
        <>
          <b>Sigue vencida</b> Esta cubre hasta el {dia(cubre.hasta)}. Para ponerlo al día, después cargá otra.
        </>
      ) : (
        <>
          <b>Queda al día hasta el {dia(cubre.hasta)}</b>
          {cubre.desde > hoy && ` Empieza el ${dia(cubre.desde)}${corriendo ? ', cuando termina la que tiene' : ''}.`}
        </>
      )}
    </p>
  );
}
