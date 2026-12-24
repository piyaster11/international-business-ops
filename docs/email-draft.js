/* International Business Ops — distributor outreach email drafts (EN + local language).
   Added 22 December 2026. Pure vanilla JS/CSS, no external dependencies.
   Adds "✉ EN" and "✉ TR/AR/RO/RU" pill buttons in each directory row's Email cell and opens
   an editable draft modal (language tabs, To / Subject / Body, Copy, Open in Email App, Close).
   Reads the page's own COMPANIES data from the inline script; never sends anything itself. */
(function () {
  "use strict";

  var MARKETS = {
    turkey:     { loc: "tr", code: "TR", name: { en: "Turkey", th: "ตุรกี" }, country: { en: "Türkiye", tr: "Türkiye" } },
    jordan:     { loc: "ar", code: "AR", name: { en: "Jordan", th: "จอร์แดน" }, country: { en: "Jordan", ar: "الأردن" } },
    romania:    { loc: "ro", code: "RO", name: { en: "Romania", th: "โรมาเนีย" }, country: { en: "Romania", ro: "România" } },
    kazakhstan: { loc: "ru", code: "RU", name: { en: "Kazakhstan", th: "คาซัคสถาน" }, country: { en: "Kazakhstan", ru: "Казахстане" } },
    china:      { loc: "zh", code: "ZH", name: { en: "China", th: "จีน" }, country: { en: "China", zh: "中国" } },
    japan:      { loc: "ja", code: "JA", name: { en: "Japan", th: "ญี่ปุ่น" }, country: { en: "Japan", ja: "日本" } },
    "south-korea": { loc: "ko", code: "KO", name: { en: "South Korea", th: "เกาหลีใต้" }, country: { en: "South Korea", ko: "대한민국" } },
    vietnam:    { loc: "vi", code: "VI", name: { en: "Vietnam", th: "เวียดนาม" }, country: { en: "Vietnam", vi: "Việt Nam" } },
    indonesia:  { loc: "id", code: "ID", name: { en: "Indonesia", th: "อินโดนีเซีย" }, country: { en: "Indonesia", id: "Indonesia" } },
    australia:  { loc: "en", code: "EN", name: { en: "Australia", th: "ออสเตรเลีย" }, country: { en: "Australia" } },
    "new-zealand": { loc: "en", code: "EN", name: { en: "New Zealand", th: "นิวซีแลนด์" }, country: { en: "New Zealand" } },
    usa:        { loc: "en", code: "EN", name: { en: "USA", th: "สหรัฐอเมริกา" }, country: { en: "the United States" } },
    canada:     { loc: "fr", code: "FR", name: { en: "Canada", th: "แคนาดา" }, country: { en: "Canada", fr: "Canada" } },
    uk:         { loc: "en", code: "EN", name: { en: "United Kingdom", th: "สหราชอาณาจักร" }, country: { en: "the United Kingdom" } },
    spain:      { loc: "es", code: "ES", name: { en: "Spain", th: "สเปน" }, country: { en: "Spain", es: "España" } },
    italy:      { loc: "it", code: "IT", name: { en: "Italy", th: "อิตาลี" }, country: { en: "Italy", it: "Italia" } },
    "saudi-arabia": { loc: "ar", code: "AR", name: { en: "Saudi Arabia", th: "ซาอุดีอาระเบีย" }, country: { en: "Saudi Arabia", ar: "المملكة العربية السعودية" } },
    brazil:     { loc: "pt", code: "PT", name: { en: "Brazil", th: "บราซิล" }, country: { en: "Brazil", pt: "Brasil" } }
  };
  function detectMarket() {
    var re = /\/(turkey|jordan|romania|kazakhstan|china|japan|south-korea|vietnam|indonesia|australia|new-zealand|usa|canada|saudi-arabia|spain|italy|uk|brazil)(?:\/|[?#]|$)/;
    var cands = [location.pathname, location.href];
    try { var bs = document.querySelector("base[href]"); if (bs) cands.push(bs.href); } catch (e) {}
    try { var me = document.querySelector('script[src*="email-draft.js"]'); if (me) cands.push(me.src); } catch (e) {}
    for (var i = 0; i < cands.length; i++) { var m = String(cands[i] || "").match(re); if (m) return m[1]; }
    return null;
  }
  var seg = detectMarket();
  if (!seg) return;
  var M = MARKETS[seg];
  var LOC = M.loc;

  /* ---------- read the page's COMPANIES array ---------- */
  function loadCompanies() {
    var scripts = document.scripts;
    for (var s = 0; s < scripts.length; s++) {
      var src = scripts[s].textContent || "";
      var st = src.search(/const\s+COMPANIES\s*=\s*\[/);
      if (st < 0) continue;
      var open = src.indexOf("[", st), depth = 0, q = null;
      for (var i = open; i < src.length; i++) {
        var ch = src[i];
        if (q) { if (ch === "\\") { i++; continue; } if (ch === q) q = null; continue; }
        if (ch === '"' || ch === "'" || ch === "\`") { q = ch; continue; }
        if (ch === "[" || ch === "{") depth++;
        else if (ch === "]" || ch === "}") { depth--; if (depth === 0) break; }
      }
      try { return (new Function("return (" + src.slice(open, i + 1) + ");"))(); } catch (e) { return []; }
    }
    return [];
  }
  var COMPANIES = loadCompanies();
  var BY_ID = {}, BY_NAME = {};
  COMPANIES.forEach(function (c) { BY_ID[c.id] = c; BY_NAME[norm(c.name)] = c; });

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim().toLowerCase(); }
  function en(x) { return x && typeof x === "object" ? (x.en || "") : (x == null ? "" : String(x)); }
  function uiLang() { return document.documentElement.lang === "th" ? "th" : "en"; }

  /* ---------- business focus, from the row's own category / role ---------- */
  var FOCUS = {
    horeca:    { en: "food-service and HoReCa distribution",
                 pt: "a distribuição food-service e HoReCa",
                 fr: "la distribution food-service et HoReCa",
                 tr: "yiyecek-içecek hizmetleri (HoReCa) dağıtımı",
                 ar: "التوزيع لقطاع الفنادق والمطاعم والمقاهي (HoReCa)",
                 ro: "distribuției pentru HoReCa și food-service",
                 ru: "дистрибуции для сегмента HoReCa",
                 zh: "餐饮及酒店餐饮（HoReCa）分销",
                 ja: "フードサービスおよびHoReCa向け流通",
                 ko: "푸드서비스 및 HoReCa 유통",
                 vi: "phân phối thực phẩm dịch vụ và HoReCa",
                 id: "distribusi food service dan HoReCa",
                 es: "la distribución food-service y HoReCa",
                 it: "la distribuzione food-service e HoReCa" },
    asian:     { en: "Asian and international specialty food distribution",
                 pt: "a distribuição de alimentos asiáticos e internacionais de especialidade",
                 fr: "la distribution de produits alimentaires asiatiques et internationaux de spécialité",
                 tr: "Asya ve uluslararası özel gıda ürünleri dağıtımı",
                 ar: "توزيع المنتجات الغذائية الآسيوية والعالمية المتخصصة",
                 ro: "distribuției de produse alimentare asiatice și internaționale de specialitate",
                 ru: "дистрибуции азиатских и других специализированных продуктов питания",
                 zh: "亚洲及国际特色食品分销",
                 ja: "アジアおよび国際的な専門食品の流通",
                 ko: "아시아 및 국제 전문 식품 유통",
                 vi: "phân phối thực phẩm đặc sản châu Á và quốc tế",
                 id: "distribusi makanan khusus Asia dan internasional",
                 es: "la distribución de alimentación asiática e internacional de especialidad",
                 it: "la distribuzione di prodotti alimentari asiatici e internazionali di specialità" },
    beverages: { en: "beverage distribution",
                 pt: "a distribuição de bebidas",
                 fr: "la distribution de boissons",
                 tr: "içecek dağıtımı",
                 ar: "توزيع المشروبات",
                 ro: "distribuției de băuturi",
                 ru: "дистрибуции напитков",
                 zh: "饮料分销",
                 ja: "飲料の流通",
                 ko: "음료 유통",
                 vi: "phân phối đồ uống",
                 id: "distribusi minuman",
                 es: "la distribución de bebidas",
                 it: "la distribuzione di bevande" },
    retail:    { en: "retail and the grocery trade",
                 pt: "o varejo e o comércio de alimentos",
                 fr: "le commerce de détail et l'épicerie",
                 tr: "perakende ve market kanalı",
                 ar: "قطاع التجزئة والأسواق",
                 ro: "retailului și comerțului alimentar",
                 roRetail: "retail și comerțul alimentar",
                 ru: "розничной торговли",
                 zh: "零售和食品杂货渠道",
                 ja: "小売および食品流通",
                 ko: "소매 및 식료품 유통",
                 vi: "bán lẻ và ngành hàng tạp hóa",
                 id: "ritel dan perdagangan bahan pangan",
                 es: "el comercio minorista y la alimentación",
                 it: "il commercio al dettaglio e la distribuzione alimentare" },
    general:   { en: "FMCG import and distribution",
                 pt: "a importação e a distribuição de bens de consumo (FMCG)",
                 fr: "l'importation et la distribution de produits de grande consommation (PGC)",
                 tr: "hızlı tüketim ürünleri (FMCG) ithalatı ve dağıtımı",
                 ar: "استيراد وتوزيع السلع الاستهلاكية سريعة الدوران",
                 ro: "importului și distribuției de bunuri de larg consum (FMCG)",
                 ru: "импорте и дистрибуции товаров повседневного спроса (FMCG)",
                 zh: "快速消费品（FMCG）进口与分销",
                 ja: "日用消費財（FMCG）の輸入と流通",
                 ko: "생활소비재(FMCG) 수입 및 유통",
                 vi: "nhập khẩu và phân phối hàng tiêu dùng nhanh (FMCG)",
                 id: "impor dan distribusi barang konsumsi cepat (FMCG)",
                 es: "la importación y distribución de gran consumo (FMCG)",
                 it: "l'importazione e la distribuzione di beni di largo consumo (FMCG)" }
  };
  function focusKey(c) {
    var role = en(c.role).toLowerCase();
    if (/cash\s*&\s*carry|supermarket|hypermarket|retail chain/.test(role)) return "retail";
    if (/horeca|food-?service|food service|professional kitchen/.test(role)) return "horeca";
    if (FOCUS[c.category]) return c.category;
    return "general";
  }
  function isRetailer(c) { return focusKey(c) === "retail"; }

  /* ---------- names ---------- */
  var KEEP_UPPER = /^(SRL|S\.R\.L\.|SA|S\.A\.|LLC|LTD|EST|TOO|ТОО|AO|АО|JV|DC|GSK|RITCO|IDEAL|METRO|SPAR|KDV|SAB|RG|SIS|NETA|ARMA|SOHE|SAT|DRIM|FMCG|A\.Ş\.|Coca-Cola|HBC)$/;
  function displayName(name) {
    var s = String(name || "").trim();
    // drop a trailing registry legal-form suffix
    s = s.replace(/\s+(SRL|S\.R\.L\.|SA|S\.A\.)$/i, "");
    var letters = s.replace(/[^\p{L}]/gu, "");
    if (letters && letters === letters.toUpperCase() && letters.length > 4 && !/[\u0400-\u04FF]/.test(s)) {
      s = s.toLowerCase().replace(/(^|[\s\-\/(])(\p{L})/gu, function (m, p, l) { return p + l.toUpperCase(); });
    }
    return s;
  }
  var HONORIFICS = /^(mr|mrs|ms|miss|dr|ing|jr|sr)\.?$/i;
  function contactName(c) {
    var ks = c.key || [];
    if (!ks.length) return "";
    var pick = ks[0]; // first listed key contact on the row
    var parts = String(pick.name || "").trim().split(/\s+/).filter(function (p) { return p && !HONORIFICS.test(p); });
    var full = parts.join(" ");
    var fl = full.replace(/[^\p{L}]/gu, "");
    if (fl && fl === fl.toUpperCase()) {
      full = full.toLowerCase().replace(/(^|[\s\-])(\p{L})/gu, function (m, p, l) { return p + l.toUpperCase(); });
    }
    return full;
  }
  function contactEmail(c) {
    var k = c.contact || {};
    if (k.email) return k.email;
    var ks = c.key || [];
    for (var i = 0; i < ks.length; i++) if (ks[i].email) return ks[i].email;
    return "";
  }

  /* ---------- templates ---------- */
  var T = {
    en: {
      subject: function (n, co) { return "Malee Group (Thailand) × " + n + " – distribution partnership in " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Thailand) × " + n + " – listing opportunity in " + co; },
      greetNamed: function (p) { return "Dear " + p + ","; },
      greetTeam: function (n) { return "Dear " + n + " Team,"; },
      body: function (n, co, f) {
        return "I am writing from the International Business team at Malee Group PCL, one of Thailand's leading producers of fruit juice and coconut water.\n\n" +
          "We have been looking at the work of " + n + " in " + f + " in " + co + ", and we believe our portfolio could be a strong fit for your customers. Our range includes 100% fruit juices, Malee Coco coconut water and canned fruit, and we also offer OEM / private-label production for partners who want their own brand.\n\n" +
          "Would you be open to a short introductory call in the coming weeks? We would be glad to share our product catalogue and send samples for your team to evaluate.\n\n" +
          "Thank you for your time. I look forward to hearing from you.";
      },
      bodyRetail: function (n, co, f) {
        return "I am writing from the International Business team at Malee Group PCL, one of Thailand's leading producers of fruit juice and coconut water.\n\n" +
          "We have been following the presence of " + n + " in " + f + " in " + co + ", and we would like to explore listing Malee products with you. Our range includes 100% fruit juices, Malee Coco coconut water and canned fruit, and we also offer OEM / private-label production.\n\n" +
          "Would you be open to a short introductory call in the coming weeks? We would be glad to share our product catalogue, terms and samples for your team to evaluate.\n\n" +
          "Thank you for your time. I look forward to hearing from you.";
      },
      sign: "Best regards,\n[Your Name]\nInternational Business Team, Malee Group PCL (Thailand)"
    },
    tr: {
      subject: function (n, co) { return "Malee Group (Tayland) × " + n + " – " + co + " için distribütörlük iş birliği"; },
      subjectRetail: function (n, co) { return "Malee Group (Tayland) × " + n + " – " + co + " için listeleme fırsatı"; },
      greetNamed: function (p) { return "Sayın " + p + ","; },
      greetTeam: function (n) { return "Sayın " + n + " Ekibi,"; },
      body: function (n, co, f) {
        return "Tayland'ın önde gelen meyve suyu ve hindistan cevizi suyu üreticilerinden Malee Group PCL'nin Uluslararası İş Birimi adına yazıyorum.\n\n" +
          n + " şirketinin " + co + "'deki " + f + " alanındaki çalışmalarını inceliyoruz ve ürün portföyümüzün müşterileriniz için güçlü bir seçenek olabileceğine inanıyoruz. Ürün yelpazemizde %100 meyve suları, Malee Coco hindistan cevizi suyu ve konserve meyveler yer alıyor; ayrıca kendi markasıyla çalışmak isteyen iş ortaklarımıza OEM / özel marka üretim hizmeti sunuyoruz.\n\n" +
          "Önümüzdeki haftalarda kısa bir tanışma görüşmesi için uygun olur musunuz? Ürün kataloğumuzu paylaşmaktan ve ekibinizin değerlendirmesi için numune göndermekten memnuniyet duyarız.\n\n" +
          "Zaman ayırdığınız için teşekkür eder, dönüşünüzü bekleriz.";
      },
      sign: "Saygılarımızla,\n[Adınız]\nUluslararası İş Birimi, Malee Group PCL (Tayland)"
    },
    ar: {
      subject: function (n, co) { return "مجموعة Malee (تايلاند) × " + n + " – شراكة توزيع في " + co; },
      subjectRetail: function (n, co) { return "مجموعة Malee (تايلاند) × " + n + " – فرصة إدراج المنتجات في " + co; },
      greetNamed: function (p) { return "حضرة " + p + " المحترم/ة،"; },
      greetTeam: function (n) { return "السادة / فريق " + n + " المحترمين،"; },
      body: function (n, co, f) {
        return "تحية طيبة وبعد،\n\n" +
          "أتواصل معكم من فريق الأعمال الدولية في شركة Malee Group PCL، إحدى الشركات الرائدة في تايلاند في إنتاج عصائر الفاكهة وماء جوز الهند.\n\n" +
          "لقد اطّلعنا على أعمال " + n + " في مجال " + f + " في " + co + "، ونعتقد أن مجموعة منتجاتنا يمكن أن تكون إضافة قوية لعملائكم. تشمل تشكيلتنا عصائر الفاكهة الطبيعية 100%، وماء جوز الهند Malee Coco، والفواكه المعلبة، كما نوفر خدمات التصنيع للغير (OEM) والعلامات التجارية الخاصة.\n\n" +
          "هل يمكنكم تخصيص وقت لمكالمة تعارف قصيرة خلال الأسابيع القادمة؟ يسعدنا أن نشارككم كتالوج منتجاتنا ونرسل عينات ليقوم فريقكم بتقييمها.\n\n" +
          "نشكركم على وقتكم، ونتطلع إلى تلقي ردكم.";
      },
      sign: "مع خالص التحية والتقدير،\n[الاسم]\nفريق الأعمال الدولية، Malee Group PCL (تايلاند)"
    },
    ro: {
      subject: function (n, co) { return "Malee Group (Thailanda) × " + n + " – parteneriat de distribuție în " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Thailanda) × " + n + " – oportunitate de listare în " + co; },
      greetNamed: function (p) { return "Bună ziua, " + p + ","; },
      greetTeam: function (n) { return "Bună ziua, echipa " + n + ","; },
      body: function (n, co, f) {
        return "Vă scriu din partea echipei International Business a Malee Group PCL, unul dintre principalii producători de sucuri de fructe și apă de cocos din Thailanda.\n\n" +
          "Am urmărit activitatea " + n + " în domeniul " + f + " din " + co + " și considerăm că portofoliul nostru s-ar potrivi foarte bine clienților dumneavoastră. Gama noastră include sucuri de fructe 100%, apa de cocos Malee Coco și fructe conservate, iar pentru partenerii care doresc propria marcă oferim și producție OEM / marcă privată.\n\n" +
          "Ați fi disponibili pentru un scurt apel de prezentare în următoarele săptămâni? V-am trimite cu plăcere catalogul nostru de produse și mostre pentru evaluare.\n\n" +
          "Vă mulțumim pentru timpul acordat și așteptăm cu interes răspunsul dumneavoastră.";
      },
      bodyRetail: function (n, co, f) {
        return "Vă scriu din partea echipei International Business a Malee Group PCL, unul dintre principalii producători de sucuri de fructe și apă de cocos din Thailanda.\n\n" +
          "Am urmărit prezența " + n + " în " + f + " din " + co + " și am dori să explorăm posibilitatea listării produselor Malee în rețeaua dumneavoastră. Gama noastră include sucuri de fructe 100%, apa de cocos Malee Coco și fructe conservate, precum și producție OEM / marcă privată.\n\n" +
          "Ați fi disponibili pentru un scurt apel de prezentare în următoarele săptămâni? V-am trimite cu plăcere catalogul nostru de produse, condițiile comerciale și mostre pentru evaluare.\n\n" +
          "Vă mulțumim pentru timpul acordat și așteptăm cu interes răspunsul dumneavoastră.";
      },
      sign: "Cu stimă,\n[Numele dumneavoastră]\nEchipa International Business, Malee Group PCL (Thailanda)"
    },
    ru: {
      subject: function (n, co) { return "Malee Group (Таиланд) × " + n + " – партнёрство по дистрибуции в " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Таиланд) × " + n + " – возможность листинга в " + co; },
      greetNamed: function (p) { return "Здравствуйте, " + p + "!"; },
      greetTeam: function (n) { return "Здравствуйте, уважаемые коллеги из " + n + "!"; },
      body: function (n, co, f) {
        return "Пишу вам от имени команды международного бизнеса Malee Group PCL — одного из ведущих производителей фруктовых соков и кокосовой воды в Таиланде.\n\n" +
          "Мы обратили внимание на работу " + n + " в сфере " + f + " в " + co + " и полагаем, что наш портфель может стать сильным дополнением для ваших клиентов. В наш ассортимент входят 100% фруктовые соки, кокосовая вода Malee Coco и консервированные фрукты; кроме того, мы предлагаем производство по контракту (OEM) и выпуск продукции под собственной торговой маркой партнёра.\n\n" +
          "Будет ли вам удобно провести короткий ознакомительный звонок в ближайшие недели? Мы с удовольствием направим каталог продукции и образцы для оценки вашей командой.\n\n" +
          "Благодарим за уделённое время и будем рады вашему ответу.";
      },
      bodyRetail: function (n, co, f) {
        return "Пишу вам от имени команды международного бизнеса Malee Group PCL — одного из ведущих производителей фруктовых соков и кокосовой воды в Таиланде.\n\n" +
          "Мы следим за развитием " + n + " в сфере " + f + " в " + co + " и хотели бы обсудить возможность листинга продукции Malee в вашей сети. В наш ассортимент входят 100% фруктовые соки, кокосовая вода Malee Coco и консервированные фрукты, а также производство по контракту (OEM) и под собственной торговой маркой.\n\n" +
          "Будет ли вам удобно провести короткий ознакомительный звонок в ближайшие недели? Мы с удовольствием направим каталог продукции, коммерческие условия и образцы для оценки вашей командой.\n\n" +
          "Благодарим за уделённое время и будем рады вашему ответу.";
      },
      sign: "С уважением,\n[Ваше имя]\nКоманда международного бизнеса, Malee Group PCL (Таиланд)"
    },
    zh: {
      subject: function (n, co) { return "Malee Group（泰国）× " + n + " – " + co + "分销合作"; },
      subjectRetail: function (n, co) { return "Malee Group（泰国）× " + n + " – " + co + "上架机会"; },
      greetNamed: function (p) { return p + "，您好："; },
      greetTeam: function (n) { return n + "团队，您好："; },
      body: function (n, co, f) {
        return "我谨代表泰国领先的果汁与椰子水生产商之一 Malee Group PCL 国际业务团队写信给您。\n\n" +
          "我们关注到 " + n + " 在" + co + "的" + f + "业务，认为我们的产品组合能够很好地服务贵司客户。产品包括100%果汁、Malee Coco椰子水和水果罐头，也可为希望自有品牌的合作伙伴提供OEM / 贴牌生产。\n\n" +
          "不知未来几周是否方便安排一次简短的介绍通话？我们很乐意提供产品目录，并寄送样品供贵司评估。\n\n" +
          "感谢您抽出时间，期待您的回复。";
      },
      sign: "此致\n[您的姓名]\n国际业务团队，Malee Group PCL（泰国）"
    },
    ja: {
      subject: function (n, co) { return "マレーグループ（タイ）× " + n + " – " + co + "での販売提携のご提案"; },
      subjectRetail: function (n, co) { return "マレーグループ（タイ）× " + n + " – " + co + "での取り扱いのご提案"; },
      greetNamed: function (p) { return p + " 様"; },
      greetTeam: function (n) { return n + " ご担当者様"; },
      body: function (n, co, f) {
        return "タイを代表する果汁・ココナッツウォーターメーカーの一つ、マレーグループPCLの国際事業チームよりご連絡いたします。\n\n" +
          n + "様の" + co + "における" + f + "を拝見し、当社の商品が貴社のお客様に合うと考えております。100%果汁、Malee Cocoココナッツウォーター、フルーツ缶詰を取り扱っており、自社ブランドをご希望の場合はOEM / プライベートブランド生産も可能です。\n\n" +
          "今後数週間のうちに、短いご紹介のお電話をいただけますでしょうか。商品カタログとサンプルをお送りし、ご評価いただければ幸いです。\n\n" +
          "お忙しいところ恐縮ですが、ご返信をお待ちしております。";
      },
      sign: "敬具\n[お名前]\n国際事業チーム、Malee Group PCL（タイ）"
    },
    ko: {
      subject: function (n, co) { return "Malee Group(태국) × " + n + " – " + co + " 유통 파트너십 제안"; },
      subjectRetail: function (n, co) { return "Malee Group(태국) × " + n + " – " + co + " 입점 제안"; },
      greetNamed: function (p) { return p + " 님께,"; },
      greetTeam: function (n) { return n + " 담당자님께,"; },
      body: function (n, co, f) {
        return "태국의 주요 과일주스 및 코코넛워터 생산기업인 Malee Group PCL 국제사업팀에서 연락드립니다.\n\n" +
          n + "의 " + co + " 내 " + f + " 사업을 살펴보았으며, 저희 제품군이 귀사 고객에게 잘 맞을 것으로 생각합니다. 100% 과일주스, Malee Coco 코코넛워터, 과일 통조림을 공급하며, 자체 브랜드를 원하시는 파트너를 위한 OEM / 프라이빗 라벨 생산도 가능합니다.\n\n" +
          "앞으로 몇 주 안에 짧은 소개 통화를 진행할 수 있을까요? 제품 카탈로그와 샘플을 보내 검토해 주시면 감사하겠습니다.\n\n" +
          "시간 내어 주셔서 감사드리며, 회신을 기다리겠습니다.";
      },
      sign: "감사합니다.\n[성함]\n국제사업팀, Malee Group PCL (태국)"
    },
    vi: {
      subject: function (n, co) { return "Malee Group (Thái Lan) × " + n + " – hợp tác phân phối tại " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Thái Lan) × " + n + " – cơ hội đưa hàng vào " + co; },
      greetNamed: function (p) { return "Kính gửi " + p + ","; },
      greetTeam: function (n) { return "Kính gửi Quý công ty " + n + ","; },
      body: function (n, co, f) {
        return "Tôi viết thư này thay mặt nhóm Kinh doanh Quốc tế của Malee Group PCL, một trong những nhà sản xuất nước ép trái cây và nước dừa hàng đầu của Thái Lan.\n\n" +
          "Chúng tôi đã tìm hiểu hoạt động của " + n + " trong lĩnh vực " + f + " tại " + co + ", và tin rằng danh mục sản phẩm của chúng tôi có thể phù hợp với khách hàng của Quý công ty. Sản phẩm gồm nước ép trái cây 100%, nước dừa Malee Coco và trái cây đóng hộp; chúng tôi cũng nhận sản xuất OEM / nhãn riêng.\n\n" +
          "Quý công ty có thể dành thời gian cho một cuộc gọi giới thiệu ngắn trong vài tuần tới không? Chúng tôi sẵn sàng gửi catalogue và mẫu để Quý công ty đánh giá.\n\n" +
          "Xin cảm ơn và mong nhận được phản hồi.";
      },
      sign: "Trân trọng,\n[Họ tên]\nNhóm Kinh doanh Quốc tế, Malee Group PCL (Thái Lan)"
    },
    fr: {
      subject: function (n, co) { return "Malee Group (Thaïlande) × " + n + " – partenariat de distribution au " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Thaïlande) × " + n + " – opportunité de référencement au " + co; },
      greetNamed: function (p) { return "Bonjour " + p + ","; },
      greetTeam: function (n) { return "Bonjour l'équipe " + n + ","; },
      body: function (n, co, f) {
        return "Je vous écris au nom de l'équipe International Business de Malee Group PCL, l'un des principaux producteurs de jus de fruits et d'eau de coco en Thaïlande.\n\n" +
          "Nous avons étudié le travail de " + n + " dans " + f + " au " + co + ", et nous pensons que notre portefeuille pourrait bien convenir à vos clients. Notre gamme comprend des jus de fruits 100 %, l'eau de coco Malee Coco et des fruits en conserve, et nous proposons aussi une production OEM / marque de distributeur.\n\n" +
          "Seriez-vous disponible pour un court appel de présentation dans les prochaines semaines ? Nous serions heureux de partager notre catalogue et d'envoyer des échantillons pour évaluation.\n\n" +
          "Merci pour votre temps. Dans l'attente de votre retour.";
      },
      bodyRetail: function (n, co, f) {
        return "Je vous écris au nom de l'équipe International Business de Malee Group PCL, l'un des principaux producteurs de jus de fruits et d'eau de coco en Thaïlande.\n\n" +
          "Nous suivons la présence de " + n + " dans " + f + " au " + co + ", et nous aimerions étudier le référencement des produits Malee chez vous. Notre gamme comprend des jus de fruits 100 %, l'eau de coco Malee Coco et des fruits en conserve, ainsi qu'une production OEM / marque de distributeur.\n\n" +
          "Seriez-vous disponible pour un court appel de présentation dans les prochaines semaines ? Nous serions heureux de partager notre catalogue, nos conditions et des échantillons pour évaluation.\n\n" +
          "Merci pour votre temps. Dans l'attente de votre retour.";
      },
      sign: "Cordialement,\n[Votre nom]\nÉquipe International Business, Malee Group PCL (Thaïlande)"
    },
    es: {
      subject: function (n, co) { return "Malee Group (Tailandia) × " + n + " – colaboración de distribución en " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Tailandia) × " + n + " – oportunidad de alta en " + co; },
      greetNamed: function (p) { return "Estimado/a " + p + ":"; },
      greetTeam: function (n) { return "Estimado equipo de " + n + ":"; },
      body: function (n, co, f) {
        return "Les escribo en nombre del equipo de Negocio Internacional de Malee Group PCL, uno de los principales productores de zumos de fruta y agua de coco de Tailandia.\n\n" +
          "Hemos conocido el trabajo de " + n + " en " + f + " en " + co + ", y creemos que nuestra gama podría encajar bien con sus clientes. Incluye zumos de fruta 100 %, agua de coco Malee Coco y fruta en conserva, y también ofrecemos producción OEM / marca blanca.\n\n" +
          "¿Estarían disponibles para una breve llamada de presentación en las próximas semanas? Con gusto compartiríamos nuestro catálogo y enviaríamos muestras para que su equipo las valore.\n\n" +
          "Gracias por su tiempo. Quedo a la espera de su respuesta.";
      },
      bodyRetail: function (n, co, f) {
        return "Les escribo en nombre del equipo de Negocio Internacional de Malee Group PCL, uno de los principales productores de zumos de fruta y agua de coco de Tailandia.\n\n" +
          "Hemos seguido la presencia de " + n + " en " + f + " en " + co + ", y nos gustaría explorar el alta de los productos Malee. Nuestra gama incluye zumos de fruta 100 %, agua de coco Malee Coco y fruta en conserva, además de producción OEM / marca blanca.\n\n" +
          "¿Estarían disponibles para una breve llamada de presentación en las próximas semanas? Con gusto compartiríamos nuestro catálogo, condiciones y muestras para que su equipo las valore.\n\n" +
          "Gracias por su tiempo. Quedo a la espera de su respuesta.";
      },
      sign: "Un cordial saludo,\n[Su nombre]\nEquipo de Negocio Internacional, Malee Group PCL (Tailandia)"
    },
    it: {
      subject: function (n, co) { return "Malee Group (Thailandia) × " + n + " – partnership di distribuzione in " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Thailandia) × " + n + " – opportunità di inserimento in " + co; },
      greetNamed: function (p) { return "Gentile " + p + ","; },
      greetTeam: function (n) { return "Gentile team di " + n + ","; },
      body: function (n, co, f) {
        return "Vi scrivo per conto del team International Business di Malee Group PCL, uno dei principali produttori di succhi di frutta e acqua di cocco in Thailandia.\n\n" +
          "Abbiamo seguito il lavoro di " + n + " nella " + f + " in " + co + ", e riteniamo che la nostra gamma possa essere adatta ai vostri clienti. Comprende succhi di frutta 100%, acqua di cocco Malee Coco e frutta in scatola; offriamo anche produzione OEM / private label.\n\n" +
          "Sareste disponibili per una breve chiamata di presentazione nelle prossime settimane? Saremmo lieti di condividere il catalogo e di inviare campioni per una valutazione.\n\n" +
          "Grazie per il tempo dedicato. Resto in attesa di un vostro riscontro.";
      },
      bodyRetail: function (n, co, f) {
        return "Vi scrivo per conto del team International Business di Malee Group PCL, uno dei principali produttori di succhi di frutta e acqua di cocco in Thailandia.\n\n" +
          "Abbiamo seguito la presenza di " + n + " nella " + f + " in " + co + ", e vorremmo valutare l'inserimento dei prodotti Malee. La nostra gamma comprende succhi di frutta 100%, acqua di cocco Malee Coco e frutta in scatola, oltre alla produzione OEM / private label.\n\n" +
          "Sareste disponibili per una breve chiamata di presentazione nelle prossime settimane? Saremmo lieti di condividere catalogo, condizioni e campioni per una valutazione.\n\n" +
          "Grazie per il tempo dedicato. Resto in attesa di un vostro riscontro.";
      },
      sign: "Cordiali saluti,\n[Il suo nome]\nTeam International Business, Malee Group PCL (Thailandia)"
    },
    pt: {
      subject: function (n, co) { return "Malee Group (Tailândia) × " + n + " – parceria de distribuição no " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Tailândia) × " + n + " – oportunidade de listagem no " + co; },
      greetNamed: function (p) { return "Prezado(a) " + p + ","; },
      greetTeam: function (n) { return "Prezada equipe da " + n + ","; },
      body: function (n, co, f) {
        return "Escrevo em nome da equipe de Negócios Internacionais da Malee Group PCL, uma das principais produtoras de suco de fruta e água de coco da Tailândia.\n\n" +
          "Acompanhamos o trabalho da " + n + " em " + f + " no " + co + ", e acreditamos que o nosso portfólio pode atender bem os seus clientes. A linha inclui sucos de fruta 100%, água de coco Malee Coco e fruta em lata, e também oferecemos produção OEM / marca própria.\n\n" +
          "Vocês teriam disponibilidade para uma breve conversa de apresentação nas próximas semanas? Teremos prazer em enviar o catálogo e amostras para avaliação.\n\n" +
          "Agradecemos a atenção e ficamos no aguardo do retorno.";
      },
      bodyRetail: function (n, co, f) {
        return "Escrevo em nome da equipe de Negócios Internacionais da Malee Group PCL, uma das principais produtoras de suco de fruta e água de coco da Tailândia.\n\n" +
          "Acompanhamos a presença da " + n + " em " + f + " no " + co + ", e gostaríamos de avaliar a listagem dos produtos Malee. A linha inclui sucos de fruta 100%, água de coco Malee Coco e fruta em lata, além de produção OEM / marca própria.\n\n" +
          "Vocês teriam disponibilidade para uma breve conversa de apresentação nas próximas semanas? Teremos prazer em enviar o catálogo, as condições e amostras para avaliação.\n\n" +
          "Agradecemos a atenção e ficamos no aguardo do retorno.";
      },
      sign: "Atenciosamente,\n[Seu nome]\nEquipe de Negócios Internacionais, Malee Group PCL (Tailândia)"
    },
    id: {
      subject: function (n, co) { return "Malee Group (Thailand) × " + n + " – kemitraan distribusi di " + co; },
      subjectRetail: function (n, co) { return "Malee Group (Thailand) × " + n + " – peluang listing di " + co; },
      greetNamed: function (p) { return "Yth. " + p + ","; },
      greetTeam: function (n) { return "Yth. Tim " + n + ","; },
      body: function (n, co, f) {
        return "Saya menulis dari tim Bisnis Internasional Malee Group PCL, salah satu produsen jus buah dan air kelapa terkemuka di Thailand.\n\n" +
          "Kami telah melihat kegiatan " + n + " di bidang " + f + " di " + co + ", dan kami yakin portofolio kami dapat cocok bagi pelanggan Anda. Rangkaian kami mencakup jus buah 100%, air kelapa Malee Coco, dan buah kaleng, serta produksi OEM / merek pribadi.\n\n" +
          "Apakah Anda bersedia untuk panggilan perkenalan singkat dalam beberapa minggu ke depan? Kami akan dengan senang hati mengirim katalog produk dan sampel untuk dievaluasi.\n\n" +
          "Terima kasih atas waktunya. Kami menantikan kabar dari Anda.";
      },
      sign: "Hormat kami,\n[Nama Anda]\nTim Bisnis Internasional, Malee Group PCL (Thailand)"
    }
  };

  function buildDraft(c, lang) {
    var L = T[lang] || T.en;
    var n = displayName(c.name);
    var co = M.country[lang] || M.country.en;
    var fk = focusKey(c);
    var f = (FOCUS[fk] || FOCUS.general)[lang] || FOCUS.general.en;
    if (lang === "ro" && fk === "retail") f = FOCUS.retail.roRetail;
    var p = contactName(c);
    var retail = isRetailer(c);
    var subjFn = retail && L.subjectRetail ? L.subjectRetail : L.subject;
    var bodyFn = retail && L.bodyRetail ? L.bodyRetail : L.body;
    var greet = p ? L.greetNamed(p) : L.greetTeam(n);
    return { subject: subjFn(n, co), body: greet + "\n\n" + bodyFn(n, co, f) + "\n\n" + L.sign };
  }

  /* ---------- UI strings (follow the dashboard EN / TH toggle) ---------- */
  var U = {
    draftEn:   { en: "Draft outreach email in English", th: "ร่างอีเมลติดต่อเป็นภาษาอังกฤษ" },
    draftLoc:  { en: "Draft outreach email in ", th: "ร่างอีเมลติดต่อเป็น" },
    langName:  { tr: { en: "Turkish", th: "ภาษาตุรกี" }, ar: { en: "Arabic", th: "ภาษาอาหรับ" }, ro: { en: "Romanian", th: "ภาษาโรมาเนีย" }, ru: { en: "Russian", th: "ภาษารัสเซีย" }, zh: { en: "Chinese", th: "ภาษาจีน" }, ja: { en: "Japanese", th: "ภาษาญี่ปุ่น" }, ko: { en: "Korean", th: "ภาษาเกาหลี" }, vi: { en: "Vietnamese", th: "ภาษาเวียดนาม" }, id: { en: "Indonesian", th: "ภาษาอินโดนีเซีย" }, fr: { en: "French", th: "ภาษาฝรั่งเศส" }, es: { en: "Spanish", th: "ภาษาสเปน" }, it: { en: "Italian", th: "ภาษาอิตาลี" }, pt: { en: "Portuguese", th: "ภาษาโปรตุเกส" }, en: { en: "English", th: "ภาษาอังกฤษ" } },
    title:     { en: "Outreach email draft", th: "ร่างอีเมลติดต่อ" },
    to:        { en: "To", th: "ถึง" },
    subject:   { en: "Subject", th: "หัวเรื่อง" },
    body:      { en: "Body", th: "เนื้อหา" },
    ph:        { en: "Enter distributor email...", th: "กรอกอีเมลผู้จัดจำหน่าย..." },
    copy:      { en: "Copy Subject & Body", th: "คัดลอกหัวเรื่องและเนื้อหา" },
    copied:    { en: "Copied ✓", th: "คัดลอกแล้ว ✓" },
    copyFail:  { en: "Copy failed – select the text and copy manually", th: "คัดลอกไม่สำเร็จ – เลือกข้อความแล้วคัดลอกเอง" },
    open:      { en: "Open in Email App", th: "เปิดในแอปอีเมล" },
    close:     { en: "Close", th: "ปิด" },
    note:      { en: "Draft only – nothing is sent from this dashboard. Review and edit before sending.", th: "เป็นเพียงร่าง – แดชบอร์ดนี้ไม่ส่งอีเมลใด ๆ โปรดตรวจและแก้ไขก่อนส่ง" },
    noEmail:   { en: "No public email listed for this company – add one above or paste the draft into your contact form / email.", th: "บริษัทนี้ไม่มีอีเมลสาธารณะ – กรอกอีเมลด้านบน หรือคัดลอกร่างไปใช้ในแบบฟอร์มติดต่อ/อีเมล" },
    focus:     { en: "Tailored to", th: "ปรับตามข้อมูล" }
  };
  function u(k) { return U[k][uiLang()]; }

  /* ---------- styles ---------- */
  var css = "" +
    ".em-draft{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}" +
    ".em-draft button{display:inline-flex;align-items:center;gap:3px;border:1px solid var(--line,#2a2d38);background:var(--card-2,#1a1d27);color:var(--gold,#d4b06a);border-radius:999px;padding:2px 7px;font:inherit;font-size:11px;font-weight:600;line-height:1.45;letter-spacing:.01em;cursor:pointer;white-space:nowrap;transition:border-color .15s,background .15s}" +
    ".em-draft button:hover,.em-draft button:focus-visible{border-color:var(--gold,#d4b06a);background:var(--gold-soft,rgba(212,176,106,.14));outline:none}" +
    ".em-draft button .ic{font-size:10.5px;opacity:.9}" +
    ".emd-back{position:fixed;inset:0;background:rgba(3,4,8,.72);backdrop-filter:blur(2px);z-index:9000;display:flex;align-items:center;justify-content:center;padding:18px}" +
    ".emd-back[hidden]{display:none}" +
    ".emd{width:min(720px,100%);max-height:calc(100vh - 36px);display:flex;flex-direction:column;background:var(--card,#14161e);color:var(--ink,#eceae3);border:1px solid var(--line,#2a2d38);border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.55);font-family:'Libre Franklin',system-ui,sans-serif;overflow:hidden}" +
    ".emd-h{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 20px 12px;border-bottom:1px solid var(--line,#2a2d38)}" +
    ".emd-k{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#9a978c);font-weight:600}" +
    ".emd-t{font-size:18px;font-weight:600;margin:2px 0 0;line-height:1.3}" +
    ".emd-x{border:1px solid var(--line,#2a2d38);background:var(--card-2,#1a1d27);color:var(--muted,#9a978c);border-radius:999px;width:30px;height:30px;font-size:16px;line-height:1;cursor:pointer;flex:none}" +
    ".emd-x:hover{color:var(--ink,#eceae3);border-color:var(--gold,#d4b06a)}" +
    ".emd-b{padding:14px 20px 6px;overflow:auto}" +
    ".emd-tabs{display:inline-flex;gap:4px;padding:3px;border:1px solid var(--line,#2a2d38);border-radius:999px;background:var(--bg-2,#0d0f15);margin-bottom:12px}" +
    ".emd-tabs button{border:0;background:transparent;color:var(--muted,#9a978c);border-radius:999px;padding:5px 14px;font:inherit;font-size:13px;cursor:pointer}" +
    ".emd-tabs button.on{background:#eceae3;color:#111;font-weight:600}" +
    ".emd-f{margin:0 0 11px}" +
    ".emd-f label{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted,#9a978c);font-weight:600;margin:0 0 5px}" +
    ".emd input[type=text],.emd textarea{width:100%;box-sizing:border-box;background:var(--bg-2,#0d0f15);color:var(--ink,#eceae3);border:1px solid var(--line,#2a2d38);border-radius:10px;padding:9px 11px;font:inherit;font-size:14px;line-height:1.5}" +
    ".emd input[type=text]:focus,.emd textarea:focus{outline:none;border-color:var(--gold,#d4b06a)}" +
    ".emd textarea{min-height:300px;height:330px;resize:vertical}" +
    ".emd [dir=rtl]{direction:rtl;text-align:right;font-family:'Noto Sans Arabic','Segoe UI',Tahoma,'Libre Franklin',sans-serif;font-size:15px}" +
    ".emd-hint{font-size:12px;color:var(--muted,#9a978c);margin:4px 0 0}" +
    ".emd-ft{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 20px 16px;border-top:1px solid var(--line,#2a2d38)}" +
    ".emd-ft .sp{flex:1}" +
    ".emd-acts{display:flex;gap:8px;margin-left:auto;flex:none}" +
    ".emd-btn{border:1px solid var(--line,#2a2d38);background:var(--card-2,#1a1d27);color:var(--ink,#eceae3);border-radius:999px;padding:8px 15px;font:inherit;font-size:13px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}" +
    ".emd-btn:hover{border-color:var(--gold,#d4b06a)}" +
    ".emd-btn.pri{background:var(--gold,#d4b06a);border-color:var(--gold,#d4b06a);color:#111;font-weight:600}" +
    ".emd-btn.pri:hover{filter:brightness(1.06)}" +
    "html[lang=th] .emd,html[lang=th] .em-draft button{font-family:'Noto Sans Thai','Libre Franklin',system-ui,sans-serif}" +
    "@media (max-width:560px){.emd textarea{min-height:220px}.emd-back{padding:8px}}";
  var styleEl = document.createElement("style");
  styleEl.id = "ibo-email-draft-css";
  styleEl.textContent = css;

  /* ---------- row buttons ---------- */
  function findCompany(tr) {
    var s = tr.querySelector("td strong");
    if (!s) return null;
    var nm = norm(s.textContent);
    if (BY_NAME[nm]) return BY_NAME[nm];
    // dictionary-based TH mode may translate the name: fall back to row order is unsafe, so try partial match
    for (var i = 0; i < COMPANIES.length; i++) if (norm(COMPANIES[i].name).indexOf(nm) === 0 || nm.indexOf(norm(COMPANIES[i].name)) === 0) return COMPANIES[i];
    return null;
  }
  function makeButtons(c) {
    var wrap = document.createElement("div");
    wrap.className = "em-draft";
    wrap.setAttribute("data-ibo-nodict", "1");
    (LOC === "en" ? [["en", "EN"]] : [["en", "EN"], [LOC, M.code]]).forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "em-draft-btn";
      b.setAttribute("data-cid", c.id);
      b.setAttribute("data-dl", pair[0]);
      b.innerHTML = '<span class="ic" aria-hidden="true">✉</span><span>' + pair[1] + "</span>";
      wrap.appendChild(b);
    });
    setTitles(wrap);
    return wrap;
  }
  function setTitles(scope) {
    (scope || document).querySelectorAll(".em-draft button").forEach(function (b) {
      var l = b.getAttribute("data-dl");
      var txt = l === "en" ? u("draftEn") : (uiLang() === "th" ? u("draftLoc") + U.langName[l].th : u("draftLoc") + U.langName[l].en);
      if (b.title !== txt) b.title = txt;
      if (b.getAttribute("aria-label") !== txt) b.setAttribute("aria-label", txt);
    });
  }
  function decorate() {
    var rows = document.querySelectorAll("#dir tbody tr");
    rows.forEach(function (tr) {
      var cell = tr.querySelector("td.emcell");
      if (!cell || cell.querySelector(".em-draft")) return;
      var c = findCompany(tr);
      if (!c) return;
      tr.setAttribute("data-cid", c.id);
      cell.appendChild(makeButtons(c));
    });
  }

  /* ---------- modal ---------- */
  var back, cur = null, curLang = "en", lastFocus = null, drafts = {};
  function buildModal() {
    back = document.createElement("div");
    back.className = "emd-back";
    back.hidden = true;
    back.setAttribute("data-ibo-nodict", "1");
    back.innerHTML =
      '<div class="emd" role="dialog" aria-modal="true" aria-labelledby="emd-title">' +
        '<div class="emd-h"><div><div class="emd-k" id="emd-k"></div><div class="emd-t" id="emd-title"></div></div>' +
          '<button type="button" class="emd-x" id="emd-x" aria-label="Close">×</button></div>' +
        '<div class="emd-b">' +
          '<div class="emd-tabs" role="tablist" id="emd-tabs"></div>' +
          '<div class="emd-f"><label for="emd-to" id="emd-l-to"></label><input type="text" id="emd-to" autocomplete="off" spellcheck="false" dir="ltr"><p class="emd-hint" id="emd-noemail" hidden></p></div>' +
          '<div class="emd-f"><label for="emd-subj" id="emd-l-subj"></label><input type="text" id="emd-subj" autocomplete="off"></div>' +
          '<div class="emd-f"><label for="emd-body" id="emd-l-body"></label><textarea id="emd-body" spellcheck="false"></textarea></div>' +
        '</div>' +
        '<div class="emd-ft"><span class="emd-hint" id="emd-note" style="margin:0"></span>' +
          '<div class="emd-acts"><button type="button" class="emd-btn" id="emd-close"></button>' +
          '<button type="button" class="emd-btn" id="emd-copy"></button>' +
          '<a class="emd-btn pri" id="emd-open" href="#"></a></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(back);
    back.addEventListener("mousedown", function (e) { if (e.target === back) closeModal(); });
    back.querySelector("#emd-x").addEventListener("click", closeModal);
    back.querySelector("#emd-close").addEventListener("click", closeModal);
    back.querySelector("#emd-copy").addEventListener("click", copyDraft);
    back.querySelector("#emd-open").addEventListener("click", function () { this.href = mailtoHref(); });
    ["#emd-to", "#emd-subj", "#emd-body"].forEach(function (sel) {
      back.querySelector(sel).addEventListener("input", function () { saveEdits(); refreshMailto(); });
    });
    back.querySelector("#emd-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-dl]");
      if (b) switchLang(b.getAttribute("data-dl"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && back && !back.hidden) { e.preventDefault(); closeModal(); }
    });
  }
  function q(sel) { return back.querySelector(sel); }
  function langLabel(l) {
    if (l === "en") return "English";
    return { tr: "Türkçe", ar: "العربية", ro: "Română", ru: "Русский", zh: "中文", ja: "日本語", ko: "한국어", vi: "Tiếng Việt", id: "Bahasa Indonesia", fr: "Français", es: "Español", it: "Italiano", pt: "Português" }[l] || l.toUpperCase();
  }
  function setText(sel, txt) { var el = q(sel); if (el.textContent !== txt) el.textContent = txt; }
  function applyUiText() {
    if (!back) return;
    setText("#emd-k", u("title") + " · " + M.name[uiLang()]);
    setText("#emd-l-to", u("to"));
    setText("#emd-l-subj", u("subject"));
    setText("#emd-l-body", u("body"));
    q("#emd-to").placeholder = u("ph");
    setText("#emd-copy", u("copy"));
    setText("#emd-open", u("open"));
    setText("#emd-close", u("close"));
    setText("#emd-note", u("note"));
    setText("#emd-noemail", u("noEmail"));
    q("#emd-x").setAttribute("aria-label", u("close"));
    setTitles();
  }
  function setDir() {
    var rtl = curLang === "ar";
    ["#emd-subj", "#emd-body"].forEach(function (s) {
      var el = q(s);
      if (rtl) { el.setAttribute("dir", "rtl"); el.setAttribute("lang", "ar"); }
      else { el.setAttribute("dir", "ltr"); el.setAttribute("lang", curLang); }
    });
  }
  function key(l) { return cur.id + ":" + l; }
  function saveEdits() {
    if (!cur) return;
    drafts[key(curLang)] = drafts[key(curLang)] || {};
    drafts[key(curLang)].subject = q("#emd-subj").value;
    drafts[key(curLang)].body = q("#emd-body").value;
    drafts[cur.id + ":to"] = q("#emd-to").value;
  }
  function fillLang() {
    var d = drafts[key(curLang)];
    if (!d) { d = buildDraft(cur, curLang); drafts[key(curLang)] = d; }
    q("#emd-subj").value = d.subject;
    q("#emd-body").value = d.body;
    q("#emd-tabs").querySelectorAll("button").forEach(function (b) {
      var on = b.getAttribute("data-dl") === curLang;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    setDir();
    refreshMailto();
  }
  function switchLang(l) {
    if (!cur || l === curLang) return;
    saveEdits();
    curLang = l;
    fillLang();
  }
  function mailtoHref() {
    var to = q("#emd-to").value.trim();
    return "mailto:" + encodeURIComponent(to).replace(/%40/g, "@") +
      "?subject=" + encodeURIComponent(q("#emd-subj").value) +
      "&body=" + encodeURIComponent(q("#emd-body").value);
  }
  function refreshMailto() { q("#emd-open").href = mailtoHref(); }
  function openModal(c, lang, trigger) {
    if (!back) buildModal();
    cur = c;
    curLang = lang === LOC ? LOC : "en";
    lastFocus = trigger || document.activeElement;
    setText("#emd-title", c.name);
    var tabs = q("#emd-tabs");
    tabs.innerHTML = "";
    (LOC === "en" ? ["en"] : ["en", LOC]).forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("data-dl", l);
      b.textContent = langLabel(l);
      tabs.appendChild(b);
    });
    var to = drafts[c.id + ":to"];
    if (to === undefined) to = contactEmail(c);
    q("#emd-to").value = to;
    q("#emd-noemail").hidden = !!contactEmail(c);
    applyUiText();
    fillLang();
    back.hidden = false;
    document.documentElement.style.overflow = "hidden";
    setTimeout(function () { q("#emd-body").focus({ preventScroll: true }); }, 0);
  }
  function closeModal() {
    if (!back || back.hidden) return;
    saveEdits();
    back.hidden = true;
    document.documentElement.style.overflow = "";
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function flash(msg) {
    var b = q("#emd-copy"), old = u("copy");
    b.textContent = msg;
    clearTimeout(b.__t);
    b.__t = setTimeout(function () { b.textContent = u("copy"); }, 1600);
  }
  function copyDraft() {
    var text = q("#emd-subj").value + "\n\n" + q("#emd-body").value;
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      flash(ok ? u("copied") : u("copyFail"));
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash(u("copied")); }, fallback);
    } else fallback();
  }

  /* ---------- init ---------- */
  function init() {
    document.head.appendChild(styleEl);
    decorate();
    var tbl = document.querySelector("#dir");
    if (tbl && window.MutationObserver) new MutationObserver(decorate).observe(tbl, { childList: true, subtree: true });
    window.addEventListener("load", decorate);
    [300, 1000, 2500].forEach(function (ms) { setTimeout(decorate, ms); });
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".em-draft button");
      if (!b) return;
      e.preventDefault();
      var c = BY_ID[b.getAttribute("data-cid")];
      if (c) openModal(c, b.getAttribute("data-dl"), b);
    });
    // follow the dashboard EN / TH UI toggle
    var lastUi = uiLang();
    new MutationObserver(function () {
      var l = uiLang();
      if (l === lastUi) return; // ignore no-op lang writes from the page's own TH translator
      lastUi = l;
      applyUiText();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    window.IBO_EMAIL_DRAFT = { build: function (id, lang) { return BY_ID[id] ? buildDraft(BY_ID[id], lang) : null; }, companies: COMPANIES.length, focus: function (id) { return BY_ID[id] ? focusKey(BY_ID[id]) : null; } };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
