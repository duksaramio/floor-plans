import type { FixtureKind, OpeningKind } from '../../types/floorplan'
import type { SymbolItem } from '../../data/symbols'

export function OpeningGlyph({
  kind,
  widthPx,
}: {
  kind: OpeningKind
  widthPx: number
}) {
  const half = widthPx / 2
  const wallGap = 18

  switch (kind) {
    case 'door-single':
      return (
        <g>
          <rect x={-half} y={-wallGap / 2} width={widthPx} height={wallGap} fill="#ffffff" />
          <line x1={-half} y1={-5} x2={-half} y2={5} stroke="#0f172a" strokeWidth={2} />
          <line x1={half} y1={-5} x2={half} y2={5} stroke="#0f172a" strokeWidth={2} />
          <path
            d={`M ${-half} 0 L ${-half} ${widthPx} A ${widthPx} ${widthPx} 0 0 0 ${half} 0`}
            fill="none"
            stroke="#334155"
            strokeWidth={1}
          />
          <line x1={-half} y1={0} x2={-half} y2={widthPx} stroke="#0f172a" strokeWidth={2.5} />
        </g>
      )
    case 'door-double': {
      const leaf = widthPx / 2
      return (
        <g>
          <rect x={-half} y={-wallGap / 2} width={widthPx} height={wallGap} fill="#ffffff" />
          <line x1={-half} y1={-5} x2={-half} y2={5} stroke="#0f172a" strokeWidth={2} />
          <line x1={half} y1={-5} x2={half} y2={5} stroke="#0f172a" strokeWidth={2} />
          <path
            d={`M ${-half} ${leaf} A ${leaf} ${leaf} 0 0 0 0 0`}
            fill="none"
            stroke="#334155"
            strokeWidth={1}
          />
          <path
            d={`M ${half} ${leaf} A ${leaf} ${leaf} 0 0 1 0 0`}
            fill="none"
            stroke="#334155"
            strokeWidth={1}
          />
          <line x1={-half} y1={0} x2={-half} y2={leaf} stroke="#0f172a" strokeWidth={2.2} />
          <line x1={half} y1={0} x2={half} y2={leaf} stroke="#0f172a" strokeWidth={2.2} />
        </g>
      )
    }
    case 'door-sliding':
      return (
        <g>
          <rect x={-half} y={-wallGap / 2} width={widthPx} height={wallGap} fill="#ffffff" />
          <line x1={-half} y1={-6} x2={-half} y2={6} stroke="#0f172a" strokeWidth={2} />
          <line x1={half} y1={-6} x2={half} y2={6} stroke="#0f172a" strokeWidth={2} />
          <rect x={-half} y={-3} width={half + 4} height={3} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.2} />
          <rect x={-4} y={0} width={half + 4} height={3} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
        </g>
      )
    case 'door-garage':
      return (
        <g>
          <rect x={-half} y={-wallGap / 2} width={widthPx} height={wallGap} fill="#ffffff" />
          <rect x={-half} y={-4} width={widthPx} height={8} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.5} />
          <line x1={-half} y1={0} x2={half} y2={0} stroke="#0f172a" strokeWidth={1} strokeDasharray="8 6" />
          <line x1={-half} y1={-8} x2={-half} y2={8} stroke="#0f172a" strokeWidth={2.5} />
          <line x1={half} y1={-8} x2={half} y2={8} stroke="#0f172a" strokeWidth={2.5} />
        </g>
      )
    case 'window':
      return (
        <g>
          <rect x={-half} y={-wallGap / 2} width={widthPx} height={wallGap} fill="#ffffff" />
          <rect x={-half} y={-6} width={widthPx} height={12} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.2} />
          <line x1={-half} y1={-1.5} x2={half} y2={-1.5} stroke="#0f172a" strokeWidth={1} />
          <line x1={-half} y1={1.5} x2={half} y2={1.5} stroke="#0f172a" strokeWidth={1} />
        </g>
      )
    case 'window-bay': {
      const proj = 18
      return (
        <g>
          <rect x={-half} y={-wallGap / 2} width={widthPx} height={wallGap} fill="#ffffff" />
          <path
            d={`M ${-half} 0 L ${-half * 0.62} ${proj} L ${half * 0.62} ${proj} L ${half} 0`}
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth={2}
          />
          <path
            d={`M ${-half + 3} -2 L ${-half * 0.62 + 2} ${proj - 4} L ${half * 0.62 - 2} ${proj - 4} L ${half - 3} -2`}
            fill="none"
            stroke="#0f172a"
            strokeWidth={1}
          />
        </g>
      )
    }
    case 'opening-cased':
      return (
        <g>
          <rect x={-half} y={-wallGap / 2} width={widthPx} height={wallGap} fill="#ffffff" />
          <line x1={-half} y1={-7} x2={-half} y2={7} stroke="#0f172a" strokeWidth={2.5} />
          <line x1={half} y1={-7} x2={half} y2={7} stroke="#0f172a" strokeWidth={2.5} />
          <line x1={-half} y1={0} x2={half} y2={0} stroke="#64748b" strokeWidth={0.9} strokeDasharray="4 4" />
        </g>
      )
  }
}

export function FixtureGlyph({
  kind,
  widthPx,
  heightPx,
}: {
  kind: FixtureKind
  widthPx: number
  heightPx: number
}) {
  const w = widthPx
  const h = heightPx
  const stroke = '#0f172a'
  const fill = '#ffffff'

  switch (kind) {
    case 'counter-l': {
      const d = Math.min(w * 0.34, h * 0.42, 52)
      return (
        <path
          d={`M 0 0 H ${w} V ${d} H ${d} V ${h} H 0 Z`}
          fill="#f8fafc"
          stroke={stroke}
          strokeWidth={1.6}
        />
      )
    }
    case 'counter-straight':
      return <rect x={0} y={0} width={w} height={h} fill="#f8fafc" stroke={stroke} strokeWidth={1.6} />
    case 'island':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill="#f8fafc" stroke={stroke} strokeWidth={1.6} />
          <line x1={0} y1={h * 0.72} x2={w} y2={h * 0.72} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />
        </g>
      )
    case 'stove': {
      const bx = [w * 0.28, w * 0.72]
      const by = [h * 0.3, h * 0.7]
      const r = Math.min(w, h) * 0.14
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={1.6} />
          <line x1={0} y1={h - 6} x2={w} y2={h - 6} stroke={stroke} strokeWidth={1} />
          {bx.map((cx) =>
            by.map((cy) => (
              <g key={`${cx}-${cy}`}>
                <circle cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth={1.3} />
                <circle cx={cx} cy={cy} r={r * 0.35} fill={stroke} />
              </g>
            )),
          )}
        </g>
      )
    }
    case 'sink-double': {
      const pad = 4
      const bw = (w - pad * 3) / 2
      const bh = h - pad * 2.4
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={fill} stroke={stroke} strokeWidth={1.4} />
          <rect x={pad} y={pad + 3} width={bw} height={bh} rx={4} fill="#f8fafc" stroke={stroke} strokeWidth={1.2} />
          <rect x={pad * 2 + bw} y={pad + 3} width={bw} height={bh} rx={4} fill="#f8fafc" stroke={stroke} strokeWidth={1.2} />
          <circle cx={pad + bw / 2} cy={pad + 3 + bh / 2} r={2.5} fill={stroke} />
          <circle cx={pad * 2 + bw * 1.5} cy={pad + 3 + bh / 2} r={2.5} fill={stroke} />
          <line x1={w / 2} y1={3} x2={w / 2} y2={13} stroke={stroke} strokeWidth={2} />
        </g>
      )
    }
    case 'fridge':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill="#f8fafc" stroke={stroke} strokeWidth={1.8} />
          <line x1={0} y1={h - 6} x2={w} y2={h - 6} stroke={stroke} strokeWidth={1.5} />
          <line x1={w * 0.5} y1={h - 6} x2={w * 0.5} y2={h} stroke={stroke} strokeWidth={1.5} />
          <line x1={w * 0.15} y1={h * 0.15} x2={w * 0.85} y2={h * 0.72} stroke="#cbd5e1" strokeWidth={1} />
          <line x1={w * 0.85} y1={h * 0.15} x2={w * 0.15} y2={h * 0.72} stroke="#cbd5e1" strokeWidth={1} />
        </g>
      )
    case 'bathtub':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={1.6} />
          <rect
            x={5}
            y={5}
            width={Math.max(8, w - 10)}
            height={Math.max(8, h - 10)}
            rx={Math.min(w, h) * 0.36}
            fill="#f8fafc"
            stroke={stroke}
            strokeWidth={1.2}
          />
          <circle cx={14} cy={h / 2} r={3} fill={stroke} />
        </g>
      )
    case 'shower':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={1.6} />
          <line x1={0} y1={0} x2={w} y2={h} stroke="#64748b" strokeWidth={0.9} />
          <line x1={w} y1={0} x2={0} y2={h} stroke="#64748b" strokeWidth={0.9} />
          <circle cx={w / 2} cy={h / 2} r={3.5} fill={fill} stroke={stroke} strokeWidth={1.4} />
        </g>
      )
    case 'toilet': {
      const tankH = h * 0.34
      return (
        <g>
          <rect x={w * 0.12} y={0} width={w * 0.76} height={tankH} rx={3} fill={fill} stroke={stroke} strokeWidth={1.4} />
          <ellipse
            cx={w / 2}
            cy={tankH + (h - tankH) * 0.48}
            rx={w * 0.36}
            ry={(h - tankH) * 0.46}
            fill={fill}
            stroke={stroke}
            strokeWidth={1.4}
          />
          <ellipse
            cx={w / 2}
            cy={tankH + (h - tankH) * 0.52}
            rx={w * 0.24}
            ry={(h - tankH) * 0.3}
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth={0.9}
          />
        </g>
      )
    }
    case 'vanity-single':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill="#f8fafc" stroke={stroke} strokeWidth={1.5} />
          <ellipse cx={w / 2} cy={h * 0.54} rx={Math.min(w * 0.26, 16)} ry={Math.min(h * 0.3, 12)} fill={fill} stroke={stroke} strokeWidth={1.2} />
          <circle cx={w / 2} cy={h * 0.54} r={2} fill={stroke} />
          <circle cx={w / 2} cy={h * 0.2} r={1.8} fill={stroke} />
        </g>
      )
    case 'vanity-double':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} fill="#f8fafc" stroke={stroke} strokeWidth={1.5} />
          <ellipse cx={w * 0.28} cy={h * 0.54} rx={Math.min(w * 0.14, 15)} ry={Math.min(h * 0.3, 11)} fill={fill} stroke={stroke} strokeWidth={1.2} />
          <circle cx={w * 0.28} cy={h * 0.54} r={2} fill={stroke} />
          <ellipse cx={w * 0.72} cy={h * 0.54} rx={Math.min(w * 0.14, 15)} ry={Math.min(h * 0.3, 11)} fill={fill} stroke={stroke} strokeWidth={1.2} />
          <circle cx={w * 0.72} cy={h * 0.54} r={2} fill={stroke} />
        </g>
      )
    case 'bed-king':
    case 'bed-queen':
    case 'bed-twin': {
      const isTwin = kind === 'bed-twin'
      const pw = isTwin ? w * 0.72 : w * 0.38
      const ph = h * 0.17
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={3} fill={fill} stroke={stroke} strokeWidth={1.6} />
          <rect x={0} y={0} width={w} height={h * 0.06} fill="#e2e8f0" stroke={stroke} strokeWidth={1.2} />
          {isTwin ? (
            <rect x={(w - pw) / 2} y={h * 0.1} width={pw} height={ph} rx={4} fill="#f8fafc" stroke={stroke} strokeWidth={1.1} />
          ) : (
            <>
              <rect x={w * 0.08} y={h * 0.1} width={pw} height={ph} rx={4} fill="#f8fafc" stroke={stroke} strokeWidth={1.1} />
              <rect x={w * 0.54} y={h * 0.1} width={pw} height={ph} rx={4} fill="#f8fafc" stroke={stroke} strokeWidth={1.1} />
            </>
          )}
          <path
            d={`M 0 ${h * 0.34} L ${w} ${h * 0.34} M 0 ${h * 0.42} L ${w * 0.25} ${h * 0.34} M ${w} ${h * 0.42} L ${w * 0.75} ${h * 0.34}`}
            fill="none"
            stroke={stroke}
            strokeWidth={1.1}
          />
        </g>
      )
    }
    case 'sofa-3': {
      const arm = Math.min(14, w * 0.1)
      const back = h * 0.26
      const cw = (w - arm * 2) / 3
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={4} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <rect x={0} y={0} width={w} height={back} rx={3} fill="#e2e8f0" stroke={stroke} strokeWidth={1.2} />
          <rect x={0} y={0} width={arm} height={h} rx={3} fill="#e2e8f0" stroke={stroke} strokeWidth={1.2} />
          <rect x={w - arm} y={0} width={arm} height={h} rx={3} fill="#e2e8f0" stroke={stroke} strokeWidth={1.2} />
          <line x1={arm + cw} y1={back} x2={arm + cw} y2={h} stroke={stroke} strokeWidth={1} />
          <line x1={arm + cw * 2} y1={back} x2={arm + cw * 2} y2={h} stroke={stroke} strokeWidth={1} />
        </g>
      )
    }
    case 'sofa-l': {
      const d = Math.min(w, h) * 0.36
      return (
        <g>
          <path
            d={`M 0 0 H ${w} V ${d} H ${d} V ${h} H 0 Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth={1.6}
          />
          <path
            d={`M 0 0 H ${w} V 12 H 12 V ${h} H 0 Z`}
            fill="#e2e8f0"
            stroke={stroke}
            strokeWidth={1.1}
          />
          <line x1={w * 0.35} y1={12} x2={w * 0.35} y2={d} stroke={stroke} strokeWidth={1} />
          <line x1={w * 0.67} y1={12} x2={w * 0.67} y2={d} stroke={stroke} strokeWidth={1} />
          <line x1={12} y1={h * 0.62} x2={d} y2={h * 0.62} stroke={stroke} strokeWidth={1} />
        </g>
      )
    }
    case 'armchair':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={5} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <rect x={0} y={0} width={w} height={h * 0.28} rx={4} fill="#e2e8f0" stroke={stroke} strokeWidth={1.2} />
          <rect x={0} y={0} width={w * 0.18} height={h} rx={4} fill="#e2e8f0" stroke={stroke} strokeWidth={1.2} />
          <rect x={w * 0.82} y={0} width={w * 0.18} height={h} rx={4} fill="#e2e8f0" stroke={stroke} strokeWidth={1.2} />
        </g>
      )
    case 'table-dining': {
      const inset = 12
      const tw = w - inset * 2
      const th = h - inset * 2
      const xs = [inset + tw * 0.18, inset + tw * 0.5, inset + tw * 0.82]
      return (
        <g>
          {xs.map((cx) => (
            <g key={cx}>
              <rect x={cx - 8} y={0} width={16} height={10} rx={2} fill="#f1f5f9" stroke={stroke} strokeWidth={1.1} />
              <rect x={cx - 8} y={h - 10} width={16} height={10} rx={2} fill="#f1f5f9" stroke={stroke} strokeWidth={1.1} />
            </g>
          ))}
          <rect x={inset} y={inset} width={tw} height={th} rx={3} fill={fill} stroke={stroke} strokeWidth={1.6} />
        </g>
      )
    }
    case 'table-round': {
      const cx = w / 2
      const cy = h / 2
      const rad = Math.min(w, h) * 0.34
      return (
        <g>
          {[0, 90, 180, 270].map((angle) => (
            <g key={angle} transform={`translate(${cx} ${cy}) rotate(${angle})`}>
              <rect x={-9} y={-rad - 11} width={18} height={9} rx={2} fill="#f1f5f9" stroke={stroke} strokeWidth={1.1} />
            </g>
          ))}
          <circle cx={cx} cy={cy} r={rad} fill={fill} stroke={stroke} strokeWidth={1.6} />
        </g>
      )
    }
    case 'desk':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill="#f8fafc" stroke={stroke} strokeWidth={1.5} />
          <rect x={w * 0.34} y={h * 0.2} width={w * 0.32} height={h * 0.2} rx={1} fill="#e2e8f0" stroke={stroke} strokeWidth={1} />
          <circle cx={w * 0.5} cy={h * 0.96} r={Math.min(10, h * 0.22)} fill={fill} stroke={stroke} strokeWidth={1.2} />
        </g>
      )
    case 'washer-dryer': {
      const half = w / 2
      return (
        <g>
          <rect x={0} y={0} width={half - 2} height={h} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <circle cx={(half - 2) / 2} cy={h * 0.55} r={Math.min(half, h) * 0.28} fill="#f8fafc" stroke={stroke} strokeWidth={1.1} />
          <line x1={0} y1={10} x2={half - 2} y2={10} stroke={stroke} strokeWidth={1} />
          <rect x={half + 2} y={0} width={half - 2} height={h} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <circle cx={half + 2 + (half - 2) / 2} cy={h * 0.55} r={Math.min(half, h) * 0.28} fill="#f8fafc" stroke={stroke} strokeWidth={1.1} />
          <line x1={half + 2} y1={10} x2={w} y2={10} stroke={stroke} strokeWidth={1} />
        </g>
      )
    }
  }
}

export function SymbolPreviewSvg({ item }: { item: SymbolItem }) {
  if (item.itemType === 'room') {
    return (
      <svg viewBox="0 0 48 32" className="symbol-preview" aria-hidden="true">
        <rect
          x={6}
          y={5}
          width={36}
          height={22}
          fill={item.dashed ? 'none' : '#f8fafc'}
          stroke="#0f172a"
          strokeWidth={1.8}
          strokeDasharray={item.dashed ? '4 3' : undefined}
        />
      </svg>
    )
  }

  if (item.itemType === 'opening') {
    const w = item.kind === 'door-garage' ? 36 : item.kind === 'window' || item.kind === 'window-bay' ? 32 : 24
    return (
      <svg viewBox="-26 -14 52 44" className="symbol-preview" aria-hidden="true">
        <line x1={-26} y1={0} x2={26} y2={0} stroke="#cbd5e1" strokeWidth={6} />
        <OpeningGlyph kind={item.kind} widthPx={w} />
      </svg>
    )
  }

  const maxW = 40
  const maxH = 26
  const ratio = item.defaultWidth / Math.max(0.5, item.defaultHeight)
  let pw = maxW
  let ph = pw / ratio
  if (ph > maxH) {
    ph = maxH
    pw = ph * ratio
  }
  const ox = (48 - pw) / 2
  const oy = (32 - ph) / 2

  return (
    <svg viewBox="0 0 48 32" className="symbol-preview" aria-hidden="true">
      <g transform={`translate(${ox} ${oy})`}>
        <FixtureGlyph kind={item.kind} widthPx={pw} heightPx={ph} />
      </g>
    </svg>
  )
}
