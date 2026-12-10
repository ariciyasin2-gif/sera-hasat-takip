# Sera Hasat Takip

Seracılar için telefonda çalışan, ücretsiz bir hasat ve para defteri.
Hasadını, masrafını, halciden aldığın parayı ve çeklerini tek yerde tutar.
Kalan alacağını kendisi hesaplar.

<p>
<img src="ekranlar/2-hasat.png" width="240" alt="Hasat sayfası">
<img src="ekranlar/4-tahsilat.png" width="240" alt="Tahsilat sayfası">
<img src="ekranlar/koyu-2-hasat.png" width="240" alt="Gece modu">
</p>

> Ekran görüntülerindeki bütün kayıtlar uydurma örnek verilerdir.

> **Yeni: Faturalar Gmail'den kendiliğinden gelsin, Claude gerekmeden.**
> Halcinin e-postayla gönderdiği e-faturalar artık hasat tablosuna kendiliğinden eklenebiliyor ([neler değişti?](YENILIKLER.md)). Bunun için kendi Google hesabına bir kere küçük bir "köprü" kurman yeterli. Kod bilmene gerek yok.
> 👉 **[Adım adım resimli tarif: Gmail köprüsü](GMAIL-KOPRUSU.md)**

## Ne işe yarar?

- **Hasat:** Her gün kaç kilo hasat ettiğini ve fiyatını yaz. Halci kesintisi düşülmüş net tutarı hemen görürsün.
- **Giden kasa:** Malı götürdüğün gün kaç kasa olduğunu yaz. Fatura gelince o hasata kendiliğinden bağlanır.
- **Masraflar:** Fide, gübre, ilaç, mazot, işçilik… Kategori kategori ne kadar harcadığını görürsün.
- **Tahsilat:** Nakit, havale ve çekleri yaz. Çekin vadesi yaklaşınca uyarır, kalan alacağını hesaplar.
- **Halci hesabı:** Faturaların toplamı, alınan paralar ve kalan borç bir tabloda.
- **Fatura kontrolü:** Faturadaki her satırı, komisyonu, KDV'yi, stopajı ve neti tek tek hesaplar. Bir fark varsa gösterir.
- **İkinci alıcı:** Malının bir kısmını başka bir yere (örneğin bir kooperatife) veriyorsan, onu ayrı bir sayfada tutabilirsin. Hasat toplamlarına karışmaz.
- **Sezonlar:** Her ekim dönemi ayrı tutulur. Eski sezonlar silinmez.
- **Excel:** Bütün kayıtları tek tuşla Excel dosyası olarak indirirsin.
- **Güvenlik:** Silinen kayıtlar geri getirilebilir. Yedek alıp geri yükleyebilirsin.
- **Gece modu:** Telefon karanlık moddaysa uygulama da koyu renklerle açılır.

## İlk açılış

Uygulama ilk açılışta birkaç şey sorar:

- Ne yetiştiriyorsun? (kabak, domates, biber…)
- Malı verdiğin halci kim?
- Halci kesintisi yüzde kaç?
- Seran kaç dönüm?

Hepsini sonra **Menü (•••) → Ayarlar**'dan değiştirebilirsin.
Önce bakmak istersen **Örnek verilerle dene**'ye dokun. İşin bitince **Menü → Örnek verileri sil** ile kendi kayıtlarına başlarsın.

<p>
<img src="ekranlar/1-kurulum.png" width="240" alt="Kurulum ekranı">
<img src="ekranlar/3-yeni-hasat.png" width="240" alt="Yeni hasat formu">
<img src="ekranlar/8-hasat-detay.png" width="240" alt="Hasat ve fatura detayı">
</p>

## Nasıl kullanılır?

Uygulama tek bir web sayfasıdır. Kurulacak bir şey yok. İki yolu var:

### 1. Kendi telefonunda (en basit)

1. Bu klasördeki dosyaları bir web sitesine koy. Örneğin GitHub'da depo ayarlarından **Pages**'i açabilirsin.
2. Telefonda Safari ile o adresi aç.
3. **Paylaş → Ana Ekrana Ekle** de. Uygulama gibi açılır, internet olmadan da çalışır.

Bu yolda kayıtların **sadece o telefonda** durur. Telefon değişir ya da bozulursa kaybolmasın diye **Menü → Telefona yedek al** ile sık sık yedek al.

#### Claude olmadan Gmail'den fatura almak: Gmail köprüsü

Faturaların Gmail'den kendiliğinden gelmesi için Claude şart değil. Kendi Google hesabına küçük bir "köprü" kodu koyarsın, uygulama faturaları oradan alır. Bir kere yapılır, yaklaşık 10 dakika sürer, kod bilmek gerekmez.

**[Gmail köprüsü nasıl kurulur? Adım adım resimli tarif →](GMAIL-KOPRUSU.md)**

### 2. Claude içinde (otomatik fatura ve bulut yedeği için)

Claude içinde açarsan Gmail'e Claude'un bağlayıcısıyla bağlanır (köprü kurmana gerek kalmaz) ve kayıtların bulutta tutulur, her cihazda aynı görünür.

**Bir kere yapılacaklar:**

1. claude.ai'de bir hesap aç ya da hesabına gir.
2. **Ayarlar → Bağlayıcılar** (Connectors) bölümünden **Gmail**'i bağla. Drive'a yedek istiyorsan **Google Drive**'ı da bağla.
3. Bu sayfanın üstündeki yeşil **Code** düğmesinden **Download ZIP** ile dosyaları indir.
4. Claude'da yeni bir sohbet aç, ZIP dosyasını ekle ve şunu yaz:
   > Bu klasördeki uygulamayı bir yapıt (artifact) olarak yayınla. Veritabanı, dosya indirme, Gmail (search_threads, get_thread, get_message) ve Google Drive (search_files, create_file) izinlerini aç.
5. Claude sana bir bağlantı verir. Uygulama artık o bağlantıda açılır. Telefonda Safari'de açıp **Paylaş → Ana Ekrana Ekle** diyebilirsin.
6. Uygulama ilk açılışta Gmail ve Drive için izin ister, **izin ver**.
7. **Menü → Ayarlar**'da halcinin vergi numarasını yaz. İstersen faturayı gönderen e-posta adresini de yaz.

**Sonrası kendiliğinden işler:**

- Uygulama açılınca Gmail'e bakar. Yeni fatura varsa hasat tablosuna ekler, kesintilerini kontrol eder.
- Uygulama açık kaldıkça ya da telefonda ona geri döndüğünde yeniden bakar (en sık 30 dakikada bir).
- Hemen bakmasını istersen Hasat sayfasındaki **Gmail'den kontrol et** düğmesine dokun.
- Kayıtlar bulutta saklanır, her gün otomatik yedeklenir. Drive bağlıysa her gün oraya da bir yedek gider.

> Claude'un bağlayıcıları ve yapıt özellikleri hesap türüne göre değişebilir. Bir izin çıkmazsa claude.ai'deki Ayarlar sayfasına bak.

## E-fatura okuma nasıl çalışır?

- Uygulama Gmail'de XML ekli e-postaları arar. Nereye bakacağını **Ayarlar**'dan sen belirlersin:
  - Faturayı gönderen e-posta adresi (birden çok adresi virgülle ayırabilirsin)
  - Konu başlığında geçen bir kelime
  - Kaç gün geriye bakılacağı (boş bırakırsan 14 gün)
- Faturadaki vergi numarası Ayarlar'daki halcininkiyle aynıysa fatura hasat tablosuna eklenir. İkinci alıcınınkiyle aynıysa ayrı sayfaya gider. Diğer faturalara dokunmaz.
- Fatura, aynı fiyat ve aynı kiloda elle girdiğin bir hasatla eşleşirse ona bağlanır. Eşleşmezse yeni hasat olarak eklenir.
- Faturada başka ürün satırları da varsa, sadece senin ürününün satırları hasat tablosuna girer.
- Hal faturalarındaki kesinti kodları (komisyon, KDV, stopaj, rüsum, Bağ-Kur…) Türkçe adlarıyla gösterilir.

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Sayfa ve görünüm |
| `app.js` | Uygulamanın bütün işleyişi |
| `seed.js` | Boş başlangıç kaydı |
| `sw.js` | İnternet yokken de açılması için |
| `manifest.webmanifest`, `icons/` | Ana ekrana eklenince adı ve simgesi |
| `YENILIKLER.md` | Uygulamaya eklenen yenilikler |
| `GMAIL-KOPRUSU.md` | Gmail köprüsünün adım adım kurulum tarifi |
| `ekranlar/` | Bu sayfadaki görseller |

## Uyarı

Sera Hasat Takip bir yardımcı defterdir. Hesaplar bilgi amaçlıdır, muhasebecinin ya da resmi kayıtların yerine geçmez.
Kesinti ve vergi oranları zamanla değişebilir. Ödeme almadan önce faturanı kontrol et.
Uygulama "olduğu gibi" verilir; yanlış bir hesaptan doğan zarardan kimse sorumlu tutulamaz.

## Lisans

MIT lisansı. Ücretsiz kullanabilir, değiştirebilir ve paylaşabilirsin. Ayrıntısı `LICENSE` dosyasında.

---

<sub>Bu uygulama, sahibi [ariciyasin2-gif](https://github.com/ariciyasin2-gif)'in istekleri ve yönlendirmeleriyle, yapay zekâ asistanı Claude ile birlikte geliştirildi.</sub>
