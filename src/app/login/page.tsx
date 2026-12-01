"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Phone,
  ShieldCheck,
  Sprout,
  User,
  Zap,
} from "lucide-react";
import {
  formatIndianMobile,
  getStoredSession,
  isValidIndianMobile,
  normalizeIndianMobile,
  saveSession,
} from "@/lib/auth";

type LoginStep = "phone" | "otp";

function generateFourDigitOtp(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export default function LoginPage() {
  const router = useRouter();

  const [step, setStep] = useState<LoginStep>("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [farmerName, setFarmerName] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [alreadyLoggedInPhone, setAlreadyLoggedInPhone] = useState<string | null>(null);

  useEffect(() => {
    const existing = getStoredSession();
    if (existing) {
      setAlreadyLoggedInPhone(formatIndianMobile(existing.phone));
    }
  }, []);

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalized = normalizeIndianMobile(phoneInput);
    if (!isValidIndianMobile(normalized)) {
      setError("Please enter a valid 10-digit Indian mobile number (starting with 6–9).");
      return;
    }

    const code = generateFourDigitOtp();
    setPhoneInput(normalized);
    setGeneratedOtp(code);
    setOtpInput("");
    setStep("otp");
  };

  const handleResendOtp = () => {
    setError(null);
    setGeneratedOtp(generateFourDigitOtp());
    setOtpInput("");
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedOtp = otpInput.replace(/\D/g, "").slice(0, 4);
    if (cleanedOtp.length !== 4) {
      setError("Please enter the 4-digit OTP.");
      return;
    }

    if (cleanedOtp !== generatedOtp) {
      setError("Incorrect OTP. Please enter the 4-digit Demo Mode OTP shown above.");
      return;
    }

    saveSession({
      phone: phoneInput,
      name: farmerName.trim() || "Kisan User",
      loggedInAt: new Date().toISOString(),
    });
    router.push("/");
  };

  const handleDemoLogin = () => {
    saveSession({
      phone: "9876543210",
      name: farmerName.trim() || "Kisan User",
      loggedInAt: new Date().toISOString(),
    });
    router.push("/");
  };

  return (
    <div className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4 text-emerald-600" />
          <span>Back to Crop Doctor</span>
        </Link>

        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
          OTP Login
        </span>
      </div>

      {/* Main Auth Card */}
      <main className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-2xl border border-emerald-200/80 bg-white p-6 shadow-sm sm:p-7">
          {/* Brand Header */}
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-sm shadow-emerald-700/20">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Kisan Sahayak Login
              </h1>
              <p className="text-xs text-slate-500">
                किसान सहायक · Quick Mobile OTP Access
              </p>
            </div>
          </div>

          {alreadyLoggedInPhone && (
            <div className="mb-5 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Signed in as <strong>{alreadyLoggedInPhone}</strong>
                </span>
              </div>
              <Link
                href="/"
                className="font-bold text-emerald-700 underline underline-offset-2 hover:text-emerald-900"
              >
                Open App
              </Link>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          {step === "phone" ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="mobile-number"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Mobile Number / मोबाइल नंबर <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
                  <span className="flex items-center gap-1.5 border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-700">
                    <Phone className="h-4 w-4 text-emerald-600" />
                    +91
                  </span>
                  <input
                    id="mobile-number"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    value={phoneInput}
                    onChange={(e) => {
                      setError(null);
                      setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10));
                    }}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 text-sm font-medium tracking-wide text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Enter your 10-digit Indian mobile number
                </p>
              </div>

              <div>
                <label
                  htmlFor="farmer-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Farmer Name / किसान का नाम (Optional)
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
                  <span className="pl-3 text-slate-400">
                    <User className="h-4 w-4" />
                  </span>
                  <input
                    id="farmer-name"
                    type="text"
                    maxLength={60}
                    value={farmerName}
                    onChange={(e) => setFarmerName(e.target.value)}
                    placeholder="Kisan User"
                    className="w-full px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-700/20 transition hover:from-emerald-700 hover:to-emerald-800"
              >
                <KeyRound className="h-4 w-4" />
                <span>Send OTP / OTP भेजें</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {/* Demo Mode OTP Banner */}
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                  Instant Demo Verification
                </p>
                <p className="mt-1 text-base font-bold text-amber-950">
                  Demo Mode OTP:{" "}
                  <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono tracking-widest text-emerald-700 ring-1 ring-amber-300">
                    {generatedOtp}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-amber-800">
                  Sent to {formatIndianMobile(phoneInput)}
                </p>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="otp-code"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Enter 4-Digit OTP
                  </label>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                  >
                    Resend OTP
                  </button>
                </div>
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => {
                    setError(null);
                    setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                  }}
                  placeholder="• • • •"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.6em] text-slate-900 placeholder:tracking-widest placeholder:text-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-700/20 transition hover:from-emerald-700 hover:to-emerald-800"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Verify &amp; Login</span>
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setOtpInput("");
                    setStep("phone");
                  }}
                  className="text-xs font-semibold text-slate-600 underline underline-offset-2 hover:text-emerald-700"
                >
                  Change Number
                </button>
              </div>
            </form>
          )}

          {/* Divider + 1-Click Demo Login */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              OR
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={handleDemoLogin}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50/80 px-4 py-2.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100"
          >
            <Zap className="h-4 w-4 text-amber-600" />
            <span>1-Click Demo Login (+91 98765 43210)</span>
          </button>
        </div>
      </main>

      <p className="text-center text-xs text-slate-500">
        Need immediate crop help? Call{" "}
        <span className="font-semibold text-emerald-800">
          Kisan Call Centre: 1800-180-1551
        </span>
      </p>
    </div>
  );
}
