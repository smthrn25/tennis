# 球員模型（Blender + MakeHuman）

`models/player_m.glb`、`models/player_f.glb` 由這裡的腳本產生。

## 素材與授權
- 人體、骨架權重、皮膚、眼睛、眉毛、睫毛、頭髮、衣服、鞋子：MakeHuman 系統素材（CC0），透過 Blender 外掛 MPFB2 載入。
  - 素材：https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
  - MPFB2：https://files.makehumancommunity.org/plugins/ （外掛程式碼為 GPL，只用來產生模型，不包含在遊戲裡）
  - 授權說明：https://static.makehumancommunity.org/about/license.html （核心素材 CC0）

## 重新產生
需要 Python 3.13 與 `bpy`（pip 套件，Blender as a Python module），並安裝 MPFB2、把系統素材解壓到 MPFB 的使用者資料夾 `data/`。

```
python build.py m out/male.glb          # 建立人體（巨集：性別、年齡、肌肉…）、game_engine 骨架、眼睛眉毛睫毛、頭髮、鞋子、衣服
python3 textures.py m texm              # 可著色的貼圖（去色、除以平均亮度；衣服烘入 AO；由皮膚貼圖換算皮膚凹凸貼圖）。用一般有 Pillow 的 Python 跑
python process.py m out/male.blend texm out/male.glb   # 剪成網球短褲、上衣/短褲分材質、頭皮權重、移除隱藏部位、匯出 GLB
```
女生把 `m` 換成 `f`。

## 遊戲端
- 骨架 `game_engine`（53 根骨頭，含手指）。遊戲照原本的程序化骨架算出關節位置，再逐骨轉成旋轉（`updateRealPlayer`）。
- 材質名稱 `skin`、`shirt`、`shorts`、`hair`、`brows`、`lashes`、`eyes`、`shoes`，遊戲依配色著色；皮膚的頂點顏色 R 通道是頭皮權重（染成髮色）。

## v37 變更
- 新增往後梳髮型（`hair_swept`，MakeHuman short04）。
- 皮膚凹凸貼圖 `skin_n.jpg`：皮膚貼圖的亮度高通濾波後換算成法線。
- 頭皮染色的權重改成以所有髮型為準。
