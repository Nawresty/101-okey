# Yayınlama (GitHub Pages)

## Tek seferlik kurulum

1. Repo → **Settings → Pages**
2. Source: **Deploy from a branch**
3. Branch: **main** · Folder: **/ (root)** → **Save**
4. 1–2 dakika sonra: `https://<kullanıcı>.github.io/101-okey/`
   (kök `index.html` güncel sürüme yönlendirir)

## Repo vitrini (About)

- **Description:** Tarayıcıda oynanan 4 oyunculu 101 Okey. Bağımlılıksız, mobil yatay.
- **Website:** Pages adresi
- **Topics:** `okey`, `101-okey`, `turkish-card-game`, `html5-game`,
  `vanilla-javascript`, `offline-first`, `mobile-game`
- **Social preview:** `docs/social-preview.png` (1280×640)

## Güncelleme yayınlama

```bash
# sadece commit + push
tools/publish.sh

# faz etiketiyle
tools/publish.sh patch4e "4e: S1 + G9 + sürükleyerek bitiş"
```

Betik yalnızca bu klonda çalışır; eski `patch*` klasörleri `.git/info/exclude` ile
yerelde tutulur, repoya gönderilmez.

## Push yetkisi

- **SSH deploy key:** repo → Settings → Deploy keys → `agent-push` (write).
  Yetkiyi geri almak için anahtarı silmek yeterlidir.
- Özel anahtar: `.deploy/id_ed25519` (git dışında, 600).
- `git config core.sshCommand` bu anahtarı kullanacak şekilde ayarlıdır.

## Sürüm geri alma

- Etiketler: `git tag` / GitHub **Releases**
- Hatalı commit: `git revert <hash>` veya etikete dönüş
- Repo geçmişi: GitHub → Commits
