# Starnet／貓咪網球 — 給 Claude 的專案說明

## 使用者的規則
- 用繁體中文回答，精簡、省字。
- 改好就直接上線：開 PR 並合併到 main（GitHub Pages 從 main 發佈），不用再問。
- 每次改 `index.html` 都要同時把 `sw.js` 的 `VERSION` 和 `index.html` 的 `VERSION_TAG` 加一版（兩個要一致，例如 v68 → v69），手機才會更新。
- 提交前先做語法檢查（抽出 `<script type="module">` 用 `node --check`）。
- 需要即時或事實資料時先上網查，並附來源；區分事實、推論、建議。

- 遊戲名字是英文 **Starnet**（v117 起，使用者選的；畫面上寫 `STARNET`），以前叫「網球對決」。網址、`tennisduel_` 開頭的存檔名稱和連線代碼的前綴**不可以改**，不然存檔會不見。

## 專案
- 手機橫向 3D 網球遊戲：`index.html`（主程式，three.js 0.187，CDN）、`js/`（模組：human 人物版的真實人物（36 張臉 `FACES`、臉的表情、布料；貓咪版原樣轉給 hero）、hero 舊人物（貓咪版在用）、gait 步態、serve 真人發球動作、strokes 揮拍動作、arms 手臂解算、reach 撲球與跨步、kid 球童、react 真人反應動作（得分、失分、炫耀、站著休息 `im`/`iw`；由 `tools/moves/mk.sh` 產生：`clips.json` 剪哪幾秒、`bake.py` 轉成骨頭、`react.src.js` 怎麼播，要改去改那裡）、cheer 慶祝動作（v104 起只有貓咪版用）、fans 觀眾的人（人物版；姿勢由繪圖晶片查 `models/crowd.bin`，由 `tools/crowd/` 的 people → moves → pack 產生，要改去改那裡）、crowd 觀眾的反應與聲音（人物版；`audio/crowd_*.mp3` 由 `tools/crowd_audio.py` 剪成，`CUT` 是剪輯表）、umpire 裁判與司線員（整句錄音 `audio/ump_en.bin`、`ump_zh.bin`，由 `tools/umpire.py` 產生；**不要用 `speechSynthesis`**：iPhone 上它一開口就會打斷遊戲其他聲音）、toon 卡通彈性與頭上符號與橫幅（v94 起只有貓咪版用）、words 比賽畫面上的字、量表、閃光（人物版；細白字，不用框）、signs 十二星座的資料（日期、元素、星圖；`ELS`、`SIGNS`、`signOf()`）、elem 元素與守護獸（人物版；全場變暗、對面看台上空的守護獸、球的尾巴、地面裂紋；`O.at` 是牠的位置和大小）、power 每個星座的大招能力（只有規則；`POWERS` 名稱、說明、弱點，`SHOT`、`SWIM`、`DASH`、`HOLD`、`STUN`、`POOL`、`SLOW`、`SLIDE`… 是強弱；遊戲把需要的東西用 `X` 交給它；`cfg.ab` 的比賽才有：單打的快速比賽、錦標賽、生涯、連線；`tryAb` 是試玩，每分補滿氣勢；連線用 `{t:'ab'}`，對方要 `rv` 4 以上）、guards 能力的畫面（動物怎麼動、光點、傾斜的地面、弓箭、水、毒；雙子的分身由 `index.html` 的 `drawTwins()` 畫）、beast 光做的整隻動物（身體 `models/b-*.bin` 由 `tools/guard/` 的 lion.py、fish.py、claw.py、aries.py、taurus.py、capri.py、scorp.py（有蹄的共用 hoof.py）→ alive.py 產生；獅子、公羊、公牛有動作檔 `b-*-moves.bin`，其他的在 guards 用 `turns()` 彎骨頭；聲音 `audio/b-lion.mp3`、`b-bull.mp3` 由 `tools/beasts.py`；內容改了把 `js/beast.js` 和 `sw.js` 裡 `b-` 的 `?h=` 加一）、vfx 粒子引擎（人物版：線、光點、煙、碎塊、薄片；會被球場的燈照亮，`see()` 讓球周圍的煙變透明；煙的圖 `img/puffs.webp` 由 `tools/fx/` 的流體模擬產生）、effects 粒子用在哪裡（人物版：擊球、大招、蓄力、球軌、彈地、煙火；四種元素在 `E`）、arena 三座球場（人物版；配色與日夜光線在 `ARENA`，模型和烘焙光由 `tools/blender/stadium.py`＋`tools/arena_tex.py` 產生）、bowl 上層看台、遠處的觀眾、外面的景色（人物版；`img/crowd.webp` 由 `tools/crowd/far.js`、`img/town-hard-*` 由 `tools/blender/skyline.py`、`img/town-clay-*`、`town-grass-*` 由 `tools/view.py` 產生）、film 開場片（人物版；只在第一次打開時播，設定裡可以再看；`img/film.mp4`、`audio/film.mp3` 用 `tools/film/` 重拍，畫面上不可以有真人名字）、tones 三種場地的配色、bond 連線開場：兩個人的星座在天上連起來、關係、對戰紀錄（人物版；關係的字在 signs 的 `bond()`，只看天上的位置，不寫運勢）、paint 得分時影子掃過球場與噴漆大字、cutin 局末點、賽末點的特寫（人物版；大招**不可以**有橫幅或特寫，會擋住球；大頭照也用同一座攝影棚）、cap 網球帽、court 球場上的聲音（人物版，v122：擊球、彈地、觸網、腳步、急停、喊聲、喘氣；真實錄音 `audio/court.bin` 由 `tools/court_audio.py` 剪成，內容改了把 `js/court.js` 和 `sw.js` 裡的 `?h=` 加一；重量、喊聲、音量是使用者聽過選的，不要自己改；喊聲只在用力時）、foley 設計過的音效與場館回音（所有聲音都要接到 `sfx` 的總音量 `mas`，離開 App 時才收得乾淨）、stage 比賽中的光（地面、觀眾、看板的著色器）、gloss 球拍烤漆、spark 與 fx（v112 起只有貓咪版用的粒子）、venues 球場、post 後製（`wave()`：空氣波，畫面折一下）、rivals 對手、gauntlet 雙打闖關、career 生涯、drills 練習、gear 收藏、audio 錄音與音樂（三種選單音樂，只載入選到的）、show 開場與頒獎）、`fonts/`（標題字體，`tools/fonts.py` 產生；介面加了新字要重跑）、`img/`（`gear`、`rivals`：收藏商品照與對手大頭照，`tools/shots.js`＋`tools/shots.py` 產生，新增收藏或對手要重跑；`em`：十二個守護獸的徽章，`tools/guard/emblem.py`；`elem`：裂紋、水波、雲、火花的貼圖，`tools/elem_tex.py`；`sweep`：得分時掃過球場的影子；`plaster`：牆面細紋，`tools/arena_tex.py plaster`；`arena-*`、`ground-*`：烘焙好的光；`cover*`：在遊戲裡拍的（`tools/film/still.js`）；圖示：`tools/blender/cover.py`）、`audio/`（CC0 錄音）、`models/`（GLB；`man.glb`、`woman.glb`、`staff.glb`、`heads/*.glb` 由 `tools/people/` 從 Microsoft Rocketbox（MIT）產生，內容改了要把網址的 `?h=` 加一；`g-*.glb` 是十二個守護獸，由 `tools/guard/sculpt.py`、`make.py` 產生；`t-*.bin` 是牠們的光絲，由 `tools/guard/threads.py` 產生，`CFG` 裡 `solid` 那幾塊（臉、爪、角）是實的；`hair/*.bin` 是一根一根的頭髮，`tools/people/strands.py`；臉用 `heads.py --hair --hi` → `squeeze.py`；上衣的皺褶用 `cloth.py`）、`launch/`（iPhone 啟動圖，`tools/launch.js`）、`sw.js`（離線快取）、`server.js`（連線備援伺服器）。
- 美術方向「夜場與星座」（v110 起，網球版；使用者親自選的）：**真實為主，特效奇幻**。實景大畫面、字很少、深藍夜色加白、細長現代體。每個人的星座決定元素（火土風水）和守護獸。不要：鮮豔的顏色、灰泥房子、外框和色塊、金屬感、斜線、可愛、擋住球的橫幅。元素的顏色只屬於星座，其他地方一律白或深藍。
- 大招：鏡頭不切、球永遠看得到；全場燈光變暗，守護獸的星光出現在對面看台上空。用它得分後才有正面慢動作重播（單機，`startReplay('front')`）。四種元素的差別在 `SUPER`（火快、土重、風彎、水低），十二星座各自的變化在 `js/signs.js` 的 `SUPS`、平常的小特長在 `TRAITS`（數值在 `traitSp()`、`traitErr()` 和各處的 `trait()`；使用者選「兩個都要」，但輸贏靠技術，要公平），改數值後要重跑平衡測試，而且**一定在界內**。兩個大招對撞（`S.clash` → `pfx.clash()`）只有畫面，不影響球；神話一句話在 `MYTHS`；球衣背後的星圖在 hero 的 `kitTex()`、球拍線床的在 `stringsOf()`；進場與勝利時守護獸站在球員旁邊（`behindP()`）。
- 名稱一律叫「大招」（v124，使用者改的；以前叫「超級重擊」，舊的 README 紀錄不用改）。**接大招的人要受影響**（v124，使用者說「對面接太輕鬆」）：`HURT`、`hurtBy()`、`computeShot()` 的 `he`；火燙手（這球和接下來兩球失準）、土震退（又短又慢、腳步重）、風帶偏（回到對手面前）、水打滑（只能撈高）；電腦、玩家、連線同一套規則，「完美」少三成、大招對大招沒影響；只放慢腳步，不推人；對手頭上只出現兩個字，不可以蓋住他。v125 使用者要更強：目前對手沒接到或接失誤約 35～50%、最後拿下約 81～88%，四種元素差不多；腳上的效果跟著慢的時間走（`pfx.drag()`）。
- 切球、小球的彈跳（v124，使用者說太低）：`SURF` 的 `sliceUp`；硬地約 73、67 公分，草地 48、45 公分（接球要高過 25 公分才打得到，不要再調到那麼低）。電腦看下旋球晚一點（`read`），切球和小球才有價值。（球彈地後 `b.w` 會乘 0.3，要判斷「這是下旋球」不能只看彈地後的 `b.w`。）
- 殺球：電腦在網前（8 公尺內）接對手的殺球要算反應時間（`aiHit()` 的 `snap`、`S.hitAt`）：多半來不及，或碰到但掉在自己這邊；真的碰回來約 0～5%（v126，使用者說「太常發生、不合理」）。
- 下手發球（v126，使用者說太強）：只是偶爾用的奇襲，得分率要低於一般發球；落點離網 3.2 公尺以上、不貼邊、彈得高；電腦等球彈高再進攻，連續用會站得更前面（`S.unN`）。
- 每個星座的大招能力（v130 十二個都有；使用者的構想，取代「化生」，化生不要再加回來）：按大招時守護獸下來幫忙，十二種都不同、各有弱點、強弱差不多。牡羊「衝鋒」、金牛「頂回」、雙子「分身」、巨蟹「鉗住」、獅子「獅吼」、處女「指引」、天秤「傾斜」、天蠍「毒尾」、射手「雙箭」、摩羯「登躍」、水瓶「傾瓶」、雙魚「逐流」（說明在 `POWERS`）。
  - **什麼時候來由玩家按鍵決定**；只有雙魚、牡羊、摩羯按下去時可以帶著人走（看得出是動物載的，不可以瞬移），其他時候走路只聽搖桿。不可以一出來就得分。球永遠看得到：獅子站在球場外面（使用者說牠會擋），動物擋在鏡頭和球中間的部分會變透明（`uBall`）。動物要兇、要帥，不可愛；聲音用真的動物錄音。
  - 蟹螯夾 0.85 秒（使用者說原本約半秒太短），魚使用者說不用改。
  - 雙子、處女、天秤、射手、水瓶維持星座原本的樣子：守護獸留在看台上空（`INSKY`），球場上只有一樣效果；其他七個在球場上，看台上空就不出現。
  - 改了強弱要重跑模擬：以沒有能力的大招當基準（那一分拿下的比例，普通約 86～91%、困難約 75%），十二個都要在普通 83～92%、困難 60～78% 左右。
- 一般擊球**不可以**噴元素的光或火（v119，使用者說「很干擾」）：只有白光和毛屑；元素只屬於大招，而且不可以包住球。
- 接球：地上的圈是**球的落點**（v121 使用者要的，不要改成別的）。**走向只聽搖桿，程式不可以推、拉、擋、自動補步**（v123，使用者說「很不舒服」；v120～v122 的 `smallSteps()` 已拿掉）；只有按住擊球鍵、球已經搆得到時腳步放慢（`feet()`，只縮小速度、不改方向）。想讓擊球更穩就改判定（`attemptLocalHit()` 的 `q`），不要動走路。`standSpot()` 只給鏡頭用；`timingBias(v)` 分快球、慢球。改手感前先看數據報告裡的擊球點高度和「差」的比例。
- 身後的球（v127，使用者說「會瞬移打到身後一兩步的球」）：球沿著飛行方向過了身體 0.75 公尺以上就打不到（`pastBy()`、`backOf()`；往後追著球跑時放寬到約 1.45，胯下球不算），揮空時身體也不可以衝過去（`meetOf()` 回傳 null）。改擊球範圍時前後要分開算，不要只看距離。
- 腳步聲（v127，使用者說太多）：自己只有真的在跑（每秒 2.4 公尺以上）才有，兩步響一次；別人要全力跑才有、很小聲；走路沒有聲音；急停聲至少隔 1.8 秒。不要再加回來。
- 按鍵不可以有「完全沒反應」的地方（v128，使用者回報「按了沒反應」）：氣不夠時按大招鍵＝普通擊球（`S-low`）；擊球鍵旁邊 56 點內也算（`P-near`）；手機漏掉按下的訊號就用觸控補上（`P-lost`）；揮拍中按住，手一空出來就開始蓄力（`P-again`、`L.again`）。任何忽略按鍵的地方都要 `inLog()` 留紀錄。測試用真的雙指觸控。
- 使用者問過改用虛幻引擎，選擇留在現在的做法；想改善：畫面更真實、動作更自然、手感、更順不燙。
- 生日只存在手機的 `tennisduel_bday`，任何連線訊息、數據報告都不可以出現；連線只送星座編號（`look.sg`）。
- 介面樣式：網球版在 `<style id="nightCss">`（變數：`--face` 字體、`--el` 自己星座的顏色、`--ep` 自己的徽章、`--ink` 深藍、`--d/--f/--ln` 三種白、`--sl/--sr/--st/--sb` 安全邊界），規則：沒有框；每頁只有一個白色方塊按鈕；選中的字變亮加底線。貓咪版在 `<style id="cuteCss">`；畫在畫面上的字用 `uiFont()`，框只有貓咪版用 `uiBox()`。
- 選單按鍵的觸控由 `index.html` 的 `TAP` 統一處理（每根手指分開算、按不準會找最近的鍵、按下加 `.dn`），它會送出 `click`；新按鍵照常寫 `click` 就好，不要另外寫 `touchend`。
- 選單就在真的球場裡：每一頁的鏡頭在 `pageCam()`。換場 `window.ballWipe`＝燈滅 → 自己的星座連起來 → 燈亮（使用者開「減少動態效果」時直接換）；`courtIn()`／`courtSoon()` 會先載入球場檔案。改球場模型或光要重烘（Blender 的 Python 套件 `bpy`，三座約幾分鐘），不要手改 `img/arena-*`。
- 對手的長相在 `js/rivals.js` 的 `look`（貓咪版也用），人物版的臉、衣服和髮色由 `WEAR` 蓋過去：一人一張臉、一個不刺眼的顏色，不要斜的圖案。
- 慶祝動作（使用者抱怨過四次）：只用真人動作資料，一根一根骨頭照抄；右手拿拍、左手握拳；小分邊走邊做，大分才停下來；球拍不可以擋臉。改完一定要用連續畫面看過男女各一次。
- 新的 `models/heads/`、`models/hair/` 檔案要加進 `sw.js` 的 `FACES`；重做守護獸要把 `js/elem.js` 和 `sw.js` 裡 `g-`、`t-` 的 `?h=` 加一。
- 改版號用 `tools/bump.sh <n>`（一次改完 `sw.js`、`VERSION_TAG` 和所有 `?v=`；程式用版號，圖、球場、字體用內容算出來的記號，沒改過手機就不用重抓；改了圖或重跑 `tools/fonts.py` 之後要**再跑一次**）；新增檔案要加進 `sw.js` 的 `CORE`，選單或第一場會用到的大檔也加進載入畫面的 `LIST`。圖、模型或字體**同名改內容**時網址要帶 `?v=`（封面、徽章、照片、球場、字體已經有），不然手機更新後第一次打開會拿到舊檔。
- 觀眾：人物版走 `js/fans.js`＋`js/crowd.js`（比賽事件呼叫 `aud.point()`、`aud.hawk()`、`aud.taunt()`…）；舊的觀眾錄音和 `people.glb` 裡的 `crowd_*` 只有貓咪版（或 `crowd.bin` 載入失敗時）用。
- iPhone 離開 App 的「滋」：`sfx.kind()` 設定 `navigator.audioSession.type`（設定裡的「手機靜音時」），`sfx.sleep()`／`dip()`／`bye()` 先把總音量收掉再停；新的聲音一定要接在 `mas` 後面。
- 單次音效自己建節點時，要用 `FO.over(結束時間, 目的地, ...節點)` 登記（或在 `onended` 裡 `disconnect()`）；沒拆掉的節點會累積，聲音會越玩越卡（v108 修過）。
- 測試：用 Playwright 開 `index.html`；`window.__tennis` 有測試用的介面（`S`、`L`、`localPress`、`dbg.computeShot` 等）。
- README.md 有每一版的修改紀錄。

## 貓咪網球（cat edition）
- 網址 `…/tennis/cat/` → 轉到 `index.html?ed=cat`；和Starnet**共用同一份 `index.html`**。
- 開關：`<head>` 裡的 `window.CAT_ED`（改標題、主畫面名稱、圖示、manifest）；模組裡的 `CAT_ED`（選單文字、`catLooks()` 讓所有球員變貓、毛線球貼圖）。
- 貓模型：`tools/blender/cat.py` → `models/cat.glb`（metaball 零件）；遊戲裡 `makeCat()`／`makeCatGlb()`／`poseCat()` 把零件放到位（貓嘴在握拍處，底下仍跑人體動作，所以擊球判定不變）。打到球會 `sfx.meow()`。
- 貓咪版專屬的改動請用 `if (CAT_ED)` 包起來，不要影響Starnet。
- `cat/` 資料夾：轉址頁、manifest、圖示。

## 多個對話同時改的注意事項
- 網球版和貓咪版都改同一份 `index.html`：每次開工前先 `git fetch origin main` 並合併最新的 main，改完儘快合併，避免衝突。
- 各對話用自己的分支（`claude/…`），不要推到別的對話的分支。
