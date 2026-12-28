import React, { useState } from 'react';

interface LegalModalProps {
  initialDoc: 'privacy' | 'terms';
  onClose: () => void;
}

const LegalModal: React.FC<LegalModalProps> = ({ initialDoc, onClose }) => {
  const [activeDoc, setActiveDoc] = useState<'privacy' | 'terms'>(initialDoc);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveDoc('privacy')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                activeDoc === 'privacy'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setActiveDoc('terms')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                activeDoc === 'terms'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Terms of Service
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal viewer"
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-5 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {activeDoc === 'privacy' ? (
            <>
              <div>
                <h2 className="text-xl font-black text-white">Privacy Policy</h2>
                <p className="text-[11px] text-slate-500 mt-1">
                  Effective Date: December 28, 2026 • Don&apos;s Grounded AI Empire (com.donsempire)
                </p>
              </div>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">1. Overview</h3>
                <p>
                  Don&apos;s Grounded AI Empire (&ldquo;the App&rdquo;) is published by Don&apos;s Empire. We respect
                  your privacy and minimize data collection. This policy explains what information is processed when you
                  use the App on Android, Amazon Fire OS, Samsung Galaxy, or web browsers.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">2. On-Device Storage</h3>
                <p>
                  Preferences such as your optional Gemini API key, optional custom API server URL, search history, and
                  daily reward progress are stored locally on your device using browser/WebView storage. You can clear
                  this data at any time in App Settings or your device&apos;s application storage settings.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">3. AI Requests &amp; Microphone Access</h3>
                <p>
                  When you submit a prompt, file attachment, or voice recording, the content you enter is transmitted
                  over HTTPS to Google&apos;s Gemini API (or the optional hosted API server you configure in Settings)
                  solely to generate your requested response. Microphone access is only requested when you explicitly
                  tap a voice recording or live audio button.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">4. No Third-Party Ad SDKs or Data Sales</h3>
                <p>
                  The App does not include Google AdMob or third-party advertising SDKs, and Don&apos;s Empire does not
                  sell your personal information to third parties.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">5. Informational Use Disclaimer</h3>
                <p>
                  AI responses across legal, medical, financial, and trade modules are for general informational and
                  educational purposes only. Do not submit sensitive protected health information (PHI) or confidential
                  privileged records if you do not wish them processed by your configured AI provider.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">6. Contact</h3>
                <p>
                  Questions or privacy requests may be sent to{' '}
                  <a href="mailto:dondonaldson800@gmail.com" className="text-indigo-400 underline">
                    dondonaldson800@gmail.com
                  </a>.
                </p>
              </section>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-xl font-black text-white">Terms of Service</h2>
                <p className="text-[11px] text-slate-500 mt-1">
                  Effective Date: December 28, 2026 • Don&apos;s Grounded AI Empire (com.donsempire)
                </p>
              </div>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">1. Acceptance of Terms</h3>
                <p>
                  By installing or using Don&apos;s Grounded AI Empire (&ldquo;the App&rdquo;), you agree to these Terms
                  of Service and applicable app storefront policies.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">2. Informational AI Output</h3>
                <p>
                  The App provides AI-assisted tools and interactive calculators across 20 domains. AI outputs may be
                  incomplete or inaccurate and do not constitute legal, medical, tax, financial, or engineering advice.
                  Always consult a licensed professional before acting on critical matters.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">3. User-Provided API Keys</h3>
                <p>
                  If you supply your own Gemini API key in Settings, you are responsible for complying with Google&apos;s
                  API terms and managing any usage or billing associated with your key.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">4. Acceptable Use</h3>
                <p>
                  You agree not to use the App for unlawful activity, abuse, or infringement of third-party rights.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">5. Limitation of Liability</h3>
                <p>
                  The App is provided &ldquo;as is&rdquo; without warranties of any kind. To the maximum extent
                  permitted by law, Don&apos;s Empire is not liable for indirect, incidental, or consequential damages
                  arising from use of the App.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">6. Contact</h3>
                <p>
                  For support or legal notices, email{' '}
                  <a href="mailto:dondonaldson800@gmail.com" className="text-indigo-400 underline">
                    dondonaldson800@gmail.com
                  </a>.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalModal;
