'use client';

import { Formulario, useFormulario } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { type DatosDelPlan as Datos, escribirPrecio, ESTADOS_DEL_PLAN, limpiarPlan, revisarPlan, VENCIMIENTOS } from '@/comun/plan';
import type { Plan } from '@/servidor/planes';
import { Campo } from '@/ui/Campo';
import { Opciones } from '@/ui/Opciones';

const NUEVO: Datos = { nombre: '', precio: '', vencimiento: 'mes_desde_alta', estado: 'activo' };

const enOpciones = (todos: Record<string, { nombre: string; hace: string }>) =>
  Object.entries(todos).map(([valor, { nombre, hace }]) => ({ valor, nombre, detalle: hace }));

/** Para crear un plan o, si ya existe, para corregirlo o retirarlo. */
export function DatosDelPlan({ plan }: { plan?: Plan }) {
  const { de, formulario } = useFormulario({
    inicial: plan
      ? { nombre: plan.nombre, precio: escribirPrecio(plan.precio), vencimiento: plan.vencimiento, estado: plan.activo ? 'activo' : 'retirado' }
      : NUEVO,
    limpiar: limpiarPlan,
    revisar: revisarPlan,
    guardar: (datos) => (plan ? mandar<{ id: string }>(`planes/${plan.id}`, datos, 'PUT') : mandar<{ id: string }>('planes', datos)),
    rechazos: { repetido: { nombre: 'Ya hay un plan con ese nombre.' } },
    alGuardar: ({ id }) => window.location.replace(`/cuotas#${id}`), // la lista lo marca
  });

  return (
    <Formulario
      {...formulario}
      titulo={plan ? 'Editar plan' : 'Crear plan'}
      boton={plan ? 'Guardar' : 'Crear plan'}
      esperando={plan ? 'Guardando…' : 'Creando…'}
      volver="/cuotas"
    >
      <Campo {...de('nombre')} rotulo="Nombre" ayuda={plan ? undefined : 'Por ejemplo "Mensual" o "Tres veces por semana".'} />
      <Campo
        {...de('precio')}
        rotulo="Precio en pesos"
        ayuda={plan ? 'Si lo cambiás, vale para las cuotas que cargues desde ahora.' : 'Por ejemplo 40.000.'}
        inputMode="decimal"
      />
      <Opciones {...de('vencimiento')} rotulo="Cuándo vence" opciones={enOpciones(VENCIMIENTOS)} />
      {plan && <Opciones {...de('estado')} rotulo="Estado" opciones={enOpciones(ESTADOS_DEL_PLAN)} />}
    </Formulario>
  );
}
