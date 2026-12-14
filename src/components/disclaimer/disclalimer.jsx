import React from 'react';

function Disclaimer() {
  return (
    <div className="bg-zinc-50 text-zinc-800 min-h-screen">
      
      {/* =========================================================
          HEADER
      ========================================================== */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="min-h-16 flex items-center justify-between gap-4">
            
            {/* LOGO / WEBSITE NAME */}
            <a href="index.html" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                <img src="/logo.png" alt="Logo" />
              </div>
              <div>
                <h1 className="font-bold text-zinc-900 text-sm sm:text-base">
                  CG Gramin Sadhna Kendra
                </h1>
                <p className="text-xs text-zinc-500">
                  आध्यात्मिक साधना एवं मार्गदर्शन
                </p>
              </div>
            </a>

            {/* BACK BUTTON */}
            <a
              href="index.html"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-sm font-semibold transition-all"
            >
              <i className="fa-solid fa-arrow-left"></i>
              <span className="hidden sm:inline">Back</span>
            </a>

          </div>
        </div>
      </header>

      {/* =========================================================
          MAIN CONTENT
      ========================================================== */}
      <main className="py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* PAGE TITLE */}
          <div className="text-center mb-10">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-50 text-orange-600 text-sm font-semibold mb-4">
              <i className="fa-solid fa-triangle-exclamation"></i>
              Important Information
            </span>

            <h2 className="text-3xl sm:text-4xl font-bold text-zinc-900 mb-3">
              Disclaimer
            </h2>

            <p className="text-lg text-zinc-600">
              अस्वीकरण
            </p>

            <p className="text-sm text-zinc-500 mt-3">
              Last Updated / अंतिम अपडेट: <strong>7 October 2026</strong>
            </p>
          </div>

          {/* IMPORTANT DISCLAIMER BOX */}
          <div className="mb-8 p-5 sm:p-6 rounded-2xl bg-orange-50 border border-orange-200">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-circle-exclamation text-lg"></i>
              </div>
              <div>
                <h3 className="font-bold text-orange-900 mb-2">
                  महत्वपूर्ण अस्वीकरण • Important Disclaimer
                </h3>
                <p className="text-sm sm:text-base text-orange-900/80 leading-relaxed">
                  यहाँ दी गई साधना एवं आध्यात्मिक जानकारी किसी निश्चित परिणाम की गारंटी नहीं देती। इनसे संबंधित कोई वैज्ञानिक या चिकित्सीय प्रमाण प्रस्तुत नहीं किया जा रहा है। किसी भी साधना या सेवा में भाग लेना व्यक्ति की अपनी इच्छा, समझ और जिम्मेदारी पर है।
                </p>
              </div>
            </div>
          </div>

          {/* DISCLAIMER CONTENT ARTICLE */}
          <article className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">

            {/* Section 01 */}
            <section className="p-6 sm:p-8 border-b border-zinc-100">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  01
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-3">
                    सामान्य जानकारी
                    <span className="block text-sm font-semibold text-orange-600 mt-1">
                      General Information
                    </span>
                  </h3>
                  <p className="text-zinc-600 leading-relaxed">
                    इस वेबसाइट पर उपलब्ध साधना, आध्यात्मिक प्रक्रिया, गुरु दीक्षा, मंत्र, विधि, अनुभव, लाभ एवं अन्य संबंधित जानकारी आध्यात्मिक एवं पारंपरिक मान्यताओं/प्रथाओं पर आधारित है।
                  </p>
                  <p className="text-zinc-600 leading-relaxed mt-3">
                    The information provided on this website regarding Sadhna, spiritual practices, Guru Diksha, mantras, procedures, experiences and benefits is based on spiritual and traditional beliefs and practices.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 02 */}
            <section className="p-6 sm:p-8 border-b border-zinc-100">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  02
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-3">
                    कोई प्रमाण या गारंटी नहीं
                    <span className="block text-sm font-semibold text-orange-600 mt-1">
                      No Proof or Guarantee
                    </span>
                  </h3>
                  <p className="text-zinc-600 leading-relaxed">
                    इन साधनाओं या आध्यात्मिक प्रक्रियाओं से संबंधित किसी भी प्रकार के परिणाम, प्रभाव या लाभ का कोई वैज्ञानिक, चिकित्सीय या अन्य प्रमाण प्रस्तुत नहीं किया जा रहा है।
                  </p>
                  <p className="text-zinc-600 leading-relaxed mt-3">
                    No scientific, medical, or other proven evidence is being presented or claimed for any specific result, effect, benefit, or outcome associated with these practices.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 03 */}
            <section className="p-6 sm:p-8 border-b border-zinc-100">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  03
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-3">
                    परिणाम की कोई गारंटी नहीं
                    <span className="block text-sm font-semibold text-orange-600 mt-1">
                      No Guarantee of Results
                    </span>
                  </h3>
                  <p className="text-zinc-600 leading-relaxed">
                    प्रत्येक व्यक्ति का अनुभव और परिणाम अलग-अलग हो सकता है। वेबसाइट पर दी गई किसी भी जानकारी को किसी निश्चित परिणाम या प्रभाव की गारंटी अथवा वादा न समझें।
                  </p>
                  <p className="text-zinc-600 leading-relaxed mt-3">
                    Individual experiences and results may vary from person to person. Nothing on this website should be understood as a guarantee or promise of any particular result or effect.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 04 */}
            <section className="p-6 sm:p-8 border-b border-zinc-100">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  04
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-3">
                    आपकी अपनी जिम्मेदारी
                    <span className="block text-sm font-semibold text-orange-600 mt-1">
                      Your Own Responsibility
                    </span>
                  </h3>
                  <p className="text-zinc-600 leading-relaxed">
                    यदि कोई व्यक्ति यहां उपलब्ध किसी साधना, आध्यात्मिक प्रक्रिया, विधि या सेवा को अपनी इच्छा से करता है या उसमें भाग लेता है, तो वह ऐसा अपने स्वयं के निर्णय और जोखिम पर करता है।
                  </p>
                  <p className="text-zinc-600 leading-relaxed mt-3">
                    If any person chooses to participate in or practice any Sadhna, spiritual process, method, or service mentioned on this website, they do so voluntarily, at their own discretion and at their own risk.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 05 */}
            <section className="p-6 sm:p-8 border-b border-zinc-100">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  05
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-3">
                    हमारी जिम्मेदारी
                    <span className="block text-sm font-semibold text-orange-600 mt-1">
                      Our Responsibility
                    </span>
                  </h3>
                  <p className="text-zinc-600 leading-relaxed">
                    CG Gramin Sadhna Kendra किसी भी व्यक्ति को होने वाले किसी भी परिणाम, हानि, नुकसान, असुविधा या व्यक्तिगत अनुभव के लिए जिम्मेदार नहीं होगा, जो किसी व्यक्ति की स्वेच्छा से किसी साधना या सेवा में भाग लेने के कारण उत्पन्न हो सकता है।
                  </p>
                  <p className="text-zinc-600 leading-relaxed mt-3">
                    CG Gramin Sadhna Kendra shall not be held responsible for any result, loss, damage, inconvenience, personal experience, or consequence arising from a person's voluntary participation in any Sadhna or related service.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 06 */}
            <section className="p-6 sm:p-8 border-b border-zinc-100">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  06
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-3">
                    स्वास्थ्य संबंधी सूचना
                    <span className="block text-sm font-semibold text-orange-600 mt-1">
                      Health Disclaimer
                    </span>
                  </h3>
                  <p className="text-zinc-600 leading-relaxed">
                    इस वेबसाइट की जानकारी किसी भी प्रकार की चिकित्सा, उपचार या स्वास्थ्य संबंधी professional advice का विकल्प नहीं है।
                  </p>
                  <p className="text-zinc-600 leading-relaxed mt-3">
                    The information provided on this website is not a substitute for professional medical, psychological, or healthcare advice.
                  </p>
                  <p className="text-zinc-600 leading-relaxed mt-3">
                    किसी स्वास्थ्य या चिकित्सा समस्या के लिए योग्य डॉक्टर या संबंधित professional से सलाह लें।
                  </p>
                </div>
              </div>
            </section>

            {/* Section 07 */}
            <section className="p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  07
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-3">
                    Disclaimer की स्वीकृति
                    <span className="block text-sm font-semibold text-orange-600 mt-1">
                      Acceptance of Disclaimer
                    </span>
                  </h3>
                  <p className="text-zinc-600 leading-relaxed">
                    इस वेबसाइट का उपयोग करके या यहां उपलब्ध किसी साधना अथवा सेवा में स्वेच्छा से भाग लेकर आप पुष्टि करते हैं कि आपने इस Disclaimer को पढ़ा, समझा और स्वीकार किया है।
                  </p>
                  <p className="text-zinc-600 leading-relaxed mt-3">
                    By using this website or voluntarily participating in any Sadhna or service described on this website, you acknowledge that you have read, understood, and accepted this Disclaimer.
                  </p>
                </div>
              </div>
            </section>

          </article>

          {/* FINAL NOTICE */}
          <div className="mt-8 p-5 sm:p-6 rounded-2xl bg-zinc-900 text-white">
            <div className="flex items-start gap-4">
              <i className="fa-solid fa-shield-halved text-orange-400 text-xl mt-1"></i>
              <div>
                <h3 className="font-bold mb-2">
                  Please Read Carefully • कृपया ध्यानपूर्वक पढ़ें
                </h3>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  किसी भी साधना या सेवा को शुरू करने से पहले उसकी पूरी जानकारी पढ़ें और अपनी समझ एवं विवेक के आधार पर निर्णय लें।
                  <br /><br />
                  Please read all relevant information carefully and make your own informed decision before participating in any Sadhna or related service.
                </p>
              </div>
            </div>
          </div>

          {/* BACK TO HOME */}
          <div className="text-center mt-8">
            <a
              href="index.html"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold transition-all shadow-sm"
            >
              <i className="fa-solid fa-house"></i>
              Home पर वापस जाएँ
            </a>
          </div>

        </div>
      </main>

      {/* =========================================================
          FOOTER
      ========================================================== */}
      <footer className="border-t border-zinc-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center">
            <p className="text-sm text-zinc-500">
              © 2026 <strong className="text-zinc-700">CG Gramin Sadhna Kendra</strong>. All Rights Reserved.
            </p>
            <p className="text-xs text-zinc-400 mt-2">
              Disclaimer • Privacy Policy • Terms & Conditions
            </p>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default Disclaimer;