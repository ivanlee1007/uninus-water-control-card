# UNiNUS Water Control Card

![預覽](assets/preview.png)

UNiNUS 溫室補水控制的 Lovelace 卡片：玻璃筒水桶動畫、液位與門檻顯示、
內嵌滑桿門檻編輯、手動操作按鈕——控制判斷邏輯由
[UNiNUS Greenhouse Rule Engine](https://github.com/ivanlee1007/uninus-greenhouse-rule-engine)
承擔，卡片只顯示與下達標準實體服務呼叫。零運行時依賴（esbuild 打包）。

- 元素：`uninus-water-control-card`（picker 型別：`custom:uninus-water-control-card`）
- 純卡片、無配套整合；門檻實體（`input_number`／`number`）是單一真相來源
- 血緣：自 `uninus-water-control` 抽離卡片層（舊 repo 不動、純新增）
- 詳細計畫：[docs/DEVELOPMENT-PLAN.zh-hant.md](docs/DEVELOPMENT-PLAN.zh-hant.md)

## 階段狀態

| 階段 | 內容 | 狀態 |
|---|---|---|
| 1 | 骨架＋靜態顯示（設定、水桶動畫、液位／門檻顯示） | 完成（離線驗證；實站驗證隨第五階段） |
| 2 | 門檻滑桿＋寫回 | 完成（離線驗證；實站驗證隨第五階段） |
| 3 | 手動按鈕＋自動／手動切換 | 完成（離線驗證；實站驗證隨第五階段） |
| 4 | 引擎整合（指紋讀取、規則群組模板、共用告警） | 完成（離線驗證；實站驗證隨第五階段） |
| 5 | 測試站實測＋發布 | 未開始 |

## 卡片設定

```yaml
type: custom:uninus-water-control-card
zone_name: 東區
thresholds:                      # 使用者自建的實體；單一真相來源
  refill_low: input_number.east_refill_low
  refill_high: input_number.east_refill_high
  alarm_low: input_number.east_alarm_low       # 綁定了該方向才存在
  alarm_high: input_number.east_alarm_high
auto_master_switch: switch.east_auto_master    # 選配；規則群組的自動模式開關
shared_alarm_switch: switch.east_alarm         # 選配；僅區級
tanks:
  - name: 東一桶
    note: 育苗區A                              # 靜態文字
    level: sensor.east_tank1_level             # 必須
    refill_switch: switch.east_tank1_valve     # 選配、逐桶
    alarm_switch: switch.east_tank1_buzzer     # 選配、逐桶
    scale_max: 2.5                             # 選配量表量程（m）
```

| 鍵 | 必填 | 說明 |
|---|---|---|
| `zone_name` | 否 | 區名（預設「補水控制」） |
| `thresholds.refill_low` / `refill_high` | 成對 | 補水門檻實體（`input_number`／`number`）；水桶標記與水色狀態由此驅動 |
| `thresholds.alarm_low` / `alarm_high` | 否 | 告警方向僅在綁定時存在 |
| `auto_master_switch` | 否 | 規則群組的自動模式開關（`switch`／`input_boolean`）；綁定後卡片顯示自動／手動模式 pill 並可切換（切手動需確認）。未綁定＝純手動卡片。 |
| `template_id` | 否 | 規則模板的群組 id（1–64 個小寫英數／底線字元，引擎規則）；未提供時由第一個綁定的開關實體推導（`wc_<object_id>`）。 |
| `shared_alarm_switch` | 否 | 區級共用告警開關（`switch`／`input_boolean`） |
| `tanks[].name` | 否 | 水桶名稱（預設「水桶 N」） |
| `tanks[].level` | **是** | 液位感測器（`sensor`／`input_number`／`number`） |
| `tanks[].note` | 否 | 靜態說明文字 |
| `tanks[].refill_switch` | 否 | 逐桶補水開關（無區級共用補水） |
| `tanks[].alarm_switch` | 否 | 逐桶告警開關 |
| `tanks[].scale_max` | 否 | 量表量程（m、預設 3） |

無效設定不丟列：卡片照常渲染、錯誤集中在通知區顯示。

## 門檻編輯（第二階段）

卡片上有「共用門檻」收合面板（預設收合），內含兩條雙握把量表：

- **補水門檻（m）**：色帶紅→琥珀→紅（低於下限＝需補水、帶內＝維持、高於上限＝過補）。
- **告警門檻（m）**：色帶紅→綠→紅（僅綁定了告警門檻實體時可編輯；未綁定側顯示「未綁定」並停用）。

操作契約（凍結決策）：

- 拖曳握把或鍵盤調整（方向鍵 ±0.05 m、PageUp/Down ±0.5 m、Home/End 到端點）**只改草稿**——
  拖曳期間零寫入；端點在 0.05 m 格線上時草稿量子化到格線，離格線上時保持連續。
- 結構性夾制：下限握把不會越過上限、上限握把不會越過下限。
- 按「儲存門檻」才寫入實體（`input_number.set_value`／`number.set_value`），
  並輪詢讀回確認（容差＝實體自身 step 的一半）；讀回成功顯示「已儲存並讀回確認。」，
  超時或失敗則保留草稿、如實顯示失敗原因（絕不假稱成功）。
- 「取消修改」丟棄草稿、還原實體現值。
- 量表量程＝min（最嚴格桶量程、3 m 卡片側上限）。
- 門檻實體是單一真相來源：引擎規則直接引用同一批實體，卡片寫入後引擎立即生效。

## 模式與手動按鈕（第三階段）

綁定 `auto_master_switch`（規則群組的自動模式開關）後，卡片標題下顯示模式 pill：

- **自動模式**（開關觀測為開）：引擎驅動一切，手動按鈕停用——卡片絕不與引擎搶同一個開關。
- **手動模式**（開關觀測為關）：逐桶按鈕直接呼叫 `switch.turn_on/off`：
  - 「啟動補水」採**兩段式確認**（按第一下進入確認狀態、5 秒內再按一次才送出）——
    手動啟動的補水沒有引擎運轉上限保護（引擎只切斷它自己啟動的運行），確認是必要的安全閘。
  - 「停止補水」「解除警報」是安全動作，一律立即執行。
  - 指令送出後在途鎖定該桶按鈕，並輪詢開關狀態讀回確認（4 秒期限）；
    超時或失敗會保留狀態列說明、誠實顯示「無法確認」，絕不假稱成功。
- **模式未知**（開關無法讀取）：無法證明引擎未在驅動，按鈕與 pill 一律保守停用。
- **未綁定**：純手動卡片（pill 靜態顯示手動模式），按鈕照常可用。

模式切換：手動→自動立即生效；自動→手動跳確認框（遮陰卡先例），框內如實說明：
引擎將停止新的自動派工、共用告警需求凍結在當前狀態、引擎先前啟動的補水仍受運轉上限保護。
切換同樣有讀回確認。

## 引擎整合（第四階段）

卡片與規則引擎（`uninus-greenhouse-rule-engine`）的整合是**純 states 指紋比對**：
卡片從 `hass.states` 偵測引擎感測器（規則結果、群組摘要、引擎動態、故障、共用需求），
以「動作目標＝卡片綁定的開關實體」比對到各桶。**絕不呼叫引擎 WS**（引擎 WS 命令是
admin-only 且需要卡片沒有的 entry_id 選擇器）。

顯示內容（全部誠實標註為引擎記錄——只證明規則觸發，不證明設備動作；動畫永遠
以觀測到的開關狀態為準）：

- **引擎狀態列**（偵測到引擎感測器時才出現；無引擎＝完全靜默降級為純顯示）：
  規則群組數（引擎感測器約 30 秒自癒輪詢，非即時）、D5 執行開關狀態、故障數、
  共用需求聚合（開／關・已武裝／未武裝／凍結）。
- **逐桶引擎徽章**：命中規則數（如「引擎 1/1 規則命中」）、最後觸發時間
  （epoch 時間戳，非 ISO）、累計觸發次數、該桶所屬群組的故障數。
- **共用告警顯示**：綁定 `shared_alarm_switch` 時，共用需求感測器的
  `armed`／`gated`／聚合狀態直接呈現（gated＝凍結在當前狀態）。

### 規則模板（每區一個規則群組）

卡片上的「規則模板」按鈕會從卡片設定本身產生可直接貼上的匯入 JSON
（`format: uninus_greenhouse_rule_engine.rules` envelope）。使用方式：

1. 按「規則模板」→「複製 JSON」。
2. 規則引擎卡「資料」分頁的匯入區貼上 → 預覽匯入。
3. 匯入後把新群組的自動控制開關（auto_master switch）實體 id 填進卡片設定的
   `auto_master_switch`，卡片即獲得自動／手動模式切換（第三階段）。

模板語意（與引擎 v0.8.1 驗證器對齊，`scripts/validate-template.mjs` 雙重驗證：
引擎 `rules.py` 解析＋規則引擎卡匯入面板的 envelope 契約）：

- 條件目標＝**卡片綁定的同一批門檻實體**（單一真相來源：卡片滑桿寫入、引擎規則參照）。
- 每桶補水遲滯對：液位 < 補水下限 → `device_turn_on` 補水開關（含
  `max_runtime_seconds: 10800`，與舊卡 3 小時上限一致；引擎只切斷它自己啟動的運行）；
  液位 > 補水上限 → `device_turn_off`；其間維持（引擎 level trigger 每 episode 只觸發一次）。
- 警報規則：低／高液位各一條，動作同時指向桶開關（`device_turn_on`）與
  共用警報聚合（`shared_demand_on`，有綁定時）；桶開關另有 band「in」解除規則。
  共用需求**不需要**解除動作——最後一個成員不匹配時聚合自動釋放。
- 所有條件包在 condition group（引擎 `validate_rule` 要求）；群組 id 穩定
  （`template_id` 或實體推導），重複匯入不產生重複規則。

## 視覺設定編輯器（v1.1.0）

卡片實作 `getConfigElement()`：在 Lovelace 卡片編輯器中以圖形介面完成全部設定，不必手寫 YAML。

- **基本**：區域名稱、規則群組 ID（template_id，選填）、自動模式開關（auto_master_switch，選填）、共用告警開關（選填）。
- **門檻實體**：補水下／上限、警報下／上限四個實體揀選器（input_number／number）；補水門檻需成對綁定。
- **水桶清單**：逐桶新增／刪除／修改——名稱、備註、液位感測器（必要）、補水開關、警報開關、刻度上限。
- **即時錯誤清單**：與卡片執行時期相同的驗證規則，錯誤以繁中顯示在編輯器底部。
- 編輯器只產生設定內容；儲存由 Lovelace 對話框執行，寫入實體發生在卡片執行時期（與滑桿相同的草稿→儲存→讀回紀律）。

## 安裝

**HACS（自訂儲存庫）**：加入 `https://github.com/ivanlee1007/uninus-water-control-card`
（類別：Dashboard），或手動將 `uninus-water-control-card.js` 放入
`config/www/community/uninus-water-control-card/` 並在 Lovelace 資源頁新增
`/local/community/uninus-water-control-card/uninus-water-control-card.js`
（類型：Module）。

## 開發

```bash
npm install        # esbuild（僅開發期）
npm test           # node --test（模型層單元測試）
npm run build      # → uninus-water-control-card.js
npm run check      # test + build + node --check
node tests/make-harness.mjs harness.html   # 離線視覺測試頁（假狀態資料）
```

## 授權

MIT © 2026 ivanlee1007
