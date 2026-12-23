# Yenilikler

## Aralık 2026 · Sürüm 26.2

- Hasat miktarı (kg) yazarken de binlik nokta kendiliğinden çıkar: 1250 yazınca 1.250 görünür. Küsurat için virgül kullanılır.
- Virgülden sonra ikiden fazla hane yazılırsa uygulama kaydetmeden uyarır.
- Kayıtların biçimi ve köprü kodu değişmedi.

## Aralık 2026 · Sürüm 26.1

- Tutar yazarken binlik nokta kendiliğinden çıkar: 10000 yazınca 10.000 görünür. Masraf, tahsilat ve ikinci alıcının ödemesinde çalışır.
- Kuruş için virgül kullanılır. İki haneden uzun kuruş yazılırsa uygulama kaydetmeden uyarır.
- Kayıtların biçimi ve köprü kodu değişmedi.

## Aralık 2026 · Sürüm 26

**Kayıt güvenliği**

- Yarım yazılmış form silinmez: başka bir düğmeye basmak, çek tahsil etmek, kasa kaydetmek ya da sekme değiştirmek yazılanları götürmez.
- Art arda geri yükleme önceki günlerin yedeklerini, en dolu yedeği ve son güvenlik kopyasını silmez (yine en çok 5 yedek tutulur, yedeğin biçimi aynıdır).
- Yedekler telefonun deposunu doldurursa yeni kayıt engellenmez; en eski günlük yedek bırakılır, en az bir yedek hep kalır. Başarısız bir geri yükleme eski yedekleri eksiltmez.
- Eksik ya da bozuk bir kayıt sayfayı boş bırakmaz. Ana kayıt okunamazsa yedekle uygulamanın içinden açılır; okunamayan kayıt da ayrıca saklanır.
- İlk kurulum ekranında "Yedek dosyasından yükle" var; telefonda otomatik yedek duruyorsa gösterilir.
- Uygulama, tarihi eksik ikinci alıcı faturası içeren kendi yedeğini geri çevirmez.
- İki sekme aynı anda yazarsa, bir sekmede kaldırılan sezona diğerinde kayıt girilirse ya da form açıkken kayıt başka yerden değişirse kayıtlar kaybolmasın ve çift yazılmasın diye sekmeler birbirinin yazdığını denetler.
- Yedek dosyası bağlantıyla indirildiyse "yedek alındı" denmeden önce dosyanın indiği sorulur.
- Sunucu geçici hata verirse uygulama telefondaki kopyayla açılır.

**Hesaplar**

- İkinci alıcının iade faturası kazanca eklenmez. Ada ya da vergi numarasına uymadığı için hesaba katılmayan ödeme varsa yazar.
- Çok satırlı faturada aynı kasalar iki hasada birden yazılmaz. Sezonu yazılmamış eski fatura her yeni sezonun borcuna eklenmez.
- "0.500" yarım okunur (eskiden 500). Excel'de "12,5" gibi miktarlar dosyayı bozmaz.
- Hızlı "Geri al", faturası başka hasada bağlanmış hasadı ikinci kez saydırmaz.

**Görünüm**

- Hasat sayfası: rakamlar, "+ Hasat ekle" ve "+ Kasa" düğmeleri en üstte; yaklaşan çekler tek kutuda; form kısaldı.
- Haftalık hasat grafiği, geçen sezonla aynı güne kadar kıyas, masraf çıkınca kalan para ve 1 kg'ın masrafı.
- Kayıtlar ay ay gruplanır, ayın toplamı başlıkta yazar, ilk 30 kayıt gösterilir.
- Hata mesajı ilgili kutunun altında çıkar. Menü bölümlere ayrıldı. Eski telefonlarda renkler kaybolmaz. Klavye ve ekran okuyucu desteği iyileşti.

Kayıtların biçimi değişmedi, eski kayıtlar değiştirilmez. Köprü kodu ve köprü ayarları değişmedi.

## Aralık 2026 · Sürüm 25.7

- Menü (•••) → "Kayıtlarımı kontrol et": çift yazılmış olabilecek hasat, 10 günü geçip faturası gelmeyen hasat, tabloya bağlanmamış fatura, kiloya uymayan kasa, olağandışı fiyat, fazla dar ürün adı, çift tahsilat ve masraf tek listede gösterilir. Sadece bakar, hiçbir kaydı değiştirmez.
- Yedek tek düğmeyle WhatsApp'a ya da Dosyalar'a gönderilir. Android'de dosya .txt olarak paylaşılır; "Yedekten geri yükle" ikisini de açar.
- Yedeği hiç olmayan ya da üç haftadır yenilemeyen kişi daha açık uyarılır; Drive yedeği durduysa yazar.
- Köprü kodu değişmedi.

## Aralık 2026 · Sürüm 25.6

- Aynı mal iki kez yazılmaz: Fatura elle girilmiş bir hasada benziyorsa (kilosu %10'a kadar farklı, faturası geç gelmiş, "Kime gitti" başka ya da sezonu kapanmış) kendiliğinden eklenmez; sayfanın başında "Bu, elle girdiğin hasat mı?" diye sorulur.
- İki üç günün hasadı tek faturada gelir ve toplam kilo biraz farklıysa o da sorulur; kilo ve net hasatlara paylaştırılır.
- Faturası önce gelmiş bir hasat sonradan elle yazılırsa uygulama uyarır.
- "Kime gitti" kutusu son yazılan ismi tekrarlamaz, Ayarlar'daki halciyle gelir.
- "Tabloda yok" uyarısının her zaman çözüm düğmesi var; silinmiş hasat da oradan geri getirilir.
- İade faturası hasada ve hesaplara girmez, fatura kartında haber verilir.
- Fatura çoğalınca Hasat sayfası yavaşlamaz. İnternet çok zayıfsa uygulama 4 saniye sonra telefondaki kopyayla açılır.
- Eski kayıtlar değiştirilmez. Köprü kodu değişmedi.

## Aralık 2026 · Sürüm 25.4

- Kasa ağırlığı herkesin kendisine göre: Tahmin, kasa başına kiloyu kendi kayıtlarından bulur (10, 20, 30 kg kasa fark etmez). Açık sezonda henüz kasa bilgisi yoksa önceki sezonlara bakılır.
- Tahmin ayarı penceresine "Bir kasa kaç kg?" kutusu eklendi. Faturası henüz gelmemiş yeni kullanıcı da fiyatı ve kasa kilosunu yazarak tahmini görebilir; fatura yoksa kesinti Ayarlar'daki orandan alınır.
- Faturadaki "Toplam Kap" sınırı sabit 40 kg değil: kasa ortalamasının iki katı daha büyükse o kullanılır. 50 kg'lık çuvalla çalışanda faturadaki gerçek çuval sayısı da kontrol edilir.
- Yenilikler, Menü (•••) → Yenilikler'den okunur.
- Kasa kendiliğinden bağlanmadan önce kilo kontrol edilir: faturadaki kilo, kasaların kendi ortalamanla taşıyacağının yarısından az ya da iki katından fazlaysa bağlanmaz; "Faturaya bağla" ile sen seçersin.
- Köprü kodu değişmedi.

## Aralık 2026 · Sürüm 25.3

- Tahmini para (deneysel): Faturası gelmemiş kasaların altında "Tahmini: 63 kasa ≈ 632 kg ≈ ₺44.057" gibi bir satır çıkar. Kasa başına kg kendi kayıtlarından, fiyat ve kesinti son faturadan alınır. Fiyatı satırın yanındaki düğmeden değiştirebilirsin; bu fiyat sadece o telefonda durur. Tahmin hiçbir hesaba, toplama, Excel'e ya da yedeğe girmez.
- Açıklamalar ⓘ düğmesinde: Kartların ve sayfaların tepesindeki açıklama yazıları başlığın yanındaki ⓘ'ye taşındı; basınca açılır. Bir bölümde hiç kayıt yoksa açıklama açık gelir. Kalan borç, son fatura gibi rakamlar hep görünür.
- Köprü kodu değişmedi.

## Aralık 2026 · Sürüm 25.2

- Kasa, faturası geldikten sonra girilirse de kendiliğinden bağlanır: 1-7 gün sonraki, henüz kasa bağlanmamış tek bir uygun fatura varsa ona bağlanır. Birden çok aday varsa bağlanmaz, "Faturaya bağla" ile seçilir.
- Faturadan eklenen hasat, kasası sonradan bağlansa da kasanın götürüldüğü günü alır (fatura günü yerine). "Bu fatura değil" deyince eski haline döner.
- "Hangi faturanın kasası?" listesinde her faturaya kaç kasanın zaten bağlı olduğu yazar.
- Köprü kodu değişmedi.

## Aralık 2026 · Sürüm 25.1

- Giden kasa faturaya bağlanamıyordu: ADL faturalarında "Toplam Kap" çoğu zaman 1 yazıyor (920 kg için bile). Uygulama bunu kasa sayısı sanıp "90 kasa, 1 kaptan fazla" diye bağlamayı reddediyordu. Artık kasa başına 40 kg'dan fazla düşen kap sayısı yok sayılıyor; kasa hem kendiliğinden hem "Faturaya bağla" ile bağlanıyor.
- Köprü kodu değişmedi.

## Aralık 2026 · Sürüm 25 (kararlı)

Gmail ve Drive köprüsü V24 ile aynı. Mevcut adres ve anahtar korunur. Yeniden kurulum gerekmez. Bu güncelleme eski kayıtları topluca değiştirmez.

- Depolama alanı dolduğunda uygulama başarısız kaydı bildirir ve formdaki bilgileri korur.
- Yedek yüklemeden önce geçersiz tarihleri, tekrarlanan kayıt kimliklerini ve bozuk fatura satırlarını denetler.
- Hasat düzenlerken kilo ve fiyat aynı kaldığında kayıtlı net tutarı gösterir. Fatura kontrolü eski hasatlara yeni sera ve dönüm ayarlarını yazmaz.
- Tahsilat ekranı kuruş farklarını da gösterir. Masraf kategorilerinde eski yedeklerden gelen tutarlar doğru toplanır.
- Aynı fatura numarasını kullanan farklı vergi numaralı alıcıların kasa sayıları ayrı hesaplanır.
- Excel, birden çok ürün içeren faturalarda hasat ekranıyla aynı net payı kullanır. Diğer alıcı sayfalarında kayıtlı sezonu gösterir.
- Çevrimdışı kullanım için yalnızca uygulama dosyaları önbelleğe alınır.

## Aralık 2026 · Sürüm 24 (kararlı)

Bu sürüm kararlı sürümdür: uygulamanın tamamı baştan sona yeniden incelendi, bütün testler ve iki telefonla deneme geçti.

- Gmail köprüsü değişmedi; kod, adres ve anahtar aynen kalır. Yeniden kurulum gerekmez.
- Tahsilat sayfasındaki halci hesabında, faturaların toplamı ile hasat tablosu arasındaki fark artık rakamıyla yazıyor: faturalardaki başka ürünün (ör. salatalık) payı ve faturası henüz gelmemiş hasatlar ayrı satırlarda.
- Kapalı bir sezonda alınmış yedeğe dönülünce uygulama güncel sezonda açılıyor.
- Sezonlar listesinde görüntülenen sezon "Görüntülenen", açık sezon "Açık" diye ayrı işaretleniyor.
- Çok eski kayıtlarda telefona kayıt yapılamadığında uygulama bozulmuyor.

## Aralık 2026 · Sürüm 23

- Gmail köprüsü bu güncellemeyle değişmez; kod, adres ve anahtar aynen kalır. Köprüyü Google'da yeniden dağıtıp yeni adres aldıysan, eski anahtarla kaydedebilirsin.
- Claude içinde iki telefon arasında eşitleme yeniden çalışıyor; kayıtlar "Diğer cihaz kaydediyor" diye takılı kalmıyor.
- Bozuk ya da eksik bir yedek dosyası yüklenmiyor; kayıtların aynen duruyor.
- Telefona kayıt yapılamazsa ekranda kaydedilmiş gibi görünmüyor; form açık kalıyor.
- Kapalı sezonun faturaları yeni sezona hasat eklemiyor. Hangi satırlarının eklendiği bilinmeyen eski faturalar kendiliğinden eklenmiyor, "Tabloya ekle" ile soruluyor.
- Elle düzelttiğin kasa ya da tarih, kasa faturadan ayrılınca eski haline dönmüyor.
- Farklı firmaların aynı numaralı faturaları artık karışmıyor; uyarılar ayrı kapatılıyor, doğru fatura açılıyor.
- 0 kg ya da 0 TL satırı olan faturalar da alınıyor. Eksik bilgi yüzünden eklenemeyen fatura varsa Ayarlar'daki Gmail satırında yazıyor ve sonraki kontrolde yeniden deneniyor.
- "Tümünü Excel'e aktar" bütün sezonları alıyor; her sayfada "Sezon" sütunu var.
- Ayarlar'da kesinti oranı yuvarlanmadan görünüyor (ör. 12,85).
- İki telefonda aynı anda yeni sezon başlatıldıysa Sezonlar'da uyarı çıkıyor; **Açık sezonları birleştir** ile önce yedek alınıp kayıtlar tek sezonda toplanıyor.
- Ana halciye giden kasa, başka vergi numaralı faturaya bağlanmıyor.

## Aralık 2026 · Sürüm 22

- Gmail köprü kodu, adresi ve anahtarı bu güncellemeyle değişmez. Yeniden kurulum gerekmez.
- Güvenli eşitleme yapılamazsa kayıtlar bu telefonda bekler.
- İkinci alıcının faturaları yüklenmeden tam yedek oluşturulmaz. Eksik işaretli yedekler geri yüklenmez.
- Yeni faturalarda net tutar hasatlara paylaştırılır. İkinci alıcıların hesapları ayrı tutulur. Kasa eşleştirme ve geri alma işlemleri düzeltildi.

## Aralık 2026 · Eski sezon, çekler, kasalar ve köprü için düzeltmeler

- Uygulama artık kapattığın eski sezonda açılmıyor; açılınca güncel sezona geçiyor. Eski sezona bakarken yeni kayıt girersen önce "Bu eski sezona eklensin mi?" diye soruyor.
- Eski sezonda alınmış, vadesi yaklaşan çeklerin uyarısı yeni sezona geçince kaybolmuyor. Çekin hangi sezondan olduğu da yazıyor.
- Bir fatura birden çok hasat gününe bağlandıysa faturanın gerçek neti o hasatlara paylaştırılıyor.
- "Geri al"a basarken başka telefondan güncelleme gelse bile silinen kayıt geri geliyor, kaybolmuyor.
- Uygulama hangi kasanın hangi faturaya ait olduğundan emin değilse artık kendisi bağlamıyor. Kasanın yanında **Faturaya bağla** çıkıyor, faturayı sen seçiyorsun.
- Faturalı bir hasadı silersen, silinen kayıtlar listesi dolsa bile o hasat faturadan yeniden eklenmiyor.
- Eski bir yedek dosyasını yükledikten sonra Drive yedeği durmuyor.
- İki telefonda aynı ayar farklı değiştirildiyse uygulama hangisinin kalacağını soruyor; yedek tarihleri gibi uygulamanın kendi tuttuğu bilgiler kendiliğinden birleşiyor.
- Silinen kaydı geri getirirken kayıt yapılamazsa ekranda da geri getirilmiş görünmüyor.
- Vergi numarası olmayan eski faturalarla, aynı numaralı başka bir firmanın faturası karışmıyor. İkinci alıcının faturası halcinin faturasıyla da karışmıyor.
- Uygulama günlerce açık kalsa bile her gün yedek alınıyor.
- **Gmail köprüsü:** Kurduğun köprü olduğu gibi çalışıyor, güncellemeyle silinmiyor, adresi ve anahtarı değişmiyor. Ayarlar'da artık **Köprü anahtarı** görünüyor; köprüyü ikinci telefonda kullanmak için anahtarı oraya da yazabilirsin. Kutuyu boş bırakırsan anahtar silinmiyor. Yeni köprü kodu son günlerde 50'den fazla e-posta olsa da hepsini okuyor. Kodu güncellemek zorunda değilsin.
- Claude içinde açılan uygulamada iki cihaz aynı anda kaydederse ikisinin kaydı da kalıyor.

## Aralık 2026 · İki telefonda aynı kayıt değişirse sadece o kayıt soruluyor

- Aynı kaydı iki telefonda farklı değiştirirsen uygulama artık sadece o kaydı soruyor: "Bu telefondaki" mi, "Buluttaki" mi kalsın. Diğer bütün kayıtlar, bu arada girdiklerin dahil, kendiliğinden birleşiyor ve kaybolmuyor.
- Seçim yapmadan önce iki tarafın hali de yedekleniyor. "Sonra karar ver" dersen kayıtların telefonda kalıyor; hazır olduğunda üstteki "Seç" düğmesine bas.
- Yedekten ya da dosyadan art arda iki kez geri yüklersen, her seferindeki "önceki hal" ayrı yedek olarak kalıyor; ilki silinmiyor.
- Bulut kullanmadan aynı telefonda uygulama iki sekmede açıksa, birinde girilen kayıt diğerinde girilince silinmiyor; iki sekmenin kayıtları birleşiyor.
- Dosyadan geri yüklerken farklı firmaların aynı numaralı ikinci alıcı faturaları ayrı tutuluyor.

## Aralık 2026 · Ortalama fiyat doğru gösteriliyor

- "Diğer özetler"deki **Ortalama fiyat** artık sadece fiyatı belli satışlardan hesaplanıyor. Örneğin 100 kg'ı 20 TL'den sattıysan ve 100 kg'ın fiyatı henüz belli değilse, ortalama 10 TL değil 20 TL görünür.
- Fiyatı henüz girilmemiş kilo, ortalamanın altında ayrıca yazıyor ("100 kg fiyat bekliyor"). Fiyatı girilince o kilo da ortalamaya kendiliğinden katılır.

## Aralık 2026 · Yedekler, faturalar ve çekler için düzeltmeler

- Sadece giden kasa ya da ikinci alıcı kaydı olan telefonlar da artık her gün yedekleniyor.
- Uygulama güncellenirken aynı sitedeki başka uygulamaların telefondaki dosyalarına dokunulmuyor.
- Farklı firmaların aynı numaralı faturaları artık ayrı sayılıyor; biri "zaten var" diye atlanmıyor.
- Gmail'den boş ya da okunamayan yanıt gelirse o e-posta atlanmıyor, sonraki kontrollerde yeniden okunuyor.
- Yeni sezon, ancak güvenlik yedeği alınıp kontrol edildikten sonra açılıyor; yedek alınamazsa hiçbir şey değişmiyor.
- Telefona yedek alırken indirmeyi iptal edersen "son yedek" tarihi değişmiyor.
- Tahsil edilmiş bir çeki yeniden "Bekliyor" ya da "Karşılıksız" yaparsan eski tahsil tarihi siliniyor; Excel ve CSV'de de yanlış tarih kalmıyor.

## Aralık 2026 · İki telefon, kapalı sezonlar ve yedekler daha güvenli

- Kapattığın sezonun hasatlarına artık yeni gelen faturalar dokunmuyor; eski sezonun fiyatı ve geliri değişmiyor.
- Faturadan gelen (birden çok fiyatlı) bir hasadın kilosunu ya da tarihini düzeltince net tutarı sıfırlanmıyor; faturadaki tutar ve fatura bağlantısı korunuyor.
- İki telefonda aynı anda kayıt girersen ikisinin kaydı da kalıyor; biri diğerinin üstüne yazmıyor. Aynı kaydı iki telefonda farklı değiştirdiysen uygulama birleştirmiyor, eşitlemeyi durdurup hangisini istediğini soruyor.
- Google Drive yedeği, bütün kayıtlar (ikinci alıcının faturaları dahil) yüklenmeden alınmıyor; göndermeden önce yedeğin eksiksiz olduğu kontrol ediliyor.
- Birden çok kayıt aynı anda eksilirse önce eski hal yedekleniyor; yedek alınıp doğrulanamazsa bulut güncellenmiyor, kayıtlar telefonda bekliyor.

## Aralık 2026 · Faturalar ve kayıtlar için düzeltmeler

- Bozuk ya da tarihsiz bir e-fatura gelirse artık atlanır; arkasından gelen faturaların tabloya girmesini durdurmaz.
- Eski bir sezona bakarken gelen fatura artık o eski sezona değil, açık (güncel) sezona yazılır.
- Faturadan gelen bir hasadı kendin sildiysen, uygulama onu bir daha kendiliğinden geri eklemez. Silinen kayıtlar menüsünden istediğin zaman geri getirebilirsin.
- Ayarları olmayan eski bir yedek yüklenince tutarlar "NaN" görünmüyor; kesinti oranı yoksa %12,8 kullanılır.
- Tahsilatı düzenlerken Çek / Nakit arasında geçip "Vazgeç" dersen kayıt artık değişmiyor.
- Başka bir telefondan silinmiş bir kaydı düzenleyip kaydedince uygulama donmuyor, uyarı veriyor.
- Brütü sıfır yazan faturada tutarlar bozuk görünmüyor.

## Aralık 2026 · Ekrana tam sığıyor

- Ana ekrana eklenen uygulamada sayfa artık sağa sola kaymıyor; uzun tutarlar ve çek satırları ekrandan taşmıyor. Kayıtların hiçbiri değişmedi, sadece görünüm düzeltildi.

## Aralık 2026 · Seni adınla selamlıyor

- Uygulamayı açınca Hasat sayfasının üstünde saate göre bir selam çıkıyor: "Günaydın", "İyi günler", "İyi akşamlar" ya da "İyi geceler".
- **••• → Ayarlar**'da en üstteki **Adın** kutusuna adını yazarsan selam adınla çıkar (örneğin "Günaydın, Hasan"). İsteğe bağlı; adın sadece senin telefonunda kalır.
- Selamın altında günün kısa özeti var: bugün ya da dün girdiğin hasat, faturası beklenen kasalar. Bekleyen bir şey yoksa "Bugün için bekleyen bir iş yok" yazar.

## Aralık 2026 · Kayıtların daha güvende, hesaplar daha doğru

Uygulamanın tamamı baştan sona gözden geçirildi. Düzeltilenler:

- **Telefonda otomatik yedek.** Uygulama artık her gün bu telefonda da bir yedek alıyor. Örnek verileri yüklemeden ya da bir yedek dosyasını yüklemeden önce şimdiki halin de saklanıyor. Yanlışlıkla üstüne yazarsan **••• → Otomatik yedekler**'den geri dönebilirsin.
- **Aynı hasat iki kez sayılmıyor.** Hasadı elle girip fiyatı tahmini yazdıysan ya da boş bıraktıysan, fatura gelince aynı hasat tabloya ikinci kez ekleniyordu. Artık kilosu aynıysa faturayla eşleşiyor; fiyatı ve net tutarı faturadakiyle güncelleniyor.
- **Yeni sezonda eski faturalar karışmıyor.** Yeni sezon başlatınca eski sezonun faturaları yeni sezonun halci hesabında "kalan borç" gibi görünüyordu. Düzeldi.
- **Faturası gelen hasatın tutarı faturaya göre.** Gmail köprüsüyle gelen faturada, eşleşen hasatın net tutarı artık faturadaki net tutar oluyor.
- **İkinci alıcının kasaları eşleşiyor.** Gmail köprüsüyle gelen ikinci alıcı faturaları, o alıcıya giden kasalarla artık eşleşiyor.
- **Vergi numarasını düzeltince faturalar geliyor.** Vergi numarasını yanlış yazıp sonra düzeltenlerin eski e-postalarına yeniden bakılıyor.
- **Ürün adı boş gelen faturada sayfa açılıyor**, eksik bilgili yedek dosyası yüklenirken uygulama takılmıyor, aynı telefonda iki sekmede açıkken biri diğerinin kaydını ezmiyor.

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
