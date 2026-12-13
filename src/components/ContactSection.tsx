import { FormEvent, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

interface ContactSectionProps {
  contactImageSrc: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export default function ContactSection({ contactImageSrc, inputRef }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [tourType, setTourType] = useState<'in-person' | 'video'>('in-person');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your name so we know who to ask for.');
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setError('Please provide either a phone number or an email address.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitted(true);
  };

  return (
    <section
      id="contact"
      className="relative w-full overflow-hidden bg-[#3c6280]"
    >
      {/* Background Upward Architectural Dusk Photograph */}
      <div className="relative pt-24 md:pt-32 pb-10 md:pb-14 px-4 sm:px-6 md:px-10">
        <img
          src={contactImageSrc}
          alt="Upward twilight view of AERA vertical charred cedar house glowing with warm interior light"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#4c7595]/85 via-[#3d6381]/40 to-[#141c24]/80"
        />

        {/* Headline */}
        <div className="relative z-10 text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-white/95">
            <span aria-hidden="true" className="text-white/70">•</span>
            <span>Contact</span>
          </div>

          <h2
            className="mt-4 font-display font-light text-white tracking-[-0.03em] leading-[1.12]"
            style={{
              fontSize: 'clamp(2.1rem, 4.4vw, 3.6rem)',
              textWrap: 'balance',
            }}
          >
            Come and see it
            <br />
            photographs undersell it
          </h2>
        </div>

        {/* Floating White Lead-Capture Card matching Video 2 00:12 & Video 3 00:12 */}
        <div className="relative z-10 mt-28 sm:mt-40 md:mt-52 max-w-[1200px] mx-auto bg-white rounded-3xl p-6 sm:p-8 md:p-10 shadow-[0_24px_64px_rgba(0,0,0,0.28)]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <p className="text-sm sm:text-[15px] text-[#52525B] leading-relaxed max-w-md">
              Leave your details and we&apos;ll walk you through it in person, or arrange a live video tour whenever suits. We reply the same day.
            </p>

            {/* Viewing mode selector */}
            <div className="inline-flex items-center p-1 bg-[#F4F4F5] rounded-xl self-start md:self-auto">
              <button
                type="button"
                onClick={() => setTourType('in-person')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tourType === 'in-person'
                    ? 'bg-white text-[#141414] shadow-sm'
                    : 'text-[#52525B] hover:text-[#141414]'
                }`}
              >
                In-person viewing
              </button>
              <button
                type="button"
                onClick={() => setTourType('video')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  tourType === 'video'
                    ? 'bg-white text-[#141414] shadow-sm'
                    : 'text-[#52525B] hover:text-[#141414]'
                }`}
              >
                Live video tour
              </button>
            </div>
          </div>

          {submitted ? (
            <div className="mt-8 rounded-2xl bg-[#F5F5F6] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#141414] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-medium text-[#141414]">
                    Viewing request received
                  </h3>
                  <p className="mt-1 text-sm text-[#52525B]">
                    Thank you, {name}. Our private sales architect will contact you today to confirm your {tourType === 'in-person' ? 'on-site mountain viewing' : 'live video walkthrough'}.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setPhone('');
                  setEmail('');
                }}
                className="px-4 py-2 rounded-xl border border-black/15 text-xs font-medium text-[#141414] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Send another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                <label className="block">
                  <span className="sr-only">Name</span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Name"
                    required
                    className="w-full pb-3 border-b border-black/15 focus:border-[#141414] bg-transparent text-sm text-[#141414] placeholder:text-[#71717a] outline-none transition-colors"
                  />
                </label>

                <label className="block">
                  <span className="sr-only">Phone</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone"
                    className="w-full pb-3 border-b border-black/15 focus:border-[#141414] bg-transparent text-sm text-[#141414] placeholder:text-[#71717a] outline-none transition-colors"
                  />
                </label>

                <label className="block">
                  <span className="sr-only">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="w-full pb-3 border-b border-black/15 focus:border-[#141414] bg-transparent text-sm text-[#141414] placeholder:text-[#71717a] outline-none transition-colors"
                  />
                </label>
              </div>

              {error && (
                <p role="alert" className="mt-4 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="group mt-7 w-full flex items-center justify-between bg-[#141414] hover:bg-[#222225] text-white rounded-xl pl-5 pr-2 py-2 text-sm font-medium transition-colors cursor-pointer"
              >
                <span>Book a viewing</span>
                <span className="w-9 h-9 rounded-lg bg-white text-[#141414] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Quiet Editorial Footer */}
        <footer className="relative z-10 mt-10 max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/75">
          <span>AERA Residence · Private Freehold Sale</span>
          <span>240 m² · 0.45 Acres · South Ridge</span>
        </footer>
      </div>
    </section>
  );
}
