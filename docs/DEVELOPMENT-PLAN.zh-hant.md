# 開發計畫 — UNiNUS Water Control Card

> 狀態：第一～五階段完成；v1.0.1 已發布；.223 安裝＋模擬測試全過、零殘留（2026-12-27）
> （使用者自適應指令 2026-12-26：持續做到 release v1、之後測試站實測）。
> 本文件是凍結的實作計畫，任何階段動工前以本文件為準；偏離凍結決策
> 需先經使用者核定。

## 1. 專案定位與血緣

本 repo 是 `uninus-water-control`（v0.32.0，整合＋卡片合一）中
**Lovelace 卡片層**的後繼：卡片只負責顯示、動畫、門檻編輯與手動操作；
所有控制判斷邏輯改由 `uninus-greenhouse-rule-engine` 承擔。

- 舊 repo（整合＋舊卡）**完全不動**——本專案是純新增（移植拷貝、絕不搬移）。
- 卡片與規則引擎的協作模式沿用 `uninus-greenhouse-rollup-causal-card` 的
  已驗證先例：狀態指紋比對，卡片永不呼叫引擎後端指令。
- 引擎語義的權威來源是引擎 repo 與對應的 Hermes 技能文件
  （`uninus-greenhouse-rule-engine`）；本文件引用的引擎行為在動工前
  需對照當下引擎程式碼再驗證一次。

## 2. 凍結的使用者決策（不再提案）

1. 舊 repo 去留：新 repo 純新增，舊 repo（整合＋舊卡）不動。
2. 卡片上有按鈕。手動模式下按鈕直接呼叫開關服務；自動模式下按鈕停用，
   避免卡片與引擎爭奪同一個開關（舊卡慣例）。
3. 卡片內嵌滑桿編輯門檻。寫入路徑：拖曳→草稿→按儲存→寫入門檻實體→
   讀回確認；拖曳期間零寫入。
4. **共用補水泵需求取消**——不存在區級共用補水開關；補水開關僅逐桶、選配。
5. **每張卡片一個規則群組（＝一區）、一個自動／手動模式**——不按桶拆分。
   模式映射到群組的 `auto_master`：自動＝引擎依規則驅動；手動＝引擎不驅動、
   卡片按鈕操作開關。

代補假設（已向使用者標註可推翻、尚未明確確認）：

6. 共用**告警**開關保留（使用者只取消補水共用）——走引擎 `shared_demand`：
   任一成員告警→ON、最後一個解除→OFF；重啟後不武裝、需明確重新武裝。

## 3. 架構（凍結）

- 純卡片 repo，**無配套整合**。
- 卡片 YAML 設定：區名；四個門檻實體（補水低／高、告警低／高——由使用者自建
  `input_number`／`number`）；選配共用告警開關；水桶清單（每桶：名稱、靜態說明、
  液位感測器［必須］、補水開關［選配］、告警開關［選配］、量程［選配］）。
- 門檻實體是**單一真相來源**：卡片滑桿寫入它、引擎規則以實體目標引用它。
  不存在第二份儲存。
- 引擎端：每區一個規則群組——逐桶補水遲滯規則對（水位＜補水下限→開啟補水開關、
  附 `max_runtime_seconds` 上限；水位＞補水上限→關閉；中間維持）＋告警規則；
  共用告警開關走 `shared_demand_on/off`。
- 卡片↔引擎：**狀態指紋比對**（只讀 `hass.states`）——群組摘要、規則結果、
  共用需求、動態、故障感測器，以 `actions[].target` === 卡片綁定的開關實體
  來比對，沿用 rollup-causal 卡片模式。永不呼叫引擎後端指令（僅管理員可用、
  需 `entry_id`）。卡片所有寫入都是標準實體服務（`switch.turn_on/off`、
  `number.set_value`／`input_number.set_value`）。
- 動畫以**觀測到的開關實體狀態**為準、不以引擎紀錄為準——引擎紀錄證明規則
  觸發過、不證明設備真的動作。引擎狀態在卡片上只當徽章。
- 視覺／手勢層自舊 `dashboard_src` 移植（玻璃筒水桶 CSS、雙握把量表手勢、
  已核准的量表設計：告警＝單一雙握把量表（低於下限紅／中間綠／高於上限紅）；
  補水＝雙握把紅→琥珀→紅；無指針；3 m 卡片側上限；拖曳時數值標籤跟隨；
  握把元素維持 `div role="slider"`、絕不用 `<button>`）。

## 4. 卡片 YAML 設定（凍結輪廓）

```yaml
type: custom:uninus-water-control-card
zone_name: 東區
thresholds:                      # 使用者自建的實體；單一真相來源
  refill_low: input_number.east_refill_low
  refill_high: input_number.east_refill_high
  alarm_low: input_number.east_alarm_low       # 綁定了該方向才存在
  alarm_high: input_number.east_alarm_high
shared_alarm_switch: switch.east_alarm         # 選配；僅區級（無共用補水——已取消）
tanks:
  - name: 東一桶
    note: 育苗區A                              # 靜態文字
    level: sensor.east_tank1_level             # 必須
    refill_switch: switch.east_tank1_valve     # 選配、逐桶
    alarm_switch: switch.east_tank1_buzzer     # 選配、逐桶
    scale_max: 2.5                             # 選配量表量程（m）
```

驗證規則：

- 每桶液位感測器必須；門檻實體必須是數值網域（`input_number`／`number`）。
- 告警方向僅在其門檻實體有綁定時存在。
- 共用告警開關選配（`switch`／`input_boolean`）。
- 補水門檻需成對：`refill_low` 與 `refill_high` 同時綁定或同時留空。
- **區級補水開關欄位不得再出現**（共用補水已取消）。
- 無效列不丟棄：以 null 綁定保留、卡片照常渲染、錯誤集中在通知區顯示。

## 5. 引擎依賴契約（只讀狀態）

卡片永不呼叫引擎後端指令（僅管理員可用、需 `entry_id`）。指紋資料來自
`hass.states`、以 `actions[].target` === 卡片綁定的開關實體來比對
（rollup-causal 卡片模式）；實體群組動作另比對 `members[].target`
（其 `target` 為空字串）。

卡片依賴的五類感測器屬性：

| 感測器 | 關鍵屬性 |
|---|---|
| 群組摘要 | `group_id`、`name`、`enabled`、`auto_master`、`locked`、`rules[]`（`id`／`name`／`enabled`／`lane`／`trigger`／`matched`／`last_fired`／`fired_count`）、`matched`、`enabled_count`、`referenced_sensors`、`faults[]`、`actuation_enabled`、`semantics` |
| 規則結果 | `rule_id`、`group_id`、`matched`、`conditions[]`（**扁平化**葉節點、含 `current` 現值）、`actions[]`、`last_fired`、`fired_count`、`actuation_enabled`、`rule`（完整規則副本） |
| 共用需求（每個共用目標一個） | 狀態 on／off；屬性帶需求載荷列（`target`、`members`、`armed`、`gated`、`demand_on`…） |
| 引擎動態 | `recent[]`（僅命中列——冷卻跳過列不出現）、`record_count`、`actuation_enabled`、`semantics` |
| 故障感測器（`binary_sensor`） | `group_id`＋`faults[]` |

陷阱（家族已驗證、實作時逐條對照）：

- 時間戳是**紀元浮點數**、不是 ISO 字串——顯示前先格式化。
- 結果／動態／需求感測器是 `should_poll`（30 秒自癒）、**非即時**——
  絕不宣稱即時行為。
- 條件列表是扁平化葉節點：命中的規則在或子樹下可以合法地含有 ✗ 葉節點——
  絕不暗示「全部條件同時成立」。
- 引擎紀錄證明規則觸發過、不證明設備動作——動畫只認觀測到的開關狀態。

## 6. 本設計依賴的引擎語義（原始碼查證過；依賴前需再驗證）

- **逐目標「先命中者優先」防火牆**：同一個群組評估輪內，後面的控制規則僅當其
  驅動目標與前面**已命中**控制規則佔用的目標重疊時才被遮蔽；遮蔽會擋掉
  被遮蔽規則的派工與紀錄。
- **共用需求聚合看即時命中、非看觸發事件**：成員持有狀態在每次需求評估時
  以 `snapshot_for` 對**所有**成員重算——任何成員觸發都會立即全量再聚合
  （先持久化再執行；失敗呼叫會還原狀態供重試）、15 秒收斂週期是後盾。
  結論：多桶共用一個告警開關（`shared_demand_on`）**不會**被控制輪遮蔽破壞——
  或邏輯聚合看得到每個成員的當前命中、與哪條規則觸發無關。第四／五階段實測驗證。
- **需求生命週期**：重啟後不武裝（永不自動重新武裝；成員命中會被記錄、
  發一次被抑制的事件）；被閘控（凍結：無狀態變化、無呼叫）直到 entry D5
  （`actuation_enabled`）＋群組 `enabled`＋群組 `auto_master` 三者全開；
  `owner_lost` 強制 OFF。重新武裝是引擎卡片／後端操作——水控卡片只能
  從需求感測器**顯示** `armed`／`gated` 狀態、設定文件必須告知使用者
  重新武裝在規則引擎卡片。
- **`auto_master` 開關實體**：unique_id `{entry}_auto_master_{gid}`、名稱
  「{群組名} 自動控制」。卡片的自動／手動模式切換綁這個實體（優先卡片設定
  綁定——rollup-causal 卡片 `auto_switches` 先例、不改引擎）；寫入路徑
  `switch.turn_on/off`。
- **補水遲滯模式**：每桶兩條水位規則——水位＜補水下限→`device_turn_on`
  補水開關（附 `max_runtime_seconds`；引擎只切斷**它自己**啟動的運行、
  觀測到穩定 OFF 即結束追蹤）；水位＞補水上限→`device_turn_off`；中間維持。
  `source_loss` 政策（`hold`／`stop`／`alarm`）建議：補水規則用 `stop`
  （絕不猜水位；運轉上限是後盾）、告警規則用 `alarm`（來源丟失應通知）。
- 種子／測試規則 JSON 中的字面比較目標必須是 **JSON 數字**——字串字面量
  會解析成字串、順序運算永不命中。

## 7. 視覺層抽取來源地圖（自 `uninus-water-control` v0.32.0）

舊卡是單一串接檔：`dashboard_src/01_*.js … 07_*.js` 由 `tools/build_dashboard.py`
組進 `custom_components/uninus_water_control/dashboard.js`；各段共用同一
scope（裸 `const`、無 import/export）。

**移植（僅視覺／手勢層）：**

- `02_style.js` —— 玻璃筒水桶 CSS：`.vessel`（`--level`）、caustic-drift、
  flow-rise、bub-rise、surface-sheen、vortex-spin、group-trigger-pulse
  等 CSS 動畫定義；`.shell` 淺色 vars＋`.shell[data-dark]` **屬性**覆寫
  （HA 主題設屬性；`prefers-color-scheme` 不會觸發）。
- `04_card.js` —— 水桶渲染（元素槽位結構、`role=meter` 容器、水體／標記／讀值）、
  量表手勢層（`#attachGaugeGestures`、雙握把 `div role=slider`、鍵盤
  方向鍵／PageUp-Down／Home-End、0.05 m 量子化、lo≤hi 結構性夾制、拖曳時
  數值標籤縮放）。含冒號的屬性值在 CSS 選擇器要加引號。
- `01_constants.js` —— 沿用的標籤表：`PHASE_LABEL`、`FAULT_TEXT`、
  `OPERATION_LABEL`／`OPERATION_CATEGORY`、`REFILL_LABEL`、`REPORT`、
  `MAX_RUNTIME_SECONDS` 鏡像。

**不移植：** 所有後端指令路徑（`config_get/config_save`、`auto/get`、
`auto/set`、`alarm_group/set`、`history_get`）、六分頁設定編輯器
（`05_editor.js`）、整合實體屬性（`uninus_water_manual/auto/dashboard/thresholds`）
——新架構都不存在這些。舊 repo 保持不動：這是移植拷貝、不是搬移。

已核准的量表設計原樣沿用：告警＝單一雙握把量表（低於下限紅／中間綠／
高於上限紅）；補水＝雙握把紅→琥珀→紅（低於下限＝需補水、帶內＝維持、
高於上限＝過補）；無指針；3 m 卡片側上限；區量程閘＝min（最嚴格桶量程、3 m）。

## 8. 階段計畫與驗收標準

### 第一階段：骨架＋靜態顯示 ← 目前施工中

範圍：卡片設定驗證與正規化（模型層純函式＋單元測試）、區首（區名、摘要
徽章、門檻資訊行）、逐桶玻璃筒（水位動畫、補水門檻標記、水色狀態、開關
狀態行）、亮／暗主題。**沒裝引擎也要能跑**（本階段完全無引擎依賴）。

驗收：

- [x] `npm test` 全綠（模型層單元測試、無 DOM、無 hass）。
- [x] `npm run build` 產出單檔打包＋`node --check` 通過。
- [x] 離線測試頁（內嵌打包檔＋假狀態資料）亮／暗兩張截圖＋視覺分析
      確認：水桶動畫跟隨液位感測器、標記位置正確、暗色模式生效。
      （視覺分析發現同列水桶因說明文字行數不同而未對齊——已修：卡片改
      flex 直向、讀值列固定於卡片底部；亮暗重拍確認對齊、無新缺陷。）

### 第二階段：門檻滑桿＋寫回 ← 完成（2026-12-26）

範圍：內嵌雙握把滑桿（移植 `#attachGaugeGestures`）、草稿→儲存→寫入門檻
實體→讀回確認。

實作摘要：「共用門檻」收合面板（預設收合）含補水／告警兩條雙握把量表；
指標擷取拖曳＋鍵盤（方向鍵 ±0.05 m、PageUp/Down ±0.5 m、Home/End）只改草稿；
0.05 m 格線量子化（離格線上端點保持連續）；結構性 lo≤hi 夾制；
儲存走 `input_number.set_value`／`number.set_value`＋輪詢讀回確認
（容差＝實體 step 的一半）；失敗保留草稿、如實顯示；取消丟棄草稿。
量程＝min（最嚴格桶量程、3 m 上限）。模型層新增 10 項純函式測試。

驗收：

- [x] 拖曳→草稿→`number.set_value`／`input_number.set_value`→讀回確認。
- [x] 拖曳／鍵盤期間零寫入（離線 harness 實測：key 調整與 pointer 拖曳
      全程 `callService` 計數為 0；儲存後恰一筆寫入＋讀回確認）。
- [x] 互動中無全量重繪（定點 DOM 更新）。
- [x] 亮／暗截圖＋視覺分析通過；寫入失敗路徑實測（保留草稿＋誠實通知）。

### 第三階段：手動按鈕＋自動／手動切換 ← 完成（2026-12-26）

範圍：逐桶按鈕（手動模式呼叫 `switch.turn_on/off`、忙碌鎖定）、模式切換寫
`auto_master` 開關、自動模式按鈕停用。

實作摘要：新增 `auto_master_switch` 設定（選配）；模式由觀測狀態解析
（on→自動、off→手動、無法讀取→模式未知、未綁定→純手動卡片）。只有
「已證明的手動模式」允許操作；自動模式按鈕停用（絕不與引擎搶開關）、
模式未知保守停用。逐桶按鈕：啟動補水（兩段式確認——手動啟動的補水沒有
引擎運轉上限保護，引擎只切斷它自己啟動的運行）、停止補水／解除警報
（安全動作、一律立即）。在途忙碌鎖定＋觀測狀態讀回確認（4 秒期限、
超時誠實顯示）。模式切換：手動→自動立即、自動→手動跳確認框
（遮陰卡先例）；確認框如實說明引擎側語意（cutoff sweep 不受 auto_master
閘控、共用告警需求凍結在當前狀態）。模型層新增 7 項純函式測試（共 39 項）。

驗收：

- [x] 手動模式→按鈕對綁定的實體呼叫服務（在途時忙碌鎖定；實測：
      兩段式啟動第一擊零寫入、第二擊恰一筆 `switch.turn_on`＋讀回確認）。
- [x] 自動模式→按鈕停用、模式切換寫 `auto_master`（實測：自動模式下
      按鈕停用＋title 說明；切自動立即寫入；切手動跳確認框、取消零寫入、
      確認寫入 `switch.turn_off`）。
- [x] 確認政策（開放點 (d) 裁決）：啟動兩段式確認、停止／解除立即。
- [x] 邊界實測：模式未知（開關 unavailable）→按鈕停用＋pill 停用＋
      點擊零寫入；未綁定 auto_master→純手動卡片、pill 靜態。
- [x] 亮／暗／確認框截圖＋視覺分析通過（修掉暗色啟動按鈕對比不足）。

### 第四階段：引擎整合 ← 完成（2026-12-26）

範圍：指紋層（逐桶顯示 `matched`／`last_fired`／`demand`／`faults` 徽章、
引擎缺席時靜默降級為純顯示）、每區規則群組模板（依引擎現行標準需求：
穩定 id、雙重驗證〔引擎解析＋卡片貼上路徑〕、可直接貼上的 JSON＋逐步說明、
目標對照即時狀態）、共用告警顯示（`armed`／`gated`）。

實作摘要：新檔案 `src/engine.js`（純函式）。指紋偵測對引擎 v0.8.1 現行
`sensor.py` 驗證（規則結果＝actions+conditions+actuation_enabled；群組摘要＝
rules+enabled_count；動態＝recent+record_count+semantics；故障＝
binary_sensor+faults；共用需求＝target+demand_on+armed+members）。比對鍵＝
動作目標＝卡片綁定的開關實體（device/shared_demand 五種 kind）。引擎狀態列
只在偵測到引擎感測器時出現（D5、群組數＋「約 30 秒更新」 honesty 註記、
故障數、共用需求 armed/gated/凍結）；逐桶徽章＝命中數／最後觸發（epoch
時間戳，`Number(null)===0` 陷阱已修＋回歸測試）／累計次數／故障。模板產生器
輸出引擎 envelope（`format`/`version`/`groups`/`thresholds:[]`）：補水遲滯對
（max_runtime 10800＝舊卡 3 小時上限）、警報低／高＋band-in 解除、共用需求只
用 `shared_demand_on`（聚合自動釋放）、條件一律包 group（引擎 validate_rule
要求）、群組 id 穩定（`template_id` 設定或實體推導）。模型層新增
`template_id` 設定驗證。

驗收：

- [x] 指紋層在無引擎環境下降級為純顯示（?noengine=1 實測：引擎列與徽章
      完全消失、其餘正常）。
- [x] 模板 JSON 通過雙重驗證：`scripts/validate-template.mjs` —
      引擎端真實 `rules.py` validate_group/validate_engine 通過（1 群組 9
      規則）；貼上路徑端重播規則引擎卡匯入面板契約（envelope 陣列、
      JSON 往返、條件 sensor 與 action target 全存在於 instance states）。
- [x] 共用告警顯示（armed／gated／凍結）上引擎狀態列；聚合語意
      （都告警→ON；一桶解除→維持；最後解除→OFF）屬引擎端
      M2-E 需求聚合，卡片只呈現——.223 實測隨第五階段。
- [x] 亮／暗／模板框截圖＋視覺分析通過；修掉兩個實測發現的缺陷：
      null last_fired 渲染成 1970 時間、模板按鈕誤開模式確認框（ref 混用）。

第四階段外補（v1.0.1，2026-12-27）：.223 盤點發現該測試站同時運行四個引擎
entry——原實作會把「所有」群組摘要計進引擎狀態列、並採納「任意」感測器的
D5 狀態，其他 entry 的群組數／故障／D5 會竄進本卡顯示。修正：matchEngine
改為只統計「動作目標命中本卡綁定實體」的規則所屬群組（touchedGroups），
D5 只從這些群組的感測器讀取；綁定共用需求感測器存在時保留引擎列（即使
尚無規則命中）。新增 3 項 scoping 回歸測試（全庫共 60 項全綠）。

### 第五階段：發布＋測試站實測（順序經使用者調整）

使用者自適應指令（2026-12-26）：「你自己監督自己持續做這個專案，直到
release v1 之前都不要停下來，release 之後，在.223 上面安裝並模擬測試。」
→ 順序調整為**先發布 v1.0.0，再上 .223 安裝＋模擬測試**（原凍結順序是
先實測後發布；此偏離由使用者指令核定）。

範圍：家族發布慣例（commit 與發布說明皆繁中、過 zh-hant 掃描閘、輕量
標籤、GitHub Release；Marketplace 註冊由使用者執行）；release 後在 .223
以一次性測試資源安裝模擬（測完零殘留清理；正式站 .222 絕不觸碰、28 個
正式 automation 絕不更動）。

驗收：實測驗證全過＋零殘留；發布說明過掃描閘；標籤與 Release 發布。

**完成記錄（2026-12-27）**：v1.0.0 與 v1.0.1（多 entry 範圍修正，見第四階段
外補）皆已發布、CI 全綠。Marketplace 於 .223 安裝 v1.0.1（resource 已註冊、
供給位元組驗證含 v1.0.1 標記）。模擬測試以一次性資源執行：一次性引擎 entry
「水控卡模擬測試」（D5 開啟、7 個門檻含 3 個 0/1 存儲旗標）、3 個模板開關
（引擎出口 number 當背書）、卡片規則模板經 `engine_import`（merge）匯入真引擎。
實測全過：卡片完整渲染（視覺分析確認）、引擎列「規則群組 1」正確排除其他
三個 entry 的群組（v1.0.1 範圍修正實測證明）、自動→手動跳確認框／手動→自動
立即、手動兩段式按鈕寫入開關並讀回確認、引擎驅動補水遲滯 2 秒內點火與停止
（episode latch＋180 秒冷卻抑制重fires 如設計）、門檻滑桿草稿→儲存寫入引擎
出口 number 且引擎 store 同步（單一真相來源端到端）、共用告警凍結驗收序列
（兩桶皆警報→ON 2 秒；一桶解除→維持 ON；最後解除→OFF）、規則模板對話框
JSON 與匯入內容一致。測畢零殘留：4 個一次性 config entry 刪除、測試頁移除、
water_sim 基線還原（1.4/1.8、開關 off、計時器 idle）、殘留掃描僅命中既有
無關實體。正式站 .222 全程未觸碰。

## 9. 開放技術點（實作時驗證）

- (a) 共用需求遮蔽免疫——程式碼解讀指「看即時命中」的聚合免疫（見 §6）；
  在測試站以兩桶共用告警實測確認。**已驗證（2026-12-27，.223）**：兩桶皆低
  液位警報→共用開關 ON（2 秒、members 2）；一桶解除→維持 ON；最後解除→OFF。
  注意：新建立的需求預設未武裝，需 `demand_rearm` 後聚合才會驅動目標開關。
- (b) `auto_master` 綁定——優先卡片設定綁定（不改引擎）。若使用者覺得
  手動綁定麻煩、「引擎在群組摘要暴露 `entity_id`」是另一個需個別核准的
  小改動。
- (c) 模式切換進行中行為——切到手動模式時、進行中的引擎運行會怎樣
  （`auto_master` off 凍結新派工；進行中的運行是持續到條件釋放、還是被
  運轉上限切斷？）——驗證後寫進卡片提示文字。
- (d) 按鈕確認政策——rollup-causal 卡片先例是 OFF 確認、ON 直接執行；
  但對水泵而言較高風險的動作可能是**啟動**（無人值守水泵）。第三階段
  與使用者決定。
- (e) 多區——凍結設計是一卡一區；需要多區的使用者加數張卡片（各自綁
  各自的群組）。

## 10. 待辦與後緩（不在凍結五階段內）

- ~~視覺設定編輯器~~ **已於 v1.1.0 結案（2026-12-27，使用者要求補上）**：`getConfigElement`＋實體揀選器＋水桶清單增修＋即時錯誤清單；契約對齊 HA 2026.12 實測先例（apexcharts-card／bubble-card：`config-changed` 的 `detail:{config}`）；家族陷阱（未註冊元素卡住揀選器）以註冊檢查降級 null 防護。
  第一階段以 YAML 設定；編輯器列為後緩、動工前需另行核定範圍。
- 密集模式（舊卡 B/C 模式中的 C）——視覺層移植時一併評估。

## 11. 開發慣例（家族）

- npm＋esbuild 單檔打包（`src/{index,card,model}.js`）；`node --test`
  跑模型層純函式測試；build 前更新 `package.json` 版本。
- 註冊慣例：`window.customCards` 的 type **不加** `custom:` 前綴（picker
  自己加；加了會雙重前綴、picker 永遠轉圈——規則引擎卡片 v0.3.1 教訓）；
  YAML 設定用 `custom:<tag>`；`getStubConfig()` 回傳**不含 type** 的空物件
  （picker 會以 `{type: "custom:<tag>"}` 為底、把卡片樁設定展開併入——
  樁設定帶 type 會覆蓋正確前綴型別、v0.3.2 教訓）。
- 互動中絕不全量重繪（指示器與儲存回饋用定點 DOM 更新；全量重繪只在
  明確動作時）；拖曳期間零寫入。
- 公開 repo：docs／README／程式碼不得含正式站 IP、token、實體名稱。
- 所有面向使用者的文字（本文件、README、commit、發布說明）走 zh-hant
  管線（s2tw 還原比對→掃描器→術語表→短名單→殘留拉丁字元掃描）。
- 驗證只在測試站（測試站資源可一次性建立、測完零殘留清理）；正式站由
  使用者自行管理——本 repo 只交付原始碼、絕不部署。
