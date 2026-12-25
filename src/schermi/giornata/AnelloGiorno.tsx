/* un giorno del calendario: un cerchio che si riempie con quello che hai fatto */
export function AnelloGiorno({ quota, num, cls }: { quota: number; num: number; cls: string }) {
  const c = 2 * Math.PI * 15, q = Math.max(0, Math.min(1, quota));
  return (
    <svg className={'me-anello ' + cls} viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="15" className="me-anello-fondo" />
      {q > 0 ? <circle cx="18" cy="18" r="15" className="me-anello-pieno" strokeDasharray={(c * q).toFixed(1) + ' ' + c.toFixed(1)} transform="rotate(-90 18 18)" /> : null}
      <text x="18" y="18" dy=".35em" textAnchor="middle">{num}</text>
    </svg>
  );
}
