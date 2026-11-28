# مسار | Masar Reader

مسار أداة عربية مجانية ومفتوحة المصدر تساعد المكفوفين ومستخدمي قارئات الشاشة على قراءة المذكرات والنصوص الطويلة في المتصفح. حوّل النص الملصق أو ملف TXT أو Markdown إلى صفحات وعناوين HTML حقيقية، ثم تنقّل باستخدام قائمة العناوين أو روتور VoiceOver.

## جرّب الأداة

- نزّل ملف `index.html` وحده وافتحه في متصفح حديث. لا يحتاج إلى تثبيت أو اتصال بالإنترنت.
- اختر «جرّب درسًا قصيرًا» للبدء. لقراءة نص خاص بك، الصقه في خانة النص أو اختر ملفًا نصيًا بترميز UTF-8، ثم اضغط «افتح في القارئ».
- استعمل القوائم للانتقال إلى عنوان أو صفحة. على الآيفون، اختر Headings في روتور VoiceOver، ثم اسحب إلى الأعلى أو الأسفل. على الماك، يمكن فتح روتور الويب بـ VoiceOver + U واختيار Headings.
- نزّل نسخة HTML مستقلة فيها فهرس وعناوين، قابلة للاستخدام من دون JavaScript. تحتوي النسخة على النص الذي فتحته، فتعامَل معها كأصل النص عند مشاركتها.
- إذا اخترت الحفظ، يستأنف مسار آخر نص محفوظ وموضعه عند استخدام أدوات التنقّل داخل القارئ. لا يلتقط حركة روتور VoiceOver نفسها. إن منع المتصفح الحفظ في ملفات HTML المحلية، تبقى القراءة والتنزيل متاحين. يعمل الحفظ على المتصفحات التي تسمح بالتخزين المحلي.

### ضع عناوين أو فواصل صفحات

    [[صفحة ١]]
    # المعرفة والرأي

    فقرة من النص.

    ## سؤال للمراجعة

    فقرة ثانية.

    [[صفحة ٢]]
    # الشكّ

    فقرة من الصفحة التالية.

يدعم مسار عناوين Markdown ذات علامة الشباك، وعلامات الصفحات مثل `[[صفحة ١]]` أو `[[page 1]]`، وفواصل الصفحات النصية. إذا لم تضف فاصلًا فسيعرض النص على صفحة واحدة. لا يخمّن العناوين ولا يستخرج النص من PDF أو Word، ولا يحوّل Markdown كاملًا إلى HTML. النصوص لا تُرفع إلى خادم. الحد الأقصى للاستيراد ميغابايت واحد، ويعرض القارئ حتى عشرة آلاف سطر فاصل في النص الملصق أو المستورد.

## English overview

Masar is an offline, Arabic-first structured text reader. Open the bundled `index.html` directly in a browser. It imports UTF-8 plain text and a subset of Markdown, uses real headings and native controls, and exports a stand-alone chapter-indexed HTML file. It supports Arabic, English, and French document language settings. There is no server or account. Saving one text and its last explicitly selected location is optional and device-local.

### Development

Use Node.js 22 or later. No npm packages are required.

- `npm test` runs parsing tests.
- `npm run build` bundles the app into the portable `index.html`.
- `npm run check` checks that the committed HTML matches the sources.
- To publish on GitHub Pages, choose **Deploy from a branch**, then `main` and `/ (root)` in the repository’s Pages settings. The app also works without Pages.

### Accessibility checks to repeat before releases

1. With Safari and VoiceOver, load the sample and navigate by heading. Confirm that page headings and content headings are distinct and in order.
2. In Reader navigation, choose a page and activate the page button. Repeat for a heading. Expect focus at the actual heading. Verify that previous and next do not go beyond the document.
3. Use only the keyboard to open the reader, reach all controls, and return to the navigation area from a page. Test a narrow viewport and browser zoom.
4. Export and open the HTML in Safari. Follow an index link and read headings and paragraphs with VoiceOver. Try Arabic mixed with English terms.
5. Test on physical Apple devices. Browser automation can verify semantics, focus, and the document order, but does not replace testing spoken behavior with VoiceOver.

MIT licensed. Issues and accessibility feedback are welcome. When reporting a reading problem, include the platform, browser, and screen reader, without attaching private text.
