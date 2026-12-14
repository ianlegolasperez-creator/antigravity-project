export interface RankingRow {
  key: string;
  nombre: string;
  detalle?: string;
  puntos: number;
  participaciones: number;
}

const MEDAL_CLASSES = [
  "bg-gold text-fg",
  "bg-silver text-fg",
  "bg-bronze text-primary-fg",
];
const MEDAL_NAMES = ["Oro", "Plata", "Bronce"];

export function RankingsTable({
  titulo,
  filas,
}: {
  titulo: string;
  filas: RankingRow[];
}) {
  if (filas.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface p-6 text-sm text-fg-muted">
        Aún no hay datos para esta categoría.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full min-w-[22rem] text-left text-sm">
        <caption className="sr-only">{titulo}</caption>
        <thead className="bg-surface-muted text-xs uppercase text-fg-muted">
          <tr>
            <th scope="col" className="px-4 py-3">
              Puesto
            </th>
            <th scope="col" className="px-4 py-3">
              Nombre
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Puntos
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Participaciones
            </th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, index) => (
            <tr key={fila.key} className="border-t border-border">
              <td className="px-4 py-3">
                {index < 3 ? (
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${MEDAL_CLASSES[index]}`}
                    title={`Medalla de ${MEDAL_NAMES[index]}`}
                  >
                    <span className="sr-only">Puesto </span>
                    {index + 1}
                  </span>
                ) : (
                  <span className="pl-2 text-fg-muted">{index + 1}</span>
                )}
              </td>
              <td className="px-4 py-3">
                <span className="font-medium text-fg">{fila.nombre}</span>
                {fila.detalle ? (
                  <span className="block text-xs text-fg-muted">
                    {fila.detalle}
                  </span>
                ) : null}
              </td>
              <td className="px-4 py-3 text-right text-base font-bold text-fg">
                {fila.puntos}
              </td>
              <td className="px-4 py-3 text-right text-fg-muted">
                {fila.participaciones}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
