# Gmail köprüsü: faturalar Gmail'den kendiliğinden gelsin

Bu sayfa, kod bilmeyen birinin de kurabilmesi için yazıldı. Adımları sırayla yap, hepsi bu kadar.

## Bu ne işe yarar?

Halci sana e-faturayı e-postayla gönderiyor. Normalde o faturadaki kiloyu, fiyatı ve kesintileri uygulamaya **elle** yazman gerekir.

Gmail köprüsünü kurarsan:

- Uygulama Gmail'ine kendisi bakar.
- Halciden yeni fatura geldiyse onu okur, **hasat tablosuna kendisi ekler**.
- Faturadaki kesintileri (komisyon, KDV, stopaj…) **tek tek kontrol eder**, yanlış varsa uyarır.
- Aynı faturayı iki kere eklemez.
- Her gün kayıtlarının bir yedeğini **Google Drive**'ına koyar. Haftada bir de Excel tablosu koyar.

Senin yapman gereken tek şey uygulamayı açmak.

## "Köprü" ne demek? Güvenli mi?

Uygulama senin Gmail'ine kendi başına giremez. Bunun için senin Google hesabında çalışan küçük bir yardımcı kod gerekiyor. Bu koda "köprü" diyoruz: bir ucu Gmail'in, bir ucu uygulama.

- Kodu sen kendi hesabına koyarsın. Başka bir firmaya, başka bir sunucuya gitmez.
- Kod Gmail'de **sadece XML ekli e-postaların eklerini okur**. E-posta silmez, göndermez, değiştirmez.
- Drive'da **sadece "Sera Hasat Takip Yedekleri" klasörüne yeni yedek dosyası ekler**. Hiçbir dosyayı silmez, değiştirmez.
- Kodun içinde **sana özel gizli bir anahtar** var. Anahtarı bilmeyen, köprünün adresini bulsa bile hiçbir şey alamaz.
- Vazgeçersen projeyi silmen yeter, köprü kapanır.

> **Kodu ve köprü adresini kimseyle paylaşma.**

## Başlamadan önce

- Bir **bilgisayar** kullan. Telefondan da olur ama Google'ın sayfası telefonda çok zor kullanılıyor.
- Faturaların geldiği **Gmail hesabının şifresini** bil.
- Halcinin **vergi numarası** elinin altında olsun. Herhangi bir faturasının üstünde yazar ("VKN").
- Toplam 10 dakika sürer. Bir kere yapılır.

---

## 1. adım: Uygulamada kodu kopyala

1. Uygulamayı aç.
2. Sağ üstteki **üç nokta (•••)** düğmesine bas, **Ayarlar**'a gir.
3. **E-fatura ve ikinci alıcı** yazan bölüme dokun, açılsın.
4. **Halcinin vergi numarası** kutusuna halcinin vergi numarasını yaz.
5. Aşağı in, **Köprü kodunu kopyala** düğmesine bas. "Köprü kodu kopyalandı" yazısı çıkar.

<img src="ekranlar/kopru-ayarlar.png" width="300" alt="Ayarlar ekranında Gmail köprüsü adresi kutusu ve Köprü kodunu kopyala düğmesi">

> Uygulamayı telefonda açtıysan ve kodu bilgisayara yapıştıracaksan: kodu kendine e-postayla ya da WhatsApp'la gönder, bilgisayarda oradan kopyala. Kodun **tamamını** kopyaladığından emin ol.

## 2. adım: Google'da boş bir proje aç

1. Bilgisayarda tarayıcıyı aç, adres çubuğuna **script.google.com** yaz.
2. Faturaların geldiği Gmail hesabıyla giriş yap.
3. Sol üstteki **Yeni proje** düğmesine bas.
4. Ortada içinde `function myFunction()` yazan bir yazı alanı açılır. Oradaki **her şeyi sil** (tıkla, `Ctrl + A`, sonra `Delete`).
5. 1. adımda kopyaladığın kodu **yapıştır** (`Ctrl + V`).
6. Üstteki **disket simgesine** bas, kaydet.
7. Sol üstte "Adsız proje" yazıyor. Üstüne tıklayıp adını **Sera köprü** yap (istersen).

## 3. adım: Köprüyü aç (dağıt)

1. Sağ üstteki mavi **Dağıt** düğmesine bas, **Yeni dağıtım**'ı seç.
2. Açılan pencerede "Tür seçin" yazısının yanındaki **dişli çark** simgesine bas, **Web uygulaması**'nı seç.
3. Aşağıdaki iki seçeneği **tam olarak** şöyle ayarla:
   - **Şu kullanıcı olarak çalıştır:** `Ben`
   - **Erişimi olan kullanıcılar:** `Herkes`
4. **Dağıt** düğmesine bas.

> "Herkes" seçmek korkutmasın. Köprü gizli anahtar olmadan kimseye bir şey vermez.

## 4. adım: Google'a izin ver

Google, kodun Gmail'ini okumasına ve Drive'ına dosya koymasına izin vermeni ister.

> Google'ın izin ekranı Drive için genel bir cümle yazar ("Drive dosyalarını görme, düzenleme, oluşturma ve silme" gibi). Bu, Google'ın bu tür kodlar için gösterdiği standart yazı. Kodun ne yaptığı yukarıda yazıyor: sadece yedek klasörüne dosya ekler.

1. **Erişimi yetkilendir** düğmesine bas.
2. Gmail hesabını seç.
3. **"Google bu uygulamayı doğrulamadı"** diye bir uyarı çıkacak. Bu normal. Kodu Google'a incelettirmediğin, kendi hesabına kendin koyduğun için çıkıyor.
4. Sol alttaki küçük **Gelişmiş** yazısına bas.
5. En altta çıkan **Sera köprü adlı projeye git (güvenli değil)** yazısına bas.
6. **İzin ver** düğmesine bas.

## 5. adım: Köprü adresini uygulamaya yapıştır

1. Google sana **Web uygulaması** başlığı altında bir adres gösterir. Adres `https://script.google.com/macros/s/` ile başlar, `/exec` ile biter.
2. Yanındaki **Kopyala** düğmesine bas.
3. Uygulamaya dön: **••• → Ayarlar → E-fatura ve ikinci alıcı**.
4. **Gmail köprüsü adresi** kutusuna yapıştır.
5. **Kaydet**'e bas.

Uygulama hemen Gmail'e bakar.

## 6. adım: Çalışıyor mu bak

**Hasat** sayfasında halcinin faturaları kartında **Gmail kontrol edildi** yazısını görüyorsan köprü çalışıyor.

<img src="ekranlar/kopru-kontrol.png" width="300" alt="Hasat sayfasında fatura kartı: Gmail kontrol edildi yazısı ve Gmail'den kontrol et düğmesi">

- Son 14 günde gelen fatura varsa tabloya eklenmiş olur.
- Bundan sonra uygulamayı her açtığında Gmail'e kendisi bakar. Uygulama açık kaldıkça da arada bir yeniden bakar (en sık 30 dakikada bir).
- Beklemek istemezsen **Gmail'den kontrol et** düğmesine bas.

**Drive yedeği:** Uygulama günde bir kere, açıldıktan birkaç saniye sonra Drive'ına yedek koyar. Hemen denemek için **••• → Google Drive'a yedekle**'ye bas. Drive'ında **Sera Hasat Takip Yedekleri** klasörü oluşur, yedekler oraya gider.

## Köprüyü daha önce kurduysan: Drive yedeği için kodu güncelle

Köprüyü Drive yedeğinden önce kurduysan Google'daki kod eski kalmıştır. Uygulama bunu **"Drive yedeği için köprü kodunu güncelle"** diye haber verir. Bir kere şunu yap:

1. Uygulamada **••• → Ayarlar → E-fatura ve ikinci alıcı → Köprü kodunu kopyala**'ya bas.
2. script.google.com'da **Sera köprü** projesini aç. Eski kodun hepsini sil, yenisini yapıştır, **Kaydet**'e bas.
3. **Dağıt → Dağıtımları yönet**'e gir. Kalem simgesine bas. **Sürüm** kısmında **Yeni sürüm**'ü seç, **Dağıt** de.
4. Google Drive için izin ister. 4. adımdaki gibi izin ver.

Adres değişmez, uygulamada başka bir şey yapman gerekmez.

---

## Bir şey ters giderse

| Uygulamada yazan | Ne yapmalısın |
|---|---|
| **Köprü anahtarı tutmuyor** | Köprüyü iki telefonda kullanıyorsan, kodu kopyaladığın telefonda **Ayarlar → Köprü anahtarı** kutusundaki anahtarı bu telefona da aynen yaz. Tek telefonsa kod eksik yapıştırılmış ya da eski kod kalmış olabilir. Uygulamada **Köprü kodunu kopyala**'ya yeniden bas. Google'daki kodu silip yenisini yapıştır, kaydet. Sonra aşağıdaki "Kodu değiştirdim" adımlarını yap. |
| **Köprü beklenen cevabı vermedi** | 3. adımda **Erişimi olan kullanıcılar: Herkes** seçilmemiş. Google'da **Dağıt → Yeni dağıtım** yap, bu sefer "Herkes"i seç, çıkan **yeni adresi** uygulamaya yapıştır. |
| **Drive yedeği için köprü kodunu güncelle** | Google'daki kod eski. Yukarıdaki "Drive yedeği için kodu güncelle" adımlarını yap. |
| **Gmail köprüsüne ulaşılamadı** | İnternetin var mı bak. Uygulamadaki adresin tamamı yapıştırılmış mı, sonu `/exec` ile bitiyor mu kontrol et. |
| **Gmail kontrol edildi · yeni fatura yok** ama fatura gelmişti | **Ayarlar**'da halcinin vergi numarası doğru mu bak. "Faturayı gönderen e-posta adresi" ya da "Konuda geçen kelime" yazdıysan bunlar doğru mu bak. Fatura 14 günden eskiyse "Kaç gün geriye" kutusuna daha büyük bir sayı yaz. |

**Kodu değiştirdim, Google'da nasıl güncellerim?**
Google'da **Dağıt → Dağıtımları yönet**'e gir. Kalem simgesine bas. **Sürüm** kısmında **Yeni sürüm**'ü seç, **Dağıt** de. Böylece adres değişmez, uygulamada bir şey yapman gerekmez.

**Köprü kodunun yeni sürümü var, güncellemem gerekir mi?**
Hayır. Kurduğun köprü olduğu gibi çalışmaya devam eder, uygulama güncellense de silinmez. Yeni kod yalnızca şunu ekler: Gmail'de son günlerde 50'den fazla XML'li e-posta varsa hepsini okur (eski kod en yeni 50 e-postaya bakar). İstersen **Köprü kodunu kopyala**'ya basıp yukarıdaki "Kodu değiştirdim" adımlarıyla güncelleyebilirsin. Anahtar aynı kalır, adres değişmez.

**Köprüyü iki telefonda kullanabilir miyim?**
Evet. İkinci telefonda Ayarlar'a aynı köprü adresini ve **Köprü anahtarı**'nı aynen yaz. İkinci telefonda **Köprü kodunu kopyala**'ya basıp Google'a yapıştırma; yoksa ilk telefonun anahtarı tutmaz.

**Köprüyü kapatmak istiyorum.**
script.google.com'a gir, **Sera köprü** projesini sil. Uygulamada **Ayarlar → Gmail köprüsü adresi** kutusunu boşalt, kaydet.

## Sık sorulanlar

**Bunun için para ödemem gerekiyor mu?**
Hayır. Google'ın bu hizmeti normal Gmail hesaplarında ücretsiz.

**Claude kullanmam gerekiyor mu?**
Hayır. Köprü tam da Claude olmadan çalışsın diye yapıldı. (Uygulamayı Claude içinde açıyorsan köprüye gerek yok, Gmail'e Claude üzerinden bağlanır.)

**Halcinin olmayan faturalar da tabloya girer mi?**
Hayır. Sadece vergi numarası Ayarlar'daki halcininkiyle aynı olan faturalar hasat tablosuna girer. İkinci alıcı yazdıysan onunkiler kendi ayrı sayfasına gider. Diğer faturalara dokunulmaz.

**Kayıtlarım nerede duruyor?**
Uygulamayı nerede açtıysan o cihazda. Köprü kuruluysa her gün bir kopyası Google Drive'ındaki **Sera Hasat Takip Yedekleri** klasörüne de gider. Telefon değişirse ya da kayıtlar silinirse oradaki en son dosyayı indirip **••• → Yedekten geri yükle** ile geri getirirsin.

**Telefon değiştirirsem köprüyü yeniden kurmam gerekir mi?**
Google tarafını hayır. Yedeğini yeni telefonda yüklersen köprü adresi ve anahtarı da gelir.

---

[← Ana sayfaya dön](README.md)
