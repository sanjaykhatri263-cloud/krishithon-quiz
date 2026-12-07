/**
 * KRISHITHON Scientific Laboratories: GRAPES LAB & ONION LAB
 * - 6 interactive animated science topics per crop (12 total)
 * - Live SVG visualisations, parameter sliders, Marathi agronomy insights
 * - प्रयोग-नोंदी (Experiment Log) comparing up to 6 runs in table + SVG bar chart
 * - Deep linking via #lab-grape and #lab-onion
 */
(function () {
  'use strict';

  const MARATHI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  function mr(val, decimals = null) {
    const num = decimals !== null ? Number(val).toFixed(decimals) : String(val);
    return num.replace(/\d/g, (d) => MARATHI_DIGITS[Number(d)]);
  }

  function playClick() {
    if (window.KrishiEventSfx) window.KrishiEventSfx.play('click');
  }

  // =========================================================================
  // GRAPE LAB TOPICS (6)
  // =========================================================================
  const GRAPE_TOPICS = [
    {
      id: 'grape-cycle',
      badge: 'विषय १ • वर्षचक्र',
      title: 'द्राक्ष वर्षचक्र व छाटणी (April & October Pruning)',
      summary: 'एप्रिल खरड छाटणी (सूक्ष्म घड निर्मिती) आणि ऑक्टोबर फळ छाटणी यांचा संजीवकांवर व उत्पादनावर होणारा परिणाम.',
      scoreLabel: 'अपेक्षित घड क्षमता (%)',
      controls: [
        { key: 'dayAfterPrune', label: 'छाटणीनंतरचे दिवस', min: 1, max: 135, step: 1, default: 45, unit: ' दिवस' },
        { key: 'cnRatio', label: 'काडीतील C:N गुणोत्तर', min: 10, max: 35, step: 1, default: 24, unit: '' },
        { key: 'gibbPpm', label: 'GA3 संजीवक मात्रा (ppm)', min: 0, max: 60, step: 5, default: 30, unit: ' ppm' }
      ],
      compute(s) {
        let stage = 'फुटवा व पान वाढ';
        if (s.dayAfterPrune >= 30 && s.dayAfterPrune <= 55) stage = 'सूक्ष्म घड निर्मिती (Fruit Bud Differentiation)';
        else if (s.dayAfterPrune > 55 && s.dayAfterPrune <= 90) stage = 'मणी सेटिंग व वाढ';
        else if (s.dayAfterPrune > 90) stage = 'पक्वता व साखर भरणे';

        const budScore = Math.min(100, Math.max(20, Math.round(s.cnRatio * 2.6 + (30 - Math.abs(30 - s.gibbPpm)) * 0.8)));
        const berrySize = (14 + s.gibbPpm * 0.14).toFixed(1);
        return {
          stage,
          budScore,
          berrySize,
          scoreValue: budScore,
          metrics: [
            { label: 'सध्याची अवस्था', value: stage },
            { label: 'घड निर्मिती क्षमता', value: `${mr(budScore)}%` },
            { label: 'अपेक्षित मणी आकार', value: `${mr(berrySize)} mm` }
          ],
          note:
            s.cnRatio >= 22
              ? 'काडी परिपक्व (C:N ≥ २२) असल्याने डोळ्यात सूक्ष्म घड चांगले तयार होतात. ४०–४५ दिवसांत सूर्यप्रकाश पानांवर पडू द्या.'
              : 'C:N गुणोत्तर कमी आहे; नत्र कमी करून पालाश व स्फुरद वाढवल्यास काडी पक्व होऊन घड निर्मिती सुधारते.'
        };
      },
      renderSvg(s, r) {
        const progress = s.dayAfterPrune / 135;
        const berryR = 4 + (s.gibbPpm / 60) * 6;
        const caneColor = s.cnRatio >= 22 ? '#a16207' : '#4d7c0f';
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="द्राक्ष वर्षचक्र अ‍ॅनिमेशन">
            <rect x="0" y="195" width="420" height="45" fill="#1e293b" />
            <line x1="30" y1="120" x2="390" y2="120" stroke="${caneColor}" stroke-width="10" stroke-linecap="round" />
            <circle cx="110" cy="120" r="8" fill="#facc15" />
            <circle cx="210" cy="120" r="8" fill="#facc15" />
            <circle cx="310" cy="120" r="8" fill="#facc15" />
            <!-- Animated Vine Shoots & Cluster -->
            <path d="M210,120 Q220,${95 - progress * 45} 265,${75 - progress * 35}" fill="none" stroke="#22c55e" stroke-width="4" />
            <ellipse cx="265" cy="${75 - progress * 35}" rx="${14 + progress * 14}" ry="${9 + progress * 8}" fill="#16a34a" opacity="0.88" />
            <g transform="translate(210, 134)">
              <circle cx="-10" cy="12" r="${berryR}" fill="#a855f7" />
              <circle cx="10" cy="12" r="${berryR}" fill="#9333ea" />
              <circle cx="0" cy="24" r="${berryR}" fill="#7e22ce" />
              <circle cx="-6" cy="36" r="${berryR * 0.9}" fill="#a855f7" />
              <circle cx="6" cy="36" r="${berryR * 0.9}" fill="#6b21a8" />
            </g>
            <text x="20" y="28" fill="#38bdf8" font-size="13" font-weight="bold">दिवस: ${mr(s.dayAfterPrune)} | ${r.stage}</text>
            <text x="20" y="220" fill="#cbd5e1" font-size="12">काडी पक्वता (C:N): ${mr(s.cnRatio)} | घड क्षमता: ${mr(r.budScore)}%</text>
          </svg>`;
      }
    },
    {
      id: 'grape-canopy',
      badge: 'विषय २ • पानांची व्यवस्थापन (Canopy)',
      title: 'पानांची घनता (LAI) व सूर्यप्रकाश प्रवेश',
      summary: 'प्रति घड १२–१४ निरोगी पाने ठेवल्यास प्रकाशसंश्लेषण वाढते आणि बुरशीजन्य रोगांचा धोका घटतो.',
      scoreLabel: 'प्रकाश संश्लेषण कार्यक्षमता (%)',
      controls: [
        { key: 'leavesPerShoot', label: 'प्रति काडी पानांची संख्या', min: 6, max: 22, step: 1, default: 14, unit: ' पाने' },
        { key: 'leafRemoval', label: 'घडाजवळील पान विरळणी (%)', min: 0, max: 60, step: 5, default: 25, unit: '%' }
      ],
      compute(s) {
        const lai = (s.leavesPerShoot * 0.16 * (1 - s.leafRemoval / 160)).toFixed(2);
        const lightPct = Math.min(95, Math.max(18, Math.round(92 - s.leavesPerShoot * 2.8 + s.leafRemoval * 0.65)));
        const efficiency = Math.min(100, Math.max(25, Math.round(100 - Math.abs(14 - s.leavesPerShoot) * 4.5 - Math.abs(25 - s.leafRemoval) * 0.6)));
        return {
          lai,
          lightPct,
          efficiency,
          scoreValue: efficiency,
          metrics: [
            { label: 'Leaf Area Index (LAI)', value: mr(lai) },
            { label: 'घडावर पडणारा प्रकाश', value: `${mr(lightPct)}%` },
            { label: 'प्रकाशसंश्लेषण कार्यक्षमता', value: `${mr(efficiency)}%` }
          ],
          note:
            s.leavesPerShoot >= 12 && s.leavesPerShoot <= 16
              ? 'आदर्श पान-घड संतुलन! १२ ते १६ पाने घडाला पूर्ण साखर पुरवतात आणि घडावर ३०–४५% विखुरलेला सूर्यप्रकाश राहतो.'
              : s.leavesPerShoot > 16
              ? 'जादा पानांमुळे घडावर सावली पडून आर्द्रता वाढते व भुरी/डाऊनीचा धोका वाढतो. शेंडा खुडणे आवश्यक.'
              : 'पाने खूप कमी असल्याने घडात साखर उतरण्यास उशीर होईल आणि मणी लहान राहतील.'
        };
      },
      renderSvg(s, r) {
        const leafCount = s.leavesPerShoot;
        const rayOpacity = (r.lightPct / 100).toFixed(2);
        let leavesMarkup = '';
        for (let i = 0; i < Math.min(leafCount, 18); i++) {
          const lx = 70 + i * 16;
          const ly = 75 + (i % 3) * 18;
          leavesMarkup += `<ellipse cx="${lx}" cy="${ly}" rx="16" ry="10" fill="#15803d" opacity="0.82" />`;
        }
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="कॅनॉपी व सूर्यप्रकाश सिम्युलेशन">
            <circle cx="370" cy="36" r="22" fill="#facc15" />
            <!-- Animated Sun Rays penetrating canopy -->
            <line class="anim-ray" x1="355" y1="48" x2="150" y2="175" stroke="#fde047" stroke-width="3" opacity="${rayOpacity}" />
            <line class="anim-ray" x1="365" y1="56" x2="215" y2="180" stroke="#fde047" stroke-width="3" opacity="${rayOpacity}" />
            <line class="anim-ray" x1="375" y1="60" x2="280" y2="175" stroke="#fde047" stroke-width="3" opacity="${rayOpacity}" />
            ${leavesMarkup}
            <circle cx="210" cy="175" r="18" fill="#9333ea" />
            <text x="18" y="28" fill="#38bdf8" font-size="13" font-weight="bold">LAI: ${mr(r.lai)} | प्रकाश प्रवेश: ${mr(r.lightPct)}%</text>
            <text x="18" y="222" fill="#cbd5e1" font-size="12">प्रति काडी पाने: ${mr(s.leavesPerShoot)} | कार्यक्षमता: ${mr(r.efficiency)}%</text>
          </svg>`;
      }
    },
    {
      id: 'grape-water',
      badge: 'विषय ३ • पाणी वेळापत्रक',
      title: 'ठिबक सिंचन व मुळांच्या कक्षेतील ओलावा',
      summary: 'अवस्थेनुसार पाण्याची गरज बदलते—फुलोऱ्यात ताण तर मणी वाढीच्या काळात संतुलित ओलावा आवश्यक.',
      scoreLabel: 'पाणी वापर कार्यक्षमता (%)',
      controls: [
        { key: 'litersPerVine', label: 'प्रति वेल दैनिक पाणी (लिटर)', min: 4, max: 32, step: 2, default: 16, unit: ' लि.' },
        { key: 'evapMm', label: 'बाष्पीभवन दर (ET0 mm/दिवस)', min: 3, max: 10, step: 1, default: 6, unit: ' mm' }
      ],
      compute(s) {
        const demand = s.evapMm * 2.6;
        const ratio = s.litersPerVine / demand;
        const moisturePct = Math.min(98, Math.max(15, Math.round(ratio * 65)));
        const wue = Math.min(100, Math.max(20, Math.round(100 - Math.abs(1 - ratio) * 55)));
        return {
          demand: demand.toFixed(1),
          moisturePct,
          wue,
          scoreValue: wue,
          metrics: [
            { label: 'वेलीची दैनिक गरज', value: `${mr(demand, 1)} लि.` },
            { label: 'मुळाशी ओलावा', value: `${mr(moisturePct)}%` },
            { label: 'पाणी कार्यक्षमता', value: `${mr(wue)}%` }
          ],
          note:
            ratio > 1.25
              ? 'जादा पाण्यामुळे मुळांजवळ ऑक्सिजन कमी होतो, फुटवा अनावश्यक वाढतो आणि मणी तडकण्याचा धोका निर्माण होतो.'
              : ratio < 0.75
              ? 'पाण्याचा ताण जास्त आहे; मणी बारीक राहतील व पानांच्या कडा करपतील.'
              : 'उत्कृष्ट ओलावा संतुलन! ३०–४५ सें.मी. मुळांच्या कक्षेत वाफसा स्थिती टिकून राहते.'
        };
      },
      renderSvg(s, r) {
        const wetDepth = Math.min(115, 25 + r.moisturePct * 0.95);
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="ठिबक सिंचन व मुळांची ओलावा पातळी">
            <!-- Drip Lateral -->
            <line x1="20" y1="55" x2="400" y2="55" stroke="#38bdf8" stroke-width="5" />
            <circle class="anim-drip" cx="150" cy="72" r="5" fill="#0ea5e9" />
            <circle class="anim-drip" cx="270" cy="72" r="5" fill="#0ea5e9" />
            <!-- Soil Layers -->
            <rect x="20" y="95" width="380" height="125" rx="8" fill="#451a03" />
            <ellipse cx="150" cy="${95 + wetDepth / 2}" rx="58" ry="${wetDepth / 2}" fill="#0284c7" opacity="0.55" />
            <ellipse cx="270" cy="${95 + wetDepth / 2}" rx="58" ry="${wetDepth / 2}" fill="#0284c7" opacity="0.55" />
            <text x="24" y="32" fill="#38bdf8" font-size="13" font-weight="bold">दिलेले पाणी: ${mr(s.litersPerVine)} लि. | गरज: ${mr(r.demand, 1)} लि.</text>
            <text x="24" y="208" fill="#e0f2fe" font-size="12">मुळांच्या कक्षेतील वाफसा ओलावा: ${mr(r.moisturePct)}%</text>
          </svg>`;
      }
    },
    {
      id: 'grape-brix',
      badge: 'विषय ४ • साखर (Brix) ट्रॅकर',
      title: 'मणी पक्वता व साखर (Brix) वाढ मॉडेल',
      summary: 'मणी मऊ पडल्यानंतर (Veraison) कोरडे हवामान व पालाश व्यवस्थापनामुळे साखर १६–१९ °Bx पर्यंत कशी पोहोचते ते पहा.',
      scoreLabel: 'अपेक्षित साखर (°Bx)',
      controls: [
        { key: 'dryDays', label: 'Veraison नंतरचे कोरडे दिवस', min: 5, max: 40, step: 1, default: 20, unit: ' दिवस' },
        { key: 'potashKg', label: 'पालाश (SOP) मात्रा (kg/एकर)', min: 10, max: 60, step: 5, default: 35, unit: ' kg' }
      ],
      compute(s) {
        // Anchored so 20 dry days after veraison with standard potash yields ~16.4 °Bx
        const brix = Math.min(22.5, Math.max(10.5, 11.2 + s.dryDays * 0.21 + (s.potashKg - 15) * 0.05));
        const harvestReady = brix >= 16.0 && brix <= 19.5;
        return {
          brix: brix.toFixed(1),
          harvestReady,
          scoreValue: Number(brix.toFixed(1)),
          metrics: [
            { label: 'अंदाजित साखर (TSS)', value: `${mr(brix, 1)} °Bx` },
            { label: 'काढणी स्थिती', value: harvestReady ? 'योग्य (१६–१९ °Bx)' : brix < 16 ? 'अजून पक्वता बाकी' : 'अतिपक्वता धोका' },
            { label: 'पालाश योगदान', value: `+${mr((s.potashKg - 15) * 0.05, 1)} °Bx` }
          ],
          note: harvestReady
            ? 'निर्यात व स्थानिक बाजारासाठी आदर्श साखर पातळी (१६–१९ °Bx)! सकाळच्या थंड वेळी काढणी करा.'
            : 'पालाश (०:०:५०) फवारणी व रात्रीचे थंड तापमान साखर उतरण्याचा वेग वाढवते.'
        };
      },
      renderSvg(s, r) {
        const brixNum = parseFloat(r.brix);
        const barH = Math.min(145, Math.max(20, ((brixNum - 8) / 14) * 145));
        const fill = brixNum >= 16 ? '#22c55e' : '#f59e0b';
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="द्राक्ष साखर Brix आलेख">
            <rect x="60" y="40" width="300" height="150" fill="none" stroke="#475569" />
            <!-- Optimal Harvest Band 16-19 Bx -->
            <rect x="60" y="68" width="300" height="32" fill="#22c55e" opacity="0.2" />
            <text x="225" y="88" fill="#4ade80" font-size="11">आदर्श काढणी पट्टा (१६–१९ °Bx)</text>
            <rect x="165" y="${190 - barH}" width="90" height="${barH}" rx="6" fill="${fill}" />
            <text x="178" y="${182 - barH}" fill="#fff" font-size="14" font-weight="bold">${mr(r.brix)} °Bx</text>
            <text x="60" y="218" fill="#cbd5e1" font-size="12">Veraison नंतर दिवस: ${mr(s.dryDays)} | पालाश: ${mr(s.potashKg)} kg/एकर</text>
          </svg>`;
      }
    },
    {
      id: 'grape-soil',
      badge: 'विषय ५ • माती व सामू (pH / EC)',
      title: 'मातीचा सामू (pH), क्षारता (EC) व अन्नद्रव्य उपलब्धता',
      summary: 'चुनखडीयुक्त किंवा क्षारयुक्त जमिनीत लोह (Fe) व जस्त (Zn) कसे लॉक होतात ते समजून घ्या.',
      scoreLabel: 'अन्नद्रव्य शोषण क्षमता (%)',
      controls: [
        { key: 'soilPh', label: 'मातीचा सामू (pH)', min: 5.5, max: 8.8, step: 0.1, default: 7.2, unit: '' },
        { key: 'soilEc', label: 'क्षारता EC (dS/m)', min: 0.4, max: 3.2, step: 0.1, default: 1.0, unit: ' dS/m' }
      ],
      compute(s) {
        const phPenalty = Math.abs(6.8 - s.soilPh) * 24;
        const ecPenalty = Math.max(0, s.soilEc - 1.0) * 28;
        const uptake = Math.min(100, Math.max(15, Math.round(100 - phPenalty - ecPenalty)));
        return {
          uptake,
          scoreValue: uptake,
          metrics: [
            { label: 'सामू (pH) स्थिती', value: s.soilPh > 7.8 ? 'विम्लधर्मी (चुनखडी)' : s.soilPh < 6.2 ? 'आम्लधर्मी' : 'संतुलित (६.५–७.५)' },
            { label: 'क्षारता (EC)', value: s.soilEc > 1.5 ? 'जास्त (ताण)' : 'सुरक्षित (< १.५)' },
            { label: 'अन्नद्रव्य उपलब्धता', value: `${mr(uptake)}%` }
          ],
          note:
            s.soilPh > 7.6 || s.soilEc > 1.4
              ? 'जास्त pH व EC मुळे पानांवर पिवळेपणा (अंतरशिरीय क्लोरोसिस) येतो. गंधक (Sulphur), सेंद्रिय खत व चिलेटेड सूक्ष्म अन्नद्रव्ये वापरा.'
              : 'मातीचा सामू व क्षारता मुळांच्या वाढीसाठी व सर्व खतांच्या शोषणासाठी उत्तम आहे.'
        };
      },
      renderSvg(s, r) {
        const needleX = 50 + ((s.soilPh - 5.5) / 3.3) * 320;
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="मातीचा सामू व अन्नद्रव्य उपलब्धता">
            <defs>
              <linearGradient id="phGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#f97316" />
                <stop offset="45%" stop-color="#22c55e" />
                <stop offset="100%" stop-color="#a855f7" />
              </linearGradient>
            </defs>
            <rect x="50" y="85" width="320" height="28" rx="14" fill="url(#phGrad)" />
            <polygon points="${needleX},75 ${needleX - 9},56 ${needleX + 9},56" fill="#38bdf8" />
            <text x="${Math.max(30, needleX - 28)}" y="48" fill="#fff" font-size="13" font-weight="bold">pH ${mr(s.soilPh, 1)}</text>
            <rect x="50" y="145" width="${r.uptake * 3.2}" height="22" rx="6" fill="#38bdf8" />
            <text x="50" y="138" fill="#cbd5e1" font-size="12">अन्नद्रव्य शोषण क्षमता: ${mr(r.uptake)}% (EC: ${mr(s.soilEc, 1)})</text>
          </svg>`;
      }
    },
    {
      id: 'grape-disease',
      badge: 'विषय ६ • रोग-जोखीम मीटर',
      title: 'डाऊनी मिल्ड्यू (केवडा) व भुरी हवामान अलर्ट',
      summary: 'तापमान, सापेक्ष आर्द्रता आणि पानांवरील ओलसरपणावरून रोगाचा धोका ओळखा व प्रतिबंधात्मक उपाय करा.',
      scoreLabel: 'पीक सुरक्षितता निर्देशांक (%)',
      controls: [
        { key: 'humidity', label: 'सापेक्ष आर्द्रता (%)', min: 35, max: 98, step: 1, default: 78, unit: '%' },
        { key: 'tempC', label: 'तापमान (°C)', min: 12, max: 38, step: 1, default: 23, unit: '°C' }
      ],
      compute(s) {
        const downyRisk = s.humidity >= 80 && s.tempC >= 18 && s.tempC <= 26 ? 'अतिउच्च (डाऊनी धोका)' : s.humidity >= 70 ? 'मध्यम' : 'कमी';
        const powderyRisk = s.humidity >= 45 && s.humidity <= 70 && s.tempC >= 24 && s.tempC <= 32 ? 'उच्च (भुरी धोका)' : 'कमी';
        let riskScore = 20;
        if (downyRisk.startsWith('अतिउच्च')) riskScore = 88;
        else if (powderyRisk.startsWith('उच्च')) riskScore = 72;
        else if (downyRisk === 'मध्यम') riskScore = 50;

        const safety = 100 - riskScore;
        return {
          downyRisk,
          powderyRisk,
          safety,
          scoreValue: safety,
          metrics: [
            { label: 'डाऊनी (केवडा) धोका', value: downyRisk },
            { label: 'भुरी (Powdery) धोका', value: powderyRisk },
            { label: 'पीक सुरक्षितता', value: `${mr(safety)}%` }
          ],
          note:
            riskScore >= 70
              ? 'हवामान रोगास अनुकूल आहे! पहाटेचे दव व ढगाळ वातावरणात अंतर्प्रवाही व स्पर्शजन्य बुरशीनाशकाची प्रतिबंधात्मक फवारणी घ्या.'
              : 'सध्याचे हवामान तुलनेने सुरक्षित आहे; बागेत हवा खेळती ठेवा.'
        };
      },
      renderSvg(s, r) {
        const gaugeColor = r.safety >= 65 ? '#22c55e' : r.safety >= 40 ? '#f59e0b' : '#ef4444';
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="द्राक्ष रोग जोखीम मीटर">
            <circle cx="210" cy="120" r="76" fill="none" stroke="#1e293b" stroke-width="18" />
            <circle cx="210" cy="120" r="76" fill="none" stroke="${gaugeColor}" stroke-width="18"
              stroke-dasharray="${(r.safety / 100) * 477} 477" transform="rotate(-90 210 120)" />
            <text x="172" y="118" fill="#fff" font-size="22" font-weight="bold">${mr(r.safety)}%</text>
            <text x="166" y="140" fill="#cbd5e1" font-size="12">पीक सुरक्षितता</text>
            <text x="20" y="220" fill="#e2e8f0" font-size="12">आर्द्रता: ${mr(s.humidity)}% | तापमान: ${mr(s.tempC)}°C | ${r.downyRisk}</text>
          </svg>`;
      }
    }
  ];

  // =========================================================================
  // ONION LAB TOPICS (6)
  // =========================================================================
  const ONION_TOPICS = [
    {
      id: 'onion-daylength',
      badge: 'विषय १ • बल्ब वाढ व दिवस-लांबी',
      title: 'दिवस-लांबी (Photoperiod) व कांदा गाठ (Bulb) विकास',
      summary: 'रब्बी व खरीप कांद्यात १०–१२ तास (Short-Day) ते १२–१४ तास (Intermediate) दिवस-लांबीनुसार गाठ कशी भरते ते पहा.',
      scoreLabel: 'बल्ब विकास निर्देशांक (%)',
      controls: [
        { key: 'dayHours', label: 'दैनिक सूर्यप्रकाश तास (Day-Length)', min: 9.5, max: 14.5, step: 0.5, default: 11.5, unit: ' तास' },
        { key: 'varietyType', label: 'वाण प्रकार (10=Short, 12=Inter)', min: 10, max: 13, step: 1, default: 11, unit: 'h वाण' }
      ],
      compute(s) {
        const diff = s.dayHours - s.varietyType;
        const bulbIndex = Math.min(100, Math.max(15, Math.round(68 + diff * 22)));
        const diameterMm = Math.min(82, Math.max(24, Math.round(38 + bulbIndex * 0.42)));
        return {
          bulbIndex,
          diameterMm,
          scoreValue: bulbIndex,
          metrics: [
            { label: 'बल्ब विकास वेग', value: `${mr(bulbIndex)}%` },
            { label: 'अंदाजित कांदा व्यास', value: `${mr(diameterMm)} mm` },
            { label: 'वाण अनुकूलता', value: diff >= 0 ? 'गाठ भरणे सुरू' : 'फक्त पात वाढ' }
          ],
          note:
            diff >= 0
              ? 'दिवस-लांबी वाणाच्या गरजेइतकी (१०–१२ तास रब्बी / १२–१४ तास रांगडा) असल्याने पातीतील अन्नद्रव्ये वेगाने गाठीत उतरत आहेत.'
              : 'दिवस-लांबी कमी असल्याने झाड फक्त पातीची वाढ करेल; गाठ भरण्यास उशीर होईल.'
        };
      },
      renderSvg(s, r) {
        const bulbRx = 18 + (r.bulbIndex / 100) * 34;
        const bulbRy = 16 + (r.bulbIndex / 100) * 28;
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="कांदा दिवस लांबी व बल्ब विकास">
            <rect x="0" y="165" width="420" height="75" fill="#451a03" />
            <!-- Onion Leaves -->
            <path d="M210,145 Q185,75 165,35" fill="none" stroke="#22c55e" stroke-width="7" stroke-linecap="round" />
            <path d="M210,145 Q210,65 212,25" fill="none" stroke="#16a34a" stroke-width="8" stroke-linecap="round" />
            <path d="M210,145 Q235,75 255,38" fill="none" stroke="#22c55e" stroke-width="7" stroke-linecap="round" />
            <!-- Expanding Onion Bulb -->
            <ellipse cx="210" cy="175" rx="${bulbRx}" ry="${bulbRy}" fill="#e11d48" stroke="#fda4af" stroke-width="2" />
            <text x="18" y="28" fill="#38bdf8" font-size="13" font-weight="bold">दिवस-लांबी: ${mr(s.dayHours, 1)} तास | व्यास: ${mr(r.diameterMm)} mm</text>
            <text x="18" y="224" fill="#fde68a" font-size="12">बल्ब विकास निर्देशांक: ${mr(r.bulbIndex)}%</text>
          </svg>`;
      }
    },
    {
      id: 'onion-spacing',
      badge: 'विषय २ • लागवडीचे अंतर व उत्पादन',
      title: 'लागवड अंतर (Spacing) व प्रति हेक्टर रोपांची घनता',
      summary: '१५ × १० सें.मी. आदर्श अंतरावर सर्वाधिक बाजारयोग्य (A-ग्रेड) कांदा उत्पादन कसे मिळते ते तपासा.',
      scoreLabel: 'अंदाजित उत्पादन (टन/हेक्टर)',
      controls: [
        { key: 'rowCm', label: 'दोन ओळींतील अंतर (cm)', min: 10, max: 25, step: 1, default: 15, unit: ' cm' },
        { key: 'plantCm', label: 'दोन रोपांतील अंतर (cm)', min: 6, max: 18, step: 1, default: 10, unit: ' cm' }
      ],
      compute(s) {
        const plantsPerSqm = Math.round(10000 / (s.rowCm * s.plantCm));
        const distPenalty = Math.abs(15 - s.rowCm) * 1.1 + Math.abs(10 - s.plantCm) * 1.4;
        const yieldTonHa = Math.max(16, Number((38.5 - distPenalty).toFixed(1)));
        const gradeA = Math.min(92, Math.max(40, Math.round(86 - Math.max(0, 150 - s.rowCm * s.plantCm) * 0.45)));
        return {
          plantsPerSqm,
          yieldTonHa,
          gradeA,
          scoreValue: yieldTonHa,
          metrics: [
            { label: 'रोपे / चौ.मी.', value: `${mr(plantsPerSqm)} रोपे` },
            { label: 'अंदाजित उत्पादन', value: `${mr(yieldTonHa, 1)} टन/हे.` },
            { label: 'A-ग्रेड कांदा प्रमाण', value: `${mr(gradeA)}%` }
          ],
          note:
            s.rowCm === 15 && s.plantCm === 10
              ? '१५ × १० सें.मी. (६६ रोपे/चौ.मी.) हे शास्त्रीय प्रयोगांत सर्वाधिक उत्पादन व एकसमान आकाराचे कांदे देणारे आदर्श अंतर आहे.'
              : s.rowCm * s.plantCm < 120
              ? 'अंतर खूप दाट झाल्याने कांदे लहान (गोल्टी) राहतात आणि करपा रोगाचा प्रादुर्भाव वाढतो.'
              : 'अंतर जास्त ठेवल्याने कांदा मोठा होतो पण प्रति हेक्टर एकूण उत्पादन घटते व जोडकांदा प्रमाण वाढू शकते.'
        };
      },
      renderSvg(s, r) {
        const cols = Math.min(9, Math.max(4, Math.round(110 / s.plantCm)));
        const rows = Math.min(4, Math.max(2, Math.round(55 / s.rowCm)));
        let bulbs = '';
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const cx = 55 + col * (320 / cols);
            const cy = 62 + row * (115 / rows);
            const rad = Math.min(16, 7 + (s.rowCm * s.plantCm) / 35);
            bulbs += `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="#f43f5e" stroke="#fecdd3" stroke-width="1.5" />`;
          }
        }
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="कांदा लागवड अंतर ग्रिड">
            <rect x="30" y="38" width="360" height="150" rx="10" fill="#291509" stroke="#78350f" />
            ${bulbs}
            <text x="24" y="25" fill="#38bdf8" font-size="13" font-weight="bold">अंतर: ${mr(s.rowCm)} × ${mr(s.plantCm)} cm | ${mr(r.plantsPerSqm)} रोपे/चौ.मी.</text>
            <text x="24" y="218" fill="#cbd5e1" font-size="12">उत्पादन: ${mr(r.yieldTonHa, 1)} टन/हे. | A-ग्रेड: ${mr(r.gradeA)}%</text>
          </svg>`;
      }
    },
    {
      id: 'onion-irrigation',
      badge: 'विषय ३ • सिंचन पद्धत तुलना',
      title: 'सरी-वाफा (Flood) विरुद्ध तुषार (Sprinkler) व ठिबक (Drip)',
      summary: 'ठिबक सिंचनामुळे ५०–६०% पाण्याची बचत होते आणि कांद्याचा आकार व साठवण क्षमता सुधारते.',
      scoreLabel: 'पाणी बचत (%)',
      controls: [
        { key: 'method', label: 'पद्धत (1=सरी-वाफा, 2=तुषार, 3=ठिबक)', min: 1, max: 3, step: 1, default: 3, unit: '' },
        { key: 'soilType', label: 'जमीन प्रकार (1=हलकी, 2=मध्यम, 3=भारी)', min: 1, max: 3, step: 1, default: 2, unit: '' }
      ],
      compute(s) {
        const names = { 1: 'सरी-वाफा (Flood)', 2: 'तुषार (Sprinkler)', 3: 'ठिबक (Drip)' };
        const savingMap = { 1: 0, 2: 35, 3: 56 };
        const yieldBoostMap = { 1: 'सामान्य', 2: '+१२% वाढ', 3: '+२२% वाढ' };
        const saving = savingMap[s.method];
        return {
          methodName: names[s.method],
          saving,
          yieldBoost: yieldBoostMap[s.method],
          scoreValue: saving,
          metrics: [
            { label: 'सिंचन पद्धत', value: names[s.method] },
            { label: 'पाणी बचत', value: `${mr(saving)}%` },
            { label: 'उत्पादन परिणाम', value: yieldBoostMap[s.method] }
          ],
          note:
            s.method === 3
              ? 'ठिबक सिंचनाने ५५% पर्यंत पाणी वाचते, तण कमी उगवते आणि विद्राव्य खते थेट मुळांशी देता येतात.'
              : s.method === 2
              ? 'तुषार सिंचनाने ३५% पाणी वाचते, पण काढणीच्या २० दिवस आधी बंद करावे अन्यथा मान जाड होऊन सड वाढते.'
              : 'सरी-वाफा पद्धतीत पाण्याचा अपव्यय होतो आणि जादा ओलाव्यामुळे मुळकुज वाढू शकते.'
        };
      },
      renderSvg(s, r) {
        const waterY = s.method === 1 ? 152 : 168;
        const drops =
          s.method === 3
            ? '<circle class="anim-drip" cx="130" cy="115" r="5" fill="#38bdf8"/><circle class="anim-drip" cx="290" cy="115" r="5" fill="#38bdf8"/>'
            : s.method === 2
            ? '<circle class="anim-drip" cx="110" cy="80" r="4" fill="#38bdf8"/><circle class="anim-drip" cx="210" cy="70" r="4" fill="#38bdf8"/><circle class="anim-drip" cx="310" cy="80" r="4" fill="#38bdf8"/>'
            : '';
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="कांदा सिंचन पद्धत तुलना">
            <rect x="20" y="${waterY}" width="380" height="${220 - waterY}" fill="#0284c7" opacity="0.45" />
            ${drops}
            <ellipse cx="130" cy="165" rx="22" ry="18" fill="#e11d48" />
            <ellipse cx="290" cy="165" rx="22" ry="18" fill="#e11d48" />
            <text x="22" y="30" fill="#38bdf8" font-size="13" font-weight="bold">पद्धत: ${r.methodName}</text>
            <text x="22" y="214" fill="#e0f2fe" font-size="12">पाणी बचत: ${mr(r.saving)}% | उत्पादन: ${r.yieldBoost}</text>
          </svg>`;
      }
    },
    {
      id: 'onion-npk',
      badge: 'विषय ४ • खत नियोजन (NPK & Sulphur)',
      title: 'नत्र (N), पालाश (K) व गंधक (S) संतुलन',
      summary: 'जास्त नत्राने कांद्याची मान जाड (Double/Thick Neck) होते; पालाश व गंधकामुळे तिखटपणा व साठवण टिकते.',
      scoreLabel: 'साठवण गुणवत्ता गुण (%)',
      controls: [
        { key: 'nitrogenKg', label: 'नत्र (N) मात्रा (kg/हे.)', min: 50, max: 180, step: 10, default: 100, unit: ' kg' },
        { key: 'sulphurKg', label: 'गंधक (Sulphur) मात्रा (kg/हे.)', min: 0, max: 50, step: 5, default: 30, unit: ' kg' }
      ],
      compute(s) {
        const neckThick = s.nitrogenKg > 120;
        const quality = Math.min(100, Math.max(20, Math.round(78 + s.sulphurKg * 0.5 - Math.max(0, s.nitrogenKg - 105) * 0.65)));
        return {
          neckThick,
          quality,
          scoreValue: quality,
          metrics: [
            { label: 'कांद्याची मान', value: neckThick ? 'जाड मान (धोका)' : 'पातळ व घट्ट' },
            { label: 'गंधक तिखटपणा', value: s.sulphurKg >= 25 ? 'उत्तम' : 'कमी' },
            { label: 'साठवण गुणवत्ता', value: `${mr(quality)}%` }
          ],
          note: neckThick
            ? 'नत्र १२० kg/हे. पेक्षा जास्त झाल्याने मान जाड होते (Bolting/Thick neck) आणि चाळीत कांदा लवकर सडतो. लागवडीनंतर ४५ दिवसांनी नत्र बंद करा.'
            : 'संतुलित नत्र व ३०–४० kg गंधकामुळे कांद्याला आकर्षक लाल रंग, तिखटपणा आणि दीर्घ साठवण क्षमता मिळते.'
        };
      },
      renderSvg(s, r) {
        const neckW = r.neckThick ? 24 : 11;
        const leafHue = s.nitrogenKg > 120 ? '#14532d' : '#22c55e';
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="कांदा NPK व गंधक परिणाम">
            <rect x="${210 - neckW / 2}" y="55" width="${neckW}" height="85" fill="${leafHue}" rx="4" />
            <ellipse cx="210" cy="162" rx="44" ry="34" fill="#be123c" />
            <text x="20" y="28" fill="#38bdf8" font-size="13" font-weight="bold">नत्र: ${mr(s.nitrogenKg)} kg | गंधक: ${mr(s.sulphurKg)} kg</text>
            <text x="20" y="222" fill="#cbd5e1" font-size="12">मान स्थिती: ${r.neckThick ? 'जाड मान' : 'पातळ व घट्ट'} | गुणवत्ता: ${mr(r.quality)}%</text>
          </svg>`;
      }
    },
    {
      id: 'onion-storage',
      badge: 'विषय ५ • चाळ साठवण सिम्युलेटर',
      title: 'कांदा चाळ साठवण (Curing, आर्द्रता व वजन घट)',
      summary: 'योग्य सुकवण (Curing) आणि ६५–७०% आर्द्रतेत ४ महिन्यांनंतर होणारी वजन घट व सड नियंत्रित ठेवा.',
      scoreLabel: '४ महिन्यांनंतर शिल्लक साठा (%)',
      controls: [
        { key: 'curingDays', label: 'शेतात मान सुकवण (Curing दिवस)', min: 2, max: 15, step: 1, default: 10, unit: ' दिवस' },
        { key: 'storeRh', label: 'चाळीतील आर्द्रता (%)', min: 55, max: 90, step: 1, default: 68, unit: '%' }
      ],
      compute(s) {
        const rotLoss = Math.max(3, Math.round((15 - s.curingDays) * 1.4 + Math.max(0, s.storeRh - 70) * 1.1));
        const shrinkLoss = 11;
        const retained = Math.max(25, 100 - rotLoss - shrinkLoss);
        return {
          rotLoss,
          retained,
          scoreValue: retained,
          metrics: [
            { label: 'सड व कोंब नुकसान', value: `${mr(rotLoss)}%` },
            { label: 'नैसर्गिक वजन घट', value: `${mr(shrinkLoss)}%` },
            { label: 'विक्रीयोग्य शिल्लक', value: `${mr(retained)}%` }
          ],
          note:
            s.curingDays >= 8 && s.storeRh <= 72
              ? '८–१२ दिवस पातीसह सुकवण (Curing) व हवाशीर चाळीत ६५–७०% आर्द्रता ठेवल्यास नुकसान किमान राहते.'
              : 'अपुरी सुकवण किंवा जास्त आर्द्रतेमुळे काळी बुरशी (Aspergillus) व मऊ सड झपाट्याने पसरते.'
        };
      },
      renderSvg(s, r) {
        const keepW = r.retained * 3.0;
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="कांदा चाळ साठवण सिम्युलेटर">
            <!-- Chawl Roof & Slats -->
            <polygon points="40,65 210,25 380,65" fill="#334155" />
            <rect x="60" y="65" width="300" height="115" fill="none" stroke="#64748b" stroke-width="2" />
            <rect x="60" y="105" width="${keepW}" height="38" rx="6" fill="#22c55e" />
            <text x="65" y="96" fill="#38bdf8" font-size="13" font-weight="bold">शिल्लक साठा: ${mr(r.retained)}% (सड नुकसान: ${mr(r.rotLoss)}%)</text>
            <text x="60" y="212" fill="#cbd5e1" font-size="12">Curing: ${mr(s.curingDays)} दिवस | चाळ आर्द्रता: ${mr(s.storeRh)}%</text>
          </svg>`;
      }
    },
    {
      id: 'onion-pest',
      badge: 'विषय ६ • कीड-रोग अलर्ट (Thrips & Purple Blotch)',
      title: 'फुलकिडे (Thrips) व जांभळा करपा एकात्मिक नियंत्रण',
      summary: 'पातीवरील फुलकिड्यांच्या संख्येवरून आर्थिक नुकसान पातळी (ETL) व फवारणी निर्णय तपासा.',
      scoreLabel: 'पीक संरक्षण गुण (%)',
      controls: [
        { key: 'thripsPerPlant', label: 'प्रति रोप फुलकिडे संख्या', min: 2, max: 55, step: 1, default: 18, unit: ' कीड' },
        { key: 'blueTraps', label: 'निळे चिकट सापळे (प्रति एकर)', min: 0, max: 25, step: 5, default: 15, unit: ' सापळे' }
      ],
      compute(s) {
        const effectiveThrips = Math.max(1, Math.round(s.thripsPerPlant - s.blueTraps * 0.45));
        const etlCrossed = effectiveThrips >= 30;
        const health = Math.min(100, Math.max(15, Math.round(100 - effectiveThrips * 1.5)));
        return {
          effectiveThrips,
          etlCrossed,
          health,
          scoreValue: health,
          metrics: [
            { label: 'प्रभावी फुलकिडे/रोप', value: `${mr(effectiveThrips)}` },
            { label: 'ETL पातळी (३०/रोप)', value: etlCrossed ? 'ओलांडली (फवारणी करा)' : 'नियंत्रणात' },
            { label: 'पीक आरोग्य', value: `${mr(health)}%` }
          ],
          note: etlCrossed
            ? 'प्रति रोप ३० पेक्षा जास्त फुलकिडे आहेत! पातीवरील जखमांमधून जांभळा करपा (Purple Blotch) शिरतो—त्वरित शिफारस केलेली फवारणी घ्या.'
            : 'एकरी १५–२० निळे चिकट सापळे व निंबोळी अर्कामुळे फुलकिडे नियंत्रणात आहेत.'
        };
      },
      renderSvg(s, r) {
        const barColor = r.etlCrossed ? '#ef4444' : '#22c55e';
        return `
          <svg viewBox="0 0 420 240" role="img" aria-label="कांदा फुलकिडे व करपा अलर्ट">
            <rect x="45" y="75" width="330" height="32" rx="8" fill="#1e293b" />
            <rect x="45" y="75" width="${Math.min(330, r.effectiveThrips * 6)}" height="32" rx="8" fill="${barColor}" />
            <line x1="225" y1="62" x2="225" y2="122" stroke="#facc15" stroke-width="3" stroke-dasharray="4 3" />
            <text x="195" y="54" fill="#facc15" font-size="11">ETL मर्यादा (३०)</text>
            <text x="45" y="155" fill="#fff" font-size="13" font-weight="bold">प्रभावी फुलकिडे: ${mr(r.effectiveThrips)} / रोप | आरोग्य: ${mr(r.health)}%</text>
            <text x="45" y="185" fill="#cbd5e1" font-size="12">निळे सापळे: ${mr(s.blueTraps)} / एकर</text>
          </svg>`;
      }
    }
  ];

  // =========================================================================
  // LAB CONFIGS + QUICK CHECKS
  // =========================================================================
  const LAB_CONFIG = {
    grape: {
      id: 'grape',
      title: '🍇 GRAPES LAB — वैज्ञानिक द्राक्ष शेती प्रयोगशाळा',
      subtitle: 'छाटणी, कॅनॉपी, ठिबक सिंचन, Brix साखर, माती pH आणि रोग-हवामान यांवर थेट प्रयोग करा.',
      topics: GRAPE_TOPICS,
      quickCheck: {
        question: 'निर्यातक्षम व दर्जेदार द्राक्ष काढणीसाठी आदर्श साखर (TSS) पातळी किती असावी?',
        options: ['११ – १३ °Bx', '१६ – १९ °Bx', '२४ – २७ °Bx'],
        answerIndex: 1,
        explanation: 'बरोबर! १६ ते १९ °Bx दरम्यान गोडी व आम्लतेचे सर्वोत्तम संतुलन असते.'
      }
    },
    onion: {
      id: 'onion',
      title: '🧅 ONION LAB — वैज्ञानिक कांदा शेती प्रयोगशाळा',
      subtitle: 'दिवस-लांबी, लागवड अंतर, ठिबक सिंचन, NPK-गंधक, चाळ साठवण आणि फुलकिडे नियंत्रण तपासा.',
      topics: ONION_TOPICS,
      quickCheck: {
        question: 'शास्त्रीय प्रयोगांनुसार सर्वाधिक बाजारयोग्य कांदा उत्पादनासाठी आदर्श लागवड अंतर कोणते?',
        options: ['१५ × १० सें.मी.', '३० × २५ सें.मी.', '८ × ५ सें.मी.'],
        answerIndex: 0,
        explanation: 'बरोबर! १५ × १० सें.मी. अंतरावर प्रति चौ.मी. ~६६ रोपे बसून सर्वाधिक A-ग्रेड उत्पादन मिळते.'
      }
    }
  };

  // State per lab & topic
  const state = {
    activeLab: null,
    activeTopicId: null,
    controls: {},
    logs: {} // topicId -> Array<{ runNo, summary, score }>
  };

  function getTopicState(topic) {
    if (!state.controls[topic.id]) {
      const init = {};
      topic.controls.forEach((c) => {
        init[c.key] = c.default;
      });
      state.controls[topic.id] = init;
    }
    return state.controls[topic.id];
  }

  function renderExperimentLog(topic) {
    const runs = state.logs[topic.id] || [];
    const maxScore = Math.max(1, ...runs.map((r) => Number(r.score) || 0));

    const rowsHtml = runs.length
      ? runs
          .map(
            (run) => `
          <tr>
            <td>प्रयोग #${mr(run.runNo)}</td>
            <td>${run.summary}</td>
            <td><strong>${mr(run.score)}</strong></td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="3" style="color:#94a3b8;">अद्याप कोणताही प्रयोग नोंदवलेला नाही. वरील स्लायडर बदलून "हा प्रयोग नोंदवा" दाबा.</td></tr>`;

    const barsHtml = runs.length
      ? `<svg viewBox="0 0 420 130" style="width:100%;height:130px;" role="img" aria-label="प्रयोग तुलना स्तंभालेख">
          ${runs
            .map((run, idx) => {
              const barW = 44;
              const x = 24 + idx * 64;
              const h = Math.max(12, Math.round((Number(run.score) / maxScore) * 85));
              const y = 102 - h;
              return `
                <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="#22d3ee" />
                <text x="${x + 6}" y="${y - 5}" fill="#f8fafc" font-size="11">${mr(run.score)}</text>
                <text x="${x + 10}" y="118" fill="#94a3b8" font-size="11">#${mr(run.runNo)}</text>
              `;
            })
            .join('')}
        </svg>`
      : '';

    return `
      <div class="lab-log-card">
        <div class="log-actions">
          <strong>⚗️ प्रयोग-नोंदी (Experiment Log — कमाल ६ नोंदी)</strong>
          <div style="display:flex;gap:0.5rem;">
            <button type="button" class="record-run-btn" id="recordExpBtn">➕ हा प्रयोग नोंदवा</button>
            ${runs.length ? '<button type="button" class="lab-nav-btn" id="clearExpBtn">नोंदी पुसा</button>' : ''}
          </div>
        </div>
        <div class="log-table-scroll">
          <table class="exp-log-table">
            <thead>
              <tr>
                <th>प्रयोग</th>
                <th>निवडलेले घटक (Parameters)</th>
                <th>${topic.scoreLabel}</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        ${barsHtml ? `<div class="exp-chart-box">${barsHtml}</div>` : ''}
      </div>
    `;
  }

  function renderQuickCheck(lab) {
    const qc = lab.quickCheck;
    return `
      <div class="lab-quiz-card" style="margin-top:1.25rem;">
        <strong>🧠 झटपट विज्ञान चाचणी (Quick Check)</strong>
        <p style="margin:0.45rem 0;color:#e2e8f0;">${qc.question}</p>
        <div class="quiz-options-row">
          ${qc.options
            .map(
              (opt, idx) =>
                `<button type="button" class="quiz-opt-btn" data-qc-idx="${idx}">${opt}</button>`
            )
            .join('')}
        </div>
        <p id="qcFeedback" style="margin-top:0.6rem;font-weight:600;color:#38bdf8;"></p>
      </div>
    `;
  }

  function renderLabMenu(labId) {
    const root = document.getElementById('krishiLabsRoot');
    if (!root) return;
    const lab = LAB_CONFIG[labId];
    if (!lab) return;

    state.activeLab = labId;
    state.activeTopicId = null;

    const otherLab = labId === 'grape' ? 'onion' : 'grape';
    const otherLabel = labId === 'grape' ? '🧅 ONION LAB उघडा' : '🍇 GRAPES LAB उघडा';

    root.classList.remove('hidden');
    root.innerHTML = `
      <div class="lab-topbar">
        <div>
          <strong style="font-size:1.05rem;">${lab.title}</strong>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="lab-nav-btn primary" data-switch-lab="${otherLab}">${otherLabel}</button>
          <button type="button" class="lab-nav-btn" id="closeLabBtn">✖ प्रश्नमंजुषेकडे परत जा</button>
        </div>
      </div>

      <div class="lab-menu-wrap">
        <div class="lab-hero-banner">
          <h2 style="margin:0 0 0.4rem;color:#38bdf8;">${lab.title}</h2>
          <p style="margin:0;color:#cbd5e1;">${lab.subtitle}</p>
        </div>

        <div class="lab-topic-grid">
          ${lab.topics
            .map(
              (t) => `
              <button type="button" class="lab-topic-card" data-topic-id="${t.id}">
                <span class="topic-badge">${t.badge}</span>
                <h3>${t.title}</h3>
                <p>${t.summary}</p>
              </button>`
            )
            .join('')}
        </div>

        ${renderQuickCheck(lab)}
      </div>
    `;

    bindMenuEvents(root, lab);
  }

  function renderTopicScreen(labId, topicId) {
    const root = document.getElementById('krishiLabsRoot');
    if (!root) return;
    const lab = LAB_CONFIG[labId];
    const topic = lab?.topics.find((t) => t.id === topicId);
    if (!lab || !topic) return;

    state.activeLab = labId;
    state.activeTopicId = topicId;

    const tState = getTopicState(topic);
    const result = topic.compute(tState);

    root.classList.remove('hidden');
    root.innerHTML = `
      <div class="lab-topbar">
        <button type="button" class="lab-nav-btn primary" id="backToMenuBtn">⬅ सर्व विषय (मेनू)</button>
        <strong>${topic.title}</strong>
        <button type="button" class="lab-nav-btn" id="closeLabBtn">✖ प्रश्नमंजुषा</button>
      </div>

      <div class="lab-topic-wrap">
        <div class="lab-workbench">
          <div class="lab-stage-card">
            <div class="lab-svg-stage" id="topicSvgContainer">
              ${topic.renderSvg(tState, result)}
            </div>
            <div class="lab-metrics-strip" id="topicMetricsStrip">
              ${result.metrics
                .map(
                  (m) => `
                  <div class="metric-tile">
                    <div class="m-label">${m.label}</div>
                    <div class="m-val">${m.value}</div>
                  </div>`
                )
                .join('')}
            </div>
            <div class="lab-science-note" id="topicScienceNote">${result.note}</div>
          </div>

          <div class="lab-controls-card">
            <h3 style="margin:0 0 0.85rem;color:#38bdf8;">🎛️ प्रयोग घटक बदला (Live Controls)</h3>
            ${topic.controls
              .map(
                (c) => `
                <div class="lab-control-row">
                  <label for="ctrl_${c.key}">
                    <span>${c.label}</span>
                    <span id="val_${c.key}" style="color:#22d3ee;">${mr(tState[c.key])}${c.unit}</span>
                  </label>
                  <input
                    type="range"
                    id="ctrl_${c.key}"
                    data-ctrl-key="${c.key}"
                    min="${c.min}"
                    max="${c.max}"
                    step="${c.step}"
                    value="${tState[c.key]}"
                  />
                </div>`
              )
              .join('')}
          </div>
        </div>

        <div id="experimentLogMount">
          ${renderExperimentLog(topic)}
        </div>
      </div>
    `;

    bindTopicEvents(root, lab, topic);
  }

  function bindMenuEvents(root, lab) {
    root.querySelector('#closeLabBtn')?.addEventListener('click', () => {
      playClick();
      closeLab();
    });

    root.querySelector('[data-switch-lab]')?.addEventListener('click', (e) => {
      playClick();
      openLab(e.currentTarget.getAttribute('data-switch-lab'));
    });

    root.querySelectorAll('[data-topic-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playClick();
        renderTopicScreen(lab.id, btn.getAttribute('data-topic-id'));
      });
    });

    root.querySelectorAll('[data-qc-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.getAttribute('data-qc-idx'));
        const isCorrect = chosen === lab.quickCheck.answerIndex;
        root.querySelectorAll('[data-qc-idx]').forEach((b, i) => {
          b.classList.remove('correct', 'wrong');
          if (i === lab.quickCheck.answerIndex) b.classList.add('correct');
          else if (i === chosen) b.classList.add('wrong');
        });
        const fb = root.querySelector('#qcFeedback');
        if (fb) fb.textContent = isCorrect ? lab.quickCheck.explanation : `चूक! योग्य उत्तर: ${lab.quickCheck.options[lab.quickCheck.answerIndex]}`;
        if (window.KrishiEventSfx) {
          window.KrishiEventSfx.play(isCorrect ? 'correct' : 'wrong');
        }
      });
    });
  }

  function bindTopicEvents(root, lab, topic) {
    root.querySelector('#backToMenuBtn')?.addEventListener('click', () => {
      playClick();
      renderLabMenu(lab.id);
    });

    root.querySelector('#closeLabBtn')?.addEventListener('click', () => {
      playClick();
      closeLab();
    });

    const tState = getTopicState(topic);

    topic.controls.forEach((c) => {
      const input = root.querySelector(`#ctrl_${c.key}`);
      if (!input) return;
      input.addEventListener('input', () => {
        tState[c.key] = Number(input.value);
        const valSpan = root.querySelector(`#val_${c.key}`);
        if (valSpan) valSpan.textContent = `${mr(tState[c.key])}${c.unit}`;

        const res = topic.compute(tState);
        const svgBox = root.querySelector('#topicSvgContainer');
        if (svgBox) svgBox.innerHTML = topic.renderSvg(tState, res);

        const metricsStrip = root.querySelector('#topicMetricsStrip');
        if (metricsStrip) {
          metricsStrip.innerHTML = res.metrics
            .map(
              (m) => `
              <div class="metric-tile">
                <div class="m-label">${m.label}</div>
                <div class="m-val">${m.value}</div>
              </div>`
            )
            .join('');
        }

        const noteBox = root.querySelector('#topicScienceNote');
        if (noteBox) noteBox.textContent = res.note;
      });
    });

    function wireLogButtons() {
      const mount = root.querySelector('#experimentLogMount');
      if (!mount) return;

      mount.querySelector('#recordExpBtn')?.addEventListener('click', () => {
        playClick();
        const res = topic.compute(tState);
        const list = state.logs[topic.id] || [];
        const summary = topic.controls.map((c) => `${c.label.split(' ')[0]}: ${mr(tState[c.key])}${c.unit}`).join(' | ');
        const nextNo = list.length ? list[list.length - 1].runNo + 1 : 1;
        const updated = [...list, { runNo: nextNo, summary, score: res.scoreValue }].slice(-6);
        state.logs[topic.id] = updated;
        mount.innerHTML = renderExperimentLog(topic);
        wireLogButtons();
      });

      mount.querySelector('#clearExpBtn')?.addEventListener('click', () => {
        playClick();
        state.logs[topic.id] = [];
        mount.innerHTML = renderExperimentLog(topic);
        wireLogButtons();
      });
    }

    wireLogButtons();
  }

  function openLab(labId) {
    if (!LAB_CONFIG[labId]) return;
    window.location.hash = `lab-${labId}`;
    renderLabMenu(labId);
  }

  function closeLab() {
    const root = document.getElementById('krishiLabsRoot');
    if (root) root.classList.add('hidden');
    state.activeLab = null;
    state.activeTopicId = null;
    if (window.location.hash.startsWith('#lab-')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  function checkHashRoute() {
    const h = window.location.hash;
    if (h === '#lab-grape') renderLabMenu('grape');
    else if (h === '#lab-onion') renderLabMenu('onion');
  }

  function initLabs() {
    document.querySelectorAll('[data-open-lab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playClick();
        openLab(btn.getAttribute('data-open-lab'));
      });
    });

    window.addEventListener('hashchange', checkHashRoute);
    checkHashRoute();
  }

  window.KrishiLabs = {
    openLab,
    closeLab,
    renderTopicScreen,
    LAB_CONFIG
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLabs);
  } else {
    initLabs();
  }
})();
