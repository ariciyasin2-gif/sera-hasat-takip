# Yenilikler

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
