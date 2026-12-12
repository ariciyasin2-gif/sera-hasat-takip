# Yenilikler

## Aralık 2026 · Yazdıkların kaybolmaz, silmeden önce sorar

- **Formda yazdıkların artık silinmiyor.** Hasat girerken uygulama arkada Gmail'e bakar ya da yedek alırsa sayfa yenileniyordu. Klavyeyi kapatınca yarım kalan formdaki kg ve fiyat siliniyordu. Artık yerinde kalıyor.
- **Silmeden önce soruyor.** Kayıt ayrıntısındaki ve düzeltme formundaki **Sil** düğmesi artık önce "silinsin mi?" diye soruyor. Yanlışlıkla silinen bir kayıt olursa yine **••• → Silinen kayıtlar**'dan geri getirebilirsin.

## Aralık 2026 · Google Drive'a otomatik yedek

Gmail köprüsü kuruluysa uygulama artık **her gün kayıtlarının bir yedeğini Google Drive'ına** koyuyor. Haftada bir de Excel tablosu koyuyor. Yedekler Drive'ında **Sera Hasat Takip Yedekleri** klasöründe durur.

- Telefon değişirse, bozulursa ya da tarayıcı verileri silinirse kayıtların kaybolmaz: Drive'daki en son dosyayı indirip **••• → Yedekten geri yükle** dersin.
- Hemen yedek almak için **••• → Google Drive'a yedekle**.
- Köprü Drive'da sadece bu klasöre yeni dosya ekler, hiçbir dosyayı silmez, değiştirmez.

**Köprüyü daha önce kurduysan** Google'daki kodu bir kere güncellemen gerekiyor. Uygulama bunu kendisi söyler. Adımlar [Gmail köprüsü sayfasında](GMAIL-KOPRUSU.md#köprüyü-daha-önce-kurduysan-drive-yedeği-için-kodu-güncelle).

## Aralık 2026 · Alışılmadık kesinti uyarısı

Uygulama artık her yeni faturayı aynı alıcının **önceki faturalarıyla** da karşılaştırıyor. Şunlardan biri olursa Hasat sayfasının üstünde o faturanın numarasıyla uyarı çıkar:

- **Yeni bir kesinti:** Önceki faturalarda hiç olmayan bir kesinti (örneğin birden ortaya çıkan bir Bağ-Kur kesintisi).
- **Farklı bir tutar:** Bir kesinti her zamankinden farklı. Örneğin komisyon hep %8 iken daha fazla kesilmiş ya da kap başına hep aynı tutar alınan bir masraf bu sefer fazla yazılmış. Uyarı kaç lira fazla ya da eksik olduğunu da söyler.

Bu kontrol hem halcinin faturalarında hem ikinci alıcının faturalarında çalışır. Karşılaştırma için en az 3 eski fatura gerekir. Uyarıyı gördükten sonra **Tamam**'a basınca kapanır. Faturaya dokunmaz, sadece haber verir.

## Aralık 2026 · Gmail köprüsü: faturalar Claude olmadan gelsin

Halcinin e-postayla gönderdiği e-faturaları artık uygulama **kendisi** okuyup hasat tablosuna ekleyebiliyor. Bunun için Claude kullanmana gerek yok.

### Ne değişti?

- **Gmail köprüsü eklendi.** Kendi Google hesabına bir kere küçük bir kod koyuyorsun. Kodu yazmana gerek yok: uygulamada **Ayarlar → Köprü kodunu kopyala** düğmesi hazır veriyor.
- Köprü kurulunca uygulama **her açıldığında Gmail'e bakar**. Halciden yeni fatura geldiyse:
  - hasat tablosuna ekler,
  - komisyon, KDV, stopaj gibi kesintileri tek tek kontrol eder, yanlış varsa uyarır,
  - aynı faturayı iki kere eklemez.
- Uygulama açık kaldıkça arada bir (en sık 30 dakikada bir) yeniden bakar. Beklemek istemezsen **Gmail'den kontrol et** düğmesine basarsın.
- İkinci alıcının (örneğin kooperatif) faturaları kendi ayrı sayfasına gider, hasat hesabına karışmaz.

### Güvenli mi?

- Kod **senin** Google hesabında çalışır, başka bir yere gitmez.
- Sadece XML ekli e-postaların eklerini okur. E-posta silmez, göndermez, değiştirmez.
- İçinde sana özel gizli bir anahtar var. Anahtarı bilmeyen bir şey alamaz.
- İstemezsen projeyi silersin, köprü kapanır.

### Nasıl kurarım?

Kod bilmeyen birinin de yapabileceği şekilde, resimli adım adım anlattık (yaklaşık 10 dakika):

👉 **[Gmail köprüsü kurulum tarifi](https://github.com/ariciyasin2-gif/sera-hasat-takip/blob/main/GMAIL-KOPRUSU.md)**

### Uygulamayı güncellemek için

Uygulamayı bu sitedeki adresten açıyorsan bir şey yapmana gerek yok: internete bağlıyken uygulamayı kapatıp yeniden aç, yeni hali gelir.

👉 **[Uygulamayı aç](https://ariciyasin2-gif.github.io/sera-hasat-takip/)**
