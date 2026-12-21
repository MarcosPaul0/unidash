/** Módulo falso de um componente de `_charts`: renderiza só o nome e os indicadores recebidos. */
export function chartStub(name: string) {
  function Stub(props: { indicators?: unknown }) {
    return <div data-testid={name} data-indicators={JSON.stringify(props.indicators ?? null)} />;
  }
  return { [name]: Stub };
}
