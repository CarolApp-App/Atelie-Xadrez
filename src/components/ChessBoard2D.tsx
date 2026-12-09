import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { BoardTheme, PieceColor, PieceType } from '../types/chess';
import { ChessPieceSvg } from './ChessPieceSvg';

export interface ChessBoard2DProps {
  fen: string;
  selectedSquare: Square | null;
  legalTargets: Array<{ to: Square; isCapture: boolean }>;
  lastMove: { from: string; to: string } | null;
  checkSquare: Square | null;
  hintArrow: { from: string; to: string } | null;
  theme: BoardTheme;
  orientation: PieceColor;
  interactive: boolean;
  onSquareClick: (square: Square) => void;
  onDirectMove: (from: Square, to: Square) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

const THEME_CLASSES: Record<
  BoardTheme,
  {
    frame: string;
    lightSq: string;
    darkSq: string;
    lightCoord: string;
    darkCoord: string;
  }
> = {
  walnut: {
    frame: 'bg-[#2a1b12] border-[#6e472b]/60',
    lightSq: 'bg-[#eadbc2]',
    darkSq: 'bg-[#8b5e3c]',
    lightCoord: 'text-[#6e472b]',
    darkCoord: 'text-[#eadbc2]',
  },
  marble: {
    frame: 'bg-[#171a21] border-white/15',
    lightSq: 'bg-[#ebeae4]',
    darkSq: 'bg-[#4f5869]',
    lightCoord: 'text-[#424957]',
    darkCoord: 'text-[#ebeae4]',
  },
  gold: {
    frame: 'bg-[#14171d] border-[#c89d54]/45',
    lightSq: 'bg-[#e3c78a]',
    darkSq: 'bg-[#454f61]',
    lightCoord: 'text-[#4f3b15]',
    darkCoord: 'text-[#e3c78a]',
  },
};

function squareToPercentCenter(
  sq: string,
  orientation: PieceColor
): { x: number; y: number } {
  const fileIdx = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rankIdx = RANKS.indexOf(sq[1] as (typeof RANKS)[number]);
  const col = orientation === 'w' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'w' ? rankIdx : 7 - rankIdx;
  return {
    x: col * 12.5 + 6.25,
    y: row * 12.5 + 6.25,
  };
}

export const ChessBoard2D: React.FC<ChessBoard2DProps> = ({
  fen,
  selectedSquare,
  legalTargets,
  lastMove,
  checkSquare,
  hintArrow,
  theme,
  orientation,
  interactive,
  onSquareClick,
  onDirectMove,
}) => {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<{
    from: Square;
    piece: { type: PieceType; color: PieceColor };
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);

  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const clearDrag = () => {
      setDragState(null);
      dragOriginRef.current = null;
    };
    window.addEventListener('blur', clearDrag);
    return () => window.removeEventListener('blur', clearDrag);
  }, []);

  const chess = useMemo(() => new Chess(fen), [fen]);
  const board = useMemo(() => chess.board(), [chess]);
  const turn = chess.turn();
  const palette = THEME_CLASSES[theme];

  const legalMap = useMemo(() => {
    const map = new Map<Square, boolean>();
    legalTargets.forEach((t) => map.set(t.to, t.isCapture));
    return map;
  }, [legalTargets]);

  const rows = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  const getSquareAtPoint = (clientX: number, clientY: number): Square | null => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }
    const colIdx = Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8)));
    const rowIdx = Math.min(7, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8)));
    const f = cols[colIdx];
    const r = rows[rowIdx];
    return `${FILES[f]}${RANKS[r]}` as Square;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, sq: Square) => {
    if (!interactive) return;
    const piece = chess.get(sq);
    // Allow dragging own turn piece, or tapping any square when a piece is selected
    if (piece && piece.color === turn) {
      gridRef.current?.setPointerCapture?.(e.pointerId);
      dragOriginRef.current = { x: e.clientX, y: e.clientY };
      setDragState({
        from: sq,
        piece: { type: piece.type, color: piece.color },
        x: e.clientX,
        y: e.clientY,
        moved: false,
      });
    } else {
      onSquareClick(sq);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState || !dragOriginRef.current) return;
    const dist = Math.hypot(
      e.clientX - dragOriginRef.current.x,
      e.clientY - dragOriginRef.current.y
    );
    if (dist > 6 || dragState.moved) {
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              x: e.clientX,
              y: e.clientY,
              moved: true,
            }
          : null
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    const { from, moved } = dragState;
    setDragState(null);
    dragOriginRef.current = null;

    if (!moved) {
      onSquareClick(from);
      return;
    }

    const targetSq = getSquareAtPoint(e.clientX, e.clientY);
    if (targetSq && targetSq !== from) {
      onDirectMove(from, targetSq);
    } else {
      onSquareClick(from);
    }
  };

  const arrowCoords = useMemo(() => {
    if (!hintArrow || !hintArrow.from || !hintArrow.to) return null;
    const p1 = squareToPercentCenter(hintArrow.from, orientation);
    const p2 = squareToPercentCenter(hintArrow.to, orientation);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return null;
    // Shorten end slightly so arrowhead lands cleanly inside target square
    const shrink = 3.2;
    const ex = p2.x - (dx / len) * shrink;
    const ey = p2.y - (dy / len) * shrink;
    return { x1: p1.x, y1: p1.y, x2: ex, y2: ey };
  }, [hintArrow, orientation]);

  return (
    <div
      className={`relative w-full aspect-square rounded-xl p-1.5 sm:p-2 border shadow-2xl select-none ${palette.frame}`}
    >
      <div
        ref={gridRef}
        className="relative w-full h-full grid grid-cols-8 grid-rows-8 rounded-lg overflow-hidden touch-none"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          setDragState(null);
          dragOriginRef.current = null;
        }}
      >
        {rows.map((r, visualRowIdx) =>
          cols.map((f, visualColIdx) => {
            const sq = `${FILES[f]}${RANKS[r]}` as Square;
            const isLight = (r + f) % 2 === 0;
            const piece = board[r][f];
            const isSelected = selectedSquare === sq;
            const isLastMove =
              lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isCheckSq = checkSquare === sq;
            const isLegal = legalMap.has(sq);
            const isCaptureTarget = legalMap.get(sq) === true;
            const isBeingDragged = dragState?.moved && dragState.from === sq;

            const showRankLabel = visualColIdx === 0;
            const showFileLabel = visualRowIdx === 7;
            const coordColor = isLight ? palette.lightCoord : palette.darkCoord;

            return (
              <div
                key={sq}
                role="button"
                tabIndex={0}
                aria-label={`Casa ${sq}`}
                onPointerDown={(e) => handlePointerDown(e, sq)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSquareClick(sq);
                  }
                }}
                className={`relative flex items-center justify-center cursor-pointer transition-colors duration-100 ${
                  isLight ? palette.lightSq : palette.darkSq
                }`}
              >
                {/* Last move warm tint */}
                {isLastMove && (
                  <div className="absolute inset-0 bg-[#f6c445]/35 pointer-events-none" />
                )}

                {/* Selected square highlight */}
                {isSelected && (
                  <div className="absolute inset-0 bg-[#e5a93b]/55 ring-2 ring-inset ring-[#fff3c4]/80 pointer-events-none" />
                )}

                {/* Check crimson radial glow */}
                {isCheckSq && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(220,38,38,0.82) 0%, rgba(220,38,38,0.35) 62%, transparent 100%)',
                    }}
                  />
                )}

                {/* Algebraic coordinates tucked cleanly inside edge squares */}
                {showRankLabel && (
                  <span
                    className={`absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-bold leading-none pointer-events-none opacity-75 ${coordColor}`}
                  >
                    {RANKS[r]}
                  </span>
                )}
                {showFileLabel && (
                  <span
                    className={`absolute bottom-0.5 right-1 text-[9px] sm:text-[10px] font-bold leading-none pointer-events-none opacity-75 ${coordColor}`}
                  >
                    {FILES[f]}
                  </span>
                )}

                {/* Piece */}
                {piece && !isBeingDragged && (
                  <div
                    className={`relative z-10 w-[86%] h-[86%] transition-transform duration-150 ${
                      isSelected ? 'scale-105 -translate-y-0.5' : ''
                    }`}
                  >
                    <ChessPieceSvg
                      type={piece.type}
                      color={piece.color}
                      theme={theme}
                    />
                  </div>
                )}

                {/* Legal Move Indicators */}
                {isLegal && !isCaptureTarget && (
                  <div className="absolute z-20 w-[30%] h-[30%] rounded-full bg-black/28 pointer-events-none" />
                )}
                {isLegal && isCaptureTarget && (
                  <div className="absolute inset-[6%] z-20 rounded-full border-[3.5px] sm:border-[4.5px] border-black/32 pointer-events-none" />
                )}
              </div>
            );
          })
        )}

        {/* Best-Move SVG Arrow Overlay */}
        {arrowCoords && (
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full z-30 pointer-events-none"
          >
            <defs>
              <marker
                id="best-move-arrowhead"
                markerWidth="4.2"
                markerHeight="4.2"
                refX="2.5"
                refY="2.1"
                orient="auto"
              >
                <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#10b981" />
              </marker>
            </defs>
            <line
              x1={arrowCoords.x1}
              y1={arrowCoords.y1}
              x2={arrowCoords.x2}
              y2={arrowCoords.y2}
              stroke="#10b981"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeOpacity="0.88"
              markerEnd="url(#best-move-arrowhead)"
            />
          </svg>
        )}
      </div>

      {/* Floating Piece Ghost during Touch / Mouse Drag */}
      {dragState && dragState.moved && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{
            left: dragState.x,
            top: dragState.y,
            width: '58px',
            height: '58px',
            transform: 'translate(-50%, -62%) scale(1.15)',
          }}
        >
          <ChessPieceSvg
            type={dragState.piece.type}
            color={dragState.piece.color}
            theme={theme}
          />
        </div>
      )}
    </div>
  );
};
