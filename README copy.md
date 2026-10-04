# 🚀 SuiGit - Merkezi Olmayan Git Blockchain Çözümü

## 📚 Proje Özeti

SuiGit, **Git'i blockchain'e getiren** merkeziyetsiz bir versiyon kontrol sistemidir. Sui blockchain, Walrus depolama ve zkLogin authentication kullanarak GitHub'a alternatif sunmuştur.

### Temel Özellikler
- ✅ **Repository oluştur** (blockchain'de immutable)
- ✅ **Commit yap** (dosyalar Walrus'ta, metadata blockchain'de)
- ✅ **Commit geçmişi** (tamamen transparent)
- ✅ **Pull Request** (tartışma ve merge işlemleri)
- ✅ **Collaborator management** (erişim kontrol)
- ✅ **zkLogin** (private key olmadan bağlantı)

---

## 🏗️ Teknoloji Stack

| Layer | Teknoloji | Açıklama |
|-------|-----------|----------|
| **Smart Contract** | Move (Sui) | Blockchain logic |
| **File Storage** | Walrus | Decentralized storage |
| **Backend** | Node.js + Express | TX builder, API |
| **Frontend** | React + TypeScript | Web UI |
| **Authentication** | zkLogin | Zero-knowledge proof |
| **Network** | Sui Testnet | Test blockchain |

---

## 📁 Dosya Yapısı

```
suigit/
├── contract/                    # Move Smart Contracts
│   ├── sources/
│   │   ├── suigit_types.move
│   │   ├── suigit_repository.move
│   │   ├── suigit_commit.move
│   │   ├── suigit_pull_request.move
│   │   └── suigit_walrus.move
│   └── Move.toml
│
├── backend/                     # Node.js Backend
│   ├── src/
│   │   ├── config/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── types/
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                    # React Frontend
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── stores/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
│
└── README.md                    # Bu dosya
```

---

## 🚀 Hızlı Başlangıç (8 Saat MVP)

### Aşama 1: Move Contract Deployment (2 saat)

```bash
# 1. Sui CLI'ı yükle
curl -fsSL https://github.com/MystenLabs/sui/releases/download/testnet-v1.0.0/sui-1.0.0-ubuntu-x86_64.tgz | tar xz
sudo mv sui /usr/local/bin/

# 2. Contract'ı klonla
git clone <repository>
cd suigit/contract

# 3. Test'leri çalıştır
sui move test

# 4. Testnet'e deploy et
sui move publish --gas-budget 100000000

# 5. Package ID'yi al ve .env'ye kaydet
export SUIGIT_PACKAGE_ID=0x...
```

### Aşama 2: Backend Setup (2 saat)

```bash
# 1. Backend klasörüne git
cd suigit/backend

# 2. Dependencies
npm install

# 3. .env oluştur
cp .env.example .env
echo "SUIGIT_PACKAGE_ID=0x..." >> .env

# 4. Server başlat
npm run dev

# Server http://localhost:3000 üzerinde çalışıyor
# Health check: curl http://localhost:3000/health
```

### Aşama 3: Frontend Setup (2 saat)

```bash
# 1. Frontend klasörüne git
cd suigit/frontend

# 2. Dependencies
npm install

# 3. .env oluştur
cp .env.example .env

# 4. Dev server başlat
npm run dev

# Frontend http://localhost:5173 üzerinde çalışıyor
```

### Aşama 4: Testing ve Demo (2 saat)

```bash
# 1. Frontend'i aç
http://localhost:5173

# 2. Google hesabı ile zkLogin yap
# 3. "New Repository" tıkla
# 4. Repository adı gir ve oluştur
# 5. Commit oluştur (dosya upload et)
# 6. Blockchain'de verify et
```

---

## 📋 Detaylı Yönerge

### PROMPT 1: Smart Contract (Move)

**Dosya**: `PROMPT_1_SMART_CONTRACT.md`

**İçerir**:
- ✅ Sui Object Model açıklaması
- ✅ Repository, Commit, PR struct'ları
- ✅ Walrus blob_id management
- ✅ zkLogin integration
- ✅ Access control mekanizması
- ✅ Complete Move code examples
- ✅ Testing ve deployment

**Kullanım**:
```bash
# Bu prompt'u Move developer'a ver
cat PROMPT_1_SMART_CONTRACT.md
```

### PROMPT 2: Backend (Node.js)

**Dosya**: `PROMPT_2_BACKEND.md`

**İçerir**:
- ✅ Express.js setup
- ✅ Sui client configuration
- ✅ Walrus service implementation
- ✅ TX builder functions
- ✅ API routes (REST)
- ✅ Error handling middleware
- ✅ Production deployment

**Kullanım**:
```bash
# Bu prompt'u Node.js developer'a ver
cat PROMPT_2_BACKEND.md
```

### PROMPT 3: Frontend (React)

**Dosya**: `PROMPT_3_FRONTEND.md`

**İçerir**:
- ✅ React + TypeScript setup
- ✅ zkLogin authentication
- ✅ TX signing flow (complete)
- ✅ State management (Zustand + React Query)
- ✅ Complete UI components
- ✅ Custom hooks
- ✅ Vite configuration

**Kullanım**:
```bash
# Bu prompt'u React developer'a ver
cat PROMPT_3_FRONTEND.md
```

---

## 🔄 Complete Flow Örneği

### 1. Repository Oluşturma

```
┌─────────────┐         ┌─────────────┐         ┌──────────────┐
│   Frontend  │         │   Backend   │         │  Blockchain  │
└─────────────┘         └─────────────┘         └──────────────┘
      │                        │                        │
      │──────────────────────→ │                        │
      │  POST /api/repositories
      │  {name, description}   │                        │
      │                        │                        │
      │                        │─────────────────────→  │
      │                        │  moveCall(create_repo)│
      │                        │                        │
      │        ← TX Builder ──│← digest (TX hash)     │
      │                        │                        │
      │ zkLogin imzala         │                        │
      │ (Google account)        │                        │
      │                        │                        │
      │────────────────────────────────────────────────→ │
      │         Signed TX + Signature
      │                        │                        │
      │                        │← Blockchain confirms  │
      │                        │  Repository ID: 0x... │
      │                        │                        │
      │← Success Toast         │                        │
      │  Redirect /dashboard   │                        │
```

### 2. Commit Oluşturma

```
┌─────────────┐         ┌─────────────┐         ┌──────────────┐
│   Frontend  │         │   Backend   │         │  Blockchain  │
└─────────────┘         └─────────────┘         └──────────────┘
      │                        │                        │
      │─ File (README.md)────→ │                        │
      │ POST /commits          │                        │
      │                        │─ Upload to Walrus ──→ │
      │                        │ (Decentralized)        │
      │                        │                        │
      │                        │← blob_id + hash ─────→ │
      │                        │                        │
      │        ← TX Builder ──│                        │
      │        {blob_id,hash}  │                        │
      │                        │                        │
      │ zkLogin imzala         │                        │
      │                        │                        │
      │────────────────────────────────────────────────→ │
      │     Signed TX          │                        │
      │                        │← Blockchain writes   │
      │                        │  Commit w/ blob_id   │
      │                        │                        │
      │ Commit confirmed!      │                        │
      │ Walrus → Download ok   │                        │
```

---

## 🔒 Güvenlik Özellikleri

### 1. zkLogin (Zero-Knowledge Login)
```
Kullanıcı Google'da login yapıyor:
1. Google JWT token döner
2. Frontend ZK Proof oluştur (private key yok)
3. Proof ile TX imzala
4. Blockchain ZK Proof'u verify eder
5. User address derive edilir
```

### 2. Walrus Blob Verification
```
File integrity check:
1. Frontend: file SHA-256 hash hesapla
2. Backend: Walrus'a upload et
3. Blockchain: hash sakla
4. Download: Walrus'tan dosya çek
5. Verify: indirilmiş dosya hash'ini kontrol et
6. Hash match? → OK, Mismatch? → Tampering detected
```

### 3. Access Control
```
Move contract'ta:
- Repository owner (?): Tüm işlemleri yapabilir
- Collaborator (@): Commit yapabilir, merge yapamaz
- Others (×): Sadece okuyabilir
```

---

## 📊 Architecture Diagram

```
                     ┌─────────────────────┐
                     │   zkLogin Service   │
                     │  (Google/Apple)     │
                     └──────────┬──────────┘
                                │
                                │ ZK Proof
                                ↓
     ┌──────────────┐    ┌─────────────────┐    ┌──────────────┐
     │   Frontend   │←──→│  Express API    │←──→│ Sui Network  │
     │   (React)    │    │  (Node.js)      │    │ (Blockchain) │
     └──────────────┘    └─────────────────┘    └──────────────┘
            ↓                      ↓                       ↑
            │                      │                       │
            │                      └─ TX Builder ────────→ │
            │                         moveCall(func)        │
            │                                               │
            └──────── zkLogin Session ────────────────────┘
                      (Private key: None)


     ┌──────────────────┐
     │ Walrus Network   │
     │ (File Storage)   │
     └────────┬─────────┘
              │
              │ blob_id + hash
              ↓
     Repository Files
     (Decentralized)
```

---

## 🧪 Testing Checklist

### Lokal Development Testing

- [ ] Move tests pass
  ```bash
  cd contract && sui move test
  ```

- [ ] Backend health check
  ```bash
  curl http://localhost:3000/health
  ```

- [ ] Frontend loads
  ```bash
  http://localhost:5173
  ```

- [ ] zkLogin çalışıyor
  - [ ] Google login button görünür
  - [ ] Modal açılıyor
  - [ ] Session oluşturuluyor

- [ ] Repository oluştur
  - [ ] Form gönderiliyor
  - [ ] TX imzalanıyor
  - [ ] Blockchain confirmed
  - [ ] Dashboard'da görünüyor

- [ ] Commit oluştur
  - [ ] File upload ediyor
  - [ ] Walrus'a gidiyor
  - [ ] blob_id döner
  - [ ] TX create ediyor
  - [ ] Blockchain confirmed
  - [ ] Commit history görünüyor

- [ ] Walrus download
  - [ ] Eski commit dosyası download edilebiliyor
  - [ ] Content intact
  - [ ] Hash verification pass

---

## 🚨 Sık Karşılaşılan Hatalar

### Hata 1: SUIGIT_PACKAGE_ID yok
```
Error: SUIGIT_PACKAGE_ID environment variable is not set!

Çözüm:
1. Contract'ı deploy et: sui move publish --gas-budget 100000000
2. Output'dan Package ID kopyala
3. .env'ye ekle: SUIGIT_PACKAGE_ID=0x...
4. Backend restart et
```

### Hata 2: Walrus upload timeout
```
Error: Failed to upload to Walrus: Timeout

Çözüm:
1. File boyutunu kontrol et (max 10MB)
2. Network latency kontrol et
3. WALRUS_UPLOAD_TIMEOUT artır (.env'de)
4. Walrus URL'sini doğrula (testnet mi mainnet mi)
```

### Hata 3: TX signing failed
```
Error: Signing failed: User rejected transaction

Çözüm:
1. zkLogin session check et
2. Account connected mi kontrol et
3. Browser console'da error ara
4. @mysten/dapp-kit güncelle
```

### Hata 4: Repository not found
```
Error: Repository not found or content not available

Çözüm:
1. Repository ID doğru mu?
2. TX confirmed mi?
3. Sui RPC URL testnet mi?
4. Network geçme zamanı bekle (2-3 saniye)
```

---

## 📞 Destek ve İletişim

### Kaynaklar
- [Sui Documentation](https://docs.sui.io/)
- [Walrus Documentation](https://docs.walrus.xyz/)
- [zkLogin Guide](https://docs.sui.io/standards/zklogin)
- [@mysten/sui SDK](https://sdk.mystenlabs.com/)

### Community
- [Sui Discord](https://discord.gg/sui)
- [GitHub Issues](https://github.com/MystenLabs/sui/issues)

---

## 📝 Deployment Checklist

### Testnet Deployment
- [ ] Move contract deploy et
- [ ] Backend deployment (Cloud Run, Railway, Heroku)
- [ ] Frontend build (Vercel, Netlify)
- [ ] Environment variables set
- [ ] Health checks pass
- [ ] End-to-end test

### Mainnet Deployment (Future)
- [ ] Code audit
- [ ] Security review
- [ ] Performance testing
- [ ] Gas optimization
- [ ] Documentation complete
- [ ] Launch plan

---

## 🎯 Hedefler & Roadmap

### MVP (8 saat)
✅ Repository create
✅ Commit create (with Walrus)
✅ Commit history view
✅ zkLogin auth

### v1.0 (2 hafta)
- [ ] Pull Request merge
- [ ] Collaborator management
- [ ] File download
- [ ] Commit search

### v2.0 (1 ay)
- [ ] Branch support
- [ ] Diff viewer
- [ ] File blame
- [ ] Web IDE integration

### v3.0 (3 ay)
- [ ] CLI tool
- [ ] Desktop app
- [ ] GitHub sync
- [ ] Mainnet launch

---

## 💡 Key Takeaways

### Sui Blockchain Neden?
1. **Hızlı** - ~300ms TX time
2. **Ucuz** - $0.001 TX fee
3. **Scalable** - Parallel processing
4. **Object-oriented** - Native data model

### Walrus Neden?
1. **Decentralized** - No single point of failure
2. **Efficient** - Blob encoding (redundancy)
3. **Recoverable** - Data recovery guaranteed
4. **Sui-native** - Perfect integration

### zkLogin Neden?
1. **No Private Keys** - User'ın key'i blockchain'de yok
2. **Social Recovery** - Google/Apple account = wallet
3. **Seamless UX** - No wallet app download
4. **Secure Proof** - Zero-knowledge verification

---

## 🎓 Öğrenme Yolu

1. **Move Language** → Contract development
2. **Sui Framework** → Blockchain integration
3. **Walrus API** → File storage
4. **zkLogin** → Authentication
5. **Full Stack** → Complete SuiGit

---

## 📄 Lisans

MIT License - Özgürce kullanın ve modifiye edin!

---

## ✨ Başarılar!

Bu, merkeziyetsiz versiyon kontrol sisteminin geleceğidir.

**8 saat içinde MVP'nizi launch etmeye hazır!** 🚀

```
        _____ _   _ _  _____ ___ _
       / ____| | | (_)/ ____|_ _| |
      | (___ | | | | | |  __  | | |
       \___ \| | | | | | |_ | | | |
       ____) | |_| | | |__| |_| |_|
      |_____/ \___/|_|\_____|_|_(_)

      Decentralized Git on Sui Blockchain
      Powered by Walrus & zkLogin
```

---

## 🔗 Dosyaları İndir

```bash
# 3 prompt dosyasını indir
- PROMPT_1_SMART_CONTRACT.md  (Move developer)
- PROMPT_2_BACKEND.md          (Node.js developer)
- PROMPT_3_FRONTEND.md         (React developer)

# Her developer'a kendi prompt'unu ver
# ve paralel olarak çalış!
```

**Hazır mısın? Başlayalım!** 🚀
