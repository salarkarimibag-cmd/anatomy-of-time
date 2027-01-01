# منابع و مجوزها

فایل‌های `assets/models` نسخه‌ی اصلی و دست‌نخورده‌اند. سایت از نسخه‌ی داخل `public/models` استفاده می‌کند که با `npm run model:split` ساخته می‌شود. هر تغییری که بعداً روی مدل‌ها بدهیم، در ستون «تغییرات» نوشته می‌شود.

| فایل | مدل | سازنده | مجوز | تغییرات |
|---|---|---|---|---|
| `watch.glb` | [Reloj Foxil](https://sketchfab.com/3d-models/reloj-foxil-1e339c1702954544bc505984fdbc3941) | Roberto Domínguez | [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/) | به ۳۵ قطعه‌ی نام‌دار تقسیم شد، راستای مدل صاف شد، عقربه‌ها روی ۱۲ تنظیم شدند و سایه‌ی پخته‌شده از صفحه و قطعات داخلی برداشته شد؛ بافت نوشته‌های قاب پشت بزرگ و تیز شد؛ متریال شیشه‌ها و همه‌ی قطعه‌های فلزی در کد از نو ساخته شده؛ به چرم بند دانه اضافه شد (نقشه‌ی دانه را خودمان با `npm run model:leather` ساخته‌ایم) و نخ دوخت رنگ جدا گرفت؛ حکاکی نام روی سگک از لوگوی صفحه‌ی همین مدل تیزتر ساخته شد (`npm run model:engraving`)؛ هندسه و بافت‌ها برای وب فشرده شدند |

## فونت‌ها

همه با مجوز [SIL Open Font License 1.1](https://openfontlicense.org) منتشر شده‌اند که استفاده‌ی عمومی در وب را آزاد می‌گذارد. در `src/app/fonts.ts` تعریف شده‌اند و Next.js هنگام بیلد آن‌ها را از Google Fonts می‌گیرد و از خود سایت ارائه می‌کند.

| فونت | کاربرد | منبع |
|---|---|---|
| Gilda Display | عنوان انگلیسی | [etunni/gilda-display](https://github.com/etunni/gilda-display) |
| Jost | متن انگلیسی | [indestructible-type](https://github.com/indestructible-type) |
| Noto Naskh Arabic | عنوان فارسی | [notofonts/arabic](https://github.com/notofonts/arabic) |
| Estedad | متن فارسی | [aminabedi68/Estedad](https://github.com/aminabedi68/Estedad) |

## صدا

هیچ صدای ضبط‌شده‌ای در سایت نیست. همه‌ی صداها را خود مرورگر با کد می‌سازد (`src/lib/soundParts.ts`)، پس مجوز جداگانه‌ای لازم ندارند.

## برند

نام و نشان Fossil و Miyota روی مدل ساعت دیده می‌شود. این سایت یک پروژه‌ی مفهومی و غیررسمی است و هیچ ارتباطی با این شرکت‌ها ندارد. این جمله باید در خود سایت هم بیاید.
