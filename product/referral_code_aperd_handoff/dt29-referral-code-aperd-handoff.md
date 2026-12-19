# DT-29: Database Requirement — Referral Code & APERD Handoff

## 1. Identitas Database Requirement

| Atribut | Keterangan |
|---|---|
| ID Database Requirement | DT-29 |
| ID Product Backlog | PB-29 |
| Nama fitur | Referral Code & APERD Handoff |
| Urutan prioritas | 30 dari 30 |
| Prioritas | Must |
| Fase | Phase 3 — live referral/handoff setelah contract, partner approval, legal/commercial gate, sumber, dan integrasi siap; DEMO/sandbox terisolasi untuk demonstrasi |
| Keputusan | **Perlu — 4 entitas baru** |
| Entitas baru | `aperd_referral_configurations`, `aperd_handoff_sessions`, `aperd_data_forwarding_authorizations`, `aperd_handoff_events` |
| Existing master/domain | `mutual_fund_products` (PB-24), APERD/partner master & contract/approval/policy (PB-30), `product_aperd_availability`/`product_aperd_terms_versions` (PB-27), `users`/identity (PB-02/platform), generic RBAC/audit/analytics sink (PB-30) |
| Source of truth | PB-29 untuk referral configuration yang digunakan, handoff session, authorization context per handoff, dan domain handoff/conversion events |
| Dependency utama | PB-24, PB-25, PB-27, PB-28, PB-30; APERD partner agreement dan referral mechanism; approved policy/legal basis; central schema; provider callback integration jika tersedia |
| Dokumen terkait | PRD §5.7–§5.8, §5.10, §7.6–§7.8, §8.1–§8.2, §8.4–§8.7; BR-36–BR-48, BR-53–BR-54; US-29; UF-29; DT-24, DT-27, DT-28, DT-30 |

## 2. Tujuan Database Requirement

Database PB-29 menyimpan konfigurasi referral yang disediakan/disetujui mitra, setiap handoff session yang dimulai pengguna, otorisasi penerusan data per recipient/purpose bila dibutuhkan, serta event lifecycle dan conversion callback yang dapat diverifikasi. Struktur harus mempertahankan source/contract reference, approval state, scope, effective period, environment/data mode, idempotency, correlation, anti-replay, dan auditability.

PB-29 menjadi source of truth untuk **referral mechanism configuration yang dipakai aplikasi**, **handoff session**, **purpose-specific forwarding authorization context**, dan **handoff/referral/conversion domain events**. PB-29 tidak menjadi source of truth untuk master APERD, kontrak legal utama, product master, availability, partner terms, generic consent platform-wide, generic RBAC/audit, atau transaksi investasi.

Master Product Backlog mengklasifikasikan kebutuhan PB-29 sebagai **Perlu**. Kebutuhan penyimpanan bersifat persisten karena kode/link yang disetujui harus versioned dan scoped, handoff memiliki lifecycle/expiry, authorization harus dapat dibuktikan, serta callback perlu deduplication dan correlation. Menyimpan semua state pada browser/frontend tidak memenuhi kebutuhan keamanan dan traceability.

Seluruh entitas ditambahkan pada satu central database/schema OrcaPedia melalui schema-first workflow (`db/schema.prisma` atau schema utama yang ditetapkan tim). Tidak membuat database baru per PB.

## 3. Keputusan Kebutuhan Database

**Keputusan: PERLU database — empat entitas baru.**

### 3.1 Entitas Baru

| No. | Entitas | Fungsi | Alasan |
|---:|---|---|---|
| 1 | `aperd_referral_configurations` | Menyimpan versi mekanisme referral milik APERD: provider code/link/deep link/tracked redirect, destination allowlist, scope produk/channel, data mode, effective period, partner approval reference, dan status konfigurasi. | Referral mechanism harus bersumber dari provider, approved, scoped, dan tidak boleh di-hardcode atau dibuat oleh client. |
| 2 | `aperd_handoff_sessions` | Menyimpan satu intent handoff dari user/visitor ke satu APERD untuk satu produk, termasuk mapping/terms/config reference, lifecycle state, expiry, environment, idempotency, dan correlation. | Handoff perlu dilacak dari permintaan sampai redirect/cancel/expire serta divalidasi ulang sebelum redirect. |
| 3 | `aperd_data_forwarding_authorizations` | Menyimpan tujuan/purpose, recipient, data categories, legal-basis/policy reference, notice version, consent requirement, keputusan/approval status, dan timestamp terkait satu handoff. | Authorization penerusan data harus spesifik per recipient/purpose/session dan dapat dibuktikan; generic Terms of Service tidak cukup menggantikan record kontekstual ini. |
| 4 | `aperd_handoff_events` | Append-only domain event untuk request, eligibility, disclosure, authorization, redirect, outbound click, dan provider conversion event bila didukung. Memuat provider event ID, idempotency, signature verification status, payload hash, correlation, dan processing outcome. | Menyediakan traceability, deduplication, anti-replay, serta bukti event tanpa membuat generic audit table atau menyimpan raw payload. |

### 3.2 Entitas Existing yang Digunakan Kembali

| Entitas/Domain | Owner | Perlakuan PB-29 |
|---|---|---|
| `mutual_fund_products` | PB-24 | Reuse canonical `product_id`; read-only. |
| APERD/partner master | PB-30 | Reuse canonical `aperd_id`, identity, partner status/visibility; jangan membuat `aperds` duplicate table. |
| Partner agreement/approval/legal-commercial gate | PB-30 | Reuse approved status/policy reference; PB-29 tidak menyimpan salinan kontrak legal penuh atau menentukan legal status sendiri. |
| `product_aperd_availability` | PB-27 | Read-only; wajib effective `AVAILABLE` dan valid. |
| `product_aperd_terms_versions` | PB-27 | Read-only optional context; terms version harus current/effective. |
| `product_aperd_verification_records`/`product_aperd_source_refs` | PB-27 | Read-only evidence summary; PB-29 tidak membuat ulang verification records availability. |
| `users`/identity/session | PB-02/platform | Optional `user_id`; visitor/anonymous handoff dapat menggunakan opaque session context tanpa membuat user record. |
| General user consents / platform ToS | PB-02/PB-30/platform | Reuse untuk consent umum; PB-29 menambah konteks authorization per handoff/recipient/purpose karena record generik tidak cukup menggambarkan data yang benar-benar akan dikirim. |
| RBAC, admin approval, generic audit, analytics/event sink | PB-30 | Reuse; PB-29 mengirim domain event dan metadata audit. |
| Secret management/KMS | Platform/PB-30 | Simpan reference ke secret manager; jangan menyimpan API secret/private key dalam plaintext. |

### 3.3 Entitas yang Tidak Dibuat pada Baseline

- Tidak membuat `aperds`/`aperd_master` karena master APERD dimiliki PB-30.
- Tidak membuat product/MI master karena canonical identity dimiliki PB-24.
- Tidak membuat ulang availability, terms, verification, dan source refs; pemiliknya PB-27.
- Tidak membuat `user_consents` generik baru untuk menggantikan consent platform PB-02/PB-30; PB-29 hanya menyimpan contextual authorization per handoff.
- Tidak membuat `aperd_conversion_commissions`, `referral_payouts`, atau commission ledger; PRD tidak menetapkan perhitungan/payout komisi sebagai scope PB-29.
- Tidak membuat investor account, KYC/SID, RDN, investment order, subscription/redemption, transaction, payment, settlement, custody, atau portfolio table.
- Tidak membuat generic audit log atau analytics warehouse; gunakan PB-30/platform. `aperd_handoff_events` adalah domain event spesifik PB-29.
- Tidak membuat `provider_webhook_raw_payloads`; raw callback tidak disimpan. Hash/reference dan field allowlisted cukup untuk traceability.
- Tidak membuat conversion table terpisah pada baseline; conversion event, bila didukung, direkam sebagai event type pada `aperd_handoff_events` dengan provider event ID dan status verifikasi. Perubahan menjadi aggregate conversion model memerlukan ADR/requirement terpisah.
- Tidak membuat arbitrary URL allowlist yang dapat dimodifikasi client; destination policy berasal dari configuration approved.

## 4. Data Input dan Output

### 4.1 Data Input dari Domain Lain

| Data | Type/Contract | Validasi/Aturan | Source of Truth |
|---|---|---|---|
| Canonical product ID | UUID | Product published/visible, environment match. | PB-24 `mutual_fund_products.id` |
| APERD ID | UUID | APERD master active/visible dan sesuai partner gate. | PB-30 |
| Availability mapping ID | UUID | Mapping harus product/APerD pair yang sama, effective `AVAILABLE`, verified/fresh. | PB-27 `product_aperd_availability.id` |
| Terms version ID | UUID nullable | Jika diteruskan, harus published/effective untuk mapping yang sama. | PB-27 `product_aperd_terms_versions.id` |
| Partner contract/approval ref | UUID/string typed reference | Approval/commercial/regulatory gate harus approved/active. | PB-30 |
| Referral mechanism source | Provider reference/config input | Harus berasal dari APERD/mitra dan approved; tidak boleh input publik. | APERD/PB-30 governance |
| Disclosure/policy ref | UUID/version/code | Harus berlaku untuk recipient, purpose, field scope, dan environment. | PB-30 |
| User ID | UUID nullable | Hanya bila user authenticated dan identitas memang diperlukan. | PB-02/platform |
| Provider callback event | Typed JSON request | Server-to-server auth, schema allowlist, event ID, timestamp, signature. | APERD integration |

### 4.2 Data Output (API/DTO, Bukan Tabel Tambahan)

- Handoff eligibility state/reason codes.
- APERD/product summary dan referral mechanism label.
- Required disclosure/policy/authorization state.
- Opaque handoff session reference dan expiry.
- Redirect instruction atau safe redirect response hasil server-side resolver.
- Tracking capability state (`SUPPORTED`, `NOT_SUPPORTED`, `DISABLED`, `PENDING`).
- Conversion event status sesuai provider event yang terautentikasi.
- Correlation ID untuk observability dan audit.

### 4.3 Data yang Tidak Diteruskan / Tidak Dipersistenkan sebagai Payload

- Password, OTP, session credential, bank/e-wallet PIN/password, API key, signing secret, private key.
- KYC/SID, investor account number, RDN, payment credential, investment order, transaction amount/holding, dan settlement data.
- Risk assessment answers, user financial readiness, personal financial situation, atau personal profile score.
- Full user profile/contacts kecuali field tertentu secara eksplisit approved untuk purpose dan contract tertentu; field minimum lebih diutamakan.
- Full raw webhook request, authorization header, cookie, unfiltered query string, signed URL secret, atau provider private endpoint.
- Arbitrary user-supplied destination URL atau redirect parameter.

## 5. Rincian Struktur Entitas Baru

### 5.1 `aperd_referral_configurations` — Approved Referral Mechanism Configuration

**Tujuan:** Menyimpan versi konfigurasi referral yang bersumber dari APERD/mitra. Satu APERD dapat memiliki beberapa konfigurasi sesuai produk, channel, campaign, environment, atau periode. Konfigurasi yang dapat dipakai harus approved dan aktif.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas configuration version. |
| `aperd_id` | UUID | NOT NULL, logical FK ke master APERD PB-30 | Canonical partner identity. |
| `product_id` | UUID | NULL, logical FK ke PB-24 | Scope product-specific; NULL berarti scope umum bila kontrak mengizinkan. |
| `configuration_code` | VARCHAR(100) | NOT NULL | Kode stabil yang ditentukan internal untuk referensi configuration; bukan referral code publik. |
| `configuration_version` | INTEGER | NOT NULL, >= 1 | Setiap perubahan material membuat versi baru. |
| `mechanism_type` | ENUM/VARCHAR(32) | NOT NULL | `PARTNER_CODE`, `PARTNER_URL`, `DEEP_LINK`, `TRACKED_REDIRECT`. |
| `partner_referral_code_ciphertext` | TEXT | NULL | Referral code dari provider bila memang perlu disimpan; encrypted at rest dan restricted access. Bukan API credential. |
| `destination_template` | TEXT | NULL | Template URL/app deep link yang disetujui. Placeholder dibatasi allowlist; tidak boleh diisi browser. |
| `destination_host` | VARCHAR(255) | NULL | Canonical host yang diizinkan untuk tujuan web. |
| `allowed_app_scheme` | VARCHAR(80) | NULL | Scheme aplikasi yang disediakan/disetujui provider. |
| `fallback_destination_template` | TEXT | NULL | HTTPS fallback yang disetujui jika deep link tidak tersedia. |
| `credential_secret_ref` | VARCHAR(255) | NULL | Reference ke KMS/secret manager jika integrasi memerlukan secret; secret value tidak disimpan di DB. |
| `campaign_reference` | VARCHAR(120) | NULL | ID/kode kampanye dari partner jika disediakan. |
| `entry_point_scope` | VARCHAR(32) | NOT NULL | `PRODUCT_DETAIL`, `MULTI_APERD_COMPARISON`, `BOTH`, sesuai contract. |
| `channel_scope` | VARCHAR(32) | NOT NULL | `WEB`, `IOS`, `ANDROID`, `UNIVERSAL`, atau code approved. |
| `partner_contract_ref` | UUID/VARCHAR | NOT NULL | Typed reference ke contract/approval record PB-30; bukan salinan dokumen legal. |
| `governance_approval_ref` | UUID/VARCHAR | NOT NULL | Reference approval/config authorization PB-30. |
| `approval_status` | ENUM/VARCHAR(24) | NOT NULL | `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `SUSPENDED`, `EXPIRED`, `REVOKED`, `REJECTED`. |
| `environment` | ENUM/VARCHAR(16) | NOT NULL | `LIVE`, `DEMO`, `SANDBOX` sesuai central schema. |
| `data_mode` | ENUM/VARCHAR(16) | NOT NULL | `LIVE` atau `DEMO`; wajib match server context. |
| `valid_from` | TIMESTAMPTZ | NOT NULL | Awal masa berlaku. |
| `valid_until` | TIMESTAMPTZ | NULL | Akhir masa berlaku; harus lebih besar dari valid_from bila diisi. |
| `created_by` | UUID | NULL, actor ref PB-02/PB-30 | Actor yang membuat draft. |
| `approved_by` | UUID | NULL, actor ref PB-30 | Approver. Required for APPROVED. |
| `approved_at` | TIMESTAMPTZ | NULL | Waktu approval. Required for APPROVED. |
| `review_note` | TEXT | NULL | Catatan non-secret untuk review/rejection. |
| `supersedes_configuration_id` | UUID | NULL, self FK | Versi konfigurasi sebelumnya. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |

**Primary Key:** `id`.

**Foreign Key/logical reference:**
- `aperd_id -> PB-30 APERD master`.
- `product_id -> mutual_fund_products.id` (PB-24), nullable sesuai scope.
- `supersedes_configuration_id -> aperd_referral_configurations.id`.
- `created_by`/`approved_by -> shared user identity` sesuai central schema.
- `partner_contract_ref` dan `governance_approval_ref` -> typed record/reference PB-30.

**Unique Constraint dan Index:**
- Unique `(aperd_id, configuration_code, configuration_version, environment, data_mode)`.
- Index `(aperd_id, approval_status, environment, data_mode, valid_from, valid_until)` untuk resolver.
- Index `(product_id, aperd_id, entry_point_scope, channel_scope)` untuk configuration lookup.
- Index `(approval_status, valid_until)` untuk expiration/review worker.

**Business constraints:**
1. `APPROVED` wajib memiliki contract/approval reference, `approved_by`, `approved_at`, valid period, dan destination policy.
2. Code/referral/destination hanya dapat diinput oleh trusted admin/integration service; public client tidak dapat membuat atau mengubahnya.
3. Referral code ciphertext tidak boleh disimpan plaintext jika configuration memerlukan perlindungan; key dikelola di KMS, bukan repository.
4. URL template wajib parse/validate server-side; host/scheme harus sesuai allowlist.
5. Template placeholder harus berasal dari allowlist schema seperti product reference/referral click reference; arbitrary placeholder injection dilarang.
6. Configuration harus memiliki scope product atau explicit global scope yang disetujui partner.
7. Satu request hanya resolve satu konfigurasi yang unambiguous. Multiple matching configs tanpa priority/selection rule yang disetujui harus ditolak.
8. `DEMO` tidak boleh resolve pada LIVE request; `LIVE` tidak boleh dipakai pada DEMO.
9. Published/approved configuration yang berubah tidak dioverwrite; perubahan material menghasilkan version baru dan audit event.
10. Partner contract/config revoked atau expired menyebabkan resolver menolak configuration segera.

### 5.2 `aperd_handoff_sessions` — Handoff Lifecycle

**Tujuan:** Menyimpan satu intent pengguna untuk berpindah dari OrcaPedia ke satu APERD untuk satu produk. Session memegang references ke sumber domain, bukan menyalin isi produk/terms/referral.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Internal session ID. |
| `public_reference` | VARCHAR(100) | NOT NULL, UNIQUE | Opaque reference yang aman ditampilkan/diteruskan. |
| `user_id` | UUID | NULL, logical FK ke users PB-02 | Nullable untuk visitor/anonymous flow. |
| `product_id` | UUID | NOT NULL, logical FK ke PB-24 | Canonical product reference. |
| `aperd_id` | UUID | NOT NULL, logical FK ke APERD master PB-30 | Target provider. |
| `availability_mapping_id` | UUID | NOT NULL, logical FK PB-27 | Mapping yang divalidasi pada waktu handoff. |
| `terms_version_id` | UUID | NULL, logical FK PB-27 | Versi terms yang dilihat user jika context berasal dari comparison. |
| `referral_configuration_id` | UUID | NOT NULL, FK `aperd_referral_configurations.id` | Konfigurasi yang dipilih. |
| `source_entry_point` | ENUM/VARCHAR(32) | NOT NULL | `PRODUCT_DETAIL` atau `MULTI_APERD_COMPARISON`. |
| `session_status` | ENUM/VARCHAR(32) | NOT NULL | `INITIATED`, `ELIGIBILITY_PENDING`, `AWAITING_AUTHORIZATION`, `READY`, `REDIRECT_ISSUED`, `CANCELED`, `EXPIRED`, `FAILED`, `BLOCKED`. |
| `environment` | ENUM/VARCHAR(16) | NOT NULL | Trusted environment server. |
| `data_mode` | ENUM/VARCHAR(16) | NOT NULL | `LIVE` atau `DEMO`. |
| `idempotency_key` | VARCHAR(128) | NOT NULL | Key untuk mencegah duplicate session creation. |
| `correlation_id` | UUID/VARCHAR(100) | NOT NULL | Correlation dengan PB-25/PB-28/provider/observability. |
| `redirect_nonce_hash` | VARCHAR(255) | NULL | Hash/reference token one-time; raw token tidak disimpan. |
| `destination_host` | VARCHAR(255) | NULL | Host yang telah tervalidasi; tidak menyimpan raw arbitrary URL. |
| `destination_reference` | VARCHAR(255) | NULL | Reference aman ke resolver/destination, bukan credential atau signed URL. |
| `eligibility_checked_at` | TIMESTAMPTZ | NULL | Waktu revalidation. |
| `authorization_checked_at` | TIMESTAMPTZ | NULL | Waktu authorization/policy dicek. |
| `redirect_issued_at` | TIMESTAMPTZ | NULL | Waktu redirect diterbitkan. |
| `redirect_consumed_at` | TIMESTAMPTZ | NULL | Waktu one-time token consumed, bila digunakan. |
| `expires_at` | TIMESTAMPTZ | NOT NULL | Session expiry dari server policy. |
| `terminal_reason_code` | VARCHAR(80) | NULL | Reason untuk blocked/failed/canceled/expired. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |

**Primary Key:** `id`.

**Foreign Key/logical reference:** product PB-24, APERD PB-30, mapping/terms PB-27, referral configuration PB-29, user PB-02/platform. Physical FK dibuat jika semua model berada dalam central schema/database yang sama.

**Unique Constraint dan Index:**
- Unique `(idempotency_key, user_id, product_id, aperd_id, environment, data_mode)` dengan strategi nullable-user/anonymous idempotency yang ditetapkan central schema.
- Unique `public_reference`.
- Index `(user_id, created_at DESC)`, `(product_id, aperd_id, session_status)`, `(expires_at, session_status)`, `(correlation_id)`.
- Partial unique terhadap `redirect_nonce_hash` bila database mendukung dan nonce diwajibkan unique.

**Business constraints:**
1. Satu session hanya untuk satu canonical product dan satu APERD.
2. `availability_mapping_id` wajib mengacu pada pasangan product/APerD yang sama dengan session.
3. `terms_version_id` bila ada harus terkait mapping yang sama.
4. `READY` hanya dapat dicapai setelah eligibility/configuration/policy validation lolos.
5. `REDIRECT_ISSUED` hanya dicapai dari `READY` setelah explicit user action dan revalidation terakhir.
6. Redirect tidak boleh diterbitkan dari status terminal `CANCELED`, `EXPIRED`, `FAILED`, atau `BLOCKED`.
7. Session tidak boleh menyimpan raw target URL dengan arbitrary query parameter/token; gunakan host/reference dan secure resolver.
8. Session expired dinilai berdasarkan server time meskipun expiry worker terlambat.
9. Duplicate idempotency request mengembalikan session lama, bukan menghasilkan session/referral event ganda.
10. User ID boleh NULL untuk visitor, tetapi personal data forwarding tidak boleh dilakukan pada anonymous session tanpa identity/policy context yang sah.
11. Session redirect bukan conversion record; status redirect tidak menyiratkan registrasi/KYC/transaksi.
12. Perubahan status dicatat sebagai `aperd_handoff_events` dan generic audit metadata dikirim ke PB-30.

### 5.3 `aperd_data_forwarding_authorizations` — Purpose-Bound Authorization

**Tujuan:** Menyimpan basis, disclosure, recipient, purpose, data categories, dan keputusan authorization untuk satu handoff. Record ini bukan tabel consent generik dan tidak menyimpan payload pribadi.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas authorization. |
| `handoff_session_id` | UUID | NOT NULL, FK `aperd_handoff_sessions.id` | Session yang membutuhkan authorization. |
| `user_id` | UUID | NULL, logical FK users PB-02 | Actor/user terkait jika ada. |
| `recipient_aperd_id` | UUID | NOT NULL, logical FK PB-30 APERD master | Recipient spesifik. |
| `purpose_code` | VARCHAR(80) | NOT NULL | Purpose approved oleh PB-30/partner policy. |
| `legal_basis_code` | VARCHAR(80) | NOT NULL bila data personal diteruskan | Kode basis yang telah disetujui reviewer/governance; PB-29 tidak memilih basis secara hukum. |
| `legal_policy_reference` | VARCHAR(120) | NOT NULL | Reference/version policy dari PB-30. |
| `notice_version` | VARCHAR(60) | NOT NULL | Versi disclosure/notice yang dilihat user. |
| `notice_content_hash` | VARCHAR(128) | NULL | Hash konten disclosure yang ditampilkan untuk traceability. |
| `data_categories` | JSONB/JSON | NOT NULL | Allowlisted category codes; bukan nilai/data pribadi aktual. |
| `consent_required` | BOOLEAN | NOT NULL | Ditentukan policy PB-30. |
| `authorization_status` | ENUM/VARCHAR(24) | NOT NULL | `NOT_REQUIRED`, `PENDING`, `ACCEPTED`, `DECLINED`, `REVOKED`. |
| `decision_channel` | VARCHAR(32) | NULL | `WEB`, `MOBILE_WEB`, `APP`, `SYSTEM_POLICY`. |
| `decided_at` | TIMESTAMPTZ | NULL | Waktu keputusan user/policy. |
| `revoked_at` | TIMESTAMPTZ | NULL | Waktu pencabutan sebelum transmission, bila ada. |
| `policy_checked_at` | TIMESTAMPTZ | NOT NULL | Waktu policy diperiksa. |
| `forwarding_started_at` | TIMESTAMPTZ | NULL | Diisi ketika forwarding dilakukan, jika memang ada. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |

**Primary Key:** `id`.

**Foreign Key/logical reference:** `handoff_session_id -> aperd_handoff_sessions.id`; recipient APERD -> PB-30; `user_id -> users.id` bila tersedia.

**Unique Constraint dan Index:**
- Unique `(handoff_session_id, recipient_aperd_id, purpose_code, notice_version)` atau key ekuivalen sesuai policy; satu decision aktif per scope/notice.
- Index `(user_id, created_at DESC)`, `(recipient_aperd_id, purpose_code, authorization_status)`, `(handoff_session_id, authorization_status)`.

**Business constraints:**
1. Authorization terikat ke satu handoff session, satu recipient, satu purpose, satu notice/policy version, dan satu data scope.
2. `consent_required=true` mewajibkan decision explicit `ACCEPTED` sebelum personal data dikirim.
3. Jika `consent_required=false`, status `NOT_REQUIRED` hanya valid bila legal basis/policy reference approved tersedia; disclosure tetap dilakukan sesuai requirement.
4. `DECLINED` atau `REVOKED` mencegah penerusan data yang memerlukan authorization tersebut.
5. Pencabutan sebelum `forwarding_started_at` membatalkan forwarding yang belum berlangsung. Penanganan setelah data sudah terkirim mengikuti rights/request workflow PB-30 dan bukan mengklaim data dapat ditarik dari sistem APERD secara otomatis.
6. `data_categories` hanya menyimpan code scope/allowlist, tidak menyimpan nilai personal data.
7. KYC/SID, rekening, password, credential, risk answers, readiness, dan portfolio dilarang menjadi default categories pada baseline.
8. `legal_basis_code` dan `consent_required` berasal dari policy PB-30; UI/client tidak dapat memilih atau mengubahnya.
9. Generic Terms/Privacy consent PB-02 tidak otomatis memenuhi authorization spesifik ini.
10. Tidak membuat record authorization untuk handoff tanpa data pribadi kecuali policy memerlukan audit marker `NOT_REQUIRED`.

### 5.4 `aperd_handoff_events` — Append-Only Handoff & Conditional Conversion Events

**Tujuan:** Merekam lifecycle event dan provider conversion report secara domain-specific. Tabel ini menghindari generic audit table baru dan tidak menyimpan raw callback body.

| Field | Tipe yang disarankan | Constraint | Keterangan |
|---|---|---|---|
| `id` | UUID | PK, NOT NULL | Identitas event internal. |
| `handoff_session_id` | UUID | NULL, FK `aperd_handoff_sessions.id` | Null hanya untuk provider event yang masuk sebelum correlation dan kemudian dikarantina; normal event wajib session reference. |
| `aperd_id` | UUID | NOT NULL, logical FK PB-30 | Partner/provider source. |
| `event_type` | ENUM/VARCHAR(48) | NOT NULL | `HANDOFF_REQUESTED`, `ELIGIBILITY_PASSED`, `DISCLOSURE_PRESENTED`, `AUTHORIZATION_RECORDED`, `REDIRECT_ISSUED`, `REDIRECT_FAILED`, `OUTBOUND_CLICK`, `PROVIDER_CONVERSION_RECEIVED`, `PROVIDER_CONVERSION_VERIFIED`, `PROVIDER_CONVERSION_REJECTED`, `SESSION_CANCELED`, `SESSION_EXPIRED`, `SESSION_BLOCKED`. |
| `event_source` | ENUM/VARCHAR(24) | NOT NULL | `SYSTEM`, `USER_ACTION`, `APERD_SERVER`, `WORKER`. |
| `state_before` | VARCHAR(32) | NULL | Status session sebelum transisi. |
| `state_after` | VARCHAR(32) | NULL | Status session setelah transisi. |
| `provider_event_id` | VARCHAR(160) | NULL | Event identifier dari APERD untuk idempotency. |
| `provider_event_type` | VARCHAR(100) | NULL | Event type persis dari integration allowlist. |
| `idempotency_key` | VARCHAR(160) | NULL | Internal/provider idempotency key. |
| `correlation_id` | UUID/VARCHAR(100) | NOT NULL | Korelasi across services/provider. |
| `provider_payload_hash` | VARCHAR(128) | NULL | Hash payload canonicalized untuk traceability; tidak menyimpan raw payload. |
| `signature_verified` | BOOLEAN | NULL | Status authentication provider callback. |
| `processing_status` | ENUM/VARCHAR(24) | NOT NULL | `RECEIVED`, `VERIFIED`, `REJECTED`, `DUPLICATE`, `QUARANTINED`, `PROCESSED`. |
| `reason_code` | VARCHAR(80) | NULL | Safe reason code tanpa payload/PII. |
| `provider_occurred_at` | TIMESTAMPTZ | NULL | Waktu event pada provider. |
| `received_at` | TIMESTAMPTZ | NOT NULL | Waktu server menerima event. |
| `processed_at` | TIMESTAMPTZ | NULL | Waktu selesai diproses. |
| `created_at` | TIMESTAMPTZ | NOT NULL | Server generated UTC. |

**Primary Key:** `id`.

**Foreign Key/logical reference:** `handoff_session_id -> aperd_handoff_sessions.id` (nullable untuk quarantined/unmatched incoming event); `aperd_id -> PB-30 APERD master`.

**Unique Constraint dan Index:**
- Partial unique `(aperd_id, provider_event_id)` jika provider event ID non-null.
- Unique `(idempotency_key, aperd_id)` untuk event ingestion ketika key ada.
- Index `(handoff_session_id, received_at)`, `(aperd_id, event_type, received_at)`, `(processing_status, received_at)`, `(correlation_id)`.

**Business constraints:**
1. Event bersifat append-only; koreksi dibuat sebagai event baru, bukan overwrite historis.
2. Provider conversion hanya dapat mencapai verified/processed jika `signature_verified=true`, provider integration active, event type allowlisted, APERD valid, dan session/config correlation cocok.
3. `OUTBOUND_CLICK` atau `REDIRECT_ISSUED` tidak sama dengan provider conversion.
4. `provider_event_id` yang berulang tidak membuat event konversi verified ganda.
5. Client/browser event tidak dapat membuat `PROVIDER_CONVERSION_VERIFIED`.
6. Raw webhook payload, auth headers, API secrets, user PII tidak boleh disimpan; gunakan payload hash dan field allowlist.
7. Event tanpa session/correlation yang valid dapat dikarantina/reject dan tidak boleh diatribusikan pada user/produk tanpa bukti.
8. Provider event yang out-of-order tidak boleh menurunkan status verified atau mengubah state final secara tidak sah.
9. Conversion event hanya dicatat jika perjanjian/integrasi serta hak akses data berlaku; jika tidak, endpoint/consumer tidak diaktifkan.
10. Tidak menyimpan nominal komisi/payout/settlement karena bukan scope PB-29 baseline.

## 6. Relasi, FK, dan Kardinalitas

| Relasi | Kardinalitas | Aturan |
|---|---|---|
| PB-30 APERD master -> `aperd_referral_configurations` | 1 : N | Satu APERD dapat mempunyai beberapa konfigurasi menurut produk/channel/campaign/periode/version. |
| PB-24 `mutual_fund_products` -> `aperd_referral_configurations` | 1 : N / nullable scope | Konfigurasi dapat global per APERD atau product-specific sesuai kontrak. |
| `aperd_referral_configurations` -> `aperd_handoff_sessions` | 1 : N | Satu konfigurasi dapat dipakai banyak handoff selama approved dan effective. |
| PB-24 product -> `aperd_handoff_sessions` | 1 : N (logical) | Canonical `product_id`; session hanya satu produk. |
| PB-30 APERD -> `aperd_handoff_sessions` | 1 : N (logical) | Session ditujukan kepada satu APERD. |
| PB-27 availability mapping -> `aperd_handoff_sessions` | 1 : N (logical) | Session memakai mapping yang telah diverifikasi; reference revalidated. |
| `aperd_handoff_sessions` -> `aperd_data_forwarding_authorizations` | 1 : 0..N | Umumnya satu authorization scope per handoff/recipient/purpose; boleh lebih dari satu bila beberapa data purpose benar-benar disetujui. |
| `aperd_handoff_sessions` -> `aperd_handoff_events` | 1 : N | Event lifecycle, outbound click, dan conditional conversion report. |
| PB-30 user/audit/policy -> PB-29 | Read/reference/write event | Reuse shared identity/policy/audit; PB-29 tidak membuat tabel generik. |

### 6.1 ERD Ringkas

```text
PB-24 mutual_fund_products (product_id)        PB-30 APERD master (aperd_id)
              |                                           |
              | 1                                         | 1
              +---------- aperd_referral_configurations --+
                              | 1
                              | N
                     aperd_handoff_sessions <---- PB-27 availability mapping
                         |           |
                         | 1         | 1
                         |           |
                         v N         v N
       aperd_data_forwarding_authorizations   aperd_handoff_events
                                                    |
                                                    +-- handoff/referral events
                                                    +-- outbound click (if permitted)
                                                    +-- conversion callback/report (if supported)

PB-30: APERD master, contract/approval gate, policy, RBAC, generic audit sink
PB-02: optional user identity; no user duplication
APERD: registration, KYC/SID, account opening, payment and investment transaction
```

**Catatan central schema:** logical FK ke model PB-30/PB-27/PB-24 harus mengikuti nama canonical model di central schema. Jangan membuat `aperds`, `mutual_fund_products`, atau `product_aperd_availability` baru untuk menghindari dependency.

## 7. Status dan Lifecycle Logic

### 7.1 Referral Configuration

| Status | Makna |
|---|---|
| `DRAFT` | Konfigurasi sedang disiapkan dan belum dapat digunakan. |
| `PENDING_APPROVAL` | Menunggu pemeriksaan/approval partner/governance. |
| `APPROVED` | Disetujui; masih wajib memeriksa effective period, partner gate, dan environment. |
| `SUSPENDED` | Penggunaan sementara dihentikan. |
| `EXPIRED` | Masa berlaku telah berakhir. |
| `REVOKED` | Partner/governance mencabut izin/configuration. |
| `REJECTED` | Konfigurasi tidak disetujui. |

Configuration efektif hanya jika `approval_status=APPROVED`, `valid_from <= now < valid_until` (jika valid_until ada), partner gate approved, scope cocok, dan data mode/environment sama.

### 7.2 Handoff Session

| Status | Makna |
|---|---|
| `INITIATED` | Request handoff diterima. |
| `ELIGIBILITY_PENDING` | Revalidation product/APerD/availability sedang berlangsung. |
| `AWAITING_AUTHORIZATION` | Disclosure/authorization masih perlu diselesaikan. |
| `READY` | Eligibility, configuration, dan authorization telah lolos; menunggu explicit user action. |
| `REDIRECT_ISSUED` | Redirect/deep link resmi telah diterbitkan. Bukan conversion. |
| `CANCELED` | User membatalkan sebelum redirect atau policy membatalkan session. |
| `EXPIRED` | Session melewati expiry. |
| `FAILED` | Error teknis atau resolver gagal. |
| `BLOCKED` | Eligibility/compliance/configuration/authorization tidak memenuhi syarat. |

State transition terminal (`REDIRECT_ISSUED`, `CANCELED`, `EXPIRED`, `FAILED`, `BLOCKED`) tidak kembali ke `READY` melalui request lama. User harus membuat session baru jika kondisi telah berubah.

### 7.3 Data-Forwarding Authorization

| Status | Makna |
|---|---|
| `NOT_REQUIRED` | Policy approved menyatakan data personal tidak dikirim atau explicit consent tidak diperlukan. Basis/policy reference tetap harus tercatat bila data personal diproses. |
| `PENDING` | Menunggu tindakan user atau validasi policy. |
| `ACCEPTED` | Authorization/consent yang dipersyaratkan telah diperoleh. |
| `DECLINED` | User menolak; scope data yang memerlukan consent tidak boleh dikirim. |
| `REVOKED` | Authorization dicabut sebelum transmission atau dicatat sebagai revocation event sesuai policy. |

### 7.4 Handoff/Conversion Event Processing

- Internal user/system event ditandai sumbernya, correlation ID, dan state transition.
- Provider callback wajib auth verification sebelum event dinilai.
- Provider event ID dan idempotency key digunakan untuk deduplication.
- `REDIRECT_ISSUED`/`OUTBOUND_CLICK` tidak boleh dipromosikan ke conversion hanya karena tidak ada error browser.
- Conversion event type hanya berasal dari allowlist provider contract dan bisa berupa lead, registration, atau tahap lain jika benar-benar dilaporkan; jangan mengarang stage.
- `VERIFIED` berarti event provider diterima dan divalidasi, bukan verifikasi bahwa seluruh transaksi investasi berhasil kecuali event contract secara eksplisit menyatakan hal itu dan Orca berhak menerima informasinya.

## 8. Ownership, Source, dan Data Governance

| Data | Source of Truth | Perlakuan PB-29 |
|---|---|---|
| Product ID/name/category | PB-24 | Read-only. |
| APERD identity/status | PB-30 | Read-only; no APERD master duplication. |
| Contract/legal/commercial approval | PB-30 | Gate reference only; no legal conclusion by PB-29. |
| Availability/terms/verification | PB-27 | Read-only; revalidate before redirect. |
| Comparison selection | PB-28 | Input context only. |
| Referral code/link/deep link | APERD/partner | PB-29 stores approved/versioned configuration reference. |
| Referral configuration approval | PB-30 governance + provider agreement | PB-29 enforces status. |
| User identity | PB-02/platform | Optional and purpose-limited. |
| Generic platform consent | PB-02/PB-30 | Reuse; PB-29 records handoff-specific authorization scope. |
| Data-forwarding authorization per handoff | PB-29 with PB-30 policy | Owned. |
| Handoff/referral/conditional conversion events | PB-29 | Owned domain event; generic audit goes PB-30. |
| Investor KYC/SID/account/transactions | APERD | Not stored by OrcaPedia. |

## 9. API/Service Contract yang Dibutuhkan

### 9.1 `CheckAperdHandoffEligibility`

**Input:** canonical `product_id`, `aperd_id`, `availability_mapping_id`, optional `terms_version_id`, source entry point, trusted environment/data mode, caller context.

**Output:** `eligible` boolean/state, reason codes, effective availability, partner gate summary, matching referral configuration reference, disclosure/policy requirement, tracking capability.

**Aturan:** no link/code returned until server validation; partner gate and PB-27 availability must be checked at request time.

### 9.2 `CreateAperdHandoffSession`

**Input:** product/APerD/mapping/terms refs, selected configuration reference, source entry point, idempotency key, correlation ID, user identity if necessary.

**Output:** opaque handoff session reference, status, expiry, required disclosures, authorization state, next permitted action.

**Aturan:** idempotent; no arbitrary destination URL from client; do not persist PII in session unless a separately approved need exists.

### 9.3 `GetHandoffDisclosureAndDataPolicy`

**Input:** handoff session reference, APERD, purpose/configuration reference, trusted environment.

**Output:** recipient display name, purpose, data categories, legal policy reference, notice version/content hash, `consent_required`, no-PII mode availability.

**Aturan:** policy is read from PB-30; PB-29 cannot set legal basis based on client input.

### 9.4 `RecordAperdDataForwardingDecision`

**Input:** session reference, user decision if required, notice/policy version, accepted data categories, decision timestamp from server.

**Output:** authorization reference and current status.

**Aturan:** explicit affirmative action for required consent; reject scope mismatch or stale notice version; never accept client-supplied legal basis code.

### 9.5 `ResolveAperdRedirect`

**Input:** session reference, short-lived redirect token/nonce, explicit user action marker, trusted request context.

**Output:** 302/307 redirect or platform deep-link instruction to an allowlisted destination.

**Aturan:** revalidate availability/configuration/policy; enforce one-time use/expiry; never accept arbitrary `next`/`redirect_uri`; fallback only when approved.

### 9.6 `ReceiveAperdConversionEvent` (Conditional)

**Input:** provider-specific authenticated callback/report with provider event ID, event type, handoff/referral reference, timestamp, minimal allowed event fields.

**Output:** `RECEIVED`, `VERIFIED`, `REJECTED`, `DUPLICATE`, or `QUARANTINED`, with safe reason/correlation reference.

**Aturan:** endpoint only enabled when contract, integration, signature/authentication scheme, allowed event vocabulary, and data rights are approved.

### 9.7 `GetAperdHandoffStatus`

**Input:** opaque handoff reference and authorized caller.

**Output:** handoff lifecycle, redirect status, tracking capability, provider-reported event status (if supported), and user-facing disclosure.

**Aturan:** do not reveal internal referral code, signing information, provider payload, or commission metadata to unauthorized caller.

## 10. Index, Unique Constraint, dan Query Pattern

1. `aperd_referral_configurations(aperd_id, approval_status, environment, data_mode, valid_from, valid_until)` untuk configuration resolver.
2. `aperd_referral_configurations(product_id, aperd_id, entry_point_scope, channel_scope)` untuk scope resolution.
3. Unique configuration version key `(aperd_id, configuration_code, configuration_version, environment, data_mode)`.
4. `aperd_handoff_sessions(public_reference)` unique; `idempotency_key` indexed/unique within its scope.
5. `aperd_handoff_sessions(user_id, created_at DESC)` untuk riwayat personal bila user ID ada.
6. `aperd_handoff_sessions(expires_at, session_status)` untuk expiry worker.
7. `aperd_data_forwarding_authorizations(handoff_session_id, authorization_status)` untuk decision retrieval.
8. `aperd_handoff_events(aperd_id, provider_event_id)` partial unique bila provider event ID ada.
9. `aperd_handoff_events(handoff_session_id, received_at)` untuk lifecycle history.
10. `aperd_handoff_events(processing_status, received_at)` untuk callback queue/reconciliation.
11. Environment/data mode dimasukkan pada resolver key dan query filters agar DEMO/LIVE tidak bercampur.
12. Jangan membuat index atas raw PII atau raw callback body yang tidak disimpan.

## 11. Security, Privacy, dan Reliability

- Provider referral code yang disimpan harus restricted/encrypted at rest; encryption key dikelola di KMS/secret manager.
- Provider API signing secret/token tidak disimpan di table referral configuration; simpan reference secret manager saja.
- Destination URL hanya berasal dari approved config, HTTPS host allowlist, safe app scheme, dan template placeholder allowlist.
- Mencegah open redirect, SSRF, URL parameter injection, deep-link scheme abuse, token leakage, replay, dan session fixation.
- Short-lived redirect reference/nonce disimpan sebagai hash/reference dan digunakan sekali bila policy memerlukan.
- Data personal minimized, purpose-bound, recipient-bound, dan dikirim hanya setelah policy/authorization check.
- User personal data tidak disimpan pada handoff event; gunakan opaque session ID, code category, payload hash, dan minimal actor reference.
- Conversion callback memvalidasi signature/authentication, timestamp tolerance, event ID, provider status, schema, correlation, dan environment.
- Event ingestion idempotent; duplicate callback tidak membuat attribution/commission duplicate.
- Provider event yang tidak dapat dikorelasikan di-quarantine/reject; tidak diberi user/product attribution secara spekulatif.
- Generic security audit/RBAC/logging ditangani PB-30/platform; event table PB-29 hanya domain lifecycle/event record.
- Retention mengikuti purpose, policy, kontrak dan legal review PB-30; jangan mempertahankan tracking PII tanpa batas.
- Tidak ada KYC, payment credential, investor account, atau transaction data investment di schema PB-29.

## 12. Data Retention, Deletion, dan Operational Handling

1. Retention period untuk handoff session, authorization, referral click, dan conversion event harus ditetapkan bersama PB-30 berdasarkan purpose/contract/legal requirement sebelum live launch.
2. Handoff session yang hanya memiliki metadata operasional dapat di-pseudonymize/anonymize sesuai retention policy setelah purpose berakhir.
3. Authorization record yang diperlukan sebagai bukti harus ditangani sesuai retention policy yang berlaku dan tidak dihapus hanya karena UI user dihapus; keputusan akhir di PB-30/legal review.
4. Hapus/expire token dan destination references lebih cepat daripada event metadata; jangan menyimpan signed URL yang dapat digunakan ulang.
5. Jika user menarik consent sebelum transmission, pending forwarding dibatalkan. Jika data sudah diteruskan, PB-29 tidak boleh mengklaim dapat menghapus data di APERD; request terkait diteruskan melalui mekanisme rights/purpose governance yang disepakati.
6. Conversion callback yang tidak dapat diverifikasi disimpan sebagai quarantined minimal metadata atau ditolak sesuai security policy; raw body tidak disimpan.

## 13. Migration dan Schema Impact

**Baseline migration impact: empat entitas baru pada central schema.**

1. Tambahkan `aperd_referral_configurations` dengan partner/product scope, version, mechanism type, destination allowlist, contract/governance references, approval state, effective period, dan environment/data mode.
2. Tambahkan `aperd_handoff_sessions` dengan canonical references, lifecycle, expiry, idempotency, correlation, dan redirect reference.
3. Tambahkan `aperd_data_forwarding_authorizations` untuk purpose/recipient/data category/legal policy/consent requirement serta decision trace.
4. Tambahkan `aperd_handoff_events` untuk append-only handoff/referral/conditional conversion domain events dan deduplication.
5. Buat physical FK hanya ke model yang telah ada dalam central schema; jika model APERD/PB-27 berada dalam modul terpisah, gunakan logical reference + integration contract sampai model central dikonsolidasikan.
6. Reuse `users`, `user_consents` platform, APERD master/partner, PB-27 availability/terms, PB-30 RBAC/audit/analytics, KMS/secret manager; jangan membuat duplikatnya.
7. Secret/key dan provider integration credential tidak disimpan sebagai plaintext DB field; hanya secret reference.
8. Conversion callback endpoint/configuration harus feature-gated dan tidak diaktifkan pada migration bila partner contract/integration belum tersedia.
9. Seed DEMO configuration hanya untuk sandbox tujuan approved; jangan seed referral code/URL LIVE palsu.
10. Jika kelak diperlukan commission calculation, payout, saved referral campaign analytics, atau data-transfer payload archive, ajukan requirement/ADR terpisah dan review compliance/retention sebelum menambah schema.

## 14. Testing Guidance

### Functional

- Handoff dari PB-25 dan PB-28.
- Valid product/APerD/mapping/terms references.
- Availability state AVAILABLE vs NOT_AVAILABLE/PENDING/OUTDATED/no mapping.
- Partner status/contract/regulatory gate pass/fail.
- Referral configuration approved vs draft/pending/suspended/expired/revoked.
- Global vs product-specific configuration, channel scope, multiple ambiguous matching configs.
- Partner code/direct URL/deep link/tracked redirect mechanism.
- Data-forwarding no-PII mode, consent required/accepted/declined/revoked, approved non-consent basis, field allowlist.
- Visitor anonymous handoff vs registered user with optional personal field scope.
- Manual explicit confirmation; no auto redirect.
- Redirect host/scheme allowlist, fallback deep link, open redirect attempt rejection.
- Session expiration, duplicate idempotency request, one-time nonce/replay.
- Provider callback disabled/unsupported, valid callback, invalid signature, duplicate event ID, replay, out-of-order, unmapped session, wrong environment.
- Redirect event must not become conversion.
- Commission is not claimed without contract.
- DEMO/LIVE isolation.

### Security/Privacy

- Arbitrary `redirect_uri`/`next` injection.
- Open redirect, SSRF, scheme abuse, host normalization bypass, encoded domain/path.
- Referral code/access to configuration by unauthorized user.
- Secret leakage in logs/URL/query string.
- Consent clickjacking/preselected state/stale notice version.
- Unauthorized field injection beyond data allowlist.
- User PII appears in analytics/event logs or callback raw payload.
- Callback signature tampering, timestamp replay, event ID duplication, key rotation.
- Cross-user session lookup and public handoff reference enumeration.

### Data Integrity

- Product ID and APERD ID mismatch with availability mapping.
- Terms version mismatch/expired.
- Configuration version invalid/revoked during session.
- Authorization recipient/purpose/session mismatch.
- Revalidation at redirect differs from initial eligibility result.
- Conversion event not linked to correct handoff/session/configuration.
- Duplicate event does not create duplicate conversion attribution.
- State transition guard rejects terminal-state resurrection.

## 15. Open Decisions

1. Canonical APERD master and contract/approval/gate model on PB-30.
2. Provider-specific approved referral mechanism, code/link ownership, configuration scope, channel and destination allowlist.
3. Legal-basis/purpose/data-category mapping per APERD; when explicit consent is required.
4. Data fields to be forwarded (default none/minimal) and retention/deletion responsibilities.
5. Click tracking capability and privacy/legal basis.
6. Conversion callback/report availability, signature/auth protocol, event vocabulary, SLA, and source-of-truth status.
7. Retention policy per handoff event/authorization/conversion event.
8. App deep-link and approved HTTPS fallback configuration per partner.
9. Phase 3 regulatory-commercial gate and allowed operational role for OrcaPedia.
10. User/visitor access policy and tracking behavior for anonymous visitor handoff.
