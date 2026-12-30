import {useEffect, useState} from 'react';
import {Check, Copy, Download, Play} from 'lucide-react';
import {api, API_BASE_URL} from '../lib/api.ts';
import type {SpringBootFileContent, SpringBootFileEntry} from '../types/payroll.ts';

interface EndpointSpec {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  testable?: boolean;
}

const ENDPOINTS: EndpointSpec[] = [
  {method: 'GET', path: '/api/dashboard/summary', description: 'KPI totals, department cost breakdown, and recent pay runs', testable: true},
  {method: 'GET', path: '/api/employees', description: 'List employees (supports ?search, ?department, ?status)', testable: true},
  {method: 'POST', path: '/api/employees', description: 'Create a validated employee record'},
  {method: 'PUT', path: '/api/employees/{id}', description: 'Update compensation, tax rate, or employment status'},
  {method: 'DELETE', path: '/api/employees/{id}', description: 'Remove an employee from the directory'},
  {method: 'GET', path: '/api/payroll-runs', description: 'List all payroll runs with nested payslips', testable: true},
  {method: 'POST', path: '/api/payroll-runs', description: 'Generate draft payroll run and calculate tax/net totals'},
  {method: 'PATCH', path: '/api/payroll-runs/{id}/status', description: 'Update run status (DRAFT, APPROVED, PAID)'},
  {method: 'GET', path: '/api/payslips', description: 'Searchable archive of generated payslips', testable: true},
];

const METHOD_TEXT: Record<EndpointSpec['method'], string> = {
  GET: 'text-emerald-700',
  POST: 'text-sky-700',
  PUT: 'text-amber-700',
  PATCH: 'text-teal-700',
  DELETE: 'text-rose-700',
};

export function SpringBootView() {
  const [files, setFiles] = useState<SpringBootFileEntry[]>([]);
  const [activePath, setActivePath] = useState<string>('');
  const [activeFile, setActiveFile] = useState<SpringBootFileContent | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'source' | 'endpoints'>('source');

  const [testResult, setTestResult] = useState<{
    endpoint: string;
    status: number;
    statusText: string;
    elapsedMs: number;
    body: string;
  } | null>(null);
  const [testingPath, setTestingPath] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listSpringBootFiles()
      .then((list) => {
        if (cancelled) return;
        setFiles(list);
        const defaultFile =
          list.find((f) => f.name === 'PayrollService.java') ??
          list.find((f) => f.name === 'EmployeeController.java') ??
          list[0];
        if (defaultFile) {
          setActivePath(defaultFile.path);
        }
      })
      .catch(() => {
        // Fallback if backend endpoint unreachable (e.g. running directly against Spring Boot)
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activePath) return;
    let cancelled = false;
    setLoadingFile(true);
    api
      .getSpringBootFile(activePath)
      .then((data) => {
        if (!cancelled) setActiveFile(data);
      })
      .catch(() => {
        if (!cancelled) setActiveFile(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingFile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activePath]);

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const runEndpointTest = async (endpoint: EndpointSpec) => {
    setTestingPath(endpoint.path);
    try {
      const res = await api.rawRequest(endpoint.method, endpoint.path);
      setTestResult({endpoint: `${endpoint.method} ${endpoint.path}`, ...res});
    } catch (err) {
      setTestResult({
        endpoint: `${endpoint.method} ${endpoint.path}`,
        status: 0,
        statusText: 'Network Error',
        elapsedMs: 0,
        body: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setTestingPath(null);
    }
  };

  const groupedFiles = files.reduce<Record<string, SpringBootFileEntry[]>>((acc, file) => {
    if (!acc[file.category]) acc[file.category] = [];
    acc[file.category].push(file);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Java Spring Boot Backend
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Spring Boot 3.4 · Spring Data JPA · H2 Database · Jakarta Validation
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('source')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeSubTab === 'source'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Source Files ({files.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('endpoints')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeSubTab === 'endpoints'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            REST Endpoints
          </button>
        </div>
      </div>

      {/* Run note */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="text-sm text-slate-600 space-y-1 max-w-3xl">
          <p className="font-semibold text-slate-900">
            Active Preview API: {API_BASE_URL || 'Built-in REST Mirror (same origin)'}
          </p>
          <p className="text-xs leading-relaxed text-slate-500">
            Because this live preview runs in a Node.js runtime, it serves a REST-identical Express API so all payroll features work immediately. Run the included Maven project in{' '}
            <code className="font-mono text-slate-700">backend-springboot/</code> locally and set{' '}
            <code className="font-mono text-slate-700">VITE_API_BASE_URL=http://localhost:8080</code>{' '}
            to switch directly to Spring Boot.
          </p>
        </div>
        <div className="shrink-0 bg-slate-950 text-slate-100 rounded-lg px-4 py-2.5 font-mono text-xs whitespace-nowrap">
          cd backend-springboot && mvn spring-boot:run
        </div>
      </div>

      {activeSubTab === 'source' ? (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
          <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/60 p-3 space-y-4 max-h-[560px] overflow-y-auto">
            {Object.keys(groupedFiles).length === 0 ? (
              <p className="text-xs text-slate-500 p-3">
                No Spring Boot files returned by this API host. Run against the bundled preview server to browse source code.
              </p>
            ) : (
              Object.entries(groupedFiles).map(([category, items]) => (
                <div key={category}>
                  <p className="px-2.5 pb-1.5 text-xs font-semibold text-slate-500">{category}</p>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const active = item.path === activePath;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => setActivePath(item.path)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-mono transition-colors truncate ${
                            active
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-700 hover:bg-slate-200/70'
                          }`}
                        >
                          {item.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
              <div className="min-w-0">
                <p className="text-xs font-mono font-medium text-slate-900 truncate">
                  backend-springboot/{activePath || '—'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!activeFile}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!activeFile}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-950 text-slate-100 overflow-auto max-h-[520px] p-5">
              {loadingFile ? (
                <p className="text-xs font-mono text-slate-400">Loading source file...</p>
              ) : activeFile ? (
                <pre className="text-xs font-mono leading-relaxed whitespace-pre">
                  <code>{activeFile.content}</code>
                </pre>
              ) : (
                <p className="text-xs font-mono text-slate-400">Select a file from the left panel.</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-left text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-3 w-24">Method</th>
                  <th className="py-3 px-3">Path</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 pl-3 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ENDPOINTS.map((ep) => (
                  <tr key={`${ep.method}-${ep.path}`} className="hover:bg-slate-50">
                    <td className="py-3 pl-6 pr-3">
                      <span className={`font-mono text-xs font-semibold ${METHOD_TEXT[ep.method]}`}>
                        {ep.method}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-900 whitespace-nowrap">
                      {ep.path}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">{ep.description}</td>
                    <td className="py-3 pl-3 pr-6 text-right">
                      {ep.testable ? (
                        <button
                          type="button"
                          onClick={() => runEndpointTest(ep)}
                          disabled={testingPath === ep.path}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                        >
                          <Play className="w-3 h-3" />
                          {testingPath === ep.path ? 'Running...' : 'Test'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Write route</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {testResult && (
            <div className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-200">{testResult.endpoint}</span>
                <span className="text-slate-400">
                  HTTP {testResult.status} {testResult.statusText} · {testResult.elapsedMs} ms
                </span>
              </div>
              <pre className="p-4 text-xs font-mono max-h-96 overflow-auto whitespace-pre">
                <code>{testResult.body}</code>
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
