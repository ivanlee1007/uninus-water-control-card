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
| 4 | 引擎整合（指紋讀取、規則群組模板、共用告警） | 未開始 |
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
