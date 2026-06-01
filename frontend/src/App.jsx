import { useMemo, useState } from 'react'
import axios from 'axios'
import { AlertCircle, CheckCircle2, Loader2, ShieldAlert, ShieldCheck, Sparkles, FileText } from 'lucide-react'

// Updated amount to 95000 to instantly trigger the Fraud AI Report for testing
const DEFAULT_JSON = `{
  "cc_num": 1234567890,
  "amt": 95000.00,
  "zip": 90210,
  "lat": 34.0522,
  "long": -118.2437,
  "city_pop": 500000,
  "unix_time": 1371816893,
  "merch_lat": 34.1022,
  "merch_long": -118.2037
}`

const API_URL = 'http://127.0.0.1:8000/predict'

function App() {
  const [jsonText, setJsonText] = useState(DEFAULT_JSON)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const resultTone = useMemo(() => {
    if (!result) {
      return null
    }

    return result.status === 'Fraud'
      ? {
          ring: 'ring-rose-500/30 bg-rose-500/10 text-rose-100 border-rose-500/20',
          icon: <ShieldAlert className="h-6 w-6 text-rose-400 mt-1" />,
        }
      : {
          ring: 'ring-emerald-500/30 bg-emerald-500/10 text-emerald-100 border-emerald-500/20',
          icon: <ShieldCheck className="h-6 w-6 text-emerald-400 mt-1" />,
        }
  }, [result])

  const handleSubmit = async () => {
    setError('')
    setResult(null)

    let parsed

    try {
      parsed = JSON.parse(jsonText)
    } catch {
      setError('Invalid JSON. Paste a single JSON object with numeric transaction features.')
      return
    }

    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
      setError('The input must be a JSON object, not an array or primitive value.')
      return
    }

    setIsLoading(true)

    try {
      const response = await axios.post(
        API_URL,
        {
          features: parsed,
        },
        {
          timeout: 15000,
        },
      )

      setResult({
        status: response.data?.status ?? 'Unknown',
        message: response.data?.message ?? '',
        report: response.data?.report ?? null, // Capture the NLP report from backend
      })
    } catch (requestError) {
      if (requestError.code === 'ECONNABORTED') {
        setError('Request timed out. The backend NLP step is taking too long, please try again.')
      } else if (requestError.response) {
        setError(requestError.response.data?.detail || 'The server rejected the request.')
      } else if (requestError.request) {
        setError('Could not reach the backend. Make sure FastAPI is running on http://127.0.0.1:8000.')
      } else {
        setError('Unexpected error while sending the request.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#050816] text-slate-100">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid w-full gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow backdrop-blur-xl sm:p-8">
            <div className="mb-8 flex items-start justify-between gap-4">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.22em] text-cyan-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Fraud Detection Console
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Credit Card Risk Analysis
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                  Paste a transaction feature object, run the model, and inspect whether the prediction leans toward fraud or legitimacy.
                </p>
              </div>
            </div>

            <label className="mb-3 block text-sm font-medium text-slate-200" htmlFor="transaction-json">
              Transaction JSON
            </label>
            <textarea
              id="transaction-json"
              value={jsonText}
              onChange={(event) => setJsonText(event.target.value)}
              spellCheck="false"
              className="min-h-[320px] w-full resize-y rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-4 font-mono text-sm leading-6 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/40 focus:ring-4 focus:ring-cyan-400/10"
              placeholder="Paste transaction JSON here"
            />

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Run Analysis
              </button>
              <p className="text-sm text-slate-400">POST to /predict as {`{ features: <parsed_json> }`}</p>
            </div>

            {error ? (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-4 text-rose-100">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                <div>
                  <p className="font-medium">Request error</p>
                  <p className="mt-1 text-sm leading-6 text-rose-100/90">{error}</p>
                </div>
              </div>
            ) : null}

            {result ? (
              <div className={`mt-5 flex flex-col gap-4 rounded-2xl border px-5 py-5 ring-1 ${resultTone.ring}`}>
                <div className="flex items-start gap-3">
                  {resultTone.icon}
                  <div>
                    <p className="font-semibold text-lg">{result.status} Detected</p>
                    <p className="mt-1 text-sm leading-6 text-slate-200/90">{result.message}</p>
                  </div>
                </div>
                
                {/* AI NLP Report Section */}
                {result.report && (
                  <div className="mt-2 border-t border-rose-500/20 pt-4">
                    <div className="mb-3 flex items-center gap-2 text-rose-400">
                      <FileText className="h-4 w-4" />
                      <span className="text-xs font-bold tracking-widest uppercase">AI Fraud Analysis Report</span>
                    </div>
                    <p className="text-sm leading-relaxed text-rose-100/90 italic bg-rose-950/40 p-4 rounded-xl border border-rose-500/20 shadow-inner">
                      "{result.report}"
                    </p>
                  </div>
                )}
              </div>
            ) : null}
          </section>

          <aside className="flex flex-col gap-6">
            <div className="rounded-[2rem] border border-white/10 bg-slate-950/70 p-6 shadow-glow backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm uppercase tracking-[0.22em] text-slate-400">Model input</p>
                  <h2 className="text-xl font-semibold text-white">What the backend expects</h2>
                </div>
              </div>

              <dl className="mt-6 space-y-4 text-sm text-slate-300">
                <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                  <dt className="font-medium text-slate-100">JSON shape</dt>
                  <dd className="mt-1 leading-6">A single object with numeric transaction features, for example `cc_num`, `amt`, and `lat`.</dd>
                </div>
                <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                  <dt className="font-medium text-slate-100">Success states</dt>
                  <dd className="mt-1 leading-6">`Fraud` renders in red with an AI explanation. `Legitimate` renders in green.</dd>
                </div>
                <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                  <dt className="font-medium text-slate-100">Failure states</dt>
                  <dd className="mt-1 leading-6">Invalid JSON and backend failures are surfaced inline without breaking the page.</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-cyan-400/10 to-emerald-400/10 p-6 shadow-glow backdrop-blur-xl">
              <p className="text-sm uppercase tracking-[0.22em] text-slate-400">Pipeline</p>
              <div className="mt-4 space-y-3 text-sm text-slate-200">
                <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-slate-950/40 px-4 py-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 font-semibold text-white">1</span>
                  Parse the JSON payload.
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-slate-950/40 px-4 py-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 font-semibold text-white">2</span>
                  Send {`{ features: parsed_json }`} to FastAPI.
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-slate-950/40 px-4 py-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 font-semibold text-white">3</span>
                  Generate LLM Report and render result card.
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}

export default App