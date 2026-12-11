import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft,
    BarChart3,
    BookOpen,
    Building2,
    Check,
    Copy,
    CreditCard,
    FileCode2,
    Globe,
    GraduationCap,
    Inbox,
    KeyRound,
    Layers,
    Lock,
    Menu,
    School,
    Search,
    Send,
    ShieldCheck,
    Terminal,
    Users,
    X,
} from 'lucide-react';
import { api, extractApiError } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { ApiEnvelope } from '@/types';

interface ApiParam {
    field: string;
    type: string;
    status: string;
    in: 'body' | 'query' | 'path';
    description: string;
}

interface ApiAuthMeta {
    type: string;
    role_required: string;
    postman_tab: string;
    header_key: string | null;
    header_value: string | null;
}

interface ApiHeaderMeta {
    key: string;
    value: string;
    required: boolean;
    note: string;
}

interface FormDataField {
    key: string;
    type: 'Text' | 'File';
    value: string;
}

interface ApiEndpoint {
    id: string;
    title: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    example_path: string;
    description: string;
    auth: string;
    content_type: string;
    authorization: ApiAuthMeta;
    headers: ApiHeaderMeta[];
    body_mode: string;
    parameters: ApiParam[];
    path_example: Record<string, string | number> | null;
    query_example: Record<string, string | number> | null;
    request_example: Record<string, unknown> | null;
    form_data_fields: FormDataField[] | null;
    response_status: number;
    response_status_text: string;
    response_example: Record<string, unknown>;
}

interface ApiCategory {
    id: string;
    title: string;
    subtitle: string;
    icon: string;
    endpoints: ApiEndpoint[];
}

interface ApiGroup {
    id: string;
    label: string;
    categories: ApiCategory[];
}

interface ApiDocsPayload {
    meta: {
        title: string;
        version: string;
        base_url: string;
        auth_scheme: string;
        auth_header: string;
        total_endpoints: number;
        total_categories: number;
        generated_at: string;
    };
    groups: ApiGroup[];
}

const METHOD_BADGE_STYLES: Record<string, { sidebar: string; pill: string }> = {
    GET: {
        sidebar: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25',
        pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    },
    POST: {
        sidebar: 'text-sky-400 bg-sky-500/12 border-sky-500/25',
        pill: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    },
    PUT: {
        sidebar: 'text-amber-400 bg-amber-500/12 border-amber-500/25',
        pill: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    },
    PATCH: {
        sidebar: 'text-violet-400 bg-violet-500/12 border-violet-500/25',
        pill: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    },
    DELETE: {
        sidebar: 'text-rose-400 bg-rose-500/12 border-rose-500/25',
        pill: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    },
};

const AUTH_BADGE_STYLES: Record<string, string> = {
    Public: 'bg-slate-800 text-slate-300 border-slate-700',
    Authenticated: 'bg-sky-500/10 text-sky-300 border-sky-500/30',
    'Super Admin': 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    'Admin / Assistant': 'bg-teal-500/10 text-teal-300 border-teal-500/30',
    Teacher: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
    Student: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
};

function renderCategoryIcon(icon: string, className = 'w-4 h-4') {
    switch (icon) {
        case 'globe':
            return <Globe className={className} />;
        case 'lock':
            return <Lock className={className} />;
        case 'chart':
            return <BarChart3 className={className} />;
        case 'inbox':
            return <Inbox className={className} />;
        case 'building':
            return <Building2 className={className} />;
        case 'shield':
            return <ShieldCheck className={className} />;
        case 'layers':
            return <Layers className={className} />;
        case 'book':
            return <BookOpen className={className} />;
        case 'users':
            return <Users className={className} />;
        case 'school':
            return <School className={className} />;
        case 'graduation':
            return <GraduationCap className={className} />;
        case 'credit-card':
            return <CreditCard className={className} />;
        default:
            return <Terminal className={className} />;
    }
}

function buildCurlCommand(endpoint: ApiEndpoint, origin: string): string {
    const fullUrl = `${origin}${endpoint.example_path || endpoint.path}`;
    const lines = [`curl -X ${endpoint.method} "${fullUrl}" \\`, `  -H "Accept: application/json"`];

    if (endpoint.auth !== 'Public') {
        lines[lines.length - 1] += ' \\';
        lines.push(`  -H "Authorization: Bearer YOUR_SANCTUM_TOKEN"`);
    }

    if (endpoint.request_example && ['POST', 'PUT', 'PATCH'].includes(endpoint.method)) {
        lines[lines.length - 1] += ' \\';
        lines.push(`  -H "Content-Type: application/json" \\`);
        lines.push(`  -d '${JSON.stringify(endpoint.request_example, null, 2)}'`);
    }

    return lines.join('\n');
}

/**
 * Lightweight syntax highlighter for formatted JSON payloads on dark cards.
 */
const JsonHighlight: React.FC<{ data: unknown }> = ({ data }) => {
    const formatted = useMemo(() => JSON.stringify(data, null, 2), [data]);

    const tokens = useMemo(() => {
        const regex =
            /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;
        const parts: Array<{ text: string; className?: string }> = [];
        let lastIndex = 0;
        let match: RegExpExecArray | null;

        while ((match = regex.exec(formatted)) !== null) {
            if (match.index > lastIndex) {
                parts.push({ text: formatted.slice(lastIndex, match.index), className: 'text-slate-500' });
            }
            const token = match[0];
            let className = 'text-amber-300'; // number
            if (token.startsWith('"')) {
                if (token.endsWith(':')) {
                    className = 'text-sky-300'; // key
                } else {
                    className = 'text-emerald-300'; // string
                }
            } else if (token === 'true' || token === 'false') {
                className = 'text-violet-300';
            } else if (token === 'null') {
                className = 'text-rose-300';
            }
            parts.push({ text: token, className });
            lastIndex = regex.lastIndex;
        }
        if (lastIndex < formatted.length) {
            parts.push({ text: formatted.slice(lastIndex), className: 'text-slate-500' });
        }
        return parts;
    }, [formatted]);

    return (
        <pre className="text-[12px] leading-[1.6] font-mono overflow-x-auto p-4 text-slate-200 api-doc-scroll">
            <code>
                {tokens.map((part, idx) => (
                    <span key={idx} className={part.className}>
                        {part.text}
                    </span>
                ))}
            </code>
        </pre>
    );
};

interface EndpointCardProps {
    endpoint: ApiEndpoint;
    origin: string;
}

type RequestTab = 'body' | 'formdata' | 'query' | 'headers' | 'curl';

const EndpointSection: React.FC<EndpointCardProps> = ({ endpoint, origin }) => {
    const hasRequestBody = Boolean(endpoint.request_example);
    const hasFormData = Boolean(endpoint.form_data_fields && endpoint.form_data_fields.length > 0);
    const hasQueryParams = Boolean(endpoint.query_example && Object.keys(endpoint.query_example).length > 0);
    const hasConcreteExampleUrl = Boolean(endpoint.example_path && endpoint.example_path !== endpoint.path);

    const defaultRequestTab: RequestTab = hasRequestBody
        ? 'body'
        : hasQueryParams
        ? 'query'
        : 'headers';

    const [copiedUrl, setCopiedUrl] = useState(false);
    const [copiedExampleUrl, setCopiedExampleUrl] = useState(false);
    const [copiedRequest, setCopiedRequest] = useState(false);
    const [copiedResponse, setCopiedResponse] = useState(false);
    const [reqTab, setReqTab] = useState<RequestTab>(defaultRequestTab);

    const methodStyle = METHOD_BADGE_STYLES[endpoint.method] ?? METHOD_BADGE_STYLES.GET;
    const authStyle = AUTH_BADGE_STYLES[endpoint.auth] ?? AUTH_BADGE_STYLES.Authenticated;
    const fullUrl = `${origin}${endpoint.path}`;
    const fullExampleUrl = `${origin}${endpoint.example_path || endpoint.path}`;
    const curlText = useMemo(() => buildCurlCommand(endpoint, origin), [endpoint, origin]);

    const copyText = async (text: string, setter: (v: boolean) => void) => {
        try {
            await navigator.clipboard.writeText(text);
            setter(true);
            setTimeout(() => setter(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    const handleCopyRequestTab = () => {
        if (reqTab === 'body' && endpoint.request_example) {
            copyText(JSON.stringify(endpoint.request_example, null, 2), setCopiedRequest);
        } else if (reqTab === 'formdata' && endpoint.form_data_fields) {
            const lines = endpoint.form_data_fields.map((f) => `${f.key}=${f.value} (${f.type})`).join('\n');
            copyText(lines, setCopiedRequest);
        } else if (reqTab === 'query') {
            copyText(fullExampleUrl, setCopiedRequest);
        } else if (reqTab === 'headers') {
            const headerLines = endpoint.headers.map((h) => `${h.key}: ${h.value}`).join('\n');
            copyText(headerLines, setCopiedRequest);
        } else {
            copyText(curlText, setCopiedRequest);
        }
    };

    const requestCopyLabel =
        reqTab === 'body'
            ? 'Copy JSON'
            : reqTab === 'query'
            ? 'Copy URL'
            : reqTab === 'headers'
            ? 'Copy Headers'
            : reqTab === 'curl'
            ? 'Copy cURL'
            : 'Copy';

    const requestCardSublabel =
        reqTab === 'body'
            ? 'Body → raw → JSON'
            : reqTab === 'formdata'
            ? 'Body → form-data'
            : reqTab === 'query'
            ? 'Params → Query Params'
            : reqTab === 'headers'
            ? 'Authorization & Headers'
            : 'Postman → Import → Raw text';

    return (
        <article
            id={endpoint.id}
            data-endpoint-id={endpoint.id}
            className="scroll-mt-20 py-9 border-b border-slate-800/70 last:border-b-0"
        >
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_440px] 2xl:grid-cols-[minmax(0,1fr)_480px] gap-8 items-start">
                {/* ───────────── CENTER COLUMN: Details, URL, Postman Setup & Parameters ───────────── */}
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5 mb-2">
                        <h3 className="text-[17px] font-bold text-white tracking-tight">{endpoint.title}</h3>
                        <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${authStyle}`}
                        >
                            {endpoint.auth}
                        </span>
                        {endpoint.content_type === 'multipart/form-data' && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/25">
                                form-data / JSON
                            </span>
                        )}
                    </div>

                    <p className="text-[13px] text-slate-400 leading-relaxed mb-4">{endpoint.description}</p>

                    {/* Full-width Endpoint URL Bar */}
                    <div className="rounded-lg bg-[#0F1522] border border-slate-800/90 overflow-hidden mb-5">
                        <div className="flex items-center justify-between gap-3 px-3 py-2">
                            <div className="flex items-center gap-3 min-w-0 overflow-x-auto api-doc-scroll">
                                <span
                                    className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold font-mono tracking-wider border ${methodStyle.pill}`}
                                >
                                    {endpoint.method}
                                </span>
                                <code className="text-[12.5px] font-mono text-slate-200 whitespace-nowrap">
                                    {endpoint.path}
                                </code>
                            </div>
                            <button
                                type="button"
                                onClick={() => copyText(hasConcreteExampleUrl ? fullExampleUrl : fullUrl, setCopiedUrl)}
                                className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#161E2E] hover:bg-[#1E293E] text-slate-300 hover:text-white border border-slate-700/80 transition-colors cursor-pointer"
                            >
                                {copiedUrl ? (
                                    <>
                                        <Check className="w-3 h-3 text-emerald-400" />
                                        <span className="text-emerald-300">Copied</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-3 h-3 text-slate-400" />
                                        <span>Copy URL</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Concrete Postman Example URL when path IDs or query params exist */}
                        {hasConcreteExampleUrl && (
                            <div className="flex items-center justify-between gap-3 px-3 py-1.5 bg-[#0B101B] border-t border-slate-800/80 text-[11px]">
                                <div className="flex items-center gap-2 min-w-0 overflow-x-auto api-doc-scroll">
                                    <span className="shrink-0 text-[9.5px] font-bold uppercase tracking-wider text-emerald-400/90">
                                        Postman URL
                                    </span>
                                    <code className="font-mono text-slate-400 whitespace-nowrap">
                                        {fullExampleUrl}
                                    </code>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => copyText(fullExampleUrl, setCopiedExampleUrl)}
                                    className="shrink-0 text-[10.5px] font-medium text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                                >
                                    {copiedExampleUrl ? 'Copied!' : 'Copy'}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Postman Quick Reference Box (Authorization, Headers, Body Mode) */}
                    <div className="mb-6 rounded-xl bg-[#0E1422] border border-slate-800/80 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400/90 flex items-center gap-1.5">
                                <Send className="w-3 h-3" />
                                Postman Request Configuration
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700/70">
                                Body: {endpoint.body_mode}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11.5px]">
                            {/* Authorization */}
                            <div className="rounded-lg bg-[#0A0F1A] border border-slate-800/80 px-3 py-2">
                                <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                                    <KeyRound className="w-3 h-3 text-amber-400" />
                                    Authorization Tab
                                </div>
                                <div className="font-mono text-xs text-white font-semibold">
                                    {endpoint.authorization.type}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                                    {endpoint.authorization.role_required}
                                </div>
                            </div>

                            {/* Headers */}
                            <div className="rounded-lg bg-[#0A0F1A] border border-slate-800/80 px-3 py-2">
                                <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                                    <FileCode2 className="w-3 h-3 text-sky-400" />
                                    Headers Tab
                                </div>
                                <div className="space-y-1">
                                    {endpoint.headers.map((h) => (
                                        <div key={h.key} className="font-mono text-[11px] flex items-baseline gap-1.5 min-w-0">
                                            <span className="text-sky-300 shrink-0">{h.key}:</span>
                                            <span className="text-slate-300 truncate" title={h.value}>
                                                {h.value}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Parameters Table */}
                    <div>
                        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 mb-2.5">
                            Parameters
                        </div>

                        {endpoint.parameters.length === 0 ? (
                            <div className="text-xs text-slate-500 italic py-2 border-t border-slate-800/70">
                                No request parameters required.
                            </div>
                        ) : (
                            <div className="overflow-x-auto api-doc-scroll">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-800/90 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                            <th className="py-2 pr-4 w-[24%]">Field</th>
                                            <th className="py-2 pr-4 w-[13%]">Type</th>
                                            <th className="py-2 pr-4 w-[16%]">Status</th>
                                            <th className="py-2">Description</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60 text-[12.5px]">
                                        {endpoint.parameters.map((param) => {
                                            const isRequired = param.status.startsWith('required');
                                            return (
                                                <tr key={`${param.in}-${param.field}`} className="align-top">
                                                    <td className="py-2.5 pr-4 font-mono">
                                                        <span className="text-sky-400 font-medium">{param.field}</span>
                                                        {param.in !== 'body' && (
                                                            <span className="ml-1.5 text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-400 border border-slate-700/70">
                                                                {param.in}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="py-2.5 pr-4 font-mono text-amber-300/90 text-[12px]">
                                                        {param.type}
                                                    </td>
                                                    <td className="py-2.5 pr-4 font-mono text-[11.5px]">
                                                        <span
                                                            className={
                                                                isRequired
                                                                    ? 'text-rose-400 font-semibold'
                                                                    : 'text-slate-500'
                                                            }
                                                        >
                                                            {param.status}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 text-slate-300 leading-relaxed">
                                                        {param.description}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                {/* ───────────── RIGHT COLUMN: Stacked REQUEST (Postman) + RESPONSE Cards ───────────── */}
                <div className="min-w-0 space-y-5 xl:sticky xl:top-20">
                    {/* CARD 1: REQUEST EXAMPLE (POSTMAN READY) */}
                    <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-400/90">
                                Request Example (Postman)
                            </span>
                            <div className="inline-flex items-center rounded-md bg-[#111725] border border-slate-800 p-0.5 text-[10px] font-semibold">
                                {hasRequestBody && (
                                    <button
                                        type="button"
                                        onClick={() => setReqTab('body')}
                                        className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                                            reqTab === 'body'
                                                ? 'bg-sky-500/20 text-sky-300'
                                                : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        Raw JSON
                                    </button>
                                )}
                                {hasFormData && (
                                    <button
                                        type="button"
                                        onClick={() => setReqTab('formdata')}
                                        className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                                            reqTab === 'formdata'
                                                ? 'bg-indigo-500/20 text-indigo-300'
                                                : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        form-data
                                    </button>
                                )}
                                {hasQueryParams && (
                                    <button
                                        type="button"
                                        onClick={() => setReqTab('query')}
                                        className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                                            reqTab === 'query'
                                                ? 'bg-emerald-500/20 text-emerald-300'
                                                : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        Query
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setReqTab('headers')}
                                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                                        reqTab === 'headers'
                                            ? 'bg-amber-500/20 text-amber-300'
                                            : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    Headers
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setReqTab('curl')}
                                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                                        reqTab === 'curl'
                                            ? 'bg-violet-500/20 text-violet-300'
                                            : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    cURL
                                </button>
                            </div>
                        </div>

                        <div className="rounded-xl bg-[#0D121E] border border-slate-800/90 overflow-hidden shadow-lg shadow-black/30">
                            <div className="flex items-center justify-between px-3.5 py-2 bg-[#121827] border-b border-slate-800/90">
                                <span className="text-[11px] font-mono font-semibold text-sky-300">
                                    {requestCardSublabel}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleCopyRequestTab}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-slate-300 hover:text-white bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700/70 transition-colors cursor-pointer"
                                >
                                    {copiedRequest ? (
                                        <>
                                            <Check className="w-3 h-3 text-emerald-400" />
                                            <span className="text-emerald-300">Copied</span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3 h-3" />
                                            <span>{requestCopyLabel}</span>
                                        </>
                                    )}
                                </button>
                            </div>

                            {reqTab === 'body' && endpoint.request_example && (
                                <JsonHighlight data={endpoint.request_example} />
                            )}

                            {reqTab === 'formdata' && endpoint.form_data_fields && (
                                <div className="p-3.5 overflow-x-auto api-doc-scroll">
                                    <table className="w-full text-left border-collapse text-[11.5px] font-mono">
                                        <thead>
                                            <tr className="border-b border-slate-800 text-[9.5px] uppercase tracking-wider text-slate-500">
                                                <th className="pb-1.5 pr-3">Key</th>
                                                <th className="pb-1.5 pr-3">Type</th>
                                                <th className="pb-1.5">Value</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800/60">
                                            {endpoint.form_data_fields.map((f) => (
                                                <tr key={f.key} className="align-top">
                                                    <td className="py-1.5 pr-3 text-sky-300">{f.key}</td>
                                                    <td className="py-1.5 pr-3">
                                                        <span
                                                            className={`px-1.5 py-0.5 rounded text-[9.5px] ${
                                                                f.type === 'File'
                                                                    ? 'bg-indigo-500/20 text-indigo-300'
                                                                    : 'bg-slate-800 text-slate-400'
                                                            }`}
                                                        >
                                                            {f.type}
                                                        </span>
                                                    </td>
                                                    <td className="py-1.5 text-emerald-300 break-all">{f.value}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {reqTab === 'query' && endpoint.query_example && (
                                <div className="p-3.5 space-y-3">
                                    <table className="w-full text-left border-collapse text-[11.5px] font-mono">
                                        <thead>
                                            <tr className="border-b border-slate-800 text-[9.5px] uppercase tracking-wider text-slate-500">
                                                <th className="pb-1.5 pr-3">Query Key</th>
                                                <th className="pb-1.5">Example Value</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800/60">
                                            {Object.entries(endpoint.query_example).map(([k, v]) => (
                                                <tr key={k}>
                                                    <td className="py-1.5 pr-3 text-sky-300">{k}</td>
                                                    <td className="py-1.5 text-emerald-300">{String(v)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    <div className="rounded-lg bg-[#090D16] border border-slate-800/90 px-3 py-2 font-mono text-[11px] text-slate-300 break-all">
                                        {fullExampleUrl}
                                    </div>
                                </div>
                            )}

                            {reqTab === 'headers' && (
                                <div className="p-3.5 space-y-3 text-[11.5px]">
                                    <div className="rounded-lg bg-[#090D16] border border-slate-800/90 p-2.5">
                                        <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-400 mb-1">
                                            Authorization
                                        </div>
                                        <div className="font-mono text-xs text-white">
                                            {endpoint.authorization.postman_tab}
                                        </div>
                                    </div>
                                    <table className="w-full text-left border-collapse font-mono">
                                        <thead>
                                            <tr className="border-b border-slate-800 text-[9.5px] uppercase tracking-wider text-slate-500">
                                                <th className="pb-1.5 pr-3">Header Key</th>
                                                <th className="pb-1.5">Value</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800/60">
                                            {endpoint.headers.map((h) => (
                                                <tr key={h.key} className="align-top">
                                                    <td className="py-2 pr-3 text-sky-300 whitespace-nowrap">{h.key}</td>
                                                    <td className="py-2">
                                                        <div className="text-emerald-300 break-all">{h.value}</div>
                                                        <div className="font-sans text-[10.5px] text-slate-500 mt-0.5">
                                                            {h.note}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {reqTab === 'curl' && (
                                <pre className="text-[11.5px] leading-[1.6] font-mono overflow-x-auto p-4 text-emerald-200/90 api-doc-scroll">
                                    <code>{curlText}</code>
                                </pre>
                            )}
                        </div>
                    </div>

                    {/* CARD 2: RESPONSE EXAMPLE */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                                Response Example
                            </span>
                        </div>

                        <div className="rounded-xl bg-[#0D121E] border border-slate-800/90 overflow-hidden shadow-lg shadow-black/30">
                            <div className="flex items-center justify-between px-3.5 py-2 bg-[#121827] border-b border-slate-800/90">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-400">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                    {endpoint.response_status_text}
                                </span>

                                <button
                                    type="button"
                                    onClick={() =>
                                        copyText(JSON.stringify(endpoint.response_example, null, 2), setCopiedResponse)
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                    {copiedResponse ? (
                                        <>
                                            <Check className="w-3 h-3 text-emerald-400" />
                                            <span className="text-emerald-300">Copied</span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3 h-3" />
                                            <span>Copy</span>
                                        </>
                                    )}
                                </button>
                            </div>

                            <JsonHighlight data={endpoint.response_example} />
                        </div>
                    </div>
                </div>
            </div>
        </article>
    );
};

export const ApiDocPage: React.FC = () => {
    const { user } = useAuth();
    const [docs, setDocs] = useState<ApiDocsPayload | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [activeEndpointId, setActiveEndpointId] = useState<string>('');
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [copiedBase, setCopiedBase] = useState(false);
    const [copiedAuth, setCopiedAuth] = useState(false);
    const mainScrollRef = useRef<HTMLDivElement | null>(null);

    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:8000';

    useEffect(() => {
        let mounted = true;
        const loadDocs = async () => {
            setLoading(true);
            setError('');
            try {
                const res = await api.get<ApiEnvelope<ApiDocsPayload>>('/super-admin/api-docs');
                if (!mounted) return;
                setDocs(res.data.data);
                const firstId = res.data.data.groups[0]?.categories[0]?.endpoints[0]?.id ?? '';
                setActiveEndpointId(firstId);
            } catch (err) {
                if (!mounted) return;
                setError(extractApiError(err, 'Failed to load API Documentation.'));
            } finally {
                if (mounted) setLoading(false);
            }
        };
        loadDocs();
        return () => {
            mounted = false;
        };
    }, []);

    // Filter groups/categories/endpoints by live search query
    const filteredGroups = useMemo(() => {
        if (!docs) return [];
        const q = search.trim().toLowerCase();
        if (!q) return docs.groups;

        return docs.groups
            .map((group) => {
                const categories = group.categories
                    .map((cat) => {
                        const catMatches =
                            cat.title.toLowerCase().includes(q) || cat.subtitle.toLowerCase().includes(q);
                        const endpoints = catMatches
                            ? cat.endpoints
                            : cat.endpoints.filter(
                                  (ep) =>
                                      ep.title.toLowerCase().includes(q) ||
                                      ep.path.toLowerCase().includes(q) ||
                                      ep.method.toLowerCase().includes(q) ||
                                      ep.description.toLowerCase().includes(q) ||
                                      ep.auth.toLowerCase().includes(q)
                              );
                        return { ...cat, endpoints };
                    })
                    .filter((cat) => cat.endpoints.length > 0);
                return { ...group, categories };
            })
            .filter((group) => group.categories.length > 0);
    }, [docs, search]);

    // Scroll-spy to highlight currently visible endpoint in left sidebar
    useEffect(() => {
        const container = mainScrollRef.current;
        if (!container || filteredGroups.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length > 0) {
                    const id = visible[0].target.getAttribute('data-endpoint-id');
                    if (id) setActiveEndpointId(id);
                }
            },
            {
                root: container,
                rootMargin: '-12% 0px -70% 0px',
                threshold: 0.05,
            }
        );

        const articles = container.querySelectorAll('article[data-endpoint-id]');
        articles.forEach((el) => observer.observe(el));

        return () => observer.disconnect();
    }, [filteredGroups]);

    const scrollToEndpoint = (id: string) => {
        setActiveEndpointId(id);
        setMobileSidebarOpen(false);
        const el = document.getElementById(id);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const copyChip = async (val: string, setter: (v: boolean) => void) => {
        try {
            await navigator.clipboard.writeText(val);
            setter(true);
            setTimeout(() => setter(false), 1800);
        } catch {
            // ignore
        }
    };

    const SidebarBody = (
        <div className="flex flex-col h-full bg-[#0A0E17] text-slate-300 border-r border-slate-800/80">
            {/* Search Input */}
            <div className="p-3.5 border-b border-slate-800/80">
                <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search endpoints..."
                        className="w-full pl-8 pr-7 py-2 rounded-lg bg-[#111725] border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                            aria-label="Clear search"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* Grouped Endpoints Nav */}
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6 api-doc-scroll">
                {filteredGroups.length === 0 ? (
                    <div className="px-2 py-8 text-center text-xs text-slate-500">
                        No endpoints match &ldquo;{search}&rdquo;.
                    </div>
                ) : (
                    filteredGroups.map((group) => (
                        <div key={group.id}>
                            <div className="px-2 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                                {group.label}
                            </div>
                            <div className="space-y-4">
                                {group.categories.map((cat) => (
                                    <div key={cat.id}>
                                        <div className="flex items-center gap-2 px-2 mb-1.5 text-[11.5px] font-semibold text-slate-200">
                                            <span className="text-emerald-400">
                                                {renderCategoryIcon(cat.icon, 'w-3.5 h-3.5')}
                                            </span>
                                            <span className="truncate">{cat.title}</span>
                                        </div>
                                        <div className="space-y-0.5 pl-1 border-l border-slate-800/90 ml-3.5">
                                            {cat.endpoints.map((ep) => {
                                                const active = activeEndpointId === ep.id;
                                                const mStyle =
                                                    METHOD_BADGE_STYLES[ep.method] ?? METHOD_BADGE_STYLES.GET;
                                                return (
                                                    <button
                                                        key={ep.id}
                                                        type="button"
                                                        onClick={() => scrollToEndpoint(ep.id)}
                                                        className={`w-full flex items-center justify-between gap-2 pl-3 pr-2 py-1.5 rounded-r-lg text-left text-[11.5px] transition-all cursor-pointer border-l-2 -ml-[1px] ${
                                                            active
                                                                ? 'border-emerald-400 bg-emerald-500/10 text-white font-medium'
                                                                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                                                        }`}
                                                    >
                                                        <span className="truncate">{ep.title}</span>
                                                        <span
                                                            className={`shrink-0 px-1.5 py-[1px] rounded text-[9px] font-mono font-bold border ${mStyle.sidebar}`}
                                                        >
                                                            {ep.method}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))
                )}
            </nav>

            {/* Footer Super Admin Badge */}
            <div className="px-4 py-3 border-t border-slate-800/80 bg-[#080B12] flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1.5 truncate">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate text-slate-400">{user?.email}</span>
                </span>
                <span className="text-[10px] font-mono text-emerald-400/90 shrink-0 ml-2">v1.0</span>
            </div>
        </div>
    );

    const liveBaseUrl = `${origin}/api/v1`;

    return (
        <div className="h-screen flex flex-col bg-[#0B0F18] text-slate-200 overflow-hidden">
            {/* Dark scrollbar polish scoped to /api-doc */}
            <style>{`
                .api-doc-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
                .api-doc-scroll::-webkit-scrollbar-track { background: #0A0E17; }
                .api-doc-scroll::-webkit-scrollbar-thumb { background: #1E293B; border-radius: 9999px; }
                .api-doc-scroll::-webkit-scrollbar-thumb:hover { background: #334155; }
            `}</style>

            {/* ───────────── Top Fixed Slim Header Bar ───────────── */}
            <header className="h-13 shrink-0 bg-[#0D111C] border-b border-slate-800/90 px-4 lg:px-5 flex items-center justify-between gap-4 z-30">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={() => setMobileSidebarOpen(true)}
                        className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                        aria-label="Open endpoint menu"
                    >
                        <Menu className="w-5 h-5" />
                    </button>

                    <Link to="/super-admin/dashboard" className="flex items-center gap-2.5 min-w-0">
                        <img
                            src="/images/footer-logo.png"
                            alt="Instivra"
                            className="h-11 -my-2 w-auto object-contain"
                        />
                    </Link>

                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        REST API {docs?.meta.version ?? 'v1.0'}
                    </span>

                    <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800/90 text-slate-300 border border-slate-700/80">
                        <Lock className="w-3 h-3 text-emerald-400" />
                        Super Admin Only
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    {docs && (
                        <span className="hidden md:inline text-[11px] font-mono text-slate-400">
                            {docs.meta.total_endpoints} endpoints
                        </span>
                    )}
                    <Link
                        to="/super-admin/dashboard"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151C2C] hover:bg-[#1C263B] border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Back to Dashboard</span>
                    </Link>
                </div>
            </header>

            {/* ───────────── Body: Left Sidebar + Main Reference Canvas ───────────── */}
            <div className="flex-1 flex min-h-0">
                {/* Desktop Fixed Left Sidebar */}
                <aside className="hidden lg:block w-[272px] shrink-0 h-full">{SidebarBody}</aside>

                {/* Mobile Drawer Sidebar */}
                {mobileSidebarOpen && (
                    <div className="fixed inset-0 z-50 lg:hidden flex">
                        <div
                            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
                            onClick={() => setMobileSidebarOpen(false)}
                        />
                        <div className="relative z-10 w-72 max-w-[85vw] h-full">
                            <div className="h-12 px-4 flex items-center justify-between bg-[#0D111C] border-b border-slate-800">
                                <span className="text-xs font-bold text-white uppercase tracking-wider">
                                    API Endpoints
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setMobileSidebarOpen(false)}
                                    className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="h-[calc(100%-3rem)]">{SidebarBody}</div>
                        </div>
                    </div>
                )}

                {/* Main Scrollable Documentation Canvas */}
                <main
                    ref={mainScrollRef}
                    className="flex-1 overflow-y-auto px-5 sm:px-8 lg:px-12 pb-24 api-doc-scroll"
                >
                    {loading ? (
                        <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-400">
                            <div className="w-9 h-9 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                            <span className="text-xs font-mono uppercase tracking-widest">
                                Loading Instivra API Reference...
                            </span>
                        </div>
                    ) : error ? (
                        <div className="max-w-xl mx-auto mt-16 p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm">
                            <div className="font-bold mb-1">Unable to load API Documentation</div>
                            <p className="text-rose-300/90 text-xs">{error}</p>
                        </div>
                    ) : (
                        <div className="max-w-[1440px] mx-auto">
                            {/* Intro Hero Header */}
                            <section className="pt-10 pb-9 border-b border-slate-800/80">
                                <h1 className="text-3xl sm:text-[34px] font-bold text-white tracking-tight">
                                    API Reference
                                </h1>
                                <p className="mt-2.5 text-sm text-slate-400 max-w-3xl leading-relaxed">
                                    Welcome to the Instivra Core REST API v1 documentation. Every endpoint below includes
                                    Postman-ready <strong className="text-slate-200">Authorization</strong>,{' '}
                                    <strong className="text-slate-200">Headers</strong>, copyable{' '}
                                    <strong className="text-slate-200">Raw JSON / form-data Request Bodies</strong>, and{' '}
                                    <strong className="text-slate-200">Response Examples</strong>.
                                </p>

                                {/* Base URL & Auth Header Chips */}
                                <div className="mt-5 flex flex-wrap items-center gap-3">
                                    <div className="inline-flex items-center gap-2.5 rounded-lg bg-[#101624] border border-slate-800 px-3.5 py-2 text-xs">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                            Base URL
                                        </span>
                                        <code className="font-mono text-emerald-300">{liveBaseUrl}</code>
                                        <button
                                            type="button"
                                            onClick={() => copyChip(liveBaseUrl, setCopiedBase)}
                                            className="ml-1 text-slate-400 hover:text-white cursor-pointer"
                                            title="Copy Base URL"
                                        >
                                            {copiedBase ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                            ) : (
                                                <Copy className="w-3.5 h-3.5" />
                                            )}
                                        </button>
                                    </div>

                                    <div className="inline-flex items-center gap-2.5 rounded-lg bg-[#101624] border border-slate-800 px-3.5 py-2 text-xs">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                            Auth Header
                                        </span>
                                        <code className="font-mono text-sky-300">
                                            Authorization: Bearer &lt;token&gt;
                                        </code>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                copyChip('Authorization: Bearer <token>', setCopiedAuth)
                                            }
                                            className="ml-1 text-slate-400 hover:text-white cursor-pointer"
                                            title="Copy Auth Header"
                                        >
                                            {copiedAuth ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                            ) : (
                                                <Copy className="w-3.5 h-3.5" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Postman 3-Step Quick Guide */}
                                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3.5">
                                    <div className="rounded-xl bg-[#0F1523] border border-slate-800/90 p-4">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-1.5">
                                            1. Postman Authorization Tab
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            Call <code className="text-sky-300">POST /api/v1/auth/login</code> first and
                                            copy <code className="text-emerald-300">data.token</code>. On protected
                                            routes, set <strong className="text-white">Type → Bearer Token</strong> and
                                            paste the token. (Public routes use <strong className="text-white">No Auth</strong>.)
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-[#0F1523] border border-slate-800/90 p-4">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
                                            2. Postman Headers Tab
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            Always add <code className="text-sky-300">Accept: application/json</code>.
                                            For JSON bodies, add{' '}
                                            <code className="text-sky-300">Content-Type: application/json</code> (auto-set
                                            when selecting <strong className="text-white">raw → JSON</strong>).
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-[#0F1523] border border-slate-800/90 p-4">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1.5">
                                            3. Postman Body Tab
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed">
                                            Click <strong className="text-white">Copy JSON</strong> on any endpoint and
                                            paste into <strong className="text-white">Body → raw → JSON</strong>. For
                                            file uploads (logo/avatar), switch to{' '}
                                            <strong className="text-white">Body → form-data</strong>.
                                        </p>
                                    </div>
                                </div>
                            </section>

                            {/* Groups & Categories */}
                            {filteredGroups.length === 0 ? (
                                <div className="py-20 text-center text-slate-400 text-sm">
                                    No endpoints matched your search filter &ldquo;{search}&rdquo;.
                                </div>
                            ) : (
                                filteredGroups.map((group) => (
                                    <div key={group.id}>
                                        {group.categories.map((cat) => (
                                            <section
                                                key={cat.id}
                                                className="pt-10 pb-2 border-b border-slate-800/80 last:border-b-0"
                                            >
                                                {/* Category Heading */}
                                                <div className="flex items-start gap-3 pb-4 border-b border-slate-800/60">
                                                    <div className="w-9 h-9 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                                                        {renderCategoryIcon(cat.icon, 'w-4 h-4')}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2.5">
                                                            <h2 className="text-xl font-bold text-white tracking-tight">
                                                                {cat.title}
                                                            </h2>
                                                            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800/80 text-slate-400">
                                                                {group.label}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-slate-400 mt-0.5">{cat.subtitle}</p>
                                                    </div>
                                                </div>

                                                {/* Endpoints inside Category */}
                                                <div>
                                                    {cat.endpoints.map((ep) => (
                                                        <EndpointSection
                                                            key={ep.id}
                                                            endpoint={ep}
                                                            origin={origin}
                                                        />
                                                    ))}
                                                </div>
                                            </section>
                                        ))}
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};
