# HANDOFF — 101 Okey (HTML/JS, mobil-yatay odaklı)

> Bu belge **devralan ajan** içindir. Yalnızca doğrudan doğrulanmış gerçekler yazılmıştır.
> Doğrulanmamış noktalar açıkça `DOGRULANMADI` olarak işaretlenmiştir.

---

## 1. Hedef ve kapsam dışı

### Asıl hedef
Tarayıcıda (çift tıklama ile `file://`) oynanan, **4 oyunculu (1 insan + 3 YZ) 101 Okey** oyunu.
Mobil **yatay** öncelikli, optimize ve görsel olarak tatmin edici.

### Kullanıcının kabul ettiği aşama planı
| Aşama | İçerik | Durum |
|---|---|---|
| 1 | Temel masa, 106 taş, rastgele dağıtım | ✅ |
| 2 | Kurallar (2a + 2b) | ✅ |
| 3 | Görsel yenileme + animasyon (3a…3c-5) | ✅ **Bitti** |
| 4 | Arayüz/menüler + elle sürükle-bırak | ⏳ **Sıradaki** |
| 5 | Kalan detaylar (`YAPILACAKLAR.md`) | ⏳ |

### Kabul ölçütleri (kullanıcının belirlediği)
- Oyun **çift tıklamayla** açılmalı — sunucu gerekmez (`file://` uyumlu).
- Mobilde **8 farklı yatay ekran boyutunda** taşma/kaydırma olmamalı.
- Her aşama **ayrı klasörde** teslim edilmeli; önceki klasörler **silinmez/değiştirilmez**.
- Animasyon katmanı `prefers-reduced-motion` desteklemeli.

### Kullanıcının açık kısıtları (bu oturumda verilen talimatlar)
| Kısıt | Ayrıntı |
|---|---|
| **Dosya silme izni** | Kullanıcı **açık izin vermeden hiçbir dosya silinemez**. |
| **Program kurma izni** | **Sormadan hiçbir kurulum yapılmaz — `/tmp` dahil.** Araçlar projede `test-tools/` altında hazır; eksikse kullanıcıya sorulur. |
| **Adım atlama** | Kullanıcı "başla" demeden sonraki adıma geçilmez. |
| **Ara adım kuralı** | Var olan klasörün üzerine düzeltme yazılmaz; **yeni klasör** (`patch3c3hotfix2` gibi) açılır. |
| **Kod yazmadan önce** | Kullanıcı "ne anladığını anlat" derse kod yazılmaz/okunmaz. |
| **Dosya düzenleme yöntemi** | Mümkün oldukça **konsol komutu** (`python3 - <<'PY'` heredoc / `sed`); `editor` aracı yalnızca zorunluysa. |
| **Uzun komut yasağı** | `sleep` ≤ 5 sn; testler `nohup ... &` ile arka planda; sonuç ayrı `cat` ile. Bağlantı kopması dosya yazımını kaybettiriyor. |

### Bilinçli olarak dokunulmayacak alanlar
- `patch1/` … `patch3c3hotfix/` klasörleri — **tarihsel arşiv**, değiştirilmez.
- Kural motorunun **mevcut davranışı** (§4 invariants) — 3c-4/3c-5 sadece görsel/performans katmanı olmalı.
- `101 Okey Kuralları ve Varyasyonları.txt` — kaynak kural dokümanı, salt okunur.
- Portre modu **desteklenmiyor** (tasarım kararı); düzeltme 5. adıma ertelendi.

---

## 2. Depo ve çalışma durumu

### Git
```
$ git status
fatal: not a git repository (or any of the parent directories): .git

$ git branch --show-current
fatal: not a git repository (or any of the parent directories): .git

$ git diff --stat
warning: Not a git repository. Use --no-index to compare two paths outside a working tree
```
**Proje bir git deposu DEĞİL.** Dal, commit, kirli/untracked dosya kavramı yok.
Sürüm kontrolü **klasör kopyalama** ile yapılıyor (her adım yeni `patchX/` klasörü).

### Proje kökü içeriği
```
/home/berkayk/Desktop/101 okey/
├── 101 Okey Kuralları ve Varyasyonları.txt     (kaynak kural dokümanı)
├── README.md                                    (~704 satır, güncel sürümü anlatır)
├── YAPILACAKLAR.md                              (~531 satır, tek açık iş listesi)
├── HANDOFF.md                                   (bu belge)
├── KOD-INCELEME.md                              (4a kod inceleme raporu)
├── test-tools/                                  (Playwright + Chromium + py-libs — proje içi, kalıcı)
├── tests/                                       (kalıcı test paketi: run.sh, core, layout, perf; artifacts/)
├── patch1/ patch2/ patch2a/ patch2b/
├── patch3a/ patch3ahotfix/ patch3b/ patch3bhotfix/
├── patch3bref1/ patch3bref2/
├── patch3c1/ patch3c2a/ patch3c2b/ patch3c2bhotfix/
├── patch3c3/ patch3c3hotfix/ patch3c3hotfix2/
├── patch3c4/
├── patch3c4hotfix/
├── patch3c4hotfix2/
├── patch3c4hotfix3/
├── patch3c5/
├── patch4a/
├── patch4b/
├── patch4c/
├── patch4d/
├── patch4dhotfix/
└── patch4dhotfix2/          ← GÜNCEL ÇALIŞILAN SÜRÜM (v0.4.5)
```

### Güncel sürüm: `patch4dhotfix2/` — **v0.4.5**
- **53 dosya / 9801 satır**
- `index.html` (384 satır) + `css/` (24 dosya) + `js/engine/` (9) + `js/game/` (16) + 3 favicon
- **Yarım kalmış iş yok** — son teslim **4dhotfix2** (AdGuard `.menu-btn` çakışması + favicon).
- Proje içinde geçici/deneme dosyası **yok**; testler `tests/`, araçlar `test-tools/` altında.
- `patch4dhotfix2`, `patch4dhotfix`'in kopyasıdır; **3 dosya değişti + 3 yeni**:
  `index.html`, `css/22-menu.css`, `css/23-ayarlar.css`; yeni `favicon.svg`, `favicon.ico`,
  `apple-touch-icon.png`.
- **API:** `OkeyGame` ~121 (menü + ayar + `dragDrop`; `animHint` dinamik). `OkeyEngine` **37**.
- **Yeni global:** `window.OkeyStorage` (ayar deposu).
- **Sürümleme:** SemVer; bundan sonra faz klasörleri `v0.5.0/`, `v0.6.0/`… (`docs/SURUMLEME.md`).

### `.clinerules` / `.cursorrules` / `.windsurfrules`
**YOK** — `ls` ile doğrulandı. Proje kökünde kural dosyası bulunmuyor.
Kurallar yalnızca bu oturumdaki kullanıcı talimatlarından ve `YAPILACAKLAR.md`'den geliyor.

### `test-tools/` (proje içi — KALICI)
| Yol | Boyut | İçerik |
|---|---|---|
| `test-tools/playwright` | 170 MB | Playwright (Python) |
| `test-tools/browsers` | 287 MB | Chromium headless shell |
| `test-tools/py-libs` | 1,2 MB | `tinycss2`, `esprima` |

- 2026-12-06’da `/tmp`’den proje içine taşındı; **reboot’ta silinmez**.
- `/tmp` artık yalnızca geçici alan; testler `test-tools/` kullanır (env gerekmez).
- **Yeni kurulum gerekirse önce kullanıcıya sorulur** (bkz. §1).

## 3. Dosya ve sembol haritası

### 3.1 `index.html` — `patch4dhotfix2/index.html` (384 satır; + favicon linkleri)

**Yükleme sırası KRİTİK** (klasik `<script>`, bağımlılık sırası):

```
Favicon (10–12):     favicon.svg · favicon.ico · apple-touch-icon.png
CSS  (satır 13–36): 01-temel → … → 21-cila → 22-menu → 23-ayarlar → 24-drag
JS engine (357–365): 00-constants → 10-tiles → 20-melds → 30-solver → 40-plan
                     → 50-meld-ops → 60-ai → 70-scoring → 99-api
JS game   (367–382): 00-core → **05-menu** → **06-storage** → 10-rack → 15-flip
                     → **16-settings** → 20-round → 30-ai → 40-human → **45-drag**
                     → 50-finish → 60-tiles-ui → 70-melds-grid → 80-status-ui
                     → 90-ui-misc → 99-bootstrap
```

**Kritik DOM id'leri:**
| id | Amaç | Satır |
|---|---|---|
| `startMenu` | ana menü | 40 |
| `menuBtn` | üst bar ☰ (duraklat) | 74 |
| `discardTop` `discardRight` `discardLeft` `discardYou` | 4 köşe çöp | 84 / 88 / 92 / 102 |
| `returnTaken` / `retTile` | Geri Bırak + taş kopyası | 97–98 |
| `fanTop` `fanLeft` `fanRight` | görünmez YZ ankrajları | 114 / 124 / 134 |
| `seriesGrid` / `pairsGrid` | masa ızgaraları (416) | 139 / 166 |
| `drawPile` / `deckBadge` | deste + sayaç | 143 / 153 |
| `gostergeSlot` / `okeyText` | gösterge + okey | 156 / 161 |
| `youName` | oyuncu adı | 175 |
| `status` | durum metni | 179 |
| `sortPairsBtn` / `sortRunsBtn` | dizme | 181 / 182 |
| `rack` | ıstaka (34 yuva) | 186 |
| `discardBtn` … `finishBtn` | hamle düğmeleri | 191–195 |
| `pauseMenu` | duraklat | 200 |
| `resultModal` `finishModal` `rulesModal` | pencereler | 217 / 228 / 240 |
| `confirmModal` `matchModal` `howModal` | onay / maç / nasıl | 266 / 278 / 291 |
| `settingsModal` | ayarlar | 305 |

### 3.2 Motor — `js/engine/` (9 dosya, saf fonksiyonlar)

`window.OkeyEngine` **37 anahtarla kilitli** (`99-api.js:8–46`; 37 anahtar 9–45. satırlar). İç fonksiyonlar dışarı sızmaz.

| Dosya | Semboller |
|---|---|
| `00-constants.js` | `COLORS`, `COLOR_NAMES`, `COLOR_ORDER`, `NUMBERS`, `COPIES`(2), `FAKE_COUNT`(2), `HAND_SIZE`(21), `TOTAL_TILES`(106), `NODE_BUDGET`(30000), `TEAMS` |
| `10-tiles.js` | `makeTile`, `createDeck`, `shuffle`, `okeyFor`, `bindFakeOkeyValues`, `isRealOkey`, `isWild`, `tileValue`, `tileName`, `sortTiles` |
| `20-melds.js` | `validateMeld` (**tek** sembol) |
| `30-solver.js` | DP çözücü: `signatureOf`, `pivotScore`, `choosePivot`, `setCandidates`, `runCandidates`, `candidatesFor`, `candidatesForKinds`, `pairCandidates`, `solve`, `bestPlan`, `planHand`(=`planHandInternal`), `candidateValue`, **`canMeldAll`**, **`meldValue`**, `toTableSlots`, `buildDisplayMelds` + düğüm bütçesi |
| `40-plan.js` | `findOpening`, **`arrangeHand`**, **`readRackClusters`** (içeride `planHandInternal`'ı `30-solver.js`'den alır) |
| `50-meld-ops.js` | `canAddToMeld`, `applyAddToMeld` (okey takası döner: `{ok, swapped}`), **`countWilds`**, **`usefulness`** |
| `60-ai.js` | `aiChooseDiscard`, **`isIslek`**, **`findFinishPlan`**, `findPairFinishPlan`, **`findPairOpening`** |
| `70-scoring.js` | `FINISH_TABLE`, `handSum`, `scoreRound`, `scoreHand` |
| `99-api.js` | Yeni nesne ataması (`window.OkeyEngine = {...37}`) — **sözleşme kilidi** |

> **Dosya dağılımı (2026-12-06 diskten doğrulandı):** `canMeldAll`, `meldValue`, `candidateValue` ve `planHandInternal` **`30-solver.js`**'de; `countWilds` + `usefulness` **`50-meld-ops.js`**'de; `findFinishPlan` + `findPairOpening` **`60-ai.js`**'de tanımlı. `40-plan.js` yalnızca `findOpening`/`arrangeHand`/`readRackClusters` dışa açar; `70-scoring.js` yalnızca `FINISH_TABLE`/`handSum`/`scoreHand`/`scoreRound`.

**Kritik motor davranışları (doğrulanmış):**
- `arrangeHand(hand, okey, mode)` — `mode==='pairs'` → `['pair']`; aksi hâlde **`['set','run']`** (3c3hotfix düzeltmesi). `requireLeftover` **bilinçli olarak yok**.
- `readRackClusters(rackSlots, hand, okey, layout)` — boşluğa göre küme okur; 2 taş → çift kontrolü, 3+ → `validateMeld`. **Hiçbir yerden çağrılmıyor** (G9 puan göstergesi için hazır).
- `isWild(tile, okey)` — **sadece gerçek okey**. Sahte okey `bindFakeOkeyValues` ile `color`/`num` alır (K3 düzeltmesi).
- `findOpening` → `planHandInternal(..., {melds:['set','run'], requireLeftover:true})` + `plan.value >= 101`.
- `findFinishPlan` → `canMeldAll` (yalnızca **yeni per** kurmayı görür; mevcut pere işlemeyi **görmez**).


### 3.3 Oyun katmanı — `js/game/` (12 dosya)

| Dosya | Semboller (satır) |
|---|---|
| **`00-core.js`** | `N`, `M`(8–9), `E`(11), `HUMAN`(13), `RACK_COLS`(15, **17**), `RACK_ROWS`(17), `RACK_SIZE`(19, **34**), `$`(21), `dom`(23–102), `state`(104–145, `deckDrawnEmpty`+`matchHistory`+`paused`+`started`), `SERIES_COLS`(147), `PAIR_COLS`(149), `MELD_ROWS`(151), `SERIES_SLOTS`(153), `PAIR_SLOTS`(155), `MELD_ROWS_FIT`(157), `MELD_TOTAL_SLOTS_W`(159), `MELD_RATIO`(161), `FINISH_LABELS`(163), `schedule`(173), `clearTimers`(182), `nextIndex`(187), `prevIndex`(191), `nobodyOpened`(196), `myPlayer`(200), `canAct`(204, **`!paused`**) |
| **`05-menu.js`** (4b) | `boot`, `showStartMenu`, `hideStartMenu`, `openPauseMenu`, `closePauseMenu`, `newMatch`, `requestNewGame`, `continueGame`, `requestRestart`, `requestExit`, `confirmThen`, `renderMatchSummary`, `startNewMatch` |
| **`06-storage.js`** (4c) | `window.OkeyStorage`: `KEY`, `DEFAULTS`, `load`, `save`, `reset`, `sanitize`, `isPersistent` |
| **`16-settings.js`** (4c) | `openSettings`, `closeSettings`, `applySettings`, `getSettings`, `resetSettings`; `N.motionSetting`, `N.animSpeed`, `N.soundEnabled` |
| **`45-drag.js`** (4d) | `N.dragDrop` (`active`, `THRESHOLD`); iç: `startDrag`, `finishDrag`, `dropTargetAt`, `commitDrop` — ıstaka/per/çift/çöp/geri bırak |
| `10-rack.js` | `refreshPlans`(8), `computeAddMelds`(27), `canProcessAny`(62), **`arrangeRack`(87, tek seferlik)**, `buildRackLayout`(111), `syncRackSlots`(182), `makeRackTile`(204), `renderRack`(227) |
| **`15-flip.js`** | `flipDurations`, `prefersReduced` (**4c: `N.motionSetting` override**), `DUR`(17) `{deal:340, dealStagger:36, move:400, enter:430, exit:260, fade:240}`, `EASE`, `EASE_IN`, `prefersReducedMotion`, `prefersReduced`(32), `centerOf`(39), `rectOf`(45), `captureTiles`(57), **`playTiles`(82)** (`scale` desteği burada), `flyGhost`(196), `animateGhost`(208) |
| **`20-round.js`** | `startRound`(8), `beginTurn`(92), `drawFromDeck`(115, **son taş bayrağı**), `pushMeld`(123), `openingHint`(140, **yerel**), **`openWith`(150)**, `cancelIfAllPairs`(213), `humanOpen`(226), `humanPairOpen`(233) |
| `30-ai.js` | `aiFinishPlanFor`, `aiDraw`(**paused guard**), `aiFirstDiscard`, `aiPlay`(**paused guard**), `aiTryMeldTiles`, `aiTryMeldPairs`, `aiResolveFinish` |
| **`40-human.js`** | **`takeSnapshot`(14, yerel)**, **`syncTakenUsage`(24)**, `humanDraw`(31, **otomatik dizmez**; **4d: çift alanı seçicisi `#pairsGrid` düzeltildi**), `updateMeldTargets`(79), `onTileClick`(103), `onMeldClick`(110), `humanProcessAll`(190, **anlık el**), `humanAddMelds`(300), `humanDiscard`(366, **kullanmadan atış engelli**), **`humanUndo`(391)**, **`humanReturnTaken`(416, çekmez)**, **`onPrimaryAction`(447)**, `humanFinish`(452), `doFinish`(478), `discardTile`(491, **deste sonu**) |
| `50-finish.js` | `finishRound`(+`matchHistory`), `endDryRound`(+`matchHistory`), `showResult` (**maç→`renderMatchSummary`**), `renderScores` — `M.lastScore` ile skor pop |
| `60-tiles-ui.js` | `createTileEl`, `createBackTile`, `createWildEl`, **`render`(58)** (merkezi render zinciri), `renderFans`(79, **3c-4: çocuk üretmez**), `renderDiscards`(89) |
| `70-melds-grid.js` | `fitMeldGrid`, `buildMeldGrids`, `renderMelds`(113), `meldRowCells`, `meldRowEl`, `createMeldRow`, `clearGrid` |
| **`80-status-ui.js`** | `renderDeck`(8), `renderGosterge`(19), `renderTurn`(37), **`updateActions`(70)**, **`renderReturnTaken`(120)**, `renderStatus`(137, **kullanma zorunluluğu**) |
| `90-ui-misc.js` | `toast`, `pulse`, (**4c: `no-anim` → anında kapanış**), `shake`, `rejectFlash`, `acceptFlash`, **`fail(msg, el)`**, `MODAL_CLOSE_MS`(57), `openModal`(59), **`closeModal(modal, immediate)`(69)** |
| `99-bootstrap.js` | `addEventListener`'lar, global hata yakalama, `N.boot()` ile açılış (normal: menü / `?debug=1`: otomatik el), `window.__okeyDebug` (**yalnızca `?debug=1`**) |

### 3.4 Veri akışı

```
boot()  [game/05-menu.js]
  ├ normal açılış → showStartMenu()  (oyun başlamaz)
  └ ?debug=1      → startRound()
       ↓ Yeni Oyun / Devam Et
createDeck()  [engine/10-tiles.js]
  → shuffle → startRound() [game/20-round.js:8]
       ├→ state.players[i].hand      (21 taş; starter 22)
       ├→ state.gosterge / state.okey (okeyFor + bindFakeOkeyValues)
       ├→ state.deck                  (kalan 20)
       └→ state.discards = [[],[],[],[]]
               ↓
  beginTurn() [20-round.js:91]   → phase='draw' | 'discard'
               ↓
  humanDraw(source) [40-human.js:31]
       ├ 'deck'    → drawFromDeck() → hand.push
       └ 'discard' → state.discards[prevIndex(HUMAN)] → pop → hand.push
                      + state.takenFromDiscard = {tile, pileIndex, used:false}
               ↓
  humanReturnTaken() [40-human.js:416]
       → taş kaynak çöpe geri · faz='draw' · **otomatik çekme YOK**
         (aynı taş tekrar alınabilir; kullanmadan atış/bitiş engelli)
               ↓
  refreshPlans()  → state.openingPlan / pairPlan / finishPlan / addMeldPlan
  arrangeRack(mode) → state.rackSlots[34]  [10-rack.js]
               ↓
  render() [60-tiles-ui.js:58]
       captureTiles() → renderRack / renderFans / renderDiscards / renderReturnTaken
       / renderMelds / renderDeck / renderGosterge / renderScores / renderTurn
       / updateActions / renderStatus → playTiles(first, hint)
               ↓
  humanDiscard | onMeldClick | humanProcessAll | humanAddMelds
       → state.melds / state.discards değişir → render()
               ↓
  discardTile() [40-human.js:482] → phase='draw', sıra ilerler (M.turnDelay sonra)
               ↓
  finishRound() [50-finish.js] → scoreRound() → state.result → modal (400 ms sonra)
```

### 3.5 `state` anahtarları (`00-core.js:104–145`)
`players[4]` (`key`,`name`,`team`,`ai`,`hand`,`score`,`opened`,`openedType`,`openingTotal`),
`deck`, `discards[4]`, `melds[]`, `gosterge`, `okey`, `turn`, `starter`, `phase`, `selectedId`,
`meldTargets[]`, `openingPlan`, `pairPlan`, `finishPlan`, `addMeldPlan`, `rackSlots[34]`,
`rackLayout`, `isFirstMove`, **`undo`**, **`takenFromDiscard`**, `pairAreaOwner`,
`match{length:5,hand:1}`, `matchComplete`, `pendingFinish`, `round`, `dealer`, `over`, `result`,
`animateDeal`, **`deckDrawnEmpty`**, **`matchHistory[]`** (4b: el el özet), **`paused`**, **`started`** (4b).

> **4a notu:** `mustOpen` alanı **tamamen kaldırıldı** (hiç okunmuyordu); yandan-alış
> kuralı `state.takenFromDiscard.used` üzerinden yürür.

### 3.6 `M` (paylaşılan mutable) — `00-core.js:8–9`
`timers[]`, `toastTimer`, `meldSeq`, `aiDraw`(800), `aiPlay`(600), `turnDelay`(340),
`lastScore`, `lastTurn`.

### 3.7 `dom` referansları — `00-core.js:23–102`
`rack`, `fans{top,left,right}`, `counts{you}`, `discards{top,right,left,you}`,
`openChips{top,left,right,you}`, `seats{you,top,left,right}`, `seriesGrid`, `pairsGrid`,
`drawPile`, `deckBadge`, `gostergeSlot`, `okeyText`, `status`, `handChip`, `scoreChip`,
**`returnBtn`(42)**, **`retTile`(43)**, düğmeler, modallar; **4b:** `startMenu`, `pauseMenu`, `confirmModal`, `matchModal`, `howModal`, `menuBtn` ve alt düğmeler.

### 3.8 CSS katmanları — `css/` (20 dosya, kaskad sırası korunur)
`01-temel` (değişkenler/reset) · `02-rakip-tas-yiginlari` · `03-taslar` · `04-masaustu-ince-ayarlari` ·
`05-kisa-yatay-ekranlar` · `06-deste-atilan-butonlari` · `07-pencereler` · `08-masadaki-per-seridi` ·
`09-patch-2a-duyarli` · `10-patch-2-duyarli` · `11-duyarli` · `12-rakip-el-yelpazesi` ·
`13-cekme-seridi` · `14-istaka` · `15-butonlar` · `16-kirilim-yatay-telefon` ·
`17-uygulama-iskeleti-landscape-odakli` · `18-istaka-basligi-durum-metni` ·
`19-flip-animasyon` · `20-geri-bildirim` · `21-cila`

**3c3hotfix2 eklemeleri:** `.return-taken` (satır 160), `.return-taken[hidden]` (181),
`.return-taken:active` (185), `.btn.is-undo` (213), `@media (prefers-reduced-motion)` bloğu (225; ilk kural 226).

**3c-4 eklemeleri / değişiklikleri:**
- `21-cila.css`: takım renkleri (15), `.meld-slot` gölgesi (61), `.rack`/`.rack-head` (74),
  `.table-surface` (87), `.modal.is-closing` (98). **En son yüklenir** — kaskadı o belirler.
- `03-taslar.css` `.tile` → 6 katman `box-shadow`.
- `12/15/16` CSS: `.fan-tile` görselleri **silindi**; `fanTop/fanLeft/fanRight` 36×46
  görünmez ankraj olarak `17-uygulama-iskeleti-...css`'te kalır.
- `20-geri-bildirim.css` değişmedi.

---

## 4. Mimari kararlar ve gerekçeleri

### 4.1 ES modülü yerine klasik `<script>` + IIFE (ZORUNLU)
**Karar:** Her dosya `(function (NS) { 'use strict'; ... })(window.OkeyX = window.OkeyX || {})` deseniyle yazılır.

**Gerekçe:** Oyun `file://` üzerinden çift tıklamayla açılıyor. `<script type="module">` + `import` bu protokolde çalışmıyor. Doğrulanmış hata:
```
[error] Access to script at 'file:///tmp/es-test/mod.js' from origin 'null'
        has been blocked by CORS policy:
        Cross origin requests are only supported for protocol schemes:
        chrome, chrome-untrusted, data, http, https.
[error] Failed to load resource: net::ERR_FAILED
```
Klasik `<script src>` ile aynı test **sorunsuz** geçti.

**Sonuç:** Paylaşım `window.OkeyEngine` (37 anahtar) ve `window.OkeyGame` (**99** anahtar; 4a'da 101'den düştü) üzerinden.
**Yükleme sırası bozulursa sessizce kırılır** — `index.html`'deki etiket sırası değiştirilmemeli.

### 4.2 Motor / oyun katmanı ayrımı
- `js/engine/*` — **saf fonksiyonlar**, DOM bilmez, `state` bilmez. Sadece `window.OkeyEngine` API'si.
- `js/game/*` — DOM, `state`, `M`, animasyon.
- **Invariant:** `js/engine/99-api.js` 37 anahtar listesi. Motor testleri bu sözleşmeye göre yazılı.
  Yeni motor fonksiyonu eklenirse `99-api.js`'e de eklenmeli (yoksa dışarıdan erişilemez).

### 4.3 Sıra yönü ve oyuncu rolleri
`state.players` sırası: `0=Sen(you,team0)`, `1=Elif(left,team1)`, `2=Kerem(top,team0)`, `3=Zeynep(right,team1)`.
Sıra **saat yönünün tersi**: Sen → Zeynep → Kerem → Elif. `nextIndex()` bunu uygular.
Takımlar: **Sen + Kerem** (team 0) / **Elif + Zeynep** (team 1).

### 4.4 Istaka slot modeli (34 yuva = 2×17; 3c4hotfix2)
- `state.rackSlots[34]` — sunum sırası; `player.hand` mantıksal liste (motor bunu kullanır).
- **Boş yuva = per ayırıcısı.** Taş daraltılarak boşluk taklit edilmez.
- Bitişik taş kümesi = "per iddiası". Geçersiz küme **bölünmez/dağıtılmaz**, sadece puan dışı kalır.
- Satır kuralı **(b)**: per sığmıyorsa tamamı alt satıra iner; üst satırdaki boşluğa kalan taşlardan **sığan kadar** (perden 1 yuva boşluk bırakılarak) doldurulur.
- **3c4hotfix3:** perler ve çöpler **sol üstten** yerleşir (çöpler perlerden sonra devam
  eder); düzen **tek seferlik** (Diz düğmesi), çekimler bozmaz.
- **3c4hotfix2:** 17 sütunda 11 çift + 10 boşluk = 32 yuva **sığar**; 12 çift (35 yuva)
  sığmaz. Taşma fallback'i **yok** — boş yuva kalmazsa yeni taş yuvasız kalır (bilinçli,
  kullanıcı isteği).

### 4.5 Masa slot modeli
- **Seri alanı:** 2 sütun × 13 satır × 13 yuva = **338 yuva**. Yuvaya anlamı **sayıdır** (1→13).
- **Çift alanı:** 3 sütun × 13 satır × 2 yuva = **78 yuva**.
- Toplam `.meld-slot` = **416** (her ekranda doğrulandı).
- Per yerleşimi `start = (sayı−1) − floor((len−1)/2)`, kenarlarda kırpılır. 4'lü sette `floor` **bilinçli** (kullanıcı kararı).
- Sahip kimliği masada **yazılmaz** ama `meld.owner` / `meld.addedBy` veride tutulur (okey takası, kaptırma cezası için).

### 4.6 FLIP animasyon mimarisi
- Taşlar `data-tile-id` ile etiketlenir → render öncesi/sonrası konum eşleştirmesi.
- 3 durum: **taşınan** (translate+scale), **kaynaklı yeni** (uçarak gelir + stagger), **kaynaksız yeni** (soluk belirir).
- Sadece `transform` + `opacity` (GPU). `fill: 'backwards'`.
- `scale` desteği merkez farkıyla çalışır (`transform-origin: center`), 0.25–4× aralığına sınırlı.
- **`window.OkeyGame.humanDraw` gibi fonksiyonlar `N` üzerinden erişilir**; `__okeyDebug`'te hepsi yok.
- **3c-4:** YZ hayalet animasyonunun hedefi `fanTop/fanLeft/fanRight` div'leridir.
  Bu div'ler **görünür taş içermez** (36×46, `visibility: hidden`, absolute); ölçü
  `17-uygulama-iskeleti-...css`'ten gelir. `.fan-tile` görselleri 3c-4'te kaldırıldı.

### 4.7 Animasyon zamanlama invariant'ı
`finishRound` modalı **hemen açmaz**; `DUR.move` (400 ms) sonra açar. `prefers-reduced-motion` modunda **anında** açar.
Sıra geçişi de animasyon bitmeden olmaz: `wait = max(M.turnDelay, (DUR.move) + 70)`.
**3c-4:** Modal **kapanışı** 180 ms (`MODAL_CLOSE_MS`) solma + kayma; `immediate` verilirse
veya reduce-motion açıksa `hidden = true` **anında**. `startRound` modalları `immediate` kapatır.
**3c4hotfix:** Destedeki **son taş** çekilip atıldıysa sıra ilerletilmez; atma animasyonu
sonrası (`wait = max(M.turnDelay, DUR.move + 70)`) `endDryRound()` çağrılır.
**4b:** Menü/duraklat `clearTimers()` + `state.paused`; devam ederken YZ turu `resumeTurn()`
ile yeniden başlatılır (`phase='draw'`→`aiDraw`, `discard`→`aiPlay`).

### 4.8 Kural felsefesi (kullanıcının açık talebi)
> "Motor hiçbir şeyi engellemiyor; muhasebeci hataları puanla cezalandırıyor."

Uygulanan: yandan taş alma serbest, işleme serbest (0 taşa kadar), hatalı işleme **Geri Al +101**.
**İstisna:** `isRealOkey` yere atılamaz (motor engeli, kullanıcı onaylı).
**İstisna:** Bitiş yalnızca **yana atarak**; son taşı pere işlemek bitiş değil.

**3c4hotfix — yandan alınan taş:**
- Yandan alınan taş **kullanılmadan yana atılamaz / bitirilemez** (oyun katmanı engeli;
  motor kuralı değil). Uyarı: “Yandan aldığın taşı kullanmak zorundasın…”
- “Kullanma” = açma / çift açma / **Per Ekle** / **İşle** ile bir pere girmek (rakip perine
  işleme dahil). Okey takasında taş elden çıktıysa da kullanılmış sayılır.
- **Geri Bırak** serbest ve cezasız; **otomatik çekme yok**, aynı taş sınırsız alınabilir.
- Eski **“kullanmama +101”** cezası **kaldırıldı** (yerine engel geldi).

### 4.9 Sahte okey semantiği (K3)
`bindFakeOkeyValues(tiles, okey)` → sahte okeyin `color`/`num` alanları **gerçek okeyin** değerine eşitlenir.
`isWild()` artık **sadece** `isRealOkey` döner. Böylece sahte okey yalnızca kendi (renk, sayı) yuvasını doldurabilir.
`tile.fake === true` ayrı bayrak olarak kalır (görsel ★, çift alanı kuralları).

---

## 5. Başarısız denemeler ve çıkmaz sokaklar

### 5.1 ES modülü (`file://` CORS) — ELENDİ
**Deneme:** `<script type="module">` + `import { hello } from './mod.js'`.
**Sonuç:** Kod hiç çalışmadı (div boş kaldı).
**Tam hata:**
```
[error] Access to script at 'file:///tmp/es-test/mod.js' from origin 'null'
        has been blocked by CORS policy:
        Cross origin requests are only supported for protocol schemes:
        chrome, chrome-untrusted, data, http, https.
[error] Failed to load resource: net::ERR_FAILED
```
**Neden elendi:** Sunucu zorunluluğu getiriyor; kullanıcı çift tıklama istiyor.
**Yerine:** Klasik `<script src>` + IIFE + `window.OkeyX` namespace (§4.1).

### 5.2 CSS bölünmesinde media bloklarını yanlış kesme — 3 DENEMEDE DÜZELDİ
**Deneme:** `style.css` (4324 satır) → 18 dosyaya bölerken `@media` bloklarını satır aralıklarıyla kestim.
**Sorun:** `@media` iç içe bloklar yanlış dosyaya düştü; `@keyframes` bir bloğun ortasında kaldı.
**Tespit:** Playwright + computed-style karşılaştırma (5043 element × 80 özellik).
**Çözüm:** Blokları düzey takibiyle (brace depth) ayrıştıran betik + sıra korunarak birleştirme doğrulaması.
**Sonuç:** 4 ekran boyutunda **0 fark**, 81 ölü kural çıkarıldı.

### 5.3 `N.$(` bug'ı (otomatik bölme betiği) — DÜZELTİLDİ
**Sorun:** `game.js` → 12 dosyaya bölerken `$` çağrıları yanlışlıkla `N.$(` yapıldı; `$` o dosyada yerel tanımlı.
**Sonuç:** `TypeError: N.$ is not a function` (sayfa yüklenmedi).
**Çözüm:** Bölme betiğinde `00-core` için `N.$(` → `$(` dönüşümü.

### 5.4 `const M` çift destructure — DÜZELTİLDİ
**Sorun:** Bölünen dosyalarda `const { E, HUMAN, dom, state, M } = N;` ve ayrıca `const M = ...` → `SyntaxError: Identifier 'M' has already been declared`.
**Çözüm:** `M` yalnızca `00-core.js`'te tanımlanır, diğerleri destructure ile alır.

### 5.5 `$` TDZ (temporal dead zone) — DÜZELTİLDİ
**Sorun:** `dom` nesnesi `$` tanımlanmadan önce oluşturulunca `ReferenceError: Cannot access '$' before initialization`.
**Çözüm:** `const $ = (id) => document.getElementById(id);` **`dom`'dan önce** (00-core.js:23 → dom:25).

### 5.6 `arrangeHand` set'leri hiç aramıyordu — DÜZELTİLDİ (3c3hotfix)
**Sorun:** `const wanted = mode === 'pairs' ? ['pair'] : ['run'];` → Seri Diz sadece seri arıyordu.
**Kanıt (kullanıcının eliyle):** Seri Diz **2 per**, Aç **4 per** gösteriyordu.
**Çözüm:** `['run']` → `['set', 'run']` (Aç ile birebir aynı).
**Sonuç:** İkisi de **4 per / 117 puan** — birebir aynı.

### 5.7 Softlock (İşle → 0 taş) — DÜZELTİLDİ (3c3hotfix2)
**Sorun:** Elini açmış oyuncu `humanProcessAll` ile tüm taşları işleyince el 0'a iniyordu; atacak taş yok → kilitlenme.
**Kanıt:** `before=2 → after=0`, `discardBtn` pasif.
**Çözüm:** `takeSnapshot()` + `humanUndo()` + `updateActions`'ta `Taş At` → **Geri Al** (+101).
**Sonuç:** `el 0→2`, `+101`, `per 4 yuva`, sıra değişmedi.

### 5.8 Yandan alma ön kontrolü — KALDIRILDI (3c3hotfix2)
**Sorun:** `if (!me.opened) { const probe = E.findOpening(...); if (!probe) { N.fail(...); return; } }` → taş hiç alınamıyordu.
**Kullanıcı kararı:** Kısıtlama yok, ceza var.
**Çözüm:** Ön kontrol silindi; `state.takenFromDiscard` takibi + 3 yol (kullan / kullanma +101 / geri bırak).

### 5.9 Boşluk taklidi (taşı daraltma) — GERİ ALINDI
**Hatalı deneme:** Per aralarındaki boşluğu "taşı %74 genişlikte çiz" ile taklit etmek.
**Neden yanlış:** Kullanıcı **fiziksel 1 slotluk boş yuva** istiyor; slot mantığı bozuldu.
**Çözüm:** Boşluk gerçek boş `rackSlots` hücresi. Ölçüm: per içi **2 px**, per araları **23,4 px**.

### 5.10 Test betiklerini heredoc ile birleştirme — ÇÖZÜLDÜ
**Sorun:** `cat >> x.py <<'EOF'` ile parça eklerken `main()` fonksiyonu `SETUP` string'inin **içine** düştü; `RES = []` iki kez tanımlandı (ikincisi global'ı gölgeledi) → tüm kontroller `OK` ama sayaç `0/0`.
**Ayrıca:** `def chk` iki kez tanımlandı; ikincisi (eksik olan) birincisini gölgeledi.
**Çözüm:** Tek seferde tam dosya yaz; sonra `python3 -c "import ast; ast.parse(...)"` ile sözdizimi doğrula.

### 5.11 Bash heredoc içinde backtick — ÇÖZÜLDÜ
**Sorun:** `python3 - <<'PY'` içinde geçen `` `40-human.js` `` shell tarafından komut ikamesi olarak yorumlandı:
```
/bin/bash: line 6: 40-human.js: command not found
```
**Çözüm:** Python betiğini ayrı dosyaya yaz (`/tmp/upd_x.py`), `python3 /tmp/upd_x.py` ile çalıştır.

### 5.12 Test kurulumu hataları (ajan kaynaklı, ürün hatası DEĞİL)
| Hata | Sebep | Düzeltme |
|---|---|---|
`discardLeft` disabled | Test `state.discards[3]`'e yazıyordu; Elif = index **1** | `discards[1]` |
`el 0'a inmedi` | İki taş (kırmızı 13, mavi 13) aynı pere uymuyordu | `red 13` + `red 8` (9-12 serisine ikisi de uyar) |
YZ turu eli bitiriyordu | `SETUP`'ta `deck` boş bırakılmıştı | 24 taşlık varsayılan deste |
`D.humanDraw is not a function` | `__okeyDebug`'te `humanDraw` yok | `window.OkeyGame.humanDraw(...)` |
`page.click timeout` | Düğme `disabled` (durum kurulumu eksik) | Önce `phase`, `turn`, `pile` doğrula |

### 5.13 3c-4: `prefersReduced` adı yanlış kullanıldı — DÜZELTİLDİ
**Sorun:** `90-ui-misc.js` `closeModal` içinde `N.prefersReduced()` çağrıldı; dışa açılan
gerçek ad **`N.prefersReducedMotion`**. Sonuç: reduce-motion açıkken modal yine 180 ms
animasyonla kapanıyordu (test: `reduce: anında kapandı` **XX**).
**Çözüm:** `typeof N.prefersReducedMotion === 'function' && N.prefersReducedMotion()`.
**Kanıt:** 3c-4 modal testleri **8/8** (reduce senaryosu dahil).

### 5.14 3c4hotfix: 32 yuva doluyken çekilen taş görünmez kalıyordu — 3c4hotfix2'de geri alındı
**Sorun:** Manuel dizilimde (ör. 11 çift + 10 boşluk = 32 yuva dolu) yeni taş çekilince
`syncRackSlots` boş yuva bulamıyor, taş DOM'da hiç görünmüyordu (sessiz kayıp).
**Tespit:** Test senaryosu `[10]` (22 çift taşı + 1 çekim).
**Çözüm:** `syncRackSlots` taşmasını algılar → `arrangeRack(state.rackSortMode || 'runs')`
ile boşlukları kaldırıp bir kez sığdırır. **Kanıt:** 23 taşın 23'ü de yuvada, eksik 0.

---

## 6. Arayüzler, sözleşmeler ve yan etkiler

### 6.1 Global nesneler
| Global | Anahtar sayısı | Nerede tanımlı | Erişim |
|---|---|---|---|
| `window.OkeyEngine` | **37** (doğrulandı) | `js/engine/99-api.js` | Her zaman |
| `window.OkeyGame` | **~121** (4d; `animHint` dinamik) | `js/game/*.js` `Object.assign(N, {...})` | Her zaman |
| `window.OkeyStorage` | **4c** — ayar deposu | `js/game/06-storage.js` | Her zaman |
| `window.__okeyDebug` | 20+ | `js/game/99-bootstrap.js:93` | **Yalnızca `?debug=1`** |

### 6.2 `window.OkeyEngine` sözleşmesi (37 anahtar)
```
COLORS COLOR_NAMES COLOR_ORDER NUMBERS HAND_SIZE TOTAL_TILES TEAMS
makeTile createDeck shuffle okeyFor bindFakeOkeyValues isRealOkey isWild
tileValue tileName sortTiles
validateMeld canMeldAll
findFinishPlan findPairFinishPlan findPairOpening findOpening isIslek
handSum arrangeHand readRackClusters planHand meldValue
canAddToMeld applyAddToMeld countWilds usefulness aiChooseDiscard
scoreRound scoreHand FINISH_TABLE
```
**Invariant:** Bu liste 37'den farklıysa motor testleri kırılır. Ekleme yapılırsa `99-api.js` güncellenmeli.

### 6.3 `window.__okeyDebug` kancaları (`99-bootstrap.js:93–130`)
`state`, `engine`, `render`, `startRound`, `beginTurn`, `clearTimers`, `refreshPlans`,
`openWith`, `humanOpen`, `humanPairOpen`, `humanProcessAll`, `humanAddMelds`, `canProcessAny`,
`updateMeldTargets`, `onMeldClick`, `onTileClick`, **`humanUndo`**, **`humanReturnTaken`**,
**`humanDiscard`**, **`onPrimaryAction`**, `finishRound`, `doFinish`, `isIslek`, `scoreHand`,
`flip`, `prefersReduced`, `setDelays(draw, play, turn)`, `computePlan(index)`,
`computeOpening(index)`, `setHand(index, tiles)`, `applyRackLayout`, `fitMeldGrid`,
`debugLayout(...)`.

**NOT:** `humanDraw` debug kancasında **YOK**. Test için `window.OkeyGame.humanDraw(source)` kullanılmalı.

### 6.4 Ağ / depolama / ortam
- **API uç noktası YOK.** Sunucu yok, `fetch`/`XMLHttpRequest` yok.
- **`localStorage` (4c):** yalnızca **ayarlar** için — anahtar `okey.settings.v1`.
  Sürüm + şema doğrulama; bozuk JSON → varsayılan; erişim engellenirse **bellek içi** yedek.
  Oyun durumu/maç kaydı henüz saklanmıyor (4g).
- **`sessionStorage` / IndexedDB YOK.**
- **Ortam değişkeni YOK.** Gizli anahtar yok.
- Dış CDN / font / kütüphane bağımlılığı **YOK** — tamamen offline çalışır.

### 6.5 Zamanlayıcılar
| Mekanizma | Nerede | Not |
|---|---|---|
| `N.schedule(fn, ms)` | `00-core.js:146` | `M.timers` dizisine kaydedilir |
| `N.clearTimers()` | `00-core.js:155` | `startRound` başında çağrılır |
| `M.aiDraw`=800 / `M.aiPlay`=600 / `M.turnDelay`=340 | `00-core.js:8` | Test `setDelays(0,0,0)` ile sıfırlar |
| `finishRound` modal gecikmesi | `50-finish.js` | `DUR.move`(400) sonra; `reduce` modda anında |
| Sıra geçişi | `40-human.js:discardTile` | `max(M.turnDelay, DUR.move + 70)` |
| **Modal kapanışı** (3c-4) | `90-ui-misc.js:69` `closeModal` | **Ham `window.setTimeout`** (180 ms), `M.timers`'a **girmez** — yeni el bunu iptal etmez; `openModal`/`immediate` elle temizler |
| **Deste sonu** (3c4hotfix) | `40-human.js:491` `discardTile` | Bayrak `drawFromDeck`'te (20-round:115); atma animasyonu sonrası sıra yerine `endDryRound()` |

### 6.6 CSS değişkenleri / ölçü sistemi
| Değişken | Değer/aralık | Nerede |
|---|---|---|
| `--tile-w` | `clamp(22px, 6.7vw, 40px)` | `01-temel.css` |
| `--discard-w` | 19/17/26/15 px (kırılıma göre) | `11-duyarli` / `15-butonlar` / `16-kirilim` / `18-istaka` |
| `--meld-tile-w` / `--meld-tile-h` | `fitMeldGrid()` JS ile hesaplanır | `70-melds-grid.js` |
| `MELD_RATIO` | `1.41` (dikey oran) | `00-core.js` |

### 6.7 Yan etkiler (dikkat)
- `openWith()` → `state.melds`'e `pushMeld` + `syncTakenUsage()` + `N.render()` + `N.animHint`.
- `applyAddToMeld()` **motorda saf değil**: `meld.slots`'u yerinde değiştirir ve `{ok, swapped}` döner.
- `humanUndo()` → `me.score += 101` (geri alınamaz), `state.undo = null`.
- `humanDiscard()` → **3c4hotfix:** kullanılmamış yandan-alış varsa **hiçbir şey yapmaz**,
  `N.fail(...)` ile uyarır (eski +101 ceza yolu kaldırıldı). Aksi hâlde `discardTile`.
- `humanReturnTaken()` (3c4hotfix) → taşı kaynak çöpe geri koyar, `takenFromDiscard = null`,
  **faz = 'draw'**; **desteden çekmez**. Aynı taş tekrar alınabilir.
- `arrangeRack()` (3c4hotfix) → düzeni **tek seferlik** kurar ve `state.rackLayout = 'manual'`
  yapar; `state.rackSortMode`'u saklar. Otomatik yeniden dizme yok.
- `syncRackSlots()` → yeni taşı **dolu bloğun bitişinden sonraki ilk boş** yuvaya koyar
  (per aralarındaki boşluğa girmez). **3c4hotfix2:** taşma fallback'i kaldırıldı.
- `discardTile()` → `state.undo = null`, `state.takenFromDiscard = null`.
- `finishRound()` → `state.result` yazar, modal zamanlar, `M.lastScore` günceller.
- `render()` → `N.animHint`'i **okur ve temizler** (`= null`); ikinci render'da animasyon olmaz.
- **`closeModal(modal, immediate)`** (3c-4) → `hidden=true`'yu 180 ms geciktirir; `immediate` veya
  reduce-motion'da anında. `startRound`, `resultModal`/`rulesModal`'ı **immediate** kapatır.
- `openModal()` → bekleyen kapanış zamanlayıcısını **iptal eder** ve `is-closing` sınıfını siler.
- **4b:** `newMatch()` → skorlar/sıfır, `matchHistory=[]`, `dealer=1`, `startRound()`.
- **4b:** `renderMatchSummary()` → `state.matchHistory`'den tablo kurar, `matchModal` açar;
  `resultModal` **açılmaz**. `startNewMatch()` skorları sıfırlar.
- **4b:** `boot()` `?debug=1` dışında oyunu **başlatmaz**; testler debug ile otomatik başlar.
- **4c:** `applySettings()` → oyuncu adı, `N.motionSetting`, DUR çarpanı (hızlı ×0,6 / kapalı 0),
  `html[data-motion]`, `.no-anim`, `.is-large-tiles`, `.is-high-contrast`.
- **4c:** `closeSettings` normal kapanış; `no-anim`/reduce modda anında.
- **4c:** her ayar değişikliği `OkeyStorage.save()` ile anında diske yazılır.
- **4d:** sürükleme başlarken `state.selectedId = tileId` + `updateMeldTargets()`; hedef vurgusu
  bundan türetilir. Bırakma sonrası ilk `click` bastırılır (seçim kazası olmasın).
- **4d:** ıstaka içi taşıma `rackSlots` **takas** eder; düzen bozulmaz, FLIP 200 ms.
- **4d:** başarısız bırakmada `finishDrag(false)` hayaleti geri uçurur; durum değişmez.

---

## 7. Kurallar ve tercihler

### 7.1 `.clinerules`
**YOK** — proje kökünde `.clinerules`, `.cursorrules`, `.windsurfrules` dosyası bulunmuyor.
Kurallar tamamen kullanıcı talimatlarından geliyor.

### 7.2 Kullanıcının verdiği stil/mimari tercihleri
| Konu | Tercih |
|---|---|
| **Dosya organizasyonu** | Her fonksiyon/katman kendi dosyasında; "dosya sayısı önemli değil, okunabilirlik önemli" |
| **Dosya bölme disiplini** | 1000+ satırlık dosya bölünür; CSS 4000+ satır → 20 dosya |
| **Klasör versiyonlama** | Her adım yeni `patchX/` klasörü; eskisinin üzerine yazılmaz |
| **Ölü kod** | "Muhafazakâr" temizlik — sadece %100 kanıtlı ölü silinir |
| **Yorum dili** | Türkçe, açıklayıcı; dosya başlarında bölüm başlığı |
| **Test** | Her faz sonunda gerçek tarayıcıda doğrulama zorunlu |
| **Performans** | Mobil öncelikli; 60 FPS hedefi; GPU-only animasyon (`transform`/`opacity`) |

### 7.3 Yasak listesi
| Yasak | Ayrıntı |
|---|---|
| İzinsiz kurulum | **Sormadan hiçbir kurulum yok** (`/tmp` dahil). Araçlar `test-tools/` altında hazır. |
| İzinsiz dosya silme | Kullanıcı onayı gerekir |
| ES modülü / `import` | `file://` kırılır |
| CDN / harici kütüphane | Offline çalışmalı |
| `localStorage` (şimdilik) | `storage.js` 4. adımda gelecek |
| Ses dosyaları (şimdilik) | `audio.js` 5. adımda gelecek |
| Portre modu iyileştirmesi | Yatay hedef; portre düzeltmesi ertelendi |
| İşlek taş cezası (bitişte) | **Bitişte işlek taş ceza değil** — kullanıcı kuralı |
| Son taşı pere işleyerek bitiş | **Geçerli bitiş değil** — yana atmalı |

### 7.4 Kod stili (mevcut kodda tutarlı)
- `(function (NS) { 'use strict'; ... })(window.OkeyX = window.OkeyX || {})` IIFE deseni.
- 2 boşluk girinti, tek tırnak, noktalı virgül.
- Sihirli sayılar `00-core.js` sabitlerinde (`SERIES_COLS`, `PAIR_SLOTS`, `MELD_ROWS`, `DUR`).
- DOM erişimi yalnızca `$()` / `dom.*` üzerinden.
- Yeni fonksiyonlar `Object.assign(N, {...})` ile dışa açılır.

---

## 8. Doğrulama durumu

### 8.1 Ortam
```bash
# Gerekmez (testler kendi yolunu bulur); istenirse:
export PLAYWRIGHT_BROWSERS_PATH="$PWD/test-tools/browsers"
export PYTHONPATH="$PWD/test-tools/playwright:$PWD/test-tools/py-libs"
```
Chromium: **159.0.8154.6** (headless shell). Gerçek ikili:
`test-tools/browsers/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`
(Playwright **1.65.3**, Python **3.14.10**).

> **2026-12-06 doğrulaması:** araçlar `test-tools/` altına taşındı; `tinycss2` 1.5.1 +
> `esprima` import ediliyor; Chromium `--no-sandbox` ile başlatılıp sayfa açıldı.
> Testler **env değişkeni olmadan** çalışır (`tests/run.sh` yerel yolları kullanır).

### 8.2 Çalıştırılan testler — TÜMÜ GEÇTİ (v0.4.5 / `patch4dhotfix2`)

Testler artık projede: `PATCH=patch4dhotfix2 ./tests/run.sh`

| Paket | Kapsam | Sonuç |
|---|---|---|
| `tests/core.test.py` | Kurallar/akış + **global hata yakalama** | **19/19 GEÇTİ** |
| `tests/menu.test.py` | **4b + 4dhotfix2:** menü, onaylar, maç özeti, 8 ekran, **AdGuard kuralı** | **33/33 GEÇTİ** |
| `tests/settings.test.py` | **4c:** depolama, ad, hız, hareket, kontrast, bozuk depo, büyük taş 8 ekran | **24/24 GEÇTİ** |
| `tests/drag.test.py` | **4d:** reorder, per, çift, çöp, geri bırak, iptal, tık, dokunma | **13/13 GEÇTİ** |
| `tests/layout.test.py` | 8 ekran, 416 masa + 34 ıstaka yuvası | **8/8 GEÇTİ** |
| `tests/perf.test.py` | 60 FPS, uzun zincir, CPU throttle 4×, reduce-motion | **13/13 GEÇTİ** |

**`core.test.py` kapsamı:** yükleme/API (37/~121), dağıtım 22/21, Seri Diz = Aç,
çift açma, İşle→0→Geri Al (+101), okey takası, yandan-alış kuralları, deste sonu (`dry`),
bitiş modalı, modal kapanışı, `window error` → toast.

**Statik:** CSS 21 dosya **0 hata**; JS esprima **3 bilinen false-positive** (optional chaining).

**Önceki fazların sonuçları (tarihsel):** 3c-5'te perf 13/13, reg 19/19; ondan önce
`t2h` 43/43, `t3c3_r` 31/31, `reg2_r` 28/28, `th3c3_r` 11/11, `lay2h` 8/8 geçiyordu
(betikler `/tmp` ile silindi; kapsamları `tests/` içinde yaşıyor).

### 8.3 Tam çıktılar (kritik satırlar)

**`t3c5_perf.py` → `SONUC: 13/13`**
```
[1] 60 FPS   kare=152 · ortalama=16.67 ms · p95=16.70 ms
[2] Uzun zincir  sira=0 phase=draw over=False · sonlu animasyon=0
[3] CPU 4x   kilitlenme yok · istakada 21 tas · sonlu animasyon=0
[4] Reduce   mq+api=True · sonlu animasyon=0 · modal aninda kapandi
```

**`t3c5_reg.py` → `SONUC: 19/19`** (API 37/101, 8/8 ekran, 4 per açılış=102 puan, çift açma,
Geri Al +101, okey elde, yandan-alış 3 kural, dry bitiş, modal 400 ms, kapanış 180 ms)


**`t3c4h.py` (3c4hotfix) → `SONUC: 35/35`**
```
[2] Geri birak     deste 3 -> 3 · faz draw · takip temiz · el bitmedi
[3] 3 tur al-birak deste ayni · el 3 · faz draw
[4] Kullanmadan atis ENGELLI · uyari: "Yandan aldığın taşı kullanmak zorundasın..."
[6] Dizilim        perler [red1,red2,red3] sol ust · copler slot 30/31 · mod manual
[7] Cekim          perlerin yeri ayni · yeni tas slot 31
[8] Isle           red6 pere girdi · okey ELDE kaldi · toast "elde bırakıldı"
[9] Deste sonu     deck 0 + bayrak · dry · sira 0'da kaldi
[10] 17 sutun      23 tasin 23'u yuvada · eksik 0 (34 yuva)
[11] YZ deste sonu dry · sira YZ'de kaldi
```

**`t2h_4h.py` → `SONUC: 43/43 gecti`** (eski 37'ye 6 yeni kural kontrolü eklendi)

**`t3c4_6.py` (3c-4 modal) → `SONUC: 8/8`**
```
OK  modal açıldı
OK  60ms: hâlâ görünür {'hidden': False, 'cls': True, 'op': 0.916}
OK  60ms: is-closing / opacity<1
OK  300ms: kapandı {'hidden': True, 'cls': False}
OK  startRound: modal anında kapandı (rules + result)
OK  reduce: anında kapandı
OK  JS hatası yok
```

**`t3c4_7.py` (3c-4 yerleşim + fan ankrajı) → `SONUC: 8/8`** (her satırda `taşma=(0,0) yuva=416 istaka=32 fanTiles=0 fan=[[36,46]…]`)

**`t3c4_1/2/3/4/5.py`** (adım kontrolleri)
```
1.1 koltuk 4 · takım renkleri rgb(230,198,118) / rgb(95,201,214) · JS hatası yok
1.2 .tile box-shadow katman=6 · taşma=(0,0)
1.3 boş .meld-slot gölgesi 3 katman inset · yuva=416
1.4 .rack gradient=5 · .rack-head gradient=5
1.5 .table-surface gradient=5 · taşma=(0,0)
```

**`t2h.py` → `SONUC: 37/37 gecti  EXIT=0`**
```
[1] Yukleme        404 yok · JS hatasi yok · geri birak dugmesi var · mini tas yuvasi var
[2] Isle -> 0 tas  el 0'a indi -> 2 -> 0 · buton 'Geri Al' · buton etkin · kirmizi stil
[3] Geri Al        el 2'ye dondu -> 2 · +101 ceza -> 101 · per 4 yuva · sira degismedi
[4] Yandan al      el +1 -> 4 · takip kuruldu · geri birak GORUNUR · mini tas "Kırmızı 7"
[5] Yol C          tas cope dondu 1->2 · desteden cekildi 2->1 · ceza yok · takip temiz
[6] Yol A          kullanildi=true · geri birak GIZLI · atista ceza YOK
[7] Yol B          kullanilmadi · +101 ceza -> 101
[8] Bitis          1 tasla finishPlan var · Bitir etkin
[9] Butunluk       motor API 37 · hata yok · 404 yok
```

**`lay2h.py` → `SONUC: 8/8`** (tüm satırlarda `tasma=(0,0) yuva=416 istaka=32 hata=0`)
```
844x390 seri=[317,210] cift=[97,210]   |  1366x768 seri=[573,371] cift=[161,371]
932x430 seri=[373,250] cift=[110,250]  |  1920x1080 seri=[1016,683] cift=[263,683]
740x360 seri=[274,180] cift=[87,180]   |  896x414 seri=[351,234] cift=[105,234]
568x320 seri=[217,140] cift=[74,140]   |  1024x768 seri=[583,397] cift=[160,397]
```

**`vis2h.py`** (Geri Bırak butonu görünür, çöple çakışmıyor)
```
844x390:  buton=[5,180,52,46] cop=[5,236,18,34] mini=[20,27]
1366x768: buton=[6,394,52,49] cop=[6,448,34,56] mini=[22,30]
568x320:  buton=[5,114,52,42] cop=[5,177,18,23] mini=[17,23]
```

**`ov2h.py`** (per satırlarıyla çakışma)
```
844x390:  buton=[5,180,57,226] seriIzgara=[184,43,501,253] cakisanSatir=0/65
1366x768: buton=[6,394,58,443] seriIzgara=[262,99,835,470] cakisanSatir=0/65
568x320:  buton=[5,114,57,156] seriIzgara=[112,43,330,183] cakisanSatir=0/65
```

**`final2h.py`**
```
API=37 oyunModul=101 istaka=22 yuva=416 geriBirak=True undo=function el=22
hata: YOK | 404: YOK
```

### 8.4 Statik doğrulama
```bash
# CSS (tinycss2) — 21 dosya
CSS hatalari: 0
# HTML (html5lib) — index.html
HTML: gecerli
```
**JS (esprima) — 3 "hata" çıktısı YANLIŞ POZİTİF:**
| Dosya:satır | Hata | Gerçek sebep |
|---|---|---|
| `js/engine/10-tiles.js:79` | `Unexpected token ?` | optional chaining `?.` (esprima desteklemiyor) |
| `js/game/70-melds-grid.js:79` | `Unexpected token .` | optional chaining |
| `js/game/99-bootstrap.js:220` | `Unexpected token .` | optional chaining |

**Kanıt:** Aynı 3 hata `patch3c4`'te **de** var (`99-bootstrap.js` satır 210) → regresyon değil, esprima sürüm sınırı.
**Tarayıcıda bu 3 dosya hatasız yükleniyor** (`hata: YOK`).

### 8.5 Dosya bütünlüğü
```
patch4dhotfix2: 53 dosya / 9801 satır / css 24 dosya / html 384 satır

$ diff -rq patch4dhotfix patch4dhotfix2   → 3 dosya farklı + 3 yeni:
  index.html          (.menu-btn* → .okey-menu-btn*, favicon linkleri)
  css/22-menu.css
  css/23-ayarlar.css
  yeni: favicon.svg, favicon.ico, apple-touch-icon.png

patch4dhotfix zaman damgaları: 6 Ara 21:45 (dokunulmadı — doğrulandı)
```

### 8.6 ÇALIŞTIRILMAYAN doğrulamalar
| Doğrulama | Durum |
|---|---|
| 60 FPS kare süresi ölçümü | ✅ **16,67 ms ortalama / 16,70 ms p95** (3c-5, headless) |
| CPU throttle (düşük donanım) simülasyonu | ✅ **4× throttle geçti** (3c-5) |
| Uzun animasyon zinciri (dağıtım + YZ turu üst üste) | ✅ **bitişte sonlu animasyon 0** (3c-5) |
| Portre modu (dikey) yerleşim ölçümü | **ÇALIŞTIRILMADI** — kırpılma biliniyor, ölçülmedi |
| Gerçek mobil cihaz testi | **ÇALIŞTIRILMADI** |
| 5 elli maç tam senaryosu (uçtan uca) | **ÇALIŞTIRILMADI** |
| Tüm 6 bitiş türünün UI'dan tetiklenmesi | **KISMEN** — `normal` + `dry` doğrulandı; diğerleri yeniden koşulmadı |
| **3c-4 görsel onayı** (takım rengi, doku, gölge zevk/tasarım kararı) | **KULLANICI İNCELEMESİNDE** — teknik ölçümler geçti |
| **3c4hotfix kural onayı** (kullanma zorunluluğu, serbest geri bırakma, dizilim hissi) | **KULLANICI İNCELEMESİNDE** — 35/35 otomatik test geçti |

---

## 9. Riskler, belirsizlikler ve açık sorular

### 9.1 Kırılgan kenar durumlar
| # | Risk | Ayrıntı |
|---|---|---|
**R1** | Script yükleme sırası | `index.html` etiket sırası bozulursa `window.OkeyEngine`/`OkeyGame` `undefined` olur; hata mesajı belirsiz olur. Korumalar yok. |
**R2** | `render()` + `animHint` | `animHint` okunduktan sonra `null`'lanır. İki ardışık `render()` çağrısında ikincisi animasyonsuz olur. |
**R3** | `applyAddToMeld` yerinde mutasyon | Motorda saf değil; `meld.slots`'u değiştirir. `takeSnapshot` derin kopya aldığı için Geri Al çalışıyor, ancak yeni kod bu fonksiyonu çağırırsa snapshot almayı unutmamalı. |
**R4** | `humanUndo` yalnızca **el 0** iken | `updateActions`'ta `stuck = myDiscard && me.hand.length === 0 && !!state.undo`. El 1 ise Geri Al yok — kullanıcı işleme yaptıktan sonra el 1'de kalırsa geri alamaz. **Bilinçli.** |
**R5** | `state.undo` yaşam döngüsü | `discardTile`, `humanReturnTaken`, `startRound`, `humanUndo` temizler. Başka bir yoldan temizlenmezse bayat snapshot kalabilir. |
**R6** | `takenFromDiscard.used` tespiti | "Taş elden çıktı mı" mantığına dayanır. Taş **okey takasında geri gelirse** (`swapped`) `used=true` olur ama taş elde kalır — istenen davranış (kullanılmış sayılır). |
**R7** | Masa kapasitesi | 26 per + 39 çift teorik sınır. Aşılırsa davranış **DOGRULANMADI** (kod taşma koruması içermiyor). |
**R8** | Deste boşken geri bırakma | `humanReturnTaken` → `drawFromDeck()` null → `endDryRound()`. Test edildi mi: **DOGRULANMADI**. |
**R9** | Portre modu | `.center` alanı yatayda kırpılıyor (bilinen). Ölçüm bu oturumda **DOGRULANMADI**. |
**R10** | `findFinishPlan` mevcut pere işlemeyi görmez | Kullanıcı **bilinçli kabul etti**: bitiş yalnızca **yana atarak**; tek tek pere işleme manuel yapılır. |
**R11** | Modal kapanış zamanlayıcısı (3c-4) | `closeModal` **ham `setTimeout`** kullanır (M.timers dışı). `openModal` veya `immediate` temizler; üçüncü bir yol `hidden`'ı elle değiştirirse `is-closing` sınıfı kalabilir. Yeni kod modalı doğrudan gizlememeli. |
**R12** | Ağır `box-shadow` + gradient dokular (3c-4) | Taş gölgesi 6, ıstaka/çuha 5 katman. Statik oldukları için animasyon sırasında yeniden hesaplanmaz; yine de düşük donanımda **kare süresi ölçülmedi** (3c-5'te ölçülecek). |
**R13** | Manuel dizilim kalıcı (3c4hotfix) | Diz düğmesine basılmadıkça düzen değişmez. Taş atınca yuva boş kalır; oyuncu "Diz" ile yeniden paketler. Yeni kod `syncRackSlots` dışında slot yazmamalı. |
**R14** | Kullanma zorunluluğu + deste boş (3c4hotfix) | Son deste taşı çekilince el bittiği için "deste boş + kullanılmamış yandan-alış" durumu oluşmaz. Yine de bu durum `humanDiscard` engeliyle kilitlenebilir; 3c-5'te senaryo testi eklenmeli. |
**R16** | API yüzeyi 101 → 99 (4a) | `mustOpen`, `FAN_TILES`, `playerKey` kaldırıldı. Dışarıdan bu anahtarları okuyan kod varsa kırılır; proje içinde okunmuyordu. Yeni anahtar eklenirse §6.1/§6.2 güncellenmeli. |
**R18** | Menü açıkken YZ (4b) | `paused` + `clearTimers`; devam `resumeTurn()` ile. Menü açıkken yeni `schedule` üretilmemeli; `aiDraw/aiPlay` paused guard'lı. |
**R19** | Maç geçmişi (4b) | `matchHistory` her bitişte büyür; **el bitmeden** yeniden dağıtılırsa kayıt eklenmez. Biten el sonrası yeniden dağıtma aynı eli tekrar oynatır (geçmişte çift kayıt riski). |
**R20** | Menü/oyun görünürlüğü (4b) | `body.is-start` app'i gizler; `boot()` dışında startRound çağrılmamalı. `?debug=1` testleri korur. |
**R21** | Ayar deposu (4c) | `localStorage` engellenirse bellek içi; sayfa yenilenince ayarlar kaybolur (not gösterilir). `file://` kökeni tarayıcıya göre değişebilir; Chromium'da doğrulandı. |
**R23** | Sürükleme + kaydırma (4d) | `#rack .tile` ve `#returnTaken` için `touch-action:none`; sayfa kaydırması ile çakışma beklenmez. Gerçek mobil cihazda **doğrulanmadı** (sentetik pointer testi geçti). |
**R26** | AdGuard / jenerik sınıf çakışması (4dhotfix2) | `github.io` + `.menu-btn` kuralı düğmeleri `absolute` yapıyordu; sınıf **`.okey-menu-btn`** oldu. Gelecekte başka listeler jenerik `.modal`, `.menu-*` hedefleyebilir → **4f: tüm UI sınıf/ID'lerini `okey-` önekiyle namespace'le**; AdGuard'a yanlış pozitif bildir. |
**R25** | `dvh` birimi (4dhotfix) | Zen/Firefox’ta pencere yeniden boyutlanınca dinamik viewport çökebiliyor; menü/modal `max-height` artık **`vh`**. Uygulama gövdesindeki `100dvh` mobil toolbar için bilinçli korundu. |
**R24** | Sürükleme + menü/duraklat (4d) | `state.paused` iken pointerdown yok sayılır. Menü açılırken sürükleme ortada kalırsa `pointercancel`/Esc beklenir; `pointerup` menüdeyken hedefsiz → iptal. |
**R22** | Büyük taş (4c) | 8 ekranda taşma yok (test). `--rack-slot-*` sabit 24/34 olduğu için masaüstünde görece küçük kalabilir; 4f'de görsel rötuş adayı. |
**R17** | Test araçları proje içinde | `test-tools/` (~458 MB) projede kalıcı; `/tmp`’ye bağımlılık yok. Kurulum gerekirse **önce kullanıcıya sorulur**. |
**R15** | Yuva taşması (3c4hotfix2) | 17 sütun = **34 yuva**; 11 çift (32 yuva) sığar, 12 çift sığmaz. Taşma fallback'i **kaldırıldı**: boş yuva kalmazsa yeni taş yuvaya **yerleşmez** (kullanıcı isteği; pratikte ulaşılamaz). |

### 9.2 `DOGRULANMADI` işaretli noktalar
| # | Konu | Neden |
|---|---|---|
**U1** | Portre (dikey) yerleşimi gerçekten kaç px kırpılıyor? | Bu oturumda ölçülmedi |
**U2** | 60 FPS sağlanıyor mu? | ✅ **Ölçüldü (3c-5):** ortalama 16,67 ms; headless Chromium |
**U3** | Masa kapasitesi aşılırsa ne olur? | Test edilmedi, kod koruması yok |
**U4** | Deste boşken "Geri Bırak" | ✅ **Kapandı (3c4hotfix):** geri bırakma artık çekmez; son deste atışında dry bitiş test edildi |
**U5** | `okey` / `ciftten` / `elden` / `eldenOkey` / `dry` bitişlerinin bu sürümde UI'dan çalışması | Eski fazlarda test edildi, `patch3c3hotfix2`'de yeniden koşulmadı |
**U6** | 5 elli maç tam döngüsü (yazboz, maç sonu ekranı) | Eski fazda test edildi, bu sürümde yeniden koşulmadı |
**U7** | YZ'nin yeni kurallarla (Geri Al / geri bırak) hiç karşılaşıp karşılaşmadığı | YZ bu yolları kullanmıyor olabilir; doğrulanmadı |
**U8** | `hand-fan` görünmez ankrajın `visibility: hidden` ile `getBoundingClientRect()` döndürmesi | Test `flyGhost` ile dolaylı doğrulandı, doğrudan ölçülmedi |

### 9.3 Kullanıcıya sorulması gereken açık sorular
1. **G2 (sahte okey görsel ayrımı):** ★ ayrımı yeterli mi? Kullanıcı "yapıldı" dedi ama net onay yok. → `YAPILACAKLAR.md` §2.2'de "🟡 Kısmen yapıldı" olarak duruyor.
2. **G3 (köşe çöp mesafesi):** Kullanıcı "yaptık galiba tam anlamadım" dedi — ince ayar istenip istenmediği belirsiz.
3. **D2 (kullanıcının bildireceği kural eksikleri):** Kullanıcı *"oynarken birkaç kural eksikliğine denk geldim"* dedi ama **maddeleri hiç yazmadı**. Bu bilgi kayıp — devralan ajan sormalı.
4. **G9 (canlı puan göstergesi):** Kullanıcı eklenmesini istedi (`readRackClusters` hazır) ama hangi aşamada yapılacağı netleşmedi.
5. **S5 (geri bırakma cezası ayarı):** **3c4hotfix ile kapandı** — geri bırakma cezasız/serbest,
   kullanmama +101 kaldırıldı; ayar gereksiz.

---

## 10. Sıradaki adımlar

### 10.1 İlk iş: ortam (artık kurulum GEREKMEZ)
Araçlar projede: `test-tools/playwright`, `test-tools/browsers`, `test-tools/py-libs`.
```bash
./tests/run.sh          # env değişkeni gerekmez
```
**Kural:** `test-tools/` eksik/bozuksa **otomatik kurulum yapılmaz**; kullanıcıya sorulur.

---

### 10.2 ADIM 1 — 3c-4: Görsel cila ✅ TAMAMLANDI (`patch3c4`)

**Teslim:** `patch3c4/` (43 dosya / 8157 satır). Uygulananlar: takım renkleri (4 koltuk),
6 katmanlı taş gölgesi, per slotu iç gölgesi, 5 katman ıstaka + çuha dokusu, 180 ms modal
kapanışı, `.fan-tile` temizliği (ankrajlar 36×46 korundu).
**Kanıt:** 3c-4 modal **8/8**, yerleşim+ankraj **8/8**, regresyon **37/37 · 31/31 · 28/28 · 11/11**.

<details>
<summary>Orijinal plan (kayıt)</summary>

| # | İş | Hedef sembol/konum | Kanıt komutu |
|---|---|---|---|
| 1.1 | Koltuk kartlarında takım rengi | `index.html:76-101` `.seat` section'larına `data-team`; `21-cila.css`'te `[data-team="0"]`/`[data-team="1"]`. Veri `state.players[i].team` (0=Sen+Kerem, 1=Elif+Zeynep) | `grep -rn 'data-team' patch3c4/` çıktı vermeli; Playwright `getComputedStyle` 4 koltukta 2 farklı renk döndürmeli |
| 1.2 | Taş gölgeleri / sahne ışığı | `css/03-taslar.css` `.tile` `box-shadow` | `getComputedStyle(.tile).boxShadow` 3+ katman içermeli |
| 1.3 | Per slotlarında "oturmuş" gölge | `css/08-masadaki-per-seridi.css` `.meld-slot` | `getComputedStyle(.meld-slot).boxShadow` boş olmamalı |
| 1.4 | Istaka ahşap dokusu | `css/14-istaka.css` `.rack` `background` | `background-image` en az 2 gradient içermeli |
| 1.5 | Masa çuha dokusu | `css/01-temel.css` `.table-surface` | Sadece görsel onay |
| 1.6 | Modal kapanış animasyonu | `90-ui-misc.js` `closeModal` + `19-flip-animasyon.css` | `closeModal` sonrası modal ~180ms gecikmeli `hidden` olmalı |
| 1.7 | `hand-fan` görsel kalıntısı | `index.html` 3 `div.hand-fan` + `css/12-*.css` ~190 satır | **DİKKAT:** `fanTop`/`fanLeft`/`fanRight` **işlevsel** (YZ animasyon ankrajı). Sadece görsel kalıntı silinir, `id`'ler KALIR |

**Bitti kanıtı:** `lay2h.py` → `8/8`, `t2h.py` → `37/37`, `t3c3_r.py` → `31/31` hâlâ geçmeli.

</details>

---

### 10.2b ADIM 1b — 3c4hotfix: kural + dizilim ✅ TAMAMLANDI (`patch3c4hotfix`)

**Teslim:** `patch3c4hotfix/` (43 dosya / 8194 satır; 6 JS dosyası değişti).

| # | Kural | Sonuç |
|---|---|---|
| H1 | Geri Bırak **otomatik çekmez**; aynı taş sınırsız alınabilir | ✅ |
| H2 | Yandan alınan taş **kullanılmadan atılamaz/bitirilemez** (açma, çift açma, Per Ekle, İşle) | ✅ |
| H3 | Kullanmama **+101 cezası kaldırıldı** → engel + uyarı | ✅ |
| H4 | Dizilim **tek seferlik** (`rackLayout='manual'`); çekim bozmaz | ✅ |
| H5 | Perler üst-sol, çöpler alt-sağ; üst-satır doldurma korunur | ✅ |
| H6 | ~~32 yuva taşarsa bir kez sığdır~~ → **3c4hotfix2: kaldırıldı** | ✅ |
| H7 | İşle yalnızca **anlık el**; takas okeyi elde kalır | ✅ |
| H8 | Son deste taşı + atış → `endDryRound`, sıra geçmez | ✅ |

**Kanıt:** `t3c4h` **35/35**, `t2h_4h` **43/43**, regresyon **31/31 · 28/28 · 11/11**,
yerleşim **8/8**, `final2h` API **37** / `OkeyGame` **101**.

**Sonraki mikro-adım — 3c4hotfix2 ✅:** ıstaka **17 sütun / 34 yuva**; taşma fallback'i
geri alındı. 4 dosya; testler aynı, yerleşim **8/8** (istaka=34).

**Mikro-adım — 3c4hotfix3 ✅:** çöpler yine **perlerden sonra sol üstten** devam eder;
sağ-alt hizalama geri alındı. **1 dosya** (`10-rack.js`); testler **35/35**, yerleşim **8/8**.

---

### 10.3 ADIM 2 — 3c-5: Erişilebilirlik + performans ✅ TAMAMLANDI (`patch3c5`)

**Teslim:** `patch3c5/` (`patch3c4hotfix3` kopyası, **dosya farkı 0**). Kod değişmedi;
faz doğrulama/ölçüm fazıdır.

| # | İş | Sonuç |
|---|---|---|
| 2.1 | 60 FPS ölçümü (dağıtım, rAF) | **16,67 ms** ort. · **16,70 ms** p95 |
| 2.2 | Uzun zincir (startRound + 3 YZ turu) | sonlu çalışan animasyon **0** |
| 2.3 | CPU throttle 4× | kilitlenme yok, animasyonlar tamamlandı |
| 2.4 | Tam regresyon | **19/19** (yeniden kurulan paket) |
| 2.5 | `prefers-reduced-motion` | sonlu animasyon **0**, modal **anında** |

**Statik:** CSS 21 dosya 0 hata; JS esprima 3 bilinen false-positive (optional chaining).
**Kalan:** gerçek mobil cihaz, portre ölçümü, 5 elli maç, 6 bitiş türünün tamamı (§8.6).

---

### 10.3b ADIM 2b — 4a: Kod incelemesi + testler ✅ TAMAMLANDI (`patch4a`)

- Ölü kod: `state.mustOpen` (+7 atama), `FAN_TILES`, `playerKey` kaldırıldı →
  **`OkeyGame` 101 → 99**; `OkeyEngine` 37.
- Global hata yakalama: `window.error` + `unhandledrejection` → toast + konsol (1,5 sn throttle).
- Kalıcı testler: `tests/run.sh` (**core 19/19 · layout 8/8 · perf 13/13**).
- A11y envanteri + kod inceleme raporu: **`KOD-INCELEME.md`**.
- Davranış değişmedi; 5 dosya (`00-core`, `20-round`, `40-human`, `50-finish`, `99-bootstrap`).

---

### 10.3c ADIM 2c — 4b: Menü/kabuk ✅ TAMAMLANDI (`patch4b`)

- Ana menü (Yeni Oyun / Devam Et / Ayarlar-pasif / Kurallar / Nasıl Oynanır), ☰ duraklat,
  özel onay penceresi, maç özeti ekranı (el el tablo + toplam).
- `window.confirm` kaldırıldı; `?debug=1` otomatik başlar.
- Yeni: `js/game/05-menu.js`, `css/22-menu.css`; 6 dosya değişti.
- Kanıt: menü **26/26**, core **19/19**, layout **8/8**, perf **13/13**; CSS 0 hata.

---

### 10.3d ADIM 2d — 4c: Ayarlar + depolama ✅ TAMAMLANDI (`patch4c`)

- `06-storage.js`: `okey.settings.v1`, sürüm/şema, bozuk JSON → varsayılan, bellek içi yedek.
- `16-settings.js` + `23-ayarlar.css`: ad, animasyon hızı, hareket, taş boyutu, kontrast, ses.
- `15-flip` `motionSetting` override; `90-ui-misc` no-anim'de anında kapanış.
- Kanıt: ayarlar **24/24**, core 19/19, layout 8/8, menu 26/26, perf 13/13; CSS 0 hata.

---

### 10.3e ADIM 2e — 4d: Sürükle-bırak çekirdeği ✅ TAMAMLANDI (`patch4d`)

- Pointer Events (fare+dokunma), 6 px eşik, hayalet taş, hedef vurgusu, iptal animasyonu.
- Istaka içi takas; pere/çift alanına bırakma; kendi çöpüne atma; Geri Bırak kopyasını sürükleme.
- Tıkla-seç alternatifi korunur; sürükleme sonrası tık bastırılır.
- Yeni `45-drag.js`, `24-drag.css`; `40-human.js` çift alanı seçici düzeltmesi.
- Kanıt: drag **13/13**, core 19/19, layout 8/8, menu 26/26, settings 24/24, perf 13/13.

---

### 10.3f ADIM 2f — 4dhotfix: `dvh` menü sıkışması ✅ TAMAMLANDI (`patch4dhotfix`)

- Zen/Firefox’ta resize/alt-tab sonrası menü kartı ~120 px’e sıkışıyordu.
- Neden: `max-height: 92dvh`; dinamik viewport değeri bozulunca kart daralıp odaklı düğmeye kayıyordu.
- Çözüm: menü + modal `max-height` → **`vh`** (3 CSS dosyası).
- Kanıt: tüm testler (core 19, layout 8, menu 26, settings 24, drag 13, perf 13);
  2560×1440 + resize sonrası kart 460×324, 5 düğme.

---

### 10.3g ADIM 2g — 4dhotfix2: AdGuard + favicon ✅ TAMAMLANDI (**v0.4.5**)

- **Kök neden:** Web Annoyances Ultrallist, `github.io` üzerinde `.menu-btn` → `position:absolute !important`.
- **Çözüm:** `.okey-menu-btn` (index 12, CSS 12); favicon (svg/ico/apple-touch); AdGuard kuralı regresyon testi.
- **Kanıt:** menu **33/33**, tüm paketler; canlı Pages doğrulaması.
- **Sürümleme:** bundan sonra SemVer; detay `docs/SURUMLEME.md`.

---

### 10.4 ADIM 3 — Aşama 4 (4e–4g) ⏳ SIRADAKİ

**Kararlar:** `Bitir`/`Taş At` sürükleme gelince **tamamen kalkacak**; tıkla-seç alternatifi
kalacak; G9 `status` yanında; oyuncu adı ayarlanabilir (takım adı yok); oturum kaydı 4g.

| Faz | Kapsam | Ana dosyalar | Kabul |
|---|---|---|---|
| **4e** S1/G9/bitiş | `readRackClusters` ile açma, canlı puan, sürükleyerek bitiş, **düğmelerin kaldırılması** | `40-human.js`, `20-round.js`, `10-rack.js`, `80-status-ui.js`, `index.html` | Dizilimden açma = solver; puan tutarlı; düğmeler DOM'da yok; bağlamsal **Geri Al** kalır |
| **4f** Cila/a11y | Klavye, odak tuzağı, aria-live, onboarding, portre uyarısı | `07-pencereler.css`, `99-bootstrap.js`, `80-status-ui.js`, CSS | Klavye ile tam oyun; odak yönetimi; reduce uyumu |
| **4g** Oturum | State serileştirme, otomatik kayıt (her hamle + çıkış), "Devam Et" | yeni `storage.js` genişlemesi, `05-menu.js` | El ortasında dönüş; bozuk kayıt → gizle |

**Her faz sonunda:** `PATCH=patch4x ./tests/run.sh` + faz testleri + üç doküman güncellemesi.

| # | İş | Hedef sembol | Kanıt |
|---|---|---|---|
| 3.1 | Ana menü ekranı | Yeni `index.html` bölümü + `js/game/05-menu.js` | Menüden oyuna geçiş çalışmalı |
| 3.2 | Ayarlar ekranı (**S5** dahil) | `settings.js` + `localStorage` (`storage.js` burada eklenir) | Ayar değişikliği yenilemede korunmalı |
| 3.3 | **Elle sürükle-bırak** (D3) | `10-rack.js` → `dragController`; `state.rackSlots` hedef | Taş A→B sürüklenince `rackSlots` güncellenmeli |
| 3.4 | **Puanlama ıstaka düzeninden** (S1) | `readRackClusters()` → `humanOpen`/`finish` akışına bağla | `readRackClusters` çıktısı = açılan perler (birebir) |
| 3.5 | **G9 canlı puan göstergesi** | `80-status-ui.js` → yeni `renderHandValue()`; `readRackClusters` + `meldValue` | Istaka yanında sayı görünmeli, 101 eşiğiyle tutarlı |
| 3.6 | **Geri Bırak kopyasını sürükleme** | `renderReturnTaken` + drag controller | Kopyayı çöpe sürükleme = geri bırakma |
| 3.7 | Sürükle-bırak sonrası düğme temizliği (D3 hedefi) | `updateActions` — `Bitir`/`Taş At` düğmeleri kaldırılacak; bitiş son taş sürüklenip atılınca tetiklenecek | Düğmeler DOM’da yok; bitiş yalnızca sürükleme ile |

---

### 10.5 ADIM 4 — 5: Kalan detaylar
| # | Madde | Hedef | Kanıt |
|---|---|---|---|
| 4.1 | **S2** işleme limitleri (tek uç 2 / iki uç 3) | `engine/50-meld-ops.js` `canAddToMeld` | Sınır aşan ekleme reddedilmeli |
| 4.2 | **S3** YZ yandan taş alma | `game/30-ai.js` `aiDraw` | YZ çöpünden taş almalı |
| 4.3 | **S4** varyantlar (katlamalı 101, devam atma) | `engine/00-constants.js` + ayarlar | Varyant seçimi 101 eşiğini değiştirmeli |
| 4.4 | **D1** ses efektleri (`audio.js`) | Yeni `js/game/audio.js` | Taş atma/çekme ses çıkarmalı |
| 4.5 | **K2/G1** yelpaze tamamen kaldırılsın mı? | `index.html` + `css/12-*` | **Kullanıcıya sor** — ankraj gerekli |
| 4.6 | **P1** portre modu | `css/16-*` + "telefonu yatay çevir" ekranı | Portrede uyarı görünmeli |
| 4.7 | **G2** sahte okey görsel ayrımı | `03-taslar.css` `.tile-joker` | **Kullanıcıya sor** — yeterli mi |
| 4.8 | **G4** işleme ipucu rozeti | `80-status-ui.js` | Düşük öncelik |
| 4.9 | **D2** kullanıcının bildireceği kural eksikleri | — | **Kullanıcıya sor** — maddeler kayıp |

---

### 10.6 Devralan ajan için kritik hatırlatmalar
1. **Her adım yeni klasör** — mevcut klasörün üzerine yazma.
2. **Kullanıcı "başla" demeden başlama.** Önce plan sun.
3. **Dosya silme ve program kurma için izin iste** — `/tmp` dahil istisna yok (§1).
4. **Test betiği yazarken tek seferde tam dosya yaz** — `cat >>` ile parça ekleme (bkz. §5.10).
5. **Bash heredoc içinde backtick kullanma** (bkz. §5.11) — Python betiğini ayrı dosyaya yaz, `python3 /tmp/x.py` ile çalıştır.
6. **`sleep` ≤ 5 sn**, testleri `nohup ... &` ile arka planda, sonucu ayrı `cat` ile oku.
7. **Motor API 37 anahtar** — değiştirirsen `99-api.js` güncelle ve tüm testleri yeniden koş.
8. **`window.OkeyEngine` ≠ `window.OkeyGame`** — motor saf, oyun DOM'lu.
9. **`?debug=1` olmadan `__okeyDebug` yok** — test URL'lerinde unutma.
10. **`index.html` script sırası** — bozarsan sayfa sessizce çöker (§9.1 R1).
11. **`animHint` tek kullanımlık** — `render()` okur ve temizler (§9.1 R2).
12. **`fanTop`/`fanLeft`/`fanRight` silinemez** — YZ animasyon ankrajı (§10.2 1.7).

---

*Bu belge **v0.4.5** (`patch4dhotfix2`) teslimi sonrası güncellendi. Satır numaraları bu sürüme aittir.*
