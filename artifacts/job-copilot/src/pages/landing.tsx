import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, Zap, Target, Briefcase } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-white">
      <header className="flex h-16 items-center justify-between px-6 border-b border-gray-100">
        <div className="flex items-center gap-2 font-bold text-xl text-gray-900 tracking-tight">
          <img src={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/logo.svg`} alt="Logo" className="w-6 h-6" />
          AI Copilot
        </div>
        <div className="flex gap-4 items-center">
          <Link href="/sign-in">
            <Button variant="ghost" className="text-gray-600 hover:text-gray-900">Sign In</Button>
          </Link>
          <Link href="/sign-up">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-6">Get Started</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center">
        <section className="w-full py-24 md:py-32 flex flex-col items-center text-center px-4 max-w-5xl mx-auto">
          <div className="inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-sm text-indigo-800 mb-8 font-medium">
            <Zap className="mr-2 h-4 w-4 text-indigo-600" />
            The unfair advantage for job seekers
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-gray-900 mb-6 max-w-4xl leading-tight">
            From job posting to perfect application in <span className="text-indigo-600">under 5 minutes.</span>
          </h1>
          <p className="text-xl text-gray-600 mb-10 max-w-2xl">
            A precision instrument that analyzes jobs, measures resume fit, tailors content, and prepares you for interviews—all driven by advanced AI.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/sign-up">
              <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-8 h-14 text-lg w-full sm:w-auto shadow-lg shadow-indigo-200">
                Start for free <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </section>

        <section className="w-full bg-slate-50 py-24 px-6 border-t border-gray-100">
          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-12">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-start">
              <div className="h-12 w-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-6">
                <Target className="h-6 w-6 text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Precision Matching</h3>
              <p className="text-gray-600 leading-relaxed">
                We analyze the exact requirements of any job description and score your resume against them instantly.
              </p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-start">
              <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center mb-6">
                <Briefcase className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Tailored Materials</h3>
              <p className="text-gray-600 leading-relaxed">
                Generate highly-targeted resume variations and cover letters that speak directly to the hiring manager.
              </p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-start">
              <div className="h-12 w-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-6">
                <Zap className="h-6 w-6 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Interview Ready</h3>
              <p className="text-gray-600 leading-relaxed">
                Get custom interview prep sessions with likely questions and strategy based on your unique profile and the job.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 border-t border-gray-100 bg-white text-center text-sm text-gray-500">
        © {new Date().getFullYear()} AI Job Application Copilot. All rights reserved.
      </footer>
    </div>
  );
}