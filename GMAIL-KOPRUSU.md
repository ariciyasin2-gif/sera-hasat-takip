# Gmail köprüsü: faturalar Gmail'den kendiliğinden gelsin

Bu sayfa, kod bilmeyen birinin de kurabilmesi için yazıldı. Adımları sırayla yap, hepsi bu kadar.

## Bu ne işe yarar?

Halci sana e-faturayı e-postayla gönderiyor. Normalde o faturadaki kiloyu, fiyatı ve kesintileri uygulamaya **elle** yazman gerekir.

Gmail köprüsünü kurarsan:

- Uygulama Gmail'ine kendisi bakar.
- Halciden yeni fatura geldiyse onu okur, **hasat tablosuna kendisi ekler**.
- Faturadaki kesintileri (komisyon, KDV, stopaj…) **tek tek kontrol eder**, yanlış varsa uyarır.
- Aynı faturayı iki kere eklemez.

Senin yapman gereken tek şey uygulamayı açmak.

## "Köprü" ne demek? Güvenli mi?

Uygulama senin Gmail'ine kendi başına giremez. Bunun için senin Google hesabında çalışan küçük bir yardımcı kod gerekiyor. Bu koda "köprü" diyoruz: bir ucu Gmail'in, bir ucu uygulama.

- Kodu sen kendi hesabına koyarsın. Başka bir firmaya, başka bir sunucuya gitmez.
- Kod **sadece XML ekli e-postaların eklerini okur**. E-posta silmez, göndermez, değiştirmez.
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

Google, kodun Gmail'ini okumasına izin vermeni ister.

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

---

## Bir şey ters giderse

| Uygulamada yazan | Ne yapmalısın |
|---|---|
| **Köprü anahtarı tutmuyor** | Kod eksik yapıştırılmış ya da eski kod kalmış. Uygulamada **Köprü kodunu kopyala**'ya yeniden bas. Google'daki kodu silip yenisini yapıştır, kaydet. Sonra aşağıdaki "Kodu değiştirdim" adımlarını yap. |
| **Köprü cevap vermedi** | 3. adımda **Erişimi olan kullanıcılar: Herkes** seçilmemiş. Google'da **Dağıt → Yeni dağıtım** yap, bu sefer "Herkes"i seç, çıkan **yeni adresi** uygulamaya yapıştır. |
| **Gmail köprüsüne ulaşılamadı** | İnternetin var mı bak. Uygulamadaki adresin tamamı yapıştırılmış mı, sonu `/exec` ile bitiyor mu kontrol et. |
| **Gmail kontrol edildi · yeni fatura yok** ama fatura gelmişti | **Ayarlar**'da halcinin vergi numarası doğru mu bak. "Faturayı gönderen e-posta adresi" ya da "Konuda geçen kelime" yazdıysan bunlar doğru mu bak. Fatura 14 günden eskiyse "Kaç gün geriye" kutusuna daha büyük bir sayı yaz. |

**Kodu değiştirdim, Google'da nasıl güncellerim?**
Google'da **Dağıt → Dağıtımları yönet**'e gir. Kalem simgesine bas. **Sürüm** kısmında **Yeni sürüm**'ü seç, **Dağıt** de. Böylece adres değişmez, uygulamada bir şey yapman gerekmez.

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
Uygulamayı nerede açtıysan o cihazda. Kaybolmasın diye ara ara **••• → Telefona yedek al** ile yedek al.

**Telefon değiştirirsem köprüyü yeniden kurmam gerekir mi?**
Google tarafını hayır. Yedeğini yeni telefonda yüklersen köprü adresi ve anahtarı da gelir.

---

[← Ana sayfaya dön](README.md)
