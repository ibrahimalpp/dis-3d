# 3D diş modeli görüntüleyici

Tarayıcıda çalışan küçük bir demo: https://ibrahimalpp.github.io/dis-3d/

- Modeli döndürme ve yakınlaştırma
- Dişe dokununca FDI numarası ve adı
- İki nokta arası ölçüm (mm)
- Üç yönde kesit
- Kendi STL dosyanı açma (dosya tarayıcıdan çıkmaz)

JavaScript ve [Three.js](https://threejs.org) ile, Claude Code kullanılarak geliştirildi.

Örnek çene gerçek hasta taraması değildir. Her diş bir uzaklık fonksiyonuyla tarif edilir, "surface nets" yöntemiyle üçgen yüzeye çevrilir (`kaynak/model.js`). STL dosyasında birim yazmadığı için ölçüler mm kabul edilir. Tedavi kararı için kullanılmaz.

## Derleme

```
npm install
npm run build
npm run model
```
