import { BOARD_THEMES, CHESS_SETS, SHOGI_STYLES } from "./skins";
import { useSkins } from "./SkinContext";

export function SkinPicker() {
  const { skins, setSkin } = useSkins();
  return (
    <div className="skin-picker" aria-label="棋局外观">
      <label>棋盘<select value={skins.board} onChange={(e) => setSkin({ board: e.target.value })}>{BOARD_THEMES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>国象<select value={skins.chessSet} onChange={(e) => setSkin({ chessSet: e.target.value })}>{CHESS_SETS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>将棋<select value={skins.shogiStyle} onChange={(e) => setSkin({ shogiStyle: e.target.value })}>{SHOGI_STYLES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    </div>
  );
}
