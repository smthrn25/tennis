# 網球對決／貓咪網球 — 給 Claude 的專案說明

## 使用者的規則
- 用繁體中文回答，精簡、省字。
- 改好就直接上線：開 PR 並合併到 main（GitHub Pages 從 main 發佈），不用再問。
- 每次改 `index.html` 都要同時把 `sw.js` 的 `VERSION` 和 `index.html` 的 `VERSION_TAG` 加一版（兩個要一致，例如 v68 → v69），手機才會更新。
- 提交前先做語法檢查（抽出 `<script type="module">` 用 `node --check`）。
- 需要即時或事實資料時先上網查，並附來源；區分事實、推論、建議。

## 專案
- 手機橫向 3D 網球遊戲：`index.html`（主程式，three.js 0.187，CDN）、`js/`（模組：hero 人物、gait 步態、serve 真人發球動作、strokes 揮拍動作、arms 手臂解算、reach 撲球與跨步、kid 球童、react 真人反應動作（得分、失分、炫耀；由 `tools/moves/mk.sh` 產生，要改去改那裡）、cheer 慶祝動作（v104 起只有貓咪版用）、fans 觀眾的人（人物版；姿勢由繪圖晶片查 `models/crowd.bin`，由 `tools/crowd/` 的 people → moves → pack 產生，要改去改那裡）、crowd 觀眾的反應與聲音（人物版；`audio/crowd_*.mp3` 由 `tools/crowd_audio.py` 剪成，`CUT` 是剪輯表）、umpire 裁判與司線員（整句錄音 `audio/ump_en.bin`、`ump_zh.bin`，由 `tools/umpire.py` 產生；**不要用 `speechSynthesis`**：iPhone 上它一開口就會打斷遊戲其他聲音）、toon 卡通彈性與頭上符號與橫幅（v94 起只有貓咪版用）、villa 選單的 3D 灰泥立面與每一頁的牆（人物版；`PAGES` 是每頁的顏色、影子、人站哪裡，模型和光由 `tools/blender/villa.py` 產生）、arena 三座灰泥球場（人物版；配色與日夜光線在 `ARENA`，模型和烘焙光由 `tools/blender/arena.py`＋`tools/arena_tex.py` 產生）、bold 灰泥塊風格的橫幅與跳字與格子（`ground()`、`grain()`、`cell()`、`ball()`）、tones 三種場地的配色、paint 得分時拱廊影子掃過球場與噴漆大字、cutin 超級重擊與賽末點的特寫（人物版；大頭照也用同一座攝影棚）、cap 網球帽、foley 設計過的音效與場館回音（所有聲音都要接到 `sfx` 的總音量 `mas`，離開 App 時才收得乾淨）、stage 比賽中的光（地面、觀眾、看板的著色器）、gloss 球拍烤漆、spark 粒子引擎、fx 粒子特效、venues 球場、post 後製、rivals 對手、gauntlet 雙打闖關、career 生涯、drills 練習、gear 收藏、audio 錄音與音樂（三種選單音樂，只載入選到的）、show 開場與頒獎）、`fonts/`（標題字體，`tools/fonts.py` 產生；介面加了新字要重跑）、`img/`（`gear`、`rivals`：收藏商品照與對手大頭照，`tools/shots.js` 產生，新增收藏或對手要重跑；`plaster`、`plast`、`gobo-*`：灰泥材質與棕櫚／圍網／橄欖樹的影子，`tools/villa_tex.py` 產生；`villa-lm`、`arena-*`、`ground-*`：烘焙好的光；`cover*`、`ball`、圖示：`tools/blender/cover.py` 算圖後用 `tools/paint.py cover` 縮圖）、`audio/`（CC0 錄音）、`models/`（GLB）、`launch/`（iPhone 啟動圖）、`sw.js`（離線快取）、`server.js`（連線備援伺服器）。
- 美術方向「光影」（v109 起，網球版）：彩色灰泥牆、一個太陽（左上、觀看者背後）、硬影子一律往右下、一顆黃球。**黃色只給球和每頁最主要的按鈕**；平的字＝漆在牆上，凸起的灰泥塊＝可以按或選中，按下＝沉下去；不要外框線、金屬感、斜線、霓虹、可愛。我方＝藍 `#2447b8`，對手＝紅 `#d2502e`，字＝奶油 `#fff4e0`／墨 `#1c1230`。
- 介面樣式：網球版在 `<style id="sunCss">`（變數：`--pig` 牆的顏色、`--tx` 牆上的字、`--sh` 影子、`--h` 凸起多高），貓咪版在 `<style id="cuteCss">`；畫在畫面上的框和字用 `uiBox()`、`uiFont()`，會自動分兩版。
- 換場：網球版的 `window.ballWipe`（畫面從拱門退出來、換好、再穿進去）；`courtIn()`／`courtSoon()` 會先載入球場檔案。改球場模型或光要重烘（Blender 的 Python 套件 `bpy`，每座約幾分鐘），不要手改 `img/arena-*`。
- 改版號用 `tools/bump.sh <n>`（一次改完 `sw.js`、`VERSION_TAG` 和所有 `?v=`）；新增檔案要加進 `sw.js` 的 `CORE`，選單或第一場會用到的大檔也加進載入畫面的 `LIST`。圖或字體**同名改內容**時網址要帶 `?v=`（封面、球、字體已經有），不然手機更新後第一次打開會拿到舊檔。
- 觀眾：人物版走 `js/fans.js`＋`js/crowd.js`（比賽事件呼叫 `aud.point()`、`aud.hawk()`、`aud.taunt()`…）；舊的觀眾錄音和 `people.glb` 裡的 `crowd_*` 只有貓咪版（或 `crowd.bin` 載入失敗時）用。
- iPhone 離開 App 的「滋」：`sfx.kind()` 設定 `navigator.audioSession.type`（設定裡的「手機靜音時」），`sfx.sleep()`／`dip()`／`bye()` 先把總音量收掉再停；新的聲音一定要接在 `mas` 後面。
- 單次音效自己建節點時，要用 `FO.over(結束時間, 目的地, ...節點)` 登記（或在 `onended` 裡 `disconnect()`）；沒拆掉的節點會累積，聲音會越玩越卡（v108 修過）。
- 測試：用 Playwright 開 `index.html`；`window.__tennis` 有測試用的介面（`S`、`L`、`localPress`、`dbg.computeShot` 等）。
- README.md 有每一版的修改紀錄。

## 貓咪網球（cat edition）
- 網址 `…/tennis/cat/` → 轉到 `index.html?ed=cat`；和網球對決**共用同一份 `index.html`**。
- 開關：`<head>` 裡的 `window.CAT_ED`（改標題、主畫面名稱、圖示、manifest）；模組裡的 `CAT_ED`（選單文字、`catLooks()` 讓所有球員變貓、毛線球貼圖）。
- 貓模型：`tools/blender/cat.py` → `models/cat.glb`（metaball 零件）；遊戲裡 `makeCat()`／`makeCatGlb()`／`poseCat()` 把零件放到位（貓嘴在握拍處，底下仍跑人體動作，所以擊球判定不變）。打到球會 `sfx.meow()`。
- 貓咪版專屬的改動請用 `if (CAT_ED)` 包起來，不要影響網球對決。
- `cat/` 資料夾：轉址頁、manifest、圖示。

## 多個對話同時改的注意事項
- 網球版和貓咪版都改同一份 `index.html`：每次開工前先 `git fetch origin main` 並合併最新的 main，改完儘快合併，避免衝突。
- 各對話用自己的分支（`claude/…`），不要推到別的對話的分支。
