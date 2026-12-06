import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, ExternalLink, FileText, RotateCcw, Download, CircleExclamationPoint } from 'lucide-react';
import { Button, ButtonLink, PageHead } from '../ui/components';
import { api, ApiError } from '../lib/api';
import { usePlanCtx } from './PlanLayout';

interface Result { url: string; name: string; size: number; pages: number | null }

/** S-13 Download and Success. Shown only after the file has really been made and saved. */
export default function DownloadSuccess() {
  const { plan } = usePlanCtx();
  const [params] = useSearchParams();
  const format = params.get('format') === 'docx' ? 'docx' : 'pdf';
  const label = format === 'pdf' ? 'PDF' : 'Word file';
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading');
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState('');
  const started = useRef(false);

  const save = (r: Result) => {
    const a = document.createElement('a');
    a.href = r.url;
    a.download = r.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const run = useCallback(async () => {
    setState('loading');
    try {
      const resp = await api.raw(`/plans/${plan.id}/export/${format}`);
      const blob = await resp.blob();
      const cd = resp.headers.get('Content-Disposition') ?? '';
      const name = cd.match(/filename="([^"]+)"/)?.[1] ?? `CoFound-Plan.${format}`;
      const r = { url: URL.createObjectURL(blob), name, size: blob.size, pages: Number(resp.headers.get('X-Page-Count')) || null };
      setRes(r);
      save(r);
      setState('done');
      document.getElementById('page-title')?.focus();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : `Couldn’t create the ${label}.`);
      setState('error');
    }
  }, [plan.id, format, label]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);
  useEffect(() => () => { if (res) URL.revokeObjectURL(res.url); }, [res]);

  return (
    <>
      <PageHead
        back={{ to: `/plans/${plan.id}/report`, label: 'Back to Report' }}
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: plan.title, to: `/plans/${plan.id}/floor` }, { label: 'Report', to: `/plans/${plan.id}/report` }, { label: `Download ${label}` }]}
        title=""
      />
      <div className="success-wrap">
        <div className="card success-card" aria-live="polite">
          {state === 'loading' && (
            <>
              <span className="spinner spinner-lg" aria-hidden="true" />
              <h1 id="page-title" tabIndex={-1} style={{ fontSize: 26 }}>Creating your {label}…</h1>
              <p className="muted">Putting 6 sections, your numbers and every source into one file.</p>
            </>
          )}
          {state === 'error' && (
            <>
              <div className="success-mark" style={{ background: 'var(--c-error-bg)', color: 'var(--c-error)', borderColor: '#fee4e2' }}>
                <CircleExclamationPoint aria-hidden="true" />
              </div>
              <h1 id="page-title" tabIndex={-1} style={{ fontSize: 26 }}>Couldn’t create the {label}</h1>
              <p className="muted">{err} Your report is safe.</p>
              <div className="row" style={{ marginTop: 8 }}>
                <ButtonLink to={`/plans/${plan.id}/report`} variant="secondary">
                  Back to Report
                </ButtonLink>
                <Button onClick={run} icon={<RotateCcw aria-hidden="true" />}>
                  Try again
                </Button>
              </div>
            </>
          )}
          {state === 'done' && res && (
            <>
              <div className="success-mark">
                <Check aria-hidden="true" />
              </div>
              <h1 id="page-title" tabIndex={-1} style={{ fontSize: 28 }}>Your {label} is saved</h1>
              <div className="file-chip">
                <FileText aria-hidden="true" style={{ color: format === 'pdf' ? 'var(--c-error)' : 'var(--c-info)' }} />
                <span className="stack-sm" style={{ gap: 0, minWidth: 0 }}>
                  <b style={{ wordBreak: 'break-all' }}>{res.name}</b>
                  <span className="small muted">
                    {res.pages ? `${res.pages} pages · ` : ''}
                    {(res.size / 1024).toFixed(0)} KB · saved to your Downloads folder
                  </span>
                </span>
              </div>
              <div className="row" style={{ marginTop: 8 }}>
                <Button variant="secondary" icon={<Download aria-hidden="true" />} onClick={() => save(res)}>
                  Save again
                </Button>
                {format === 'pdf' && (
                  <a className="btn btn-primary" href={res.url} target="_blank" rel="noreferrer">
                    <ExternalLink aria-hidden="true" /> <span>Open PDF</span>
                  </a>
                )}
              </div>
              <Link to="/plans" style={{ marginTop: 8 }}>
                Back to My Plans
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
